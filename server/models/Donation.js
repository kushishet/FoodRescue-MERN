const mongoose = require('mongoose');
const crypto = require('crypto');

const DONATION_STATUSES = [
  'Available',
  'Requested',
  'Reserved',
  'Volunteer Assigned',
  'Picked Up',
  'In Transit',
  'Delivered',
  'Completed',
  'Cancelled',
  'Expired',
  'Rejected',
];

const VALID_TRANSITIONS = {
  Available: ['Requested', 'Cancelled', 'Expired', 'Rejected'],
  Requested: ['Available', 'Reserved', 'Cancelled', 'Expired', 'Rejected'],
  Reserved: ['Volunteer Assigned', 'Cancelled', 'Expired'],
  'Volunteer Assigned': ['Picked Up', 'Cancelled'],
  'Picked Up': ['In Transit'],
  'In Transit': ['Delivered'],
  Delivered: ['Completed'],
  Completed: [],
  Cancelled: [],
  Expired: [],
  Rejected: [],
};

const donationSchema = new mongoose.Schema(
  {
    donationCode: {
      type: String,
      unique: true,
      default: () => `FR-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    foodName: {
      type: String,
      required: [true, 'Food name is required'],
      trim: true,
      maxlength: [120, 'Food name cannot exceed 120 characters'],
    },
    category: {
      type: String,
      enum: [
        'Cooked Meals',
        'Bakery & Bread',
        'Fruits & Vegetables',
        'Dairy & Beverages',
        'Packaged Food',
        'Grains & Staples',
        'Other',
      ],
      required: [true, 'Category is required'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    quantityUnit: {
      type: String,
      enum: ['servings', 'kg', 'boxes', 'packets', 'liters'],
      default: 'servings',
    },
    estimatedMeals: {
      type: Number,
      min: 1,
      default: 1,
    },
    foodType: {
      type: String,
      enum: ['Veg', 'Non-Veg', 'Vegan', 'Mixed'],
      required: [true, 'Food type is required'],
    },
    preparationTime: {
      type: Date,
      required: [true, 'Preparation time is required'],
    },
    expiryTime: {
      type: Date,
      required: [true, 'Expiry time is required'],
    },
    pickupAddress: {
      type: String,
      required: [true, 'Pickup address is required'],
      trim: true,
    },
    location: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    allergens: {
      type: [String],
      default: [],
    },
    allergenNotes: {
      type: String,
      trim: true,
      default: '',
    },
    imageUrl: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: DONATION_STATUSES,
      default: 'Available',
    },
    assignedNgo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    assignedVolunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reservedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

donationSchema.index({ status: 1, expiryTime: 1 });
donationSchema.index({ donor: 1, createdAt: -1 });
donationSchema.index({ assignedNgo: 1, status: 1 });

donationSchema.pre('save', function (next) {
  if (!this.estimatedMeals || this.isModified('quantity') || this.isModified('quantityUnit')) {
    const multiplier = this.quantityUnit === 'kg' ? 3 : this.quantityUnit === 'boxes' ? 5 : 1;
    this.estimatedMeals = Math.max(1, Math.round(this.quantity * multiplier));
  }
  next();
});

donationSchema.statics.DONATION_STATUSES = DONATION_STATUSES;
donationSchema.statics.VALID_TRANSITIONS = VALID_TRANSITIONS;
donationSchema.statics.canTransition = (fromStatus, toStatus) => {
  return (VALID_TRANSITIONS[fromStatus] || []).includes(toStatus);
};

module.exports = mongoose.model('Donation', donationSchema);
