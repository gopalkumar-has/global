
const User = require('../models/User');
const PackageActivation = require('../models/PackageActivation');
const AutoCompoundV2 = require('../models/AutoCompoundV2');

const REQUIRED_BUSINESS = 50;
const MAX_LEVELS = 12;

const getPurchases = async (userIds, startDate, endDate) => {
  if (!userIds.length) return [];

  const query = {
    userId: { $in: userIds },
    startDate: {
      $gte: startDate,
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

const calculateFreePackageBusiness = async (
  userId,
  claimDate,
  endDate = new Date()
) => {
  const startDate = new Date(claimDate);

  const user = await User.findOne({ userId })
    .select('userId')
    .lean();

  if (!user) {
    throw new Error(`User not found: ${userId}`);
  }

  // SELF TOPUP BUSINESS
  const personalPurchases = await getPurchases(
    [userId],
    startDate,
    endDate
  );

  const personalBusiness = personalPurchases.reduce(
    (sum, pkg) => sum + (Number(pkg.packageAmount) || 0),
    0
  );

  // BUILD DOWNLINE TREE
  const visited = new Set([String(userId)]);
  let currentLevelIds = [String(userId)];

  const branchByMember = Object.create(null);
  const directBranches = [];

  for (let level = 1; level <= MAX_LEVELS; level++) {
    if (!currentLevelIds.length) break;

    const members = await User.find({
      sponsorId: { $in: currentLevelIds }
    })
      .select('userId sponsorId')
      .lean();

    const nextLevelIds = [];

    for (const member of members) {
      const memberId = String(member.userId || '').trim();
      const sponsorId = String(member.sponsorId || '').trim();

      if (!memberId || visited.has(memberId)) continue;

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

  const downlineIds = Object.keys(branchByMember);

  const teamPurchases = await getPurchases(
    downlineIds,
    startDate,
    endDate
  );

  // CALCULATE DIRECT BRANCH BUSINESS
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
    personalBusiness: Number(personalBusiness.toFixed(2)),
    strongLegBusiness: Number(strongLegBusiness.toFixed(2)),
    otherLegBusiness: Number(otherLegBusiness.toFixed(2))
  };
};

const getRoiEligibilityMethod = (business) => {
  if (business.personalBusiness >= REQUIRED_BUSINESS) {
    return 'personal';
  }

  if (
    business.strongLegBusiness >= REQUIRED_BUSINESS &&
    business.otherLegBusiness >= REQUIRED_BUSINESS
  ) {
    return 'team';
  }

  return null;
};

module.exports = {
  calculateFreePackageBusiness,
  getRoiEligibilityMethod
};
