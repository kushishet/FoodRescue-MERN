const Donation = require('../models/Donation');
const DonationRequest = require('../models/DonationRequest');
const { createNotification } = require('./notificationService');

/**
 * Finds all Available/Requested donations past expiryTime and marks them Expired.
 * Also marks pending requests on those donations as Rejected.
 */
const expireStaleDonations = async () => {
  const now = new Date();
  const staleDonations = await Donation.find({
    status: { $in: ['Available', 'Requested'] },
    expiryTime: { $lte: now },
  }).select('_id donor foodName');

  if (staleDonations.length === 0) return 0;

  const staleIds = staleDonations.map((d) => d._id);

  await Donation.updateMany(
    { _id: { $in: staleIds }, status: { $in: ['Available', 'Requested'] } },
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

  await Promise.allSettled(
    staleDonations.map((d) =>
      createNotification({
        recipient: d.donor,
        type: 'DONATION_EXPIRED',
        title: 'Donation Expired',
        message: `Your donation "${d.foodName}" has passed its expiry time and was marked as Expired.`,
        relatedDonation: d._id,
      })
    )
  );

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
