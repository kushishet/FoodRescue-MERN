const express = require('express');
const {
  createRequest,
  getDonorRequests,
  getNgoRequests,
  acceptRequest,
  rejectRequest,
  cancelRequest,
} = require('../controllers/requestController');
const { protect, authorize, requireVerifiedNgo } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', protect, authorize('ngo'), requireVerifiedNgo, createRequest);
router.get('/donor', protect, authorize('restaurant'), getDonorRequests);
router.get('/ngo', protect, authorize('ngo'), getNgoRequests);
router.patch('/:id/accept', protect, authorize('restaurant', 'admin'), acceptRequest);
router.patch('/:id/reject', protect, authorize('restaurant', 'admin'), rejectRequest);
router.patch('/:id/cancel', protect, authorize('ngo'), cancelRequest);

module.exports = router;
