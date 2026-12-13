
// const cron = require('node-cron');

// const AutoCompoundV2 = require('../models/AutoCompoundV2');
// const AutoCompoundV2Ledger = require('../models/AutoCompoundV2Ledger');

// const roundMoney = (value) =>
//     Math.round((Number(value) + Number.EPSILON) * 100) / 100;

// const getISTDate = () => {
//     const parts = new Intl.DateTimeFormat('en-CA', {
//         timeZone: 'Asia/Kolkata',
//         year: 'numeric',
//         month: '2-digit',
//         day: '2-digit'
//     }).formatToParts(new Date());

//     const values = {};

//     parts.forEach(part => {
//         values[part.type] = part.value;
//     });

//     return `${values.year}-${values.month}-${values.day}`;
// };

// // Ledger entry create karo.
// // null ka matlab entry nayi insert hui.
// // Existing document ka matlab aaj ka day pehle process ho chuka.
// const createDailyLedger = async (ledgerData) => {
//     try {
//         const existing = await AutoCompoundV2Ledger.findOneAndUpdate(
//             {
//                 packageId: ledgerData.packageId,
//                 stage: ledgerData.stage,
//                 dayNumber: ledgerData.dayNumber
//             },
//             {
//                 $setOnInsert: ledgerData
//             },
//             {
//                 upsert: true,
//                 returnDocument: 'before'
//             }
//         );

//         return existing === null;
//     } catch (error) {
//         // Duplicate key means another execution already inserted this day.
//         if (error.code === 11000) {
//             return false;
//         }

//         throw error;
//     }
// };

// const processAutoCompoundV2 = async () => {
//     console.log('AutoCompound V2 simulation cron started');

//     try {
//         const today = getISTDate();

//         const packages = await AutoCompoundV2.find({
//             status: { $in: ['active', 'distribution'] }
//         }).lean();

//         console.log(`AutoCompound V2 eligible packages: ${packages.length}`);

//         for (const pkg of packages) {
//             try {
//                 // ==================================
//                 // STAGE 1: COMPOUNDING
//                 // ==================================
//                 if (pkg.status === 'active') {
//                     const nextDay = Number(pkg.daysCompleted || 0) + 1;
//                     const selectedDays = Number(pkg.selectedDays);

//                     if (nextDay > selectedDays) {
//                         continue;
//                     }

//                     const openingBalance = Number(pkg.currentBalance);
//                     const dailyRate = Number(pkg.demoDailyRate);

//                     if (
//                         !Number.isFinite(openingBalance) ||
//                         openingBalance <= 0 ||
//                         !Number.isFinite(dailyRate) ||
//                         dailyRate < 0
//                     ) {
//                         console.error('Invalid compound values:', pkg._id);
//                         continue;
//                     }

//                     const dailyGrowth = roundMoney(
//                         openingBalance * dailyRate
//                     );

//                     const closingBalance = roundMoney(
//                         openingBalance + dailyGrowth
//                     );

//                     const isNewLedger = await createDailyLedger({
//                         packageId: pkg._id,
//                         userId: pkg.userId,
//                         stage: 'compounding',
//                         dayNumber: nextDay,
//                         openingBalance,
//                         calculatedAmount: dailyGrowth,
//                         closingBalance,
//                         processingDate: today
//                     });

//                     if (!isNewLedger) {
//                         console.log(
//                             `Compounding already processed: ${pkg.userId}, Day ${nextDay}`
//                         );
//                         continue;
//                     }

//                     const updateFields = {
//                         currentBalance: closingBalance,
//                         daysCompleted: nextDay,
//                         lastProcessedDate: today
//                     };

//                     if (nextDay >= selectedDays) {
//                         const originalAmount = Number(pkg.packageAmount);

//                         const remaining = roundMoney(
//                             closingBalance - originalAmount
//                         );

//                         const distributionDays =
//                             Number(pkg.distributionDays) || 25;

//                         if (remaining < 0 || distributionDays <= 0) {
//                             console.error(
//                                 'Invalid distribution calculation:',
//                                 pkg._id
//                             );
//                             continue;
//                         }

//                         updateFields.originalAmountSeparated = originalAmount;
//                         updateFields.remainingAmount = remaining;
//                         updateFields.dailyInstallment = roundMoney(
//                             remaining / distributionDays
//                         );
//                         updateFields.status = 'distribution';
//                     }

//                     const result = await AutoCompoundV2.updateOne(
//                         {
//                             _id: pkg._id,
//                             status: 'active',
//                             daysCompleted: Number(pkg.daysCompleted || 0)
//                         },
//                         {
//                             $set: updateFields
//                         }
//                     );

//                     if (result.modifiedCount !== 1) {
//                         console.error(
//                             'Compounding package update failed:',
//                             pkg._id
//                         );
//                         continue;
//                     }

//                     console.log(
//                         `COMPOUND SUCCESS | User: ${pkg.userId} | Day: ${nextDay} | Growth: ${dailyGrowth} | Balance: ${closingBalance}`
//                     );

//                     continue;
//                 }

//                 // ==================================
//                 // STAGE 2: DISTRIBUTION
//                 // ==================================
//                 if (pkg.status === 'distribution') {
//                     const nextDay =
//                         Number(pkg.distributionDaysCompleted || 0) + 1;

//                     const distributionDays =
//                         Number(pkg.distributionDays) || 25;

//                     if (nextDay > distributionDays) {
//                         continue;
//                     }

//                     const remaining = Number(pkg.remainingAmount);
//                     const dailyInstallment = Number(pkg.dailyInstallment);

//                     if (
//                         !Number.isFinite(remaining) ||
//                         remaining < 0 ||
//                         !Number.isFinite(dailyInstallment) ||
//                         dailyInstallment < 0
//                     ) {
//                         console.error('Invalid distribution values:', pkg._id);
//                         continue;
//                     }

//                     const installment =
//                         nextDay === distributionDays
//                             ? roundMoney(
//                                 remaining -
//                                 (dailyInstallment * (distributionDays - 1))
//                             )
//                             : dailyInstallment;

//                     const openingBalance = roundMoney(
//                         remaining - (dailyInstallment * (nextDay - 1))
//                     );

//                     const closingBalance = roundMoney(
//                         openingBalance - installment
//                     );

//                     if (installment < 0 || closingBalance < -0.01) {
//                         console.error(
//                             'Invalid distribution installment:',
//                             pkg._id
//                         );
//                         continue;
//                     }

//                     const isNewLedger = await createDailyLedger({
//                         packageId: pkg._id,
//                         userId: pkg.userId,
//                         stage: 'distribution',
//                         dayNumber: nextDay,
//                         openingBalance,
//                         calculatedAmount: installment,
//                         closingBalance: Math.max(0, closingBalance),
//                         processingDate: today
//                     });

//                     if (!isNewLedger) {
//                         console.log(
//                             `Distribution already processed: ${pkg.userId}, Day ${nextDay}`
//                         );
//                         continue;
//                     }

//                     const updateFields = {
//                         distributionDaysCompleted: nextDay,
//                         lastProcessedDate: today
//                     };

//                     if (nextDay >= distributionDays) {
//                         updateFields.status = 'completed';
//                         updateFields.remainingAmount = 0;
//                     } else {
//                         updateFields.remainingAmount = closingBalance;
//                     }

//                     const result = await AutoCompoundV2.updateOne(
//                         {
//                             _id: pkg._id,
//                             status: 'distribution',
//                             distributionDaysCompleted:
//                                 Number(pkg.distributionDaysCompleted || 0)
//                         },
//                         {
//                             $set: updateFields
//                         }
//                     );

//                     if (result.modifiedCount !== 1) {
//                         console.error(
//                             'Distribution package update failed:',
//                             pkg._id
//                         );
//                         continue;
//                     }

//                     console.log(
//                         `DISTRIBUTION SUCCESS | User: ${pkg.userId} | Day: ${nextDay} | Amount: ${installment}`
//                     );
//                 }

//             } catch (packageError) {
//                 console.error(
//                     'AutoCompound V2 package error:',
//                     pkg._id,
//                     packageError
//                 );
//             }
//         }

//         console.log('AutoCompound V2 simulation cron finished');

//     } catch (error) {
//         console.error('AutoCompound V2 cron fatal error:', error);
//     }
// };

// // ==========================================
// // CRON SCHEDULE
// // ==========================================
// if (
//     process.env.NODE_APP_INSTANCE === '0' ||
//     process.env.NODE_APP_INSTANCE === undefined
// ) {
//     console.log('AutoCompound V2 cron registered: Daily at 11:23 AM IST');

// cron.schedule('30 0 * * *', processAutoCompoundV2, {
//             scheduled: true,
//         timezone: 'Asia/Kolkata'
//     });
// }

// module.exports = { processAutoCompoundV2 };




const cron = require('node-cron');

const User = require('../models/User');
const Transaction = require('../models/Transaction');
const AutoCompoundV2 = require('../models/AutoCompoundV2');
const AutoCompoundV2Ledger = require('../models/AutoCompoundV2Ledger');

const DEFAULT_DISTRIBUTION_DAYS = 25;

const roundMoney = (value) =>
    Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const getISTDate = () => {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date());

    const values = {};
    parts.forEach((part) => {
        values[part.type] = part.value;
    });

    return `${values.year}-${values.month}-${values.day}`;
};

// Get existing ledger or create a new one.
// Unique index required: packageId + stage + dayNumber.
const getOrCreateDailyLedger = async (ledgerData) => {
    return AutoCompoundV2Ledger.findOneAndUpdate(
        {
            packageId: ledgerData.packageId,
            stage: ledgerData.stage,
            dayNumber: ledgerData.dayNumber
        },
        { $setOnInsert: ledgerData },
        {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true
        }
    );
};

// Standalone-safe, duplicate-proof ROI credit.
// User balance and payout key are updated atomically.
const creditRoiOnce = async ({ userId, payoutKey, amount }) => {
    const result = await User.updateOne(
        {
            userId,
            autoCompoundV2PayoutKeys: { $ne: payoutKey }
        },
        {
            $inc: {
                roiIncome: amount,
                totalRoiIncome: amount
            },
            $addToSet: {
                autoCompoundV2PayoutKeys: payoutKey
            }
        }
    );

    if (result.modifiedCount === 1) {
        return { creditedNow: true };
    }

    const user = await User.findOne({ userId })
        .select('userId autoCompoundV2PayoutKeys')
        .lean();

    if (!user) {
        throw new Error(`Auto Compound V2 user not found: ${userId}`);
    }

    const alreadyCredited =
        Array.isArray(user.autoCompoundV2PayoutKeys) &&
        user.autoCompoundV2PayoutKeys.includes(payoutKey);

    if (!alreadyCredited) {
        throw new Error(`Could not safely credit ROI for ${payoutKey}`);
    }

    return { creditedNow: false, alreadyCredited: true };
};

// Create one transaction history entry per package distribution day.
const ensureRoiTransaction = async ({
    userId,
    packageId,
    dayNumber,
    amount
}) => {
    const description =
        `Auto Compound V2 ROI | Package ${packageId} | Distribution Day ${dayNumber}`;

    await Transaction.findOneAndUpdate(
        {
            userId,
            type: 'daily_roi',
            source: 'roi',
            description
        },
        {
            $setOnInsert: {
                userId,
                type: 'daily_roi',
                source: 'roi',
                amount,
                description,
                status: 'success',
                date: new Date()
            }
        },
        {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true
        }
    );
};

// ==========================================
// STAGE 1: COMPOUNDING
// ==========================================
const processCompoundingDay = async (pkg, today) => {
    const previousDays = Number(pkg.daysCompleted || 0);
    const nextDay = previousDays + 1;
    const selectedDays = Number(pkg.selectedDays);

    if (![25, 50, 100].includes(selectedDays) || nextDay > selectedDays) {
        return;
    }

    const openingBalance = Number(pkg.currentBalance);
    const dailyRate = Number(pkg.demoDailyRate);

    if (
        !Number.isFinite(openingBalance) ||
        openingBalance <= 0 ||
        !Number.isFinite(dailyRate) ||
        dailyRate < 0
    ) {
        throw new Error(`Invalid compounding values for package ${pkg._id}`);
    }

    const dailyGrowth = roundMoney(openingBalance * dailyRate);
    const closingBalance = roundMoney(openingBalance + dailyGrowth);

    const ledger = await getOrCreateDailyLedger({
        packageId: pkg._id,
        userId: pkg.userId,
        stage: 'compounding',
        dayNumber: nextDay,
        openingBalance,
        calculatedAmount: dailyGrowth,
        closingBalance,
        processingDate: today
    });

    // Reuse saved ledger values on retries.
    const updateFields = {
        currentBalance: Number(ledger.closingBalance),
        daysCompleted: nextDay,
        lastProcessedDate: today
    };

    // Compounding complete: separate principal and calculate profit.
    if (nextDay === selectedDays) {
        const principal = Number(pkg.packageAmount);
        const profit = roundMoney(
            Number(ledger.closingBalance) - principal
        );

        const distributionDays =
            Number(pkg.distributionDays) || DEFAULT_DISTRIBUTION_DAYS;

        if (
            !Number.isFinite(principal) ||
            principal <= 0 ||
            profit < 0 ||
            !Number.isInteger(distributionDays) ||
            distributionDays <= 0
        ) {
            throw new Error(
                `Invalid final distribution calculation for ${pkg._id}`
            );
        }

        updateFields.originalAmountSeparated = principal;
        updateFields.remainingAmount = profit;
        updateFields.dailyInstallment = roundMoney(
            profit / distributionDays
        );
        updateFields.distributionDays = distributionDays;
        updateFields.status = 'distribution';
    }

    const result = await AutoCompoundV2.updateOne(
        {
            _id: pkg._id,
            status: 'active',
            daysCompleted: previousDays
        },
        { $set: updateFields }
    );

    if (result.modifiedCount !== 1) {
        const latest = await AutoCompoundV2.findById(pkg._id)
            .select('daysCompleted status')
            .lean();

        if (
            !latest ||
            (
                Number(latest.daysCompleted || 0) < nextDay &&
                latest.status === 'active'
            )
        ) {
            throw new Error(
                `Could not advance compounding package ${pkg._id}`
            );
        }
    }

    console.log(
        `AUTO COMPOUND | user=${pkg.userId} | day=${nextDay}/${selectedDays} | growth=${dailyGrowth} | balance=${ledger.closingBalance}`
    );
};

// ==========================================
// STAGE 2: DISTRIBUTION
// ==========================================
const processDistributionDay = async (pkg, today) => {
    const previousDays = Number(pkg.distributionDaysCompleted || 0);
    const nextDay = previousDays + 1;

    const distributionDays =
        Number(pkg.distributionDays) || DEFAULT_DISTRIBUTION_DAYS;

    if (nextDay > distributionDays) {
        return;
    }

    const remaining = Number(pkg.remainingAmount);
    const dailyInstallment = Number(pkg.dailyInstallment);

    if (
        !Number.isFinite(remaining) ||
        remaining < 0 ||
        !Number.isFinite(dailyInstallment) ||
        dailyInstallment < 0
    ) {
        throw new Error(`Invalid distribution values for ${pkg._id}`);
    }

    // Last day pays exact remaining amount to avoid rounding difference.
    const installment = nextDay === distributionDays
        ? roundMoney(remaining)
        : roundMoney(Math.min(dailyInstallment, remaining));

    const closingBalance = roundMoney(
        Math.max(0, remaining - installment)
    );

    const ledger = await getOrCreateDailyLedger({
        packageId: pkg._id,
        userId: pkg.userId,
        stage: 'distribution',
        dayNumber: nextDay,
        openingBalance: remaining,
        calculatedAmount: installment,
        closingBalance,
        processingDate: today
    });

    // Saved ledger amount is authoritative on retries.
    const payoutAmount = roundMoney(Number(ledger.calculatedAmount));
    const payoutKey = `${pkg._id}:distribution:${nextDay}`;

    // Credit ONLY ROI income. Never credit principal or walletBalance.
    await creditRoiOnce({
        userId: pkg.userId,
        payoutKey,
        amount: payoutAmount
    });

    // Normal ROI-style transaction history.
    await ensureRoiTransaction({
        userId: pkg.userId,
        packageId: pkg._id,
        dayNumber: nextDay,
        amount: payoutAmount
    });

    const finalDay = nextDay >= distributionDays;

    const updateFields = {
        distributionDaysCompleted: nextDay,
        lastProcessedDate: today,
        remainingAmount: finalDay
            ? 0
            : Number(ledger.closingBalance)
    };

    if (finalDay) {
        updateFields.status = 'completed';
    }

    const result = await AutoCompoundV2.updateOne(
        {
            _id: pkg._id,
            status: 'distribution',
            distributionDaysCompleted: previousDays
        },
        { $set: updateFields }
    );

    if (result.modifiedCount !== 1) {
        const latest = await AutoCompoundV2.findById(pkg._id)
            .select('distributionDaysCompleted status')
            .lean();

        if (
            !latest ||
            Number(latest.distributionDaysCompleted || 0) < nextDay
        ) {
            throw new Error(
                `Could not advance distribution package ${pkg._id}`
            );
        }
    }

    console.log(
        `AUTO COMPOUND ROI PAID | user=${pkg.userId} | day=${nextDay}/${distributionDays} | amount=${payoutAmount} | status=${finalDay ? 'completed' : 'distribution'}`
    );
};

// ==========================================
// MAIN PROCESS
// ==========================================
const processAutoCompoundV2 = async () => {
    console.log('Auto Compound V2 cron started');

    try {
        const today = getISTDate();

        const packages = await AutoCompoundV2.find({
            status: { $in: ['active', 'distribution'] }
        }).lean();

        console.log(
            `Auto Compound V2 eligible packages: ${packages.length}`
        );

        for (const pkg of packages) {
            try {
                if (pkg.status === 'active') {
                    await processCompoundingDay(pkg, today);
                } else if (pkg.status === 'distribution') {
                    await processDistributionDay(pkg, today);
                }
            } catch (packageError) {
                console.error(
                    `Auto Compound V2 package failed | package=${pkg._id} | user=${pkg.userId}`,
                    packageError
                );
            }
        }

        console.log('Auto Compound V2 cron finished');
    } catch (error) {
        console.error('Auto Compound V2 cron fatal error:', error);
    }
};

// ==========================================
// CRON SCHEDULE: DAILY 12:30 AM IST
// ==========================================
if (
    process.env.NODE_APP_INSTANCE === '0' ||
    process.env.NODE_APP_INSTANCE === undefined
) {
    console.log(
        'Auto Compound V2 cron registered: Daily at 12:30 AM IST'
    );

    cron.schedule('30 0 * * *', processAutoCompoundV2, {
        scheduled: true,
        timezone: 'Asia/Kolkata'
    });
}

module.exports = { processAutoCompoundV2 };
