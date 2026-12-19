const Delivery = require('../models/Delivery');
const Donation = require('../models/Donation');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');

exports.getAvailableDeliveries = asyncHandler(async (_req, res) => {
  const deliveries = await Delivery.find({ status: 'Pending Assignment' })
    .populate('donation', 'foodName donationCode category quantity quantityUnit foodType expiryTime status imageUrl')
    .populate('donor', 'name organizationName phone address location')
    .populate('ngo', 'name organizationName phone address location')
    .sort({ createdAt: -1 });

  const active = deliveries.filter(
    (d) => d.donation && !['Cancelled', 'Expired', 'Completed'].includes(d.donation.status)
  );

  res.json({
    success: true,
    count: active.length,
    deliveries: active,
  });
});

exports.getMyDeliveries = asyncHandler(async (req, res) => {
  const deliveries = await Delivery.find({ volunteer: req.user._id })
    .populate('donation', 'foodName donationCode category quantity quantityUnit foodType expiryTime status imageUrl')
    .populate('donor', 'name organizationName phone address location')
    .populate('ngo', 'name organizationName phone address location')
    .sort({ updatedAt: -1 });

  res.json({
    success: true,
    count: deliveries.length,
    deliveries,
  });
});

exports.getDeliveries = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'restaurant') {
    filter.donor = req.user._id;
  } else if (req.user.role === 'ngo') {
    filter.ngo = req.user._id;
  } else if (req.user.role === 'volunteer') {
    filter.volunteer = req.user._id;
  }

  const deliveries = await Delivery.find(filter)
    .populate('donation', 'foodName donationCode category quantity quantityUnit status expiryTime')
    .populate('donor', 'name organizationName phone address location')
    .populate('ngo', 'name organizationName phone address location')
    .populate('volunteer', 'name phone vehicleType')
    .sort({ updatedAt: -1 });

  res.json({
    success: true,
    count: deliveries.length,
    deliveries,
  });
});

exports.acceptDelivery = asyncHandler(async (req, res) => {
  const delivery = await Delivery.findOneAndUpdate(
    { _id: req.params.id, status: 'Pending Assignment', volunteer: null },
    {
      $set: {
        volunteer: req.user._id,
        status: 'Assigned',
        assignedAt: new Date(),
      },
    },
    { new: true }
  )
    .populate('donation', 'foodName donationCode status')
    .populate('donor', 'name organizationName')
    .populate('ngo', 'name organizationName');

  if (!delivery) {
    throw new ApiError(409, 'Delivery assignment is no longer available');
  }

  await Donation.findByIdAndUpdate(delivery.donation._id, {
    status: 'Volunteer Assigned',
    assignedVolunteer: req.user._id,
  });

  await Promise.allSettled([
    createNotification({
      recipient: delivery.donor._id,
      type: 'DELIVERY_ASSIGNED',
      title: 'Volunteer Assigned for Pickup',
      message: `Volunteer ${req.user.name} accepted the pickup for "${delivery.donation.foodName}".`,
      relatedDonation: delivery.donation._id,
      relatedDelivery: delivery._id,
      socketEvent: 'delivery:updated',
      socketPayload: { deliveryId: delivery._id, status: 'Assigned' },
    }),
    createNotification({
      recipient: delivery.ngo._id,
      type: 'DELIVERY_ASSIGNED',
      title: 'Volunteer Assigned to Your Delivery',
      message: `Volunteer ${req.user.name} will collect "${delivery.donation.foodName}" and deliver it to your shelter.`,
      relatedDonation: delivery.donation._id,
      relatedDelivery: delivery._id,
      socketEvent: 'delivery:updated',
      socketPayload: { deliveryId: delivery._id, status: 'Assigned' },
    }),
  ]);

  res.json({
    success: true,
    message: 'Delivery assignment accepted',
    delivery,
  });
});

exports.assignVolunteer = asyncHandler(async (req, res) => {
  const { volunteerId } = req.body;
  if (!volunteerId) {
    throw new ApiError(400, 'volunteerId is required');
  }

  const volunteer = await User.findOne({ _id: volunteerId, role: 'volunteer', isActive: true });
  if (!volunteer) {
    throw new ApiError(404, 'Active volunteer not found');
  }

  const delivery = await Delivery.findById(req.params.id).populate('donation', 'foodName donor');
  if (!delivery) {
    throw new ApiError(404, 'Delivery not found');
  }

  if (req.user.role === 'restaurant' && delivery.donor.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized to assign volunteer for this delivery');
  }

  if (delivery.status !== 'Pending Assignment') {
    throw new ApiError(400, `Delivery is already in '${delivery.status}' state`);
  }

  delivery.volunteer = volunteer._id;
  delivery.status = 'Assigned';
  delivery.assignedAt = new Date();
  await delivery.save();

  await Donation.findByIdAndUpdate(delivery.donation._id, {
    status: 'Volunteer Assigned',
    assignedVolunteer: volunteer._id,
  });

  await Promise.allSettled([
    createNotification({
      recipient: volunteer._id,
      type: 'DELIVERY_ASSIGNED',
      title: 'New Delivery Assigned to You',
      message: `You have been assigned to deliver "${delivery.donation.foodName}" from ${delivery.pickupAddress} to ${delivery.dropoffAddress}.`,
      relatedDonation: delivery.donation._id,
      relatedDelivery: delivery._id,
      socketEvent: 'delivery:assigned',
      socketPayload: { deliveryId: delivery._id },
    }),
    createNotification({
      recipient: delivery.ngo,
      type: 'DELIVERY_ASSIGNED',
      title: 'Volunteer Assigned',
      message: `${volunteer.name} has been assigned to deliver "${delivery.donation.foodName}".`,
      relatedDonation: delivery.donation._id,
      relatedDelivery: delivery._id,
    }),
  ]);

  res.json({
    success: true,
    message: 'Volunteer assigned successfully',
    delivery,
  });
});

exports.updateDeliveryStatus = asyncHandler(async (req, res) => {
  const { status, notes } = req.body;
  const delivery = await Delivery.findById(req.params.id).populate('donation', 'foodName status');

  if (!delivery) {
    throw new ApiError(404, 'Delivery not found');
  }

  const isVolunteerOwner = delivery.volunteer && delivery.volunteer.toString() === req.user._id.toString();
  if (!isVolunteerOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only the assigned volunteer or admin can update delivery progress');
  }

  if (!status || !Delivery.canTransition(delivery.status, status)) {
    throw new ApiError(400, `Invalid delivery status transition from '${delivery.status}' to '${status}'`);
  }

  const now = new Date();
  delivery.status = status;
  if (notes !== undefined) delivery.notes = notes;

  if (status === 'Picked Up') delivery.pickedUpAt = now;
  if (status === 'In Transit') delivery.inTransitAt = now;
  if (status === 'Delivered') delivery.deliveredAt = now;

  await delivery.save();

  await Donation.findByIdAndUpdate(delivery.donation._id, {
    status,
  });

  const isDelivered = status === 'Delivered';
  const notifType = isDelivered ? 'DELIVERY_COMPLETED' : 'DELIVERY_UPDATED';
  const title = isDelivered ? 'Food Delivered!' : `Delivery ${status}`;
  const msg = isDelivered
    ? `"${delivery.donation.foodName}" has been delivered to the NGO. Please confirm receipt to mark it Completed.`
    : `"${delivery.donation.foodName}" is now ${status}.`;

  await Promise.allSettled([
    createNotification({
      recipient: delivery.donor,
      type: notifType,
      title,
      message: msg,
      relatedDonation: delivery.donation._id,
      relatedDelivery: delivery._id,
      socketEvent: 'delivery:updated',
      socketPayload: { deliveryId: delivery._id, status },
    }),
    createNotification({
      recipient: delivery.ngo,
      type: notifType,
      title,
      message: msg,
      relatedDonation: delivery.donation._id,
      relatedDelivery: delivery._id,
      socketEvent: 'delivery:updated',
      socketPayload: { deliveryId: delivery._id, status },
    }),
  ]);

  res.json({
    success: true,
    message: `Delivery status updated to '${status}'`,
    delivery,
  });
});
