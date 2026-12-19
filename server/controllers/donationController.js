const Donation = require('../models/Donation');
const DonationRequest = require('../models/DonationRequest');
const Delivery = require('../models/Delivery');
const NGO = require('../models/NGO');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { resolveUploadedImage } = require('../config/cloudinary');
const { parseCoordinates, calculateDistanceKm } = require('../utils/geo');
const { expireStaleDonations } = require('../services/expiryService');
const { notifyVerifiedNgosOfNewDonation, createNotification } = require('../services/notificationService');

const parseAllergens = (allergensInput) => {
  if (!allergensInput) return [];
  if (Array.isArray(allergensInput)) return allergensInput.map((a) => String(a).trim()).filter(Boolean);
  if (typeof allergensInput === 'string') {
    try {
      const parsed = JSON.parse(allergensInput);
      if (Array.isArray(parsed)) return parsed.map((a) => String(a).trim()).filter(Boolean);
    } catch {
      return allergensInput
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);
    }
  }
  return [];
};

const idEquals = (left, right) => left != null && right != null && left.toString() === right.toString();

const canViewPrivateDonationDetails = (donation, user, delivery) => {
  if (!user) return false;
  const donorId = donation.donor?._id || donation.donor;
  const assignedNgoId = donation.assignedNgo?._id || donation.assignedNgo;
  const assignedVolunteerId = donation.assignedVolunteer?._id || donation.assignedVolunteer;
  const deliveryVolunteerId = delivery?.volunteer?._id || delivery?.volunteer;
  if (user.role === 'admin' || idEquals(donorId, user._id)) return true;
  if (user.role === 'ngo' && idEquals(assignedNgoId, user._id)) return true;
  return user.role === 'volunteer' && (
    idEquals(assignedVolunteerId, user._id) || idEquals(deliveryVolunteerId, user._id)
  );
};

const redactDonationPrivateDetails = (donation, canViewPrivate) => {
  const result = donation.toObject ? donation.toObject() : { ...donation };
  if (canViewPrivate) return result;
  result.location = { lat: null, lng: null };
  for (const field of ['phone', 'address', 'location']) {
    if (result.donor && typeof result.donor === 'object') delete result.donor[field];
  }
  for (const field of ['phone', 'address', 'location']) {
    if (result.assignedNgo && typeof result.assignedNgo === 'object') delete result.assignedNgo[field];
  }
  if (result.assignedVolunteer && typeof result.assignedVolunteer === 'object') delete result.assignedVolunteer.phone;
  return result;
};

exports.createDonation = asyncHandler(async (req, res) => {
  const {
    foodName,
    category,
    description,
    quantity,
    quantityUnit,
    foodType,
    preparationTime,
    expiryTime,
    pickupAddress,
    lat,
    lng,
    allergens,
    allergenNotes,
    imageUrl: bodyImageUrl,
  } = req.body;

  if (!foodName || !category || !description || !quantity || !foodType || !preparationTime || !expiryTime || !pickupAddress) {
    throw new ApiError(400, 'Please fill in all required donation fields');
  }

  const prepDate = new Date(preparationTime);
  const expDate = new Date(expiryTime);
  const now = new Date();

  if (Number.isNaN(prepDate.getTime()) || Number.isNaN(expDate.getTime())) {
    throw new ApiError(400, 'Invalid preparation or expiry date/time');
  }
  if (expDate <= now) {
    throw new ApiError(400, 'Expiry time must be in the future');
  }
  if (expDate <= prepDate) {
    throw new ApiError(400, 'Expiry time must be after preparation time');
  }

  let imageUrl = bodyImageUrl || '';
  if (req.file) {
    imageUrl = await resolveUploadedImage(req.file);
  }

  let coords = parseCoordinates(lat, lng);
  if (coords.lat === null && req.user.location?.lat != null) {
    coords = { lat: req.user.location.lat, lng: req.user.location.lng };
  }

  const donation = await Donation.create({
    donor: req.user._id,
    foodName,
    category,
    description,
    quantity: Number(quantity),
    quantityUnit: quantityUnit || 'servings',
    foodType,
    preparationTime: prepDate,
    expiryTime: expDate,
    pickupAddress,
    location: coords,
    allergens: parseAllergens(allergens),
    allergenNotes: allergenNotes || '',
    imageUrl,
    status: 'Available',
  });

  const populated = await Donation.findById(donation._id).populate(
    'donor',
    'name organizationName phone address location'
  );

  notifyVerifiedNgosOfNewDonation(donation, req.user).catch((err) =>
    console.error('Failed to notify NGOs:', err.message)
  );

  res.status(201).json({
    success: true,
    message: 'Food donation published successfully',
    donation: populated,
  });
});

exports.getDonations = asyncHandler(async (req, res) => {
  await expireStaleDonations();

  const {
    search,
    category,
    foodType,
    minQuantity,
    status,
    includeExpired,
    onlyExpired,
    maxHoursToExpiry,
    lat,
    lng,
    sortBy,
  } = req.query;

  const filter = {};

  if (onlyExpired === 'true') {
    filter.status = 'Expired';
  } else if (status) {
    filter.status = status;
  } else if (includeExpired === 'true') {
    filter.status = { $in: ['Available', 'Requested', 'Expired'] };
  } else {
    filter.status = { $in: ['Available', 'Requested'] };
  }

  if (category && category !== 'All') {
    filter.category = category;
  }
  if (foodType && foodType !== 'All') {
    filter.foodType = foodType;
  }
  if (minQuantity) {
    filter.quantity = { $gte: Number(minQuantity) };
  }
  if (maxHoursToExpiry) {
    const hours = Number(maxHoursToExpiry);
    if (!Number.isNaN(hours) && hours > 0) {
      const upperBound = new Date(Date.now() + hours * 60 * 60 * 1000);
      filter.expiryTime = { $gt: new Date(), $lte: upperBound };
    }
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { foodName: regex },
      { description: regex },
      { pickupAddress: regex },
      { donationCode: regex },
    ];
  }

  const donations = await Donation.find(filter)
    .populate('donor', 'name organizationName phone address location')
    .populate('assignedNgo', 'name organizationName phone address')
    .populate('assignedVolunteer', 'name phone vehicleType')
    .sort({ createdAt: -1 })
    .lean();

  let refLat = lat !== undefined ? Number(lat) : null;
  let refLng = lng !== undefined ? Number(lng) : null;

  if ((refLat === null || Number.isNaN(refLat)) && req.user) {
    if (req.user.role === 'ngo') {
      const ngoProfile = await NGO.findOne({ user: req.user._id }).lean();
      if (ngoProfile?.location?.lat != null && ngoProfile?.location?.lng != null) {
        refLat = ngoProfile.location.lat;
        refLng = ngoProfile.location.lng;
      }
    }
    if (refLat === null && req.user.location?.lat != null && req.user.location?.lng != null) {
      refLat = req.user.location.lat;
      refLng = req.user.location.lng;
    }
  }

  const enriched = donations.map((d) => {
    const privateAccess = canViewPrivateDonationDetails(d, req.user);
    const distanceKm = calculateDistanceKm(refLat, refLng, d.location?.lat, d.location?.lng);
    const safeDonation = redactDonationPrivateDetails(d, privateAccess);
    if (!privateAccess) safeDonation.pickupAddress = 'Location shared after donation acceptance';
    return { ...safeDonation, distanceKm };
  });

  if (sortBy === 'nearest' || (refLat !== null && !sortBy)) {
    enriched.sort((a, b) => {
      if (a.distanceKm === null && b.distanceKm === null) return 0;
      if (a.distanceKm === null) return 1;
      if (b.distanceKm === null) return -1;
      return a.distanceKm - b.distanceKm;
    });
  } else if (sortBy === 'expiry') {
    enriched.sort((a, b) => new Date(a.expiryTime) - new Date(b.expiryTime));
  } else if (sortBy === 'quantity') {
    enriched.sort((a, b) => b.quantity - a.quantity);
  }

  res.json({
    success: true,
    count: enriched.length,
    donations: enriched,
  });
});

exports.getMyDonations = asyncHandler(async (req, res) => {
  await expireStaleDonations();

  const donations = await Donation.find({ donor: req.user._id })
    .populate('assignedNgo', 'name organizationName phone address')
    .populate('assignedVolunteer', 'name phone vehicleType')
    .sort({ createdAt: -1 })
    .lean();

  const donationIds = donations.map((d) => d._id);
  const requests = await DonationRequest.find({
    donation: { $in: donationIds },
    status: 'Pending',
  }).lean();

  const pendingCounts = requests.reduce((acc, r) => {
    const key = r.donation.toString();
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const enriched = donations.map((d) => ({
    ...d,
    pendingRequestsCount: pendingCounts[d._id.toString()] || 0,
  }));

  res.json({
    success: true,
    count: enriched.length,
    donations: enriched,
  });
});

exports.getDonationById = asyncHandler(async (req, res) => {
  await expireStaleDonations();

  const donation = await Donation.findById(req.params.id)
    .populate('donor', 'name organizationName phone address location')
    .populate('assignedNgo', 'name organizationName phone address location')
    .populate('assignedVolunteer', 'name phone vehicleType');

  if (!donation) {
    throw new ApiError(404, 'Donation not found');
  }

  const delivery = await Delivery.findOne({ donation: donation._id }).populate(
    'volunteer',
    'name phone vehicleType'
  );

  const privateAccess = canViewPrivateDonationDetails(donation, req.user, delivery);
  const responseDonation = redactDonationPrivateDetails(donation, privateAccess);
  if (!privateAccess) responseDonation.pickupAddress = 'Location shared after donation acceptance';
  const responseDelivery = delivery?.toObject ? delivery.toObject() : delivery;
  if (responseDelivery && !privateAccess) {
    responseDelivery.pickupLocation = { lat: null, lng: null };
    responseDelivery.pickupAddress = 'Location shared after donation acceptance';
    responseDelivery.dropoffLocation = { lat: null, lng: null };
    responseDelivery.dropoffAddress = 'Location shared after donation acceptance';
    if (responseDelivery.volunteer && typeof responseDelivery.volunteer === 'object') {
      delete responseDelivery.volunteer.phone;
    }
  }

  res.json({
    success: true,
    donation: responseDonation,
    delivery: responseDelivery,
  });
});

exports.updateDonation = asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.id);
  if (!donation) {
    throw new ApiError(404, 'Donation not found');
  }

  if (donation.donor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to edit this donation');
  }

  if (!['Available', 'Requested'].includes(donation.status)) {
    throw new ApiError(400, `Cannot edit a donation with status '${donation.status}'`);
  }

  const {
    foodName,
    category,
    description,
    quantity,
    quantityUnit,
    foodType,
    preparationTime,
    expiryTime,
    pickupAddress,
    lat,
    lng,
    allergens,
    allergenNotes,
  } = req.body;

  if (foodName) donation.foodName = foodName;
  if (category) donation.category = category;
  if (description) donation.description = description;
  if (quantity) donation.quantity = Number(quantity);
  if (quantityUnit) donation.quantityUnit = quantityUnit;
  if (foodType) donation.foodType = foodType;
  if (pickupAddress) donation.pickupAddress = pickupAddress;
  if (allergenNotes !== undefined) donation.allergenNotes = allergenNotes;
  if (allergens !== undefined) donation.allergens = parseAllergens(allergens);
  if (lat !== undefined && lng !== undefined) {
    donation.location = parseCoordinates(lat, lng);
  }

  if (preparationTime) {
    const prepDate = new Date(preparationTime);
    if (Number.isNaN(prepDate.getTime())) throw new ApiError(400, 'Invalid preparation time');
    donation.preparationTime = prepDate;
  }

  if (expiryTime) {
    const expDate = new Date(expiryTime);
    if (Number.isNaN(expDate.getTime()) || expDate <= new Date()) {
      throw new ApiError(400, 'Expiry time must be a valid future date/time');
    }
    donation.expiryTime = expDate;
  }

  if (donation.expiryTime <= donation.preparationTime) {
    throw new ApiError(400, 'Expiry time must be after preparation time');
  }

  if (req.file) {
    donation.imageUrl = await resolveUploadedImage(req.file);
  }

  await donation.save();

  res.json({
    success: true,
    message: 'Donation updated successfully',
    donation,
  });
});

exports.deleteDonation = asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.id);
  if (!donation) {
    throw new ApiError(404, 'Donation not found');
  }

  if (donation.donor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to delete this donation');
  }

  if (!['Available', 'Requested', 'Expired', 'Cancelled', 'Rejected'].includes(donation.status)) {
    throw new ApiError(
      400,
      `Cannot delete donation once it is '${donation.status}'. Active pickups must be completed or cancelled by admin.`
    );
  }

  await DonationRequest.updateMany(
    { donation: donation._id, status: 'Pending' },
    {
      $set: {
        status: 'Cancelled',
        respondedAt: new Date(),
        rejectionReason: 'Donation was removed by donor',
      },
    }
  );

  await donation.deleteOne();

  res.json({
    success: true,
    message: 'Donation deleted successfully',
  });
});

exports.cancelDonation = asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.id);
  if (!donation) {
    throw new ApiError(404, 'Donation not found');
  }

  if (donation.donor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to cancel this donation');
  }

  if (!Donation.canTransition(donation.status, 'Cancelled')) {
    throw new ApiError(400, `Cannot cancel donation in '${donation.status}' status`);
  }

  donation.status = 'Cancelled';
  await donation.save();

  await DonationRequest.updateMany(
    { donation: donation._id, status: 'Pending' },
    {
      $set: {
        status: 'Rejected',
        respondedAt: new Date(),
        rejectionReason: 'Donation cancelled by donor',
      },
    }
  );

  res.json({
    success: true,
    message: 'Donation cancelled',
    donation,
  });
});

exports.completeDonation = asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.id);
  if (!donation) {
    throw new ApiError(404, 'Donation not found');
  }

  const userId = req.user._id.toString();
  const isAuthorized =
    req.user.role === 'admin' ||
    donation.donor.toString() === userId ||
    (donation.assignedNgo && donation.assignedNgo.toString() === userId);

  if (!isAuthorized) {
    throw new ApiError(403, 'Only the receiving NGO, donor, or admin can mark a delivery as Completed');
  }

  if (!Donation.canTransition(donation.status, 'Completed')) {
    throw new ApiError(400, `Donation must be 'Delivered' before marking as 'Completed' (currently '${donation.status}')`);
  }

  donation.status = 'Completed';
  donation.completedAt = new Date();
  await donation.save();

  await createNotification({
    recipient: donation.donor,
    type: 'DELIVERY_COMPLETED',
    title: 'Donation Completed',
    message: `"${donation.foodName}" has been confirmed received and marked Completed! Thank you for rescuing ${donation.estimatedMeals} meals.`,
    relatedDonation: donation._id,
  });

  if (donation.assignedNgo) {
    await createNotification({
      recipient: donation.assignedNgo,
      type: 'DELIVERY_COMPLETED',
      title: 'Donation Completed',
      message: `Donation "${donation.foodName}" is now Completed.`,
      relatedDonation: donation._id,
    });
  }

  res.json({
    success: true,
    message: 'Donation marked as Completed',
    donation,
  });
});
