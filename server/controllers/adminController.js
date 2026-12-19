const User = require('../models/User');
const NGO = require('../models/NGO');
const Donation = require('../models/Donation');
const DonationRequest = require('../models/DonationRequest');
const Delivery = require('../models/Delivery');
const Report = require('../models/Report');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { expireStaleDonations } = require('../services/expiryService');

exports.getPublicStats = asyncHandler(async (_req, res) => {
  await expireStaleDonations();

  const [mealsAgg, totalRestaurants, verifiedNgos, completedDonations, activeVolunteers] = await Promise.all([
    Donation.aggregate([
      { $match: { status: { $in: ['Delivered', 'Completed', 'Reserved', 'Volunteer Assigned', 'Picked Up', 'In Transit'] } } },
      { $group: { _id: null, meals: { $sum: '$estimatedMeals' } } },
    ]),
    User.countDocuments({ role: 'restaurant', isActive: true }),
    NGO.countDocuments({ verificationStatus: 'verified' }),
    Donation.countDocuments({ status: 'Completed' }),
    User.countDocuments({ role: 'volunteer', isActive: true }),
  ]);

  res.json({
    success: true,
    stats: {
      estimatedMealsRescued: mealsAgg[0]?.meals || 0,
      totalRestaurants,
      verifiedNgos,
      completedDonations,
      activeVolunteers,
    },
  });
});

exports.getDashboardStats = asyncHandler(async (req, res) => {
  await expireStaleDonations();

  const userId = req.user._id;
  const role = req.user.role;

  if (role === 'restaurant') {
    const [totalDonations, availableDonations, pendingRequests, completedDonations, mealsAgg] = await Promise.all([
      Donation.countDocuments({ donor: userId }),
      Donation.countDocuments({ donor: userId, status: { $in: ['Available', 'Requested'] } }),
      DonationRequest.countDocuments({ donor: userId, status: 'Pending' }),
      Donation.countDocuments({ donor: userId, status: 'Completed' }),
      Donation.aggregate([
        { $match: { donor: userId, status: { $in: ['Delivered', 'Completed'] } } },
        { $group: { _id: null, meals: { $sum: '$estimatedMeals' } } },
      ]),
    ]);

    return res.json({
      success: true,
      stats: {
        totalDonations,
        availableDonations,
        pendingRequests,
        completedDonations,
        mealsRescued: mealsAgg[0]?.meals || 0,
      },
    });
  }

  if (role === 'ngo') {
    const [availableNearbyFood, pendingRequests, acceptedDonations, completedDonations] = await Promise.all([
      Donation.countDocuments({ status: { $in: ['Available', 'Requested'] }, expiryTime: { $gt: new Date() } }),
      DonationRequest.countDocuments({ ngo: userId, status: 'Pending' }),
      Donation.countDocuments({
        assignedNgo: userId,
        status: { $in: ['Reserved', 'Volunteer Assigned', 'Picked Up', 'In Transit', 'Delivered'] },
      }),
      Donation.countDocuments({ assignedNgo: userId, status: 'Completed' }),
    ]);

    return res.json({
      success: true,
      stats: {
        availableNearbyFood,
        pendingRequests,
        acceptedDonations,
        completedDonations,
      },
    });
  }

  if (role === 'volunteer') {
    const [availableAssignments, assignedDeliveries, pendingPickups, inProgressDeliveries, completedDeliveries] =
      await Promise.all([
        Delivery.countDocuments({ status: 'Pending Assignment' }),
        Delivery.countDocuments({ volunteer: userId }),
        Delivery.countDocuments({ volunteer: userId, status: 'Assigned' }),
        Delivery.countDocuments({ volunteer: userId, status: { $in: ['Picked Up', 'In Transit'] } }),
        Delivery.countDocuments({ volunteer: userId, status: 'Delivered' }),
      ]);

    return res.json({
      success: true,
      stats: {
        availableAssignments,
        assignedDeliveries,
        pendingPickups,
        inProgressDeliveries,
        completedDeliveries,
      },
    });
  }

  // admin role falls back to platform analytics
  return exports.getPlatformAnalytics(req, res);
});

exports.getPlatformAnalytics = asyncHandler(async (_req, res) => {
  await expireStaleDonations();

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [
    totalUsers,
    totalRestaurants,
    verifiedNgos,
    pendingNgos,
    activeVolunteers,
    totalDonations,
    availableDonations,
    completedDonations,
    expiredDonations,
    cancelledDonations,
    activeDeliveries,
    openReports,
    mealsRescuedAgg,
    categoryBreakdown,
    statusBreakdown,
    dailyTrend,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'restaurant' }),
    NGO.countDocuments({ verificationStatus: 'verified' }),
    NGO.countDocuments({ verificationStatus: 'pending' }),
    User.countDocuments({ role: 'volunteer', isActive: true }),
    Donation.countDocuments(),
    Donation.countDocuments({ status: { $in: ['Available', 'Requested'] } }),
    Donation.countDocuments({ status: 'Completed' }),
    Donation.countDocuments({ status: 'Expired' }),
    Donation.countDocuments({ status: 'Cancelled' }),
    Delivery.countDocuments({ status: { $in: ['Pending Assignment', 'Assigned', 'Picked Up', 'In Transit'] } }),
    Report.countDocuments({ status: { $in: ['open', 'investigating'] } }),
    Donation.aggregate([
      { $match: { status: { $in: ['Delivered', 'Completed'] } } },
      { $group: { _id: null, meals: { $sum: '$estimatedMeals' } } },
    ]),
    Donation.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 }, meals: { $sum: '$estimatedMeals' } } },
      { $sort: { count: -1 } },
    ]),
    Donation.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Donation.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          donations: { $sum: 1 },
          meals: { $sum: '$estimatedMeals' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  res.json({
    success: true,
    stats: {
      totalUsers,
      totalRestaurants,
      verifiedNgos,
      pendingNgos,
      activeVolunteers,
      totalDonations,
      availableDonations,
      completedDonations,
      expiredDonations,
      cancelledDonations,
      activeDeliveries,
      openReports,
      estimatedMealsRescued: mealsRescuedAgg[0]?.meals || 0,
    },
    charts: {
      categoryBreakdown: categoryBreakdown.map((c) => ({ name: c._id, count: c.count, meals: c.meals })),
      statusBreakdown: statusBreakdown.map((s) => ({ name: s._id, value: s.count })),
      dailyTrend: dailyTrend.map((d) => ({ date: d._id, donations: d.donations, meals: d.meals })),
    },
  });
});

exports.getAllUsers = asyncHandler(async (req, res) => {
  const { role, search } = req.query;
  const filter = {};
  if (role && role !== 'all') filter.role = role;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { organizationName: regex }];
  }

  const users = await User.find(filter).select('-password').sort({ createdAt: -1 });

  res.json({
    success: true,
    count: users.length,
    users,
  });
});

exports.toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (user._id.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot deactivate your own admin account');
  }

  user.isActive = !user.isActive;
  await user.save();

  res.json({
    success: true,
    message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
    user,
  });
});

exports.getAllDonationsAdmin = asyncHandler(async (req, res) => {
  await expireStaleDonations();

  const { status } = req.query;
  const filter = {};
  if (status && status !== 'All') filter.status = status;

  const donations = await Donation.find(filter)
    .populate('donor', 'name organizationName email')
    .populate('assignedNgo', 'name organizationName email')
    .populate('assignedVolunteer', 'name phone')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: donations.length,
    donations,
  });
});

exports.getVolunteersList = asyncHandler(async (_req, res) => {
  const volunteers = await User.find({ role: 'volunteer', isActive: true }).select(
    'name email phone vehicleType availabilityStatus location'
  );
  res.json({
    success: true,
    volunteers,
  });
});
