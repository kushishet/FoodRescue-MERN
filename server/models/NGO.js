const mongoose = require('mongoose');

const ngoSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    organizationName: {
      type: String,
      required: [true, 'Organization name is required'],
      trim: true,
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      trim: true,
    },
    organizationType: {
      type: String,
      enum: ['NGO', 'Shelter', 'Community Kitchen', 'Orphanage', 'Old Age Home', 'Other'],
      default: 'NGO',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    capacityMealsPerDay: {
      type: Number,
      min: 1,
      default: 50,
    },
    address: {
      type: String,
      required: [true, 'Organization address is required'],
      trim: true,
    },
    location: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    contactPerson: {
      type: String,
      trim: true,
      default: '',
    },
    contactPhone: {
      type: String,
      trim: true,
      default: '',
    },
    documents: {
      type: [String],
      default: [],
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

ngoSchema.index({ verificationStatus: 1 });

module.exports = mongoose.model('NGO', ngoSchema);
