
const mongoose = require('mongoose');

const freePackageSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },

  packageAmount: { type: Number, default: 10 },
  dailyRate: { type: Number, default: 0.03 },
  totalDays: { type: Number, default: 45 },
  daysCompleted: { type: Number, default: 0 },

  // Claim hote hi package active
  status: {
    type: String,
    enum: ['pending', 'active', 'completed', 'expired'],
    default: 'active',
    index: true
  },

  claimDate: {
    type: Date,
    default: Date.now
  },

  claimDeadline: {
    type: Date,
    required: true
  },

  activationDate: {
    type: Date,
    default: Date.now
  },

  expiryDate: {
    type: Date,
    required: true
  },

  // Business verification package status se alag
  eligibilityVerified: {
    type: Boolean,
    default: false
  },

  eligibilityStatus: {
    type: String,
    enum: ['pending', 'verified', 'expired'],
    default: 'pending',
    index: true
  },

  eligibilityVerifiedAt: {
    type: Date,
    default: null
  },

  personalBusiness: {
    type: Number,
    default: 0
  },

  strongLegBusiness: {
    type: Number,
    default: 0
  },

  otherLegBusiness: {
    type: Number,
    default: 0
  },

  eligibilityMethod: {
    type: String,
    enum: ['personal', 'team', null],
    default: null
  },

  dailyRewardPoints: {
    type: Number,
    default: 0.30
  },

  releasedRewardPoints: {
    type: Number,
    default: 0
  },

  lockedRewardPoints: {
    type: Number,
    default: 0
  },

  lastProcessedDate: {
    type: String,
    default: null
  }

}, { timestamps: true });

module.exports = mongoose.model('FreePackage', freePackageSchema);
