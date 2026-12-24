require('dotenv').config();

const mongoose = require('mongoose');

const User = require('../models/User');
const FreePackage = require('../models/FreePackage');
const FreePackageLedger = require('../models/FreePackageLedger');
const GwTokenReward = require('../models/GwTokenReward');

const USER_ID = 'GW9749962';

const PACKAGE_AMOUNT = 10;
const DAILY_RATE = 0.03;
const DAILY_POINTS = 0.30;
const TOTAL_DAYS = 45;
const FREE_CLAIM_GW_TOKENS = 100;

const addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

async function grantFreePackage() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log('MongoDB connected.');

    // 1. Check user
    const user = await User.findOne({
      userId: USER_ID
    });

    if (!user) {
      throw new Error(`User not found: ${USER_ID}`);
    }

    // 2. Prevent duplicate free package
    let freePackage = await FreePackage.findOne({
      userId: USER_ID
    });

    if (freePackage) {
      console.log('Free Package already exists.');
      console.log(freePackage);
      return;
    }

    const now = new Date();
    const expiryDate = addDays(now, TOTAL_DAYS);

    // 3. Create Free Package
    freePackage = await FreePackage.create({
      userId: USER_ID,

      packageAmount: PACKAGE_AMOUNT,
      dailyRate: DAILY_RATE,
      totalDays: TOTAL_DAYS,
      daysCompleted: 0,

      status: 'active',

      claimDate: now,
      claimDeadline: expiryDate,
      activationDate: now,
      expiryDate,

      eligibilityVerified: true,
      eligibilityStatus: 'verified',
      eligibilityVerifiedAt: now,

      roiEligible: false,
      roiEligibleAt: null,
      roiEligibilityMethod: null,

      personalBusiness: 0,
      strongLegBusiness: 0,
      otherLegBusiness: 0,

      eligibilityMethod: null,

      dailyRewardPoints: DAILY_POINTS,
      releasedRewardPoints: 0,
      lockedRewardPoints: 0,

      lastProcessedDate: null
    });

    console.log('Free Package created.');

    // 4. Add activation ledger
    await FreePackageLedger.create({
      freePackageId: freePackage._id,
      userId: USER_ID,
      event: 'package_activated',
      points: 0,
      description:
        'Admin manually granted Free $10 package. Paid package history restriction bypassed with admin approval.',
      eventKey: `${freePackage._id}:package_activated`
    });

    // 5. Credit 100 GW Tokens only once
    const existingReward = await GwTokenReward.findOne({
      packageId: freePackage._id
    });

    if (!existingReward) {
      let rewardCreated = false;

      try {
        await GwTokenReward.create({
          packageId: freePackage._id,
          buyerId: USER_ID,
          receiverId: USER_ID,
          packageType: 'free',
          packageAmount: PACKAGE_AMOUNT,
          tokenAmount: FREE_CLAIM_GW_TOKENS
        });

        rewardCreated = true;

        const result = await User.updateOne(
          { userId: USER_ID },
          {
            $inc: {
              gwTokenBalance: FREE_CLAIM_GW_TOKENS
            }
          }
        );

        if (result.matchedCount !== 1) {
          throw new Error('GW Token credit failed.');
        }

        console.log('100 GW Tokens credited.');

      } catch (error) {
        if (rewardCreated) {
          await GwTokenReward.deleteOne({
            packageId: freePackage._id
          });
        }

        throw error;
      }
    } else {
      console.log('GW Token reward already exists. Skipping.');
    }

    console.log('================================');
    console.log('FREE PACKAGE GRANTED SUCCESSFULLY');
    console.log('User ID:', USER_ID);
    console.log('Package Amount: $10');
    console.log('Validity: 45 Days');
    console.log('Daily ROI: 0.30');
    console.log('GW Tokens: 100');
    console.log('================================');

  } catch (error) {
    console.error('GRANT FREE PACKAGE ERROR:', error);

  } finally {
    await mongoose.disconnect();
  }
}

grantFreePackage();