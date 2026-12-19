const Notification = require('../models/Notification');
const NGO = require('../models/NGO');
const User = require('../models/User');
const { emitToUser, emitToRole } = require('../sockets/socketHandler');
const { calculateDistanceKm } = require('../utils/geo');

const createNotification = async ({
  recipient,
  type,
  title,
  message,
  relatedDonation = null,
  relatedDelivery = null,
  socketEvent = 'notification:new',
  socketPayload = null,
}) => {
  if (!recipient) return null;

  const notification = await Notification.create({
    recipient,
    type,
    title,
    message,
    relatedDonation,
    relatedDelivery,
  });

  emitToUser(recipient, 'notification:new', notification);
  if (socketEvent && socketEvent !== 'notification:new') {
    emitToUser(recipient, socketEvent, socketPayload || notification);
  }
  return notification;
};

const notifyVerifiedNgosOfNewDonation = async (donation, donorUser) => {
  const verifiedNgos = await NGO.find({ verificationStatus: 'verified' }).populate('user', '_id isActive');
  const donorLat = donation.location?.lat;
  const donorLng = donation.location?.lng;

  const tasks = verifiedNgos
    .filter((ngo) => ngo.user && ngo.user.isActive)
    .map(async (ngo) => {
      const dist = calculateDistanceKm(donorLat, donorLng, ngo.location?.lat, ngo.location?.lng);
      const isNearby = dist === null || dist <= 50;
      if (!isNearby) return null;

      const distanceSuffix = dist !== null ? ` (${dist} km away)` : '';
      return createNotification({
        recipient: ngo.user._id,
        type: 'NEW_DONATION',
        title: 'New Surplus Food Available',
        message: `${donorUser.organizationName || donorUser.name} listed ${donation.quantity} ${donation.quantityUnit} of ${donation.foodName}${distanceSuffix}.`,
        relatedDonation: donation._id,
        socketEvent: 'donation:new',
        socketPayload: { donationId: donation._id, foodName: donation.foodName, distanceKm: dist },
      });
    });

  await Promise.allSettled(tasks);
};

const notifyVolunteersOfDelivery = async (delivery, donation) => {
  const activeVolunteers = await User.find({
    role: 'volunteer',
    isActive: true,
  }).select('_id');

  const tasks = activeVolunteers.map((vol) =>
    createNotification({
      recipient: vol._id,
      type: 'DELIVERY_AVAILABLE',
      title: 'New Pickup Assignment Available',
      message: `Delivery needed for ${donation.foodName} from ${delivery.pickupAddress} to ${delivery.dropoffAddress}.`,
      relatedDonation: donation._id,
      relatedDelivery: delivery._id,
      socketEvent: 'delivery:available',
      socketPayload: { deliveryId: delivery._id, donationId: donation._id },
    })
  );

  await Promise.allSettled(tasks);
  emitToRole('volunteer', 'delivery:refresh', { deliveryId: delivery._id });
};

module.exports = {
  createNotification,
  notifyVerifiedNgosOfNewDonation,
  notifyVolunteersOfDelivery,
};
