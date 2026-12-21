
const User = require('../models/User');
const PackageActivation = require('../models/PackageActivation');
const AutoCompoundV2 = require('../models/AutoCompoundV2');

const FreePackage = require('../models/FreePackage');
const FreePackageLedger = require('../models/FreePackageLedger');
const GwTokenReward = require('../models/GwTokenReward');

const PACKAGE_AMOUNT = 10;
const DAILY_RATE = 0.03;
const DAILY_POINTS = 0.30;
const TOTAL_DAYS = 45;
const REQUIRED_BUSINESS = 50;
const MAX_LEVELS = 12;
const FREE_CLAIM_GW_TOKENS = 100;

// ==========================================
// DATE HELPERS
// ==========================================

const addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

// ==========================================
// FREE PACKAGE LEDGER
// ==========================================

const addLedger = async (
  freePackage,
  event,
  description,
  points = 0
) => {
  const eventKey = `${freePackage._id}:${event}`;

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
// CREDIT 100 GW TOKENS ON FREE CLAIM
// ==========================================

const creditFreeClaimTokens = async (freePackage) => {
  let rewardCreated = false;

  try {
    await GwTokenReward.create({
      packageId: freePackage._id,
      buyerId: freePackage.userId,
      receiverId: freePackage.userId,
      packageType: 'free',
      packageAmount: PACKAGE_AMOUNT,
      tokenAmount: FREE_CLAIM_GW_TOKENS
    });

    rewardCreated = true;

    const result = await User.updateOne(
      { userId: freePackage.userId },
      {
        $inc: {
          gwTokenBalance: FREE_CLAIM_GW_TOKENS
        }
      }
    );

    if (result.matchedCount !== 1) {
      throw new Error(
        `Unable to credit GW Tokens to ${freePackage.userId}`
      );
    }

    return FREE_CLAIM_GW_TOKENS;

  } catch (error) {
    if (error.code === 11000) {
      return 0;
    }

    if (rewardCreated) {
      await GwTokenReward.deleteOne({
        packageId: freePackage._id
      });
    }

    throw error;
  }
};

// ==========================================
// CHECK PREVIOUS PAID PACKAGE HISTORY
// ==========================================

const hasPaidPackageHistory = async (userId) => {
  const [normal, compound] = await Promise.all([
    PackageActivation.exists({ userId }),
    AutoCompoundV2.exists({ userId })
  ]);

  return Boolean(normal || compound);
};

// ==========================================
// GET PURCHASES FROM CLAIM DATE TO CURRENT DATE
// ==========================================

const getPurchases = async (
  userIds,
  claimDate,
  endDate
) => {
  if (!userIds.length) return [];

  const query = {
    userId: { $in: userIds },
    startDate: {
      $gte: claimDate,
      $lte: endDate
    }
  };

  const [normal, compound] = await Promise.all([
    PackageActivation.find(query)
      .select('userId packageAmount startDate')
      .lean(),

    AutoCompoundV2.find(query)
      .select('userId packageAmount startDate')
      .lean()
  ]);

  return [...normal, ...compound];
};

// ==========================================
// CALCULATE PERSONAL + TEAM BUSINESS
// ==========================================

const calculateBusiness = async (
  userId,
  claimDate,
  endDate = new Date()
) => {
  const user = await User.findOne({ userId })
    .select('userId')
    .lean();

  if (!user) {
    throw new Error(`User not found: ${userId}`);
  }

  // ------------------------------------------
  // 1. PERSONAL SELF TOPUP BUSINESS
  // ------------------------------------------

  const personalPurchases = await getPurchases(
    [userId],
    claimDate,
    endDate
  );

  const personalBusiness = personalPurchases.reduce(
    (sum, pkg) =>
      sum + (Number(pkg.packageAmount) || 0),
    0
  );

  // ------------------------------------------
  // 2. BUILD DOWNLINE TREE
  // ------------------------------------------

  const visited = new Set([String(userId)]);
  let currentLevelIds = [String(userId)];

  const branchByMember = Object.create(null);
  const directBranches = [];

  for (
    let level = 1;
    level <= MAX_LEVELS;
    level += 1
  ) {
    if (!currentLevelIds.length) break;

    const members = await User.find({
      sponsorId: { $in: currentLevelIds }
    })
      .select('userId sponsorId')
      .lean();

    const nextLevelIds = [];

    for (const member of members) {
      const memberId = String(
        member.userId || ''
      ).trim();

      const sponsorId = String(
        member.sponsorId || ''
      ).trim();

      if (!memberId || visited.has(memberId)) {
        continue;
      }

      visited.add(memberId);

      const branchId = level === 1
        ? memberId
        : branchByMember[sponsorId];

      if (!branchId) continue;

      branchByMember[memberId] = branchId;

      if (level === 1) {
        directBranches.push(memberId);
      }

      nextLevelIds.push(memberId);
    }

    currentLevelIds = nextLevelIds;
  }

  // ------------------------------------------
  // 3. GET ALL TEAM PURCHASES
  // ------------------------------------------

  const downlineIds = Object.keys(branchByMember);

  const teamPurchases = await getPurchases(
    downlineIds,
    claimDate,
    endDate
  );

  // ------------------------------------------
  // 4. CALCULATE EACH DIRECT BRANCH
  // ------------------------------------------

  const branchTotals = Object.create(null);

  for (const branchId of directBranches) {
    branchTotals[branchId] = 0;
  }

  for (const pkg of teamPurchases) {
    const memberId = String(pkg.userId || '');
    const branchId = branchByMember[memberId];

    if (!branchId) continue;

    branchTotals[branchId] =
      (branchTotals[branchId] || 0) +
      (Number(pkg.packageAmount) || 0);
  }

  const branchAmounts = Object.values(branchTotals);

  const strongLegBusiness = branchAmounts.length
    ? Math.max(...branchAmounts)
    : 0;

  const totalTeamBusiness = branchAmounts.reduce(
    (sum, amount) => sum + amount,
    0
  );

  const otherLegBusiness = Math.max(
    0,
    totalTeamBusiness - strongLegBusiness
  );

  return {
    personalBusiness: Number(
      personalBusiness.toFixed(2)
    ),

    strongLegBusiness: Number(
      strongLegBusiness.toFixed(2)
    ),

    otherLegBusiness: Number(
      otherLegBusiness.toFixed(2)
    )
  };
};

// ==========================================
// CHECK ROI BUSINESS CONDITION
// ==========================================

const verifyRoiEligibility = (business) => {
  // CONDITION 1:
  // SELF TOPUP $50 OR MORE

  if (
    business.personalBusiness >= REQUIRED_BUSINESS
  ) {
    return 'personal';
  }

  // CONDITION 2:
  // STRONG LEG $50 AND OTHER LEG $50

  if (
    business.strongLegBusiness >= REQUIRED_BUSINESS &&
    business.otherLegBusiness >= REQUIRED_BUSINESS
  ) {
    return 'team';
  }

  return null;
};

// ==========================================
// REFRESH ROI ELIGIBILITY
// DIRECT / LEVEL INCOME IS NOT CHANGED HERE
// ==========================================

const refreshRoiEligibility = async (freePackage) => {
  if (!freePackage) return null;

  // Once ROI is unlocked, it must never lock again.
  if (freePackage.roiEligible === true) {
    return freePackage;
  }

  // Only active packages inside their validity
  // can achieve ROI eligibility.
  const now = new Date();

  if (
    freePackage.status !== 'active' ||
    !freePackage.expiryDate ||
    new Date(freePackage.expiryDate) <= now
  ) {
    return freePackage;
  }

  const business = await calculateBusiness(
    freePackage.userId,
    freePackage.claimDate,
    now
  );

  const method = verifyRoiEligibility(business);

  const updateFields = {
    ...business
  };

  if (method) {
    updateFields.roiEligible = true;
    updateFields.roiEligibleAt = now;
    updateFields.roiEligibilityMethod = method;
  }

  // ==========================================
  // RELEASE ALL LOCKED POINTS WHEN ROI UNLOCKS
  // ==========================================

  const lockedPointsToRelease = method
    ? Number(freePackage.lockedRewardPoints || 0)
    : 0;

  const updateOperation = {
    $set: {
      ...updateFields
    }
  };

  if (method) {
    updateOperation.$set.lockedRewardPoints = 0;

    updateOperation.$inc = {
      releasedRewardPoints: lockedPointsToRelease
    };
  }

  const updated = await FreePackage.findOneAndUpdate(
    {
      _id: freePackage._id,
      status: 'active',
      roiEligible: { $ne: true },
      expiryDate: { $gt: now }
    },
    updateOperation,
    { new: true }
  );

  if (!updated) {
    return FreePackage.findById(freePackage._id);
  }

  if (method) {
    await addLedger(
      updated,
      'roi_eligibility_verified',
      method === 'personal'
        ? 'ROI unlocked through personal self topup business of $50 or more.'
        : 'ROI unlocked through Strong Leg $50 and Other Leg $50 business.'
    );

    if (lockedPointsToRelease > 0) {
  await addLedger(
    updated,
    'reward_released',
    'Previously locked ROI points released after business eligibility was completed.',
    lockedPointsToRelease
  );
}

    console.log(
      `[FREE PACKAGE] ROI unlocked for ${updated.userId} by ${method}`
    );
  }

  
  return updated;
};

// ==========================================
// GET FREE OFFER STATUS
// GET /api/free-offer
// ==========================================

exports.getOfferStatus = async (req, res) => {
  try {
    const userId = String(
      req.user?.userId || ''
    ).trim();

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const user = await User.findOne({ userId })
      .select('userId isBlocked')
      .lean();

    if (!user || user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'User is unavailable'
      });
    }

    let freePackage = await FreePackage.findOne({
      userId
    });

    if (freePackage) {
      freePackage = await refreshRoiEligibility(
        freePackage
      );

      return res.json({
        success: true,
        eligible: false,
        claimed: true,
        activated: freePackage?.status === 'active',
        data: freePackage
      });
    }

    if (await hasPaidPackageHistory(userId)) {
      return res.json({
        success: true,
        eligible: false,
        claimed: false,
        message:
          'This offer is only for users with no previous paid package.'
      });
    }

    return res.json({
      success: true,
      eligible: true,
      claimed: false,
      data: {
        packageAmount: PACKAGE_AMOUNT,
        gwTokensOnClaim: FREE_CLAIM_GW_TOKENS,
        dailyRate: DAILY_RATE,
        dailyPoints: DAILY_POINTS,
        totalDays: TOTAL_DAYS,
        requiredPersonalBusiness: REQUIRED_BUSINESS,
        requiredStrongLeg: REQUIRED_BUSINESS,
        requiredOtherLeg: REQUIRED_BUSINESS
      }
    });

  } catch (error) {
    console.error(
      'Free offer status error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch free offer status.'
    });
  }
};

// ==========================================
// CLAIM FREE PACKAGE
// POST /api/free-offer/activate
// ==========================================

exports.activateFreePackage = async (req, res) => {
  try {
    const userId = String(
      req.user?.userId || ''
    ).trim();

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const user = await User.findOne({ userId })
      .select('userId isBlocked')
      .lean();

    if (!user || user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'User is unavailable'
      });
    }

    const existing = await FreePackage.findOne({
      userId
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Free offer has already been claimed.'
      });
    }

    // ONLY USERS WITHOUT PREVIOUS PAID HISTORY
    if (await hasPaidPackageHistory(userId)) {
      return res.status(403).json({
        success: false,
        message: 'You already have paid package history.'
      });
    }

    const now = new Date();
    const expiryDate = addDays(now, TOTAL_DAYS);

    // ==========================================
    // CREATE ACTIVE FREE PACKAGE
    // ==========================================

    const freePackage = await FreePackage.create({
      userId,

      packageAmount: PACKAGE_AMOUNT,
      dailyRate: DAILY_RATE,
      totalDays: TOTAL_DAYS,
      daysCompleted: 0,

      status: 'active',

      claimDate: now,

      // Keep required legacy field aligned
      // with the actual 45-day package validity.
      claimDeadline: expiryDate,

      activationDate: now,
      expiryDate,

      // Direct and Level Income eligibility
      // becomes active immediately after claim.
      eligibilityVerified: true,
      eligibilityStatus: 'verified',
      eligibilityVerifiedAt: now,

      // ROI stays locked until business condition.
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
      daysCompleted: 0,
      lastProcessedDate: null
    });

    await addLedger(
      freePackage,
      'package_activated',
      'Free $10 package activated. Direct and Level Income eligibility is active. ROI remains locked until business requirements are completed.'
    );

    // CREDIT 100 GW TOKENS ONCE
    await creditFreeClaimTokens(freePackage);

    return res.status(201).json({
      success: true,
      message:
        `Free $10 package activated. ${FREE_CLAIM_GW_TOKENS} GW Tokens credited. Direct and Level Income are active. ROI is locked until business eligibility is completed.`,
      data: freePackage
    });

  } catch (error) {
    console.error(
      'Free offer claim error:',
      error
    );

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Free offer has already been claimed.'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to claim free offer.'
    });
  }
};

// ==========================================
// GET FREE PACKAGE LEDGER
// GET /api/free-offer/ledger
// ==========================================

exports.getOfferLedger = async (req, res) => {
  try {
    const userId = String(
      req.user?.userId || ''
    ).trim();

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    let freePackage = await FreePackage.findOne({
      userId
    });

    if (!freePackage) {
      return res.json({
        success: true,
        data: []
      });
    }

    freePackage = await refreshRoiEligibility(
      freePackage
    );

    const ledger = await FreePackageLedger.find({
      freePackageId: freePackage._id,
      userId
    })
      .sort({ eventDate: -1 })
      .lean();

    return res.json({
      success: true,
      package: freePackage,
      data: ledger
    });

  } catch (error) {
    console.error(
      'Free package ledger error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch free package history.'
    });
  }
};

// ==========================================
// ADMIN FREE PACKAGE REPORT
// GET /api/free-offer/admin
// ==========================================

exports.getAdminOffers = async (req, res) => {
  try {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }

    const page = Math.max(
      1,
      Number(req.query.page) || 1
    );

    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 25)
    );

    const [data, total] = await Promise.all([
      FreePackage.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      FreePackage.countDocuments()
    ]);

    return res.json({
      success: true,
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      data
    });

  } catch (error) {
    console.error(
      'Admin free package report error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch free package report.'
    });
  }
};
