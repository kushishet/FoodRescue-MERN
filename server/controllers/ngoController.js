const NGO = require('../models/NGO');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parseCoordinates } = require('../utils/geo');
const { createNotification } = require('../services/notificationService');

exports.submitOrUpdateNgoProfile = asyncHandler(async (req, res) => {
  const {
    organizationName,
    registrationNumber,
    organizationType,
    description,
    capacityMealsPerDay,
    address,
    lat,
    lng,
    contactPerson,
    contactPhone,
  } = req.body;

  if (!organizationName || !registrationNumber || !address) {
    throw new ApiError(400, 'Organization name, registration number, and address are required');
  }

  const coords = parseCoordinates(lat, lng);
  let ngo = await NGO.findOne({ user: req.user._id });

  if (ngo) {
    ngo.organizationName = organizationName;
    ngo.registrationNumber = registrationNumber;
    ngo.organizationType = organizationType || ngo.organizationType;
    ngo.description = description !== undefined ? description : ngo.description;
    ngo.capacityMealsPerDay = Number(capacityMealsPerDay) || ngo.capacityMealsPerDay;
    ngo.address = address;
    if (coords.lat !== null && coords.lng !== null) {
      ngo.location = coords;
    }
    ngo.contactPerson = contactPerson || ngo.contactPerson || req.user.name;
    ngo.contactPhone = contactPhone || ngo.contactPhone || req.user.phone;

    if (ngo.verificationStatus === 'rejected') {
      ngo.verificationStatus = 'pending';
      ngo.rejectionReason = '';
    }
    await ngo.save();
  } else {
    ngo = await NGO.create({
      user: req.user._id,
      organizationName,
      registrationNumber,
      organizationType: organizationType || 'NGO',
      description: description || '',
      capacityMealsPerDay: Number(capacityMealsPerDay) || 50,
      address,
      location: coords,
      contactPerson: contactPerson || req.user.name,
      contactPhone: contactPhone || req.user.phone,
      verificationStatus: 'pending',
    });
  }

  await User.findByIdAndUpdate(req.user._id, {
    organizationName,
    address,
    ...(coords.lat !== null && coords.lng !== null ? { location: coords } : {}),
  });

  res.status(200).json({
    success: true,
    message: 'NGO verification details submitted successfully',
    ngo,
  });
});

exports.getMyNgoProfile = asyncHandler(async (req, res) => {
  const ngo = await NGO.findOne({ user: req.user._id }).populate('user', 'name email phone isVerified');
  res.json({
    success: true,
    ngo,
  });
});

exports.listNgos = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && ['pending', 'verified', 'rejected'].includes(status)) {
    filter.verificationStatus = status;
  }

  if (!req.user || req.user.role !== 'admin') {
    filter.verificationStatus = 'verified';
  }

  const ngos = await NGO.find(filter)
    .populate('user', 'name email phone isActive isVerified createdAt')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: ngos.length,
    ngos,
  });
});

exports.verifyNgo = asyncHandler(async (req, res) => {
  const ngo = await NGO.findById(req.params.id);
  if (!ngo) {
    throw new ApiError(404, 'NGO profile not found');
  }

  ngo.verificationStatus = 'verified';
  ngo.rejectionReason = '';
  ngo.verifiedBy = req.user._id;
  ngo.verifiedAt = new Date();
  await ngo.save();

  await User.findByIdAndUpdate(ngo.user, {
    isVerified: true,
    organizationName: ngo.organizationName,
  });

  await createNotification({
    recipient: ngo.user,
    type: 'NGO_VERIFIED',
    title: 'NGO Account Verified',
    message: `Congratulations! "${ngo.organizationName}" has been verified by Admin. You can now request surplus food donations.`,
  });

  res.json({
    success: true,
    message: 'NGO verified successfully',
    ngo,
  });
});

exports.rejectNgo = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const ngo = await NGO.findById(req.params.id);
  if (!ngo) {
    throw new ApiError(404, 'NGO profile not found');
  }

  ngo.verificationStatus = 'rejected';
  ngo.rejectionReason = reason || 'Verification details could not be validated.';
  ngo.verifiedBy = req.user._id;
  ngo.verifiedAt = null;
  await ngo.save();

  await User.findByIdAndUpdate(ngo.user, { isVerified: false });

  await createNotification({
    recipient: ngo.user,
    type: 'NGO_REJECTED',
    title: 'NGO Verification Rejected',
    message: `Your verification for "${ngo.organizationName}" was rejected: ${ngo.rejectionReason}`,
  });

  res.json({
    success: true,
    message: 'NGO verification rejected',
    ngo,
  });
});
