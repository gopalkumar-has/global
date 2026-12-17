
const mongoose = require('mongoose');

const freePackageLedgerSchema = new mongoose.Schema(
  {
    freePackageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FreePackage',
      required: true,
      index: true
    },

    userId: {
      type: String,
      required: true,
      index: true
    },

    event: {
      type: String,
      enum: [
        'package_activated',
        'eligibility_verified',
        'roi_eligibility_verified',
        'reward_locked',
        'reward_released',
        'claim_expired',
        'package_completed',
        'package_expired'
      ],
      required: true
    },

    points: {
      type: Number,
      default: 0
    },

    description: {
      type: String,
      default: ''
    },

    eventKey: {
      type: String,
      required: true,
      unique: true
    },

    eventDate: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

freePackageLedgerSchema.index({
  userId: 1,
  eventDate: -1
});

module.exports = mongoose.model(
  'FreePackageLedger',
  freePackageLedgerSchema
);
