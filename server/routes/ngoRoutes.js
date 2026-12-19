const express = require('express');
const {
  submitOrUpdateNgoProfile,
  getMyNgoProfile,
  listNgos,
  verifyNgo,
  rejectNgo,
} = require('../controllers/ngoController');
const { protect, optionalAuth, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', optionalAuth, listNgos);
router.get('/profile', protect, authorize('ngo'), getMyNgoProfile);
router.post('/profile', protect, authorize('ngo'), submitOrUpdateNgoProfile);
router.patch('/:id/verify', protect, authorize('admin'), verifyNgo);
router.patch('/:id/reject', protect, authorize('admin'), rejectNgo);

module.exports = router;
