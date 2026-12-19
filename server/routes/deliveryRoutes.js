const express = require('express');
const {
  getAvailableDeliveries,
  getMyDeliveries,
  getDeliveries,
  acceptDelivery,
  assignVolunteer,
  updateDeliveryStatus,
} = require('../controllers/deliveryController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/available', protect, authorize('volunteer', 'admin'), getAvailableDeliveries);
router.get('/my', protect, authorize('volunteer'), getMyDeliveries);
router.get('/', protect, getDeliveries);
router.patch('/:id/accept', protect, authorize('volunteer'), acceptDelivery);
router.patch('/:id/assign', protect, authorize('admin', 'restaurant'), assignVolunteer);
router.patch('/:id/status', protect, authorize('volunteer', 'admin'), updateDeliveryStatus);

module.exports = router;
