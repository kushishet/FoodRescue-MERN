const mongoose = require('mongoose');

const DELIVERY_STATUSES = ['Pending Assignment', 'Assigned', 'Picked Up', 'In Transit', 'Delivered'];

const VALID_DELIVERY_TRANSITIONS = {
  'Pending Assignment': ['Assigned'],
  Assigned: ['Picked Up'],
  'Picked Up': ['In Transit'],
  'In Transit': ['Delivered'],
  Delivered: [],
};

const deliverySchema = new mongoose.Schema(
  {
    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donation',
      required: true,
      unique: true,
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ngo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    volunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    pickupAddress: {
      type: String,
      required: true,
      trim: true,
    },
    pickupLocation: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    dropoffAddress: {
      type: String,
      required: true,
      trim: true,
    },
    dropoffLocation: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    status: {
      type: String,
      enum: DELIVERY_STATUSES,
      default: 'Pending Assignment',
    },
    assignedAt: { type: Date, default: null },
    pickedUpAt: { type: Date, default: null },
    inTransitAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    distanceKm: {
      type: Number,
      default: null,
    },
    estimatedMinutes: {
      type: Number,
      default: null,
    },
  },
  { timestamps: true }
);

deliverySchema.index({ volunteer: 1, status: 1 });
deliverySchema.index({ status: 1, createdAt: -1 });

deliverySchema.statics.DELIVERY_STATUSES = DELIVERY_STATUSES;
deliverySchema.statics.canTransition = (fromStatus, toStatus) => {
  return (VALID_DELIVERY_TRANSITIONS[fromStatus] || []).includes(toStatus);
};

module.exports = mongoose.model('Delivery', deliverySchema);
