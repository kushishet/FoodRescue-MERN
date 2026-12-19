const jwt = require('jsonwebtoken');
const User = require('../models/User');
const NGO = require('../models/NGO');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getJwtSecret } = require('../middleware/authMiddleware');
const { parseCoordinates } = require('../utils/geo');

const signToken = (user) => {
  return jwt.sign({ id: user._id, role: user.role }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const formatUserResponse = (user, ngoProfile = null) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  organizationName: user.organizationName,
  address: user.address,
  location: user.location,
  vehicleType: user.vehicleType,
  availabilityStatus: user.availabilityStatus,
  isActive: user.isActive,
  isVerified: user.isVerified,
  createdAt: user.createdAt,
  ngoProfile,
});

exports.register = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    role,
    phone,
    organizationName,
    address,
    lat,
    lng,
    vehicleType,
    registrationNumber,
    organizationType,
    capacityMealsPerDay,
  } = req.body;

  if (!name || !email || !password || !role) {
    throw new ApiError(400, 'Name, email, password, and role are required');
  }

  const allowedPublicRoles = ['restaurant', 'ngo', 'volunteer'];
  if (!allowedPublicRoles.includes(role)) {
    throw new ApiError(400, 'Role must be restaurant, ngo, or volunteer');
  }

  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const coords = parseCoordinates(lat, lng);

  const user = await User.create({
    name,
    email,
    password,
    role,
    phone: phone || '',
    organizationName: organizationName || '',
    address: address || '',
    location: coords,
    vehicleType: role === 'volunteer' ? vehicleType || 'Bike' : '',
    isVerified: role !== 'ngo',
  });

  let ngoProfile = null;
  if (role === 'ngo' && organizationName && registrationNumber && address) {
    ngoProfile = await NGO.create({
      user: user._id,
      organizationName,
      registrationNumber,
      organizationType: organizationType || 'NGO',
      capacityMealsPerDay: Number(capacityMealsPerDay) || 50,
      address,
      location: coords,
      contactPerson: name,
      contactPhone: phone || '',
      verificationStatus: 'pending',
    });
  }

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    token,
    user: formatUserResponse(user, ngoProfile),
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, 'Please provide email and password');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Please contact admin.');
  }

  let ngoProfile = null;
  if (user.role === 'ngo') {
    ngoProfile = await NGO.findOne({ user: user._id });
  }

  const token = signToken(user);

  res.json({
    success: true,
    message: 'Login successful',
    token,
    user: formatUserResponse(user, ngoProfile),
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  let ngoProfile = null;
  if (req.user.role === 'ngo') {
    ngoProfile = await NGO.findOne({ user: req.user._id });
  }

  res.json({
    success: true,
    user: formatUserResponse(req.user, ngoProfile),
  });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, organizationName, address, lat, lng, vehicleType, availabilityStatus } = req.body;
  const user = await User.findById(req.user._id);

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (organizationName !== undefined) user.organizationName = organizationName;
  if (address !== undefined) user.address = address;
  if (lat !== undefined && lng !== undefined) {
    user.location = parseCoordinates(lat, lng);
  }
  if (user.role === 'volunteer') {
    if (vehicleType !== undefined) user.vehicleType = vehicleType;
    if (availabilityStatus && ['available', 'busy', 'offline'].includes(availabilityStatus)) {
      user.availabilityStatus = availabilityStatus;
    }
  }

  await user.save();

  let ngoProfile = null;
  if (user.role === 'ngo') {
    ngoProfile = await NGO.findOne({ user: user._id });
  }

  res.json({
    success: true,
    message: 'Profile updated successfully',
    user: formatUserResponse(user, ngoProfile),
  });
});
