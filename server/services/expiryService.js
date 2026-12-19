const Donation = require('../models/Donation');
const DonationRequest = require('../models/DonationRequest');
const Delivery = require('../models/Delivery');
const { createNotification } = require('./notificationService');

/**
 * Finds all Available/Requested/Reserved donations past expiryTime and marks them Expired.
 * Also marks pending requests on those donations as Rejected, cancels un-picked-up deliveries,
 * and notifies affected users.
 */
const expireStaleDonations = async () => {
  const now = new Date();
  const staleDonations = await Donation.find({
    status: { $in: ['Available', 'Requested', 'Reserved'] },
    expiryTime: { $lte: now },
  }).select('_id donor assignedNgo assignedVolunteer foodName');

  if (staleDonations.length === 0) return 0;

  const staleIds = staleDonations.map((d) => d._id);
  const donationMap = new Map(staleDonations.map((d) => [d._id.toString(), d]));

  await Donation.updateMany(
    { _id: { $in: staleIds }, status: { $in: ['Available', 'Requested', 'Reserved'] } },
    { $set: { status: 'Expired' } }
  );

  const pendingRequests = await DonationRequest.find({
    donation: { $in: staleIds },
    status: 'Pending',
  }).select('_id ngo donation');

  if (pendingRequests.length > 0) {
    await DonationRequest.updateMany(
      { _id: { $in: pendingRequests.map((r) => r._id) }, status: 'Pending' },
      {
        $set: {
          status: 'Rejected',
          respondedAt: now,
          rejectionReason: 'Donation expired before request was accepted',
        },
      }
    );
  }

  const staleDeliveries = await Delivery.find({
    donation: { $in: staleIds },
    status: { $in: ['Pending Assignment', 'Assigned'] },
  }).select('_id donation volunteer');

  if (staleDeliveries.length > 0) {
    await Delivery.updateMany(
      { _id: { $in: staleDeliveries.map((del) => del._id) }, status: { $in: ['Pending Assignment', 'Assigned'] } },
      { $set: { status: 'Cancelled', notes: 'Donation expired before pickup' } }
    );
  }

  const notifications = [];

  for (const d of staleDonations) {
    notifications.push(
      createNotification({
        recipient: d.donor,
        type: 'DONATION_EXPIRED',
        title: 'Donation Expired',
        message: `Your donation "${d.foodName}" has passed its expiry time and was marked as Expired.`,
        relatedDonation: d._id,
      })
    );
    if (d.assignedNgo) {
      notifications.push(
        createNotification({
          recipient: d.assignedNgo,
          type: 'DONATION_EXPIRED',
          title: 'Reserved Donation Expired',
          message: `The reserved donation "${d.foodName}" passed its expiry time before pickup and is no longer available.`,
          relatedDonation: d._id,
        })
      );
    }
    if (d.assignedVolunteer) {
      notifications.push(
        createNotification({
          recipient: d.assignedVolunteer,
          type: 'DONATION_EXPIRED',
          title: 'Pickup Cancelled (Expired)',
          message: `Pickup for "${d.foodName}" was cancelled because the food passed its expiry time.`,
          relatedDonation: d._id,
        })
      );
    }
  }

  for (const r of pendingRequests) {
    const d = donationMap.get(r.donation.toString());
    notifications.push(
      createNotification({
        recipient: r.ngo,
        type: 'REQUEST_REJECTED',
        title: 'Donation Expired',
        message: `Your pending request for "${d?.foodName || 'a donation'}" was closed because the food expired.`,
        relatedDonation: r.donation,
      })
    );
  }

  await Promise.allSettled(notifications);

  return staleDonations.length;
};

const startExpiryScheduler = (intervalMs = 30000) => {
  expireStaleDonations().catch((err) => console.error('Initial expiry check error:', err.message));
  const timer = setInterval(() => {
    expireStaleDonations().catch((err) => console.error('Scheduled expiry check error:', err.message));
  }, intervalMs);
  if (timer.unref) timer.unref();
  return timer;
};

module.exports = { expireStaleDonations, startExpiryScheduler };
