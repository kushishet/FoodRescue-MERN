const express = require('express');
const {
  createDonation,
  getDonations,
  getMyDonations,
  getDonationById,
  updateDonation,
  deleteDonation,
  cancelDonation,
  completeDonation,
} = require('../controllers/donationController');
const { protect, optionalAuth, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/', optionalAuth, getDonations);
router.get('/my', protect, authorize('restaurant'), getMyDonations);
router.get('/:id', optionalAuth, getDonationById);
router.post('/', protect, authorize('restaurant'), upload.single('image'), createDonation);
router.put('/:id', protect, authorize('restaurant', 'admin'), upload.single('image'), updateDonation);
router.patch('/:id/cancel', protect, authorize('restaurant', 'admin'), cancelDonation);
router.patch('/:id/complete', protect, authorize('ngo', 'restaurant', 'admin'), completeDonation);
router.delete('/:id', protect, authorize('restaurant', 'admin'), deleteDonation);

module.exports = router;
