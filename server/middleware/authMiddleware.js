const jwt = require('jsonwebtoken');
const User = require('../models/User');
const NGO = require('../models/NGO');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET must be configured before authentication can be used.');
  }
  return secret;
};

const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Not authorized. Please log in.');
  }

  const token = authHeader.split(' ')[1];
  const decoded = jwt.verify(token, getJwtSecret());
  const user = await User.findById(decoded.id).select('-password');

  if (!user) {
    throw new ApiError(401, 'User account no longer exists.');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact support.');
  }

  req.user = user;
  next();
});

const optionalAuth = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, getJwtSecret());
      const user = await User.findById(decoded.id).select('-password');
      if (user && user.isActive) {
        req.user = user;
      }
    } catch {
      // Ignore invalid optional token on public routes
    }
  }
  next();
});

const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Not authorized'));
  }
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, `Access denied for role '${req.user.role}'`));
  }
  next();
};

const requireVerifiedNgo = asyncHandler(async (req, _res, next) => {
  if (!req.user || req.user.role !== 'ngo') {
    throw new ApiError(403, 'Only NGO accounts can perform this action');
  }
  const ngoProfile = await NGO.findOne({ user: req.user._id });
  if (!ngoProfile) {
    throw new ApiError(403, 'Please complete and submit your NGO verification profile first.');
  }
  if (ngoProfile.verificationStatus !== 'verified') {
    throw new ApiError(
      403,
      `Your NGO account is currently '${ngoProfile.verificationStatus}'. Only verified NGOs can request donations.`
    );
  }
  req.ngoProfile = ngoProfile;
  next();
});

module.exports = { protect, optionalAuth, authorize, requireVerifiedNgo, getJwtSecret };
