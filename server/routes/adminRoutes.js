const express = require('express');
const {
  getPlatformAnalytics,
  getAllUsers,
  toggleUserStatus,
  getAllDonationsAdmin,
  getVolunteersList,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/volunteers', protect, authorize('admin', 'restaurant'), getVolunteersList);

router.use(protect, authorize('admin'));
router.get('/analytics', getPlatformAnalytics);
router.get('/users', getAllUsers);
router.patch('/users/:id/status', toggleUserStatus);
router.get('/donations', getAllDonationsAdmin);

module.exports = router;
