const Donation = require('../models/Donation');
const DonationRequest = require('../models/DonationRequest');
const Delivery = require('../models/Delivery');
const NGO = require('../models/NGO');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { expireStaleDonations } = require('../services/expiryService');
const { calculateDistanceKm } = require('../utils/geo');
const { createNotification, notifyVolunteersOfDelivery } = require('../services/notificationService');

exports.createRequest = asyncHandler(async (req, res) => {
  await expireStaleDonations();

  const { donationId, message, requestedServings } = req.body;
  if (!donationId) {
    throw new ApiError(400, 'donationId is required');
  }

  const donation = await Donation.findById(donationId).populate('donor', 'name organizationName');
  if (!donation) {
    throw new ApiError(404, 'Donation not found');
  }

  if (donation.expiryTime <= new Date() || donation.status === 'Expired') {
    if (donation.status !== 'Expired') {
      donation.status = 'Expired';
      await donation.save();
    }
    throw new ApiError(400, 'This donation has expired and can no longer be requested');
  }

  if (!['Available', 'Requested'].includes(donation.status)) {
    throw new ApiError(400, `Donation is currently '${donation.status}' and cannot be requested`);
  }

  const existingPending = await DonationRequest.findOne({
    donation: donation._id,
    ngo: req.user._id,
    status: 'Pending',
  });

  if (existingPending) {
    throw new ApiError(409, 'You already have a pending request for this donation');
  }

  const request = await DonationRequest.create({
    donation: donation._id,
    ngo: req.user._id,
    ngoProfile: req.ngoProfile._id,
    donor: donation.donor._id,
    message: message || '',
    requestedServings: requestedServings ? Number(requestedServings) : donation.quantity,
    status: 'Pending',
  });

  if (donation.status === 'Available') {
    donation.status = 'Requested';
    await donation.save();
  }

  await createNotification({
    recipient: donation.donor._id,
    type: 'REQUEST_RECEIVED',
    title: 'New NGO Request Received',
    message: `${req.ngoProfile.organizationName} requested "${donation.foodName}".`,
    relatedDonation: donation._id,
    socketEvent: 'request:new',
    socketPayload: { requestId: request._id, donationId: donation._id },
  });

  const populated = await DonationRequest.findById(request._id)
    .populate('donation')
    .populate('ngo', 'name email phone organizationName address')
    .populate('ngoProfile', 'organizationName organizationType address verificationStatus');

  res.status(201).json({
    success: true,
    message: 'Donation request sent successfully',
    request: populated,
  });
});

exports.getDonorRequests = asyncHandler(async (req, res) => {
  await expireStaleDonations();

  const requests = await DonationRequest.find({ donor: req.user._id })
    .populate('donation', 'foodName donationCode category quantity quantityUnit status expiryTime pickupAddress imageUrl')
    .populate('ngo', 'name email phone organizationName address')
    .populate('ngoProfile', 'organizationName organizationType capacityMealsPerDay address contactPhone verificationStatus')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: requests.length,
    requests,
  });
});

exports.getNgoRequests = asyncHandler(async (req, res) => {
  await expireStaleDonations();

  const requests = await DonationRequest.find({ ngo: req.user._id })
    .populate({
      path: 'donation',
      populate: [
        { path: 'donor', select: 'name organizationName phone address location' },
        { path: 'assignedVolunteer', select: 'name phone vehicleType' },
      ],
    })
    .sort({ createdAt: -1 })
    .lean();

  const donationIds = requests.map((r) => r.donation?._id).filter(Boolean);
  const deliveries = await Delivery.find({ donation: { $in: donationIds } })
    .populate('volunteer', 'name phone vehicleType')
    .lean();

  const deliveryMap = deliveries.reduce((acc, del) => {
    acc[del.donation.toString()] = del;
    return acc;
  }, {});

  const enriched = requests.map((r) => ({
    ...r,
    delivery: r.donation ? deliveryMap[r.donation._id.toString()] || null : null,
  }));

  res.json({
    success: true,
    count: enriched.length,
    requests: enriched,
  });
});

exports.acceptRequest = asyncHandler(async (req, res) => {
  await expireStaleDonations();

  const request = await DonationRequest.findById(req.params.id).populate('ngo', 'name organizationName address location');
  if (!request) {
    throw new ApiError(404, 'Donation request not found');
  }

  if (request.donor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to accept this request');
  }

  if (request.status !== 'Pending') {
    throw new ApiError(400, `Request has already been ${request.status.toLowerCase()}`);
  }

  // Atomic database update to guarantee only ONE NGO can ever reserve the donation
  const reservedDonation = await Donation.findOneAndUpdate(
    {
      _id: request.donation,
      status: { $in: ['Available', 'Requested'] },
      expiryTime: { $gt: new Date() },
    },
    {
      $set: {
        status: 'Reserved',
        assignedNgo: request.ngo._id,
        reservedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!reservedDonation) {
    throw new ApiError(409, 'This donation has already been reserved by another NGO or has expired');
  }

  const now = new Date();
  request.status = 'Accepted';
  request.respondedAt = now;
  await request.save();

  const otherPending = await DonationRequest.find({
    donation: reservedDonation._id,
    _id: { $ne: request._id },
    status: 'Pending',
  });

  if (otherPending.length > 0) {
    await DonationRequest.updateMany(
      { _id: { $in: otherPending.map((r) => r._id) } },
      {
        $set: {
          status: 'Rejected',
          respondedAt: now,
          rejectionReason: 'Donation was reserved for another NGO',
        },
      }
    );

    await Promise.allSettled(
      otherPending.map((other) =>
        createNotification({
          recipient: other.ngo,
          type: 'REQUEST_REJECTED',
          title: 'Request Not Selected',
          message: `The donation "${reservedDonation.foodName}" was reserved for another NGO.`,
          relatedDonation: reservedDonation._id,
        })
      )
    );
  }

  const ngoProfile = await NGO.findOne({ user: request.ngo._id });
  const dropoffAddress = ngoProfile?.address || request.ngo.address || 'NGO Shelter Location';
  const dropoffLocation =
    ngoProfile?.location?.lat != null
      ? ngoProfile.location
      : request.ngo.location || { lat: null, lng: null };

  const distanceKm = calculateDistanceKm(
    reservedDonation.location?.lat,
    reservedDonation.location?.lng,
    dropoffLocation?.lat,
    dropoffLocation?.lng
  );

  const delivery = await Delivery.create({
    donation: reservedDonation._id,
    donor: reservedDonation.donor,
    ngo: request.ngo._id,
    pickupAddress: reservedDonation.pickupAddress,
    pickupLocation: reservedDonation.location || { lat: null, lng: null },
    dropoffAddress,
    dropoffLocation,
    status: 'Pending Assignment',
    distanceKm,
  });

  await createNotification({
    recipient: request.ngo._id,
    type: 'REQUEST_ACCEPTED',
    title: 'Donation Request Accepted!',
    message: `Your request for "${reservedDonation.foodName}" was accepted. Awaiting volunteer pickup assignment.`,
    relatedDonation: reservedDonation._id,
    relatedDelivery: delivery._id,
    socketEvent: 'request:accepted',
    socketPayload: { requestId: request._id, donationId: reservedDonation._id },
  });

  notifyVolunteersOfDelivery(delivery, reservedDonation).catch((err) =>
    console.error('Failed to notify volunteers:', err.message)
  );

  res.json({
    success: true,
    message: 'Request accepted and donation reserved',
    request,
    donation: reservedDonation,
    delivery,
  });
});

exports.rejectRequest = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const request = await DonationRequest.findById(req.params.id).populate('donation', 'foodName status expiryTime');

  if (!request) {
    throw new ApiError(404, 'Donation request not found');
  }

  if (request.donor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to reject this request');
  }

  if (request.status !== 'Pending') {
    throw new ApiError(400, `Request is already ${request.status}`);
  }

  request.status = 'Rejected';
  request.respondedAt = new Date();
  request.rejectionReason = reason || 'Declined by donor';
  await request.save();

  const remainingPending = await DonationRequest.countDocuments({
    donation: request.donation._id,
    status: 'Pending',
  });

  if (
    remainingPending === 0 &&
    request.donation.status === 'Requested' &&
    new Date(request.donation.expiryTime) > new Date()
  ) {
    await Donation.findByIdAndUpdate(request.donation._id, { status: 'Available' });
  }

  await createNotification({
    recipient: request.ngo,
    type: 'REQUEST_REJECTED',
    title: 'Donation Request Declined',
    message: `Your request for "${request.donation.foodName}" was declined. ${request.rejectionReason}`,
    relatedDonation: request.donation._id,
    socketEvent: 'request:rejected',
    socketPayload: { requestId: request._id, donationId: request.donation._id },
  });

  res.json({
    success: true,
    message: 'Request rejected',
    request,
  });
});

exports.cancelRequest = asyncHandler(async (req, res) => {
  const request = await DonationRequest.findById(req.params.id);
  if (!request) {
    throw new ApiError(404, 'Request not found');
  }

  if (request.ngo.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized to cancel this request');
  }

  if (request.status !== 'Pending') {
    throw new ApiError(400, 'Only pending requests can be cancelled');
  }

  request.status = 'Cancelled';
  request.respondedAt = new Date();
  await request.save();

  const remainingPending = await DonationRequest.countDocuments({
    donation: request.donation,
    status: 'Pending',
  });

  if (remainingPending === 0) {
    await Donation.findOneAndUpdate(
      { _id: request.donation, status: 'Requested', expiryTime: { $gt: new Date() } },
      { $set: { status: 'Available' } }
    );
  }

  res.json({
    success: true,
    message: 'Request cancelled',
    request,
  });
});
