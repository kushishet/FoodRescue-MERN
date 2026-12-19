const express = require('express');
const { createReport, getReports, updateReportStatus } = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.post('/', createReport);
router.get('/', getReports);
router.patch('/:id', authorize('admin'), updateReportStatus);

module.exports = router;
