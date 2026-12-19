const Report = require('../models/Report');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.createReport = asyncHandler(async (req, res) => {
  const { targetType, targetDonation, targetUser, subject, description, severity } = req.body;

  if (!targetType || !subject || !description) {
    throw new ApiError(400, 'Target type, subject, and description are required');
  }

  const report = await Report.create({
    reporter: req.user._id,
    targetType,
    targetDonation: targetDonation || null,
    targetUser: targetUser || null,
    subject,
    description,
    severity: severity || 'medium',
  });

  const populated = await Report.findById(report._id).populate('reporter', 'name email role');

  res.status(201).json({
    success: true,
    message: 'Report submitted successfully',
    report: populated,
  });
});

exports.getReports = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { reporter: req.user._id };

  const reports = await Report.find(filter)
    .populate('reporter', 'name email role organizationName')
    .populate('targetDonation', 'foodName donationCode status')
    .populate('targetUser', 'name email role')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: reports.length,
    reports,
  });
});

exports.updateReportStatus = asyncHandler(async (req, res) => {
  const { status, adminNotes } = req.body;
  const report = await Report.findById(req.params.id);

  if (!report) {
    throw new ApiError(404, 'Report not found');
  }

  if (status && !['open', 'investigating', 'resolved', 'dismissed'].includes(status)) {
    throw new ApiError(400, 'Invalid report status');
  }

  if (status) report.status = status;
  if (adminNotes !== undefined) report.adminNotes = adminNotes;
  if (status === 'resolved' || status === 'dismissed') {
    report.resolvedBy = req.user._id;
    report.resolvedAt = new Date();
  }

  await report.save();

  res.json({
    success: true,
    message: 'Report updated successfully',
    report,
  });
});
