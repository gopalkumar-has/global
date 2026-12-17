
const cron = require('node-cron');

const FreePackage = require('../models/FreePackage');
const FreePackageLedger = require('../models/FreePackageLedger');

const {
  calculateFreePackageBusiness,
  getRoiEligibilityMethod
} = require('../utils/freePackageBusiness');

const TOTAL_DAYS = 45;
const DAILY_POINTS = 0.30;
const REQUIRED_BUSINESS = 50;

const getISTDateString = (date = new Date()) => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
};

const addLedger = async (
  freePackage,
  event,
  points,
  description,
  dateKey = 'once'
) => {
  const eventKey = `${freePackage._id}:${event}:${dateKey}`;

  try {
    await FreePackageLedger.create({
      freePackageId: freePackage._id,
      userId: freePackage.userId,
      event,
      points,
      description,
      eventKey
    });
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }
  }
};

// ==========================================
// CHECK AND UNLOCK ROI ELIGIBILITY
// ==========================================

const checkRoiEligibility = async (pkg, now) => {
  if (pkg.roiEligible === true) {
    return pkg;
  }

  const business = await calculateFreePackageBusiness(
    pkg.userId,
    pkg.claimDate,
    now
  );

  const method = getRoiEligibilityMethod(business);

  const updateFields = {
    ...business
  };

  if (method) {
    updateFields.roiEligible = true;
    updateFields.roiEligibleAt = now;
    updateFields.roiEligibilityMethod = method;
  }

  const updated = await FreePackage.findOneAndUpdate(
    {
      _id: pkg._id,
      status: 'active',
      roiEligible: { $ne: true }
    },
    {
      $set: updateFields
    },
    { new: true }
  );

  if (updated && method) {
    await addLedger(
      updated,
      'roi_eligibility_verified',
      0,
      method === 'personal'
        ? 'ROI unlocked through personal self topup business of $50 or more.'
        : 'ROI unlocked through Strong Leg $50 and Other Leg $50 business.'
    );

    console.log(
      `[FREE PACKAGE] ROI unlocked: ${pkg.userId}, method=${method}`
    );
  }

  return updated || FreePackage.findById(pkg._id);
};

// ==========================================
// RELEASE ALL PREVIOUSLY LOCKED ROI
// ==========================================

const releaseLockedROI = async (pkg) => {
  if (!pkg || pkg.roiEligible !== true) return pkg;

  const lockedPoints = Number(pkg.lockedRewardPoints || 0);

  if (lockedPoints <= 0) return pkg;

  const updated = await FreePackage.findOneAndUpdate(
    {
      _id: pkg._id,
      status: 'active',
      roiEligible: true,
      lockedRewardPoints: lockedPoints
    },
    {
      $inc: {
        releasedRewardPoints: lockedPoints
      },
      $set: {
        lockedRewardPoints: 0
      }
    },
    { new: true }
  );

  if (!updated) {
    return FreePackage.findById(pkg._id);
  }

  await addLedger(
    updated,
    'reward_released',
    lockedPoints,
    'Previously locked ROI released after business eligibility was completed.',
    `unlock:${getISTDateString()}`
  );

  console.log(
    `[FREE PACKAGE] Locked ROI released: ${pkg.userId}, ${lockedPoints}`
  );

  return updated;
};

// ==========================================
// PROCESS ONE DAILY ROI
// ==========================================

const processDailyROI = async (pkg, today) => {
  const currentDays = Number(pkg.daysCompleted || 0);

  if (currentDays >= TOTAL_DAYS) return pkg;

  const dailyPoints = Number(
    pkg.dailyRewardPoints || DAILY_POINTS
  );

  const roiEligible = pkg.roiEligible === true;

  const update = {
    $inc: {
      daysCompleted: 1
    },
    $set: {
      lastProcessedDate: today
    }
  };

  if (roiEligible) {
    update.$inc.releasedRewardPoints = dailyPoints;
  } else {
    update.$inc.lockedRewardPoints = dailyPoints;
  }

  const updated = await FreePackage.findOneAndUpdate(
    {
      _id: pkg._id,
      status: 'active',
      daysCompleted: currentDays,
      lastProcessedDate: { $ne: today },
      expiryDate: { $gt: new Date() }
    },
    update,
    { new: true }
  );

  if (!updated) return null;

  const nextDay = currentDays + 1;

  if (roiEligible) {
    await addLedger(
      updated,
      'reward_released',
      dailyPoints,
      `Daily ROI released: day ${nextDay}/${TOTAL_DAYS}.`,
      today
    );

    console.log(
      `[FREE PACKAGE] Daily ROI released: ${pkg.userId}, ${dailyPoints}`
    );
  } else {
    await addLedger(
      updated,
      'reward_locked',
      dailyPoints,
      `Daily ROI locked: business condition not completed. Day ${nextDay}/${TOTAL_DAYS}.`,
      today
    );

    console.log(
      `[FREE PACKAGE] Daily ROI locked: ${pkg.userId}, ${dailyPoints}`
    );
  }

  if (nextDay >= TOTAL_DAYS) {
    const completed = await FreePackage.updateOne(
      {
        _id: updated._id,
        status: 'active',
        daysCompleted: { $gte: TOTAL_DAYS }
      },
      {
        $set: { status: 'completed' }
      }
    );

    if (completed.modifiedCount) {
      await addLedger(
        updated,
        'package_completed',
        0,
        'All 45 daily ROI processing days completed.'
      );
    }
  }

  return updated;
};

// ==========================================
// MAIN CRON PROCESS
// ==========================================

const processFreePackages = async () => {
  const now = new Date();
  const today = getISTDateString(now);

  console.log('[FREE PACKAGE] Processing started:', today);

  // ------------------------------------------
  // 1. PROCESS ACTIVE PACKAGES
  // ------------------------------------------

  const activePackages = await FreePackage.find({
    status: 'active',
    expiryDate: { $gt: now },
    daysCompleted: { $lt: TOTAL_DAYS },
    activationDate: { $lt: now },
    lastProcessedDate: { $ne: today }
  }).lean();

  for (const originalPkg of activePackages) {
    try {
      // Check personal/team business before daily ROI.
      let pkg = await checkRoiEligibility(originalPkg, now);

      if (!pkg || pkg.status !== 'active') continue;

      // Release old locked ROI only if business condition is met.
      if (pkg.roiEligible === true) {
        pkg = await releaseLockedROI(pkg);
      }

      if (!pkg || pkg.status !== 'active') continue;

      // Process today's ROI.
      await processDailyROI(pkg, today);

    } catch (error) {
      console.error(
        '[FREE PACKAGE] Processing error:',
        originalPkg.userId,
        error
      );
    }
  }

  // ------------------------------------------
  // 2. EXPIRE PACKAGES AFTER 45 DAYS
  // ------------------------------------------

  const expiredPackages = await FreePackage.find({
    status: 'active',
    expiryDate: { $lte: now }
  }).lean();

  for (const pkg of expiredPackages) {
    try {
      const finalStatus =
        Number(pkg.daysCompleted || 0) >= TOTAL_DAYS
          ? 'completed'
          : 'expired';

      const lockedPoints = Number(pkg.lockedRewardPoints || 0);

      const updated = await FreePackage.findOneAndUpdate(
        {
          _id: pkg._id,
          status: 'active',
          expiryDate: { $lte: now }
        },
        {
          $set: {
            status: finalStatus,
            lockedRewardPoints: 0
          }
        },
        { new: true }
      );

      if (!updated) continue;

      if (lockedPoints > 0) {
        await addLedger(
          updated,
          'reward_cancelled',
          lockedPoints,
          'Locked ROI cancelled because the 45-day package validity expired without completing ROI eligibility.'
        );
      }

      await addLedger(
        updated,
        finalStatus === 'completed'
          ? 'package_completed'
          : 'package_expired',
        0,
        finalStatus === 'completed'
          ? 'All 45 daily ROI processing days completed.'
          : '45-day package validity expired.'
      );

      console.log(
        `[FREE PACKAGE] Package ${finalStatus}: ${pkg.userId}`
      );

    } catch (error) {
      console.error(
        '[FREE PACKAGE] Expiry error:',
        pkg.userId,
        error
      );
    }
  }

  console.log('[FREE PACKAGE] Processing completed.');
};

// ==========================================
// SCHEDULE: DAILY 12:20 AM IST
// ==========================================

if (
  process.env.NODE_APP_INSTANCE === '0' ||
  process.env.NODE_APP_INSTANCE === undefined
) {
  cron.schedule(
    '20 0 * * *',
    processFreePackages,
    {
      scheduled: true,
      timezone: 'Asia/Kolkata'
    }
  );

  console.log(
    '[FREE PACKAGE] Cron scheduled daily at 12:20 AM IST.'
  );
}

module.exports = {
  processFreePackages
};
