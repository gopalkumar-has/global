
// const mongoose = require('mongoose');
// require('dotenv').config();

// const AutoCompoundV2 = require('./models/AutoCompoundV2');
// const AutoCompoundV2Ledger = require('./models/AutoCompoundV2Ledger');
// const User = require('./models/User');
// const Transaction = require('./models/Transaction');

// const USER_ID = 'GW9842073';
// const PACKAGE_ID = '6afd8c618c151d1312595c15';

// const roundMoney = (value) =>
//     Math.round((Number(value) + Number.EPSILON) * 100) / 100;


// // ========================================
// // LEDGER HELPER
// // ========================================
// async function getOrCreateLedger(data) {
//     return AutoCompoundV2Ledger.findOneAndUpdate(
//         {
//             packageId: data.packageId,
//             stage: data.stage,
//             dayNumber: data.dayNumber
//         },
//         {
//             $setOnInsert: data
//         },
//         {
//             upsert: true,
//             new: true,
//             setDefaultsOnInsert: true
//         }
//     );
// }


// // ========================================
// // CREDIT ROI ONLY ONCE
// // ========================================
// async function creditRoiOnce(userId, payoutKey, amount) {
//     const result = await User.updateOne(
//         {
//             userId,
//             autoCompoundV2PayoutKeys: { $ne: payoutKey }
//         },
//         {
//             $inc: {
//                 roiIncome: amount,
//                 totalRoiIncome: amount
//             },
//             $addToSet: {
//                 autoCompoundV2PayoutKeys: payoutKey
//             }
//         }
//     );

//     if (result.modifiedCount === 1) {
//         return true;
//     }

//     const user = await User.findOne({ userId })
//         .select('userId autoCompoundV2PayoutKeys')
//         .lean();

//     if (!user) {
//         throw new Error('User not found: ' + userId);
//     }

//     if (user.autoCompoundV2PayoutKeys?.includes(payoutKey)) {
//         return false;
//     }

//     throw new Error('ROI credit failed: ' + payoutKey);
// }


// // ========================================
// // TRANSACTION HISTORY
// // ========================================
// async function ensureTransaction(pkg, day, amount) {
//     const description =
//         `Auto Compound V2 ROI | Package ${pkg._id} | Distribution Day ${day}`;

//     await Transaction.findOneAndUpdate(
//         {
//             userId: pkg.userId,
//             type: 'daily_roi',
//             source: 'roi',
//             description
//         },
//         {
//             $setOnInsert: {
//                 userId: pkg.userId,
//                 type: 'daily_roi',
//                 source: 'roi',
//                 amount,
//                 description,
//                 status: 'success',
//                 date: new Date()
//             }
//         },
//         {
//             upsert: true,
//             new: true,
//             setDefaultsOnInsert: true
//         }
//     );
// }


// // ========================================
// // COMPOUNDING: COMPLETE REMAINING DAYS
// // ========================================
// async function completeCompounding() {
//     while (true) {
//         const pkg = await AutoCompoundV2.findById(PACKAGE_ID);

//         if (!pkg) throw new Error('Package not found');

//         if (pkg.userId !== USER_ID) {
//             throw new Error('Package owner mismatch');
//         }

//         if (pkg.status !== 'active') {
//             console.log('Compounding stage:', pkg.status);
//             return;
//         }

//         const oldDay = Number(pkg.daysCompleted || 0);
//         const nextDay = oldDay + 1;
//         const totalDays = Number(pkg.selectedDays);

//         if (nextDay > totalDays) return;

//         const opening = Number(pkg.currentBalance);
//         const rate = Number(pkg.demoDailyRate);

//         if (
//             !Number.isFinite(opening) ||
//             opening <= 0 ||
//             !Number.isFinite(rate) ||
//             rate < 0
//         ) {
//             throw new Error('Invalid compounding values');
//         }

//         const growth = roundMoney(opening * rate);
//         const closing = roundMoney(opening + growth);

//         const ledger = await getOrCreateLedger({
//             packageId: pkg._id,
//             userId: pkg.userId,
//             stage: 'compounding',
//             dayNumber: nextDay,
//             openingBalance: opening,
//             calculatedAmount: growth,
//             closingBalance: closing,
//             processingDate: new Date().toISOString().slice(0, 10)
//         });

//         const update = {
//             currentBalance: Number(ledger.closingBalance),
//             daysCompleted: nextDay,
//             lastProcessedDate: new Date().toISOString().slice(0, 10)
//         };

//         if (nextDay === totalDays) {
//             const principal = Number(pkg.packageAmount);

//             const profit = roundMoney(
//                 Number(ledger.closingBalance) - principal
//             );

//             const distributionDays =
//                 Number(pkg.distributionDays) || 25;

//             if (profit < 0 || distributionDays !== 25) {
//                 throw new Error(
//                     'Invalid profit or distribution duration'
//                 );
//             }

//             update.originalAmountSeparated = principal;
//             update.remainingAmount = profit;
//             update.dailyInstallment = roundMoney(profit / 25);
//             update.status = 'distribution';
//         }

//         const result = await AutoCompoundV2.updateOne(
//             {
//                 _id: pkg._id,
//                 status: 'active',
//                 daysCompleted: oldDay
//             },
//             { $set: update }
//         );

//         if (result.modifiedCount !== 1) {
//             const latest = await AutoCompoundV2.findById(PACKAGE_ID);

//             if (
//                 !latest ||
//                 Number(latest.daysCompleted || 0) < nextDay
//             ) {
//                 throw new Error('Compounding update conflict');
//             }
//         }

//         console.log(
//             `COMPOUND DAY ${nextDay}/${totalDays} | Growth: ${growth} | Balance: ${ledger.closingBalance}`
//         );
//     }
// }


// // ========================================
// // DISTRIBUTION: ACTUAL ROI CREDIT
// // ========================================
// async function completeDistribution() {
//     while (true) {
//         const pkg = await AutoCompoundV2.findById(PACKAGE_ID);

//         if (!pkg) throw new Error('Package not found');

//         if (pkg.userId !== USER_ID) {
//             throw new Error('Package owner mismatch');
//         }

//         if (pkg.status === 'completed') {
//             console.log('Package already completed.');
//             return;
//         }

//         if (pkg.status !== 'distribution') {
//             throw new Error('Package is not in distribution stage');
//         }

//         const oldDay = Number(pkg.distributionDaysCompleted || 0);
//         const nextDay = oldDay + 1;
//         const totalDays = Number(pkg.distributionDays);

//         if (nextDay > 25 || totalDays !== 25) {
//             throw new Error('Invalid distribution day');
//         }

//         const remaining = Number(pkg.remainingAmount);
//         const daily = Number(pkg.dailyInstallment);

//         if (
//             !Number.isFinite(remaining) ||
//             remaining < 0 ||
//             !Number.isFinite(daily) ||
//             daily < 0
//         ) {
//             throw new Error('Invalid distribution amounts');
//         }

//         // Final day pays only the actual remaining balance.
//         const installment = nextDay === 25
//             ? roundMoney(remaining)
//             : roundMoney(Math.min(daily, remaining));

//         const closing = roundMoney(
//             Math.max(0, remaining - installment)
//         );

//         const ledger = await getOrCreateLedger({
//             packageId: pkg._id,
//             userId: pkg.userId,
//             stage: 'distribution',
//             dayNumber: nextDay,
//             openingBalance: remaining,
//             calculatedAmount: installment,
//             closingBalance: closing,
//             processingDate: new Date().toISOString().slice(0, 10)
//         });

//         const payoutKey =
//             `${pkg._id}:distribution:${nextDay}`;

//         // Actual ROI credit, exactly once per day.
//         const credited = await creditRoiOnce(
//             pkg.userId,
//             payoutKey,
//             Number(ledger.calculatedAmount)
//         );

//         // Ensure transaction history exists even on retry.
//         await ensureTransaction(
//             pkg,
//             nextDay,
//             Number(ledger.calculatedAmount)
//         );

//         const finalDay = nextDay === 25;

//         const update = {
//             distributionDaysCompleted: nextDay,
//             remainingAmount: finalDay
//                 ? 0
//                 : Number(ledger.closingBalance),
//             lastProcessedDate: new Date().toISOString().slice(0, 10)
//         };

//         if (finalDay) {
//             update.status = 'completed';
//         }

//         const result = await AutoCompoundV2.updateOne(
//             {
//                 _id: pkg._id,
//                 status: 'distribution',
//                 distributionDaysCompleted: oldDay
//             },
//             { $set: update }
//         );

//         if (result.modifiedCount !== 1) {
//             const latest = await AutoCompoundV2.findById(PACKAGE_ID);

//             if (
//                 !latest ||
//                 Number(latest.distributionDaysCompleted || 0) < nextDay
//             ) {
//                 throw new Error('Distribution update conflict');
//             }
//         }

//         console.log(
//             `DISTRIBUTION DAY ${nextDay}/25 | ROI: ${ledger.calculatedAmount} | Credited now: ${credited}`
//         );
//     }
// }


// // ========================================
// // DAY 26: VERIFY NO EXTRA CREDIT
// // ========================================
// async function verifyDay26() {
//     const before = await User.findOne({ userId: USER_ID })
//         .select('roiIncome totalRoiIncome autoCompoundV2PayoutKeys')
//         .lean();

//     const pkg = await AutoCompoundV2.findById(PACKAGE_ID).lean();

//     if (!before || !pkg) {
//         throw new Error('User or package missing during verification');
//     }

//     if (
//         pkg.status !== 'completed' ||
//         Number(pkg.distributionDaysCompleted) !== 25
//     ) {
//         throw new Error(
//             'Package did not complete 25 distribution days'
//         );
//     }

//     // Simulate cron's next-day decision.
//     const nextDay = Number(pkg.distributionDaysCompleted) + 1;

//     if (pkg.status === 'completed' || nextDay > 25) {
//         console.log('DAY 26: No payout should execute.');
//     }

//     const day26Ledger = await AutoCompoundV2Ledger.findOne({
//         packageId: pkg._id,
//         stage: 'distribution',
//         dayNumber: 26
//     }).lean();

//     const day26Key = `${pkg._id}:distribution:26`;

//     const after = await User.findOne({ userId: USER_ID })
//         .select('roiIncome totalRoiIncome autoCompoundV2PayoutKeys')
//         .lean();

//     const transactionCount = await Transaction.countDocuments({
//         userId: USER_ID,
//         type: 'daily_roi',
//         source: 'roi',
//         description: {
//             $regex: `Auto Compound V2 ROI \\| Package ${pkg._id}`
//         }
//     });

//     console.log('\n========== FINAL VERIFICATION ==========');
//     console.log('Package status:', pkg.status);
//     console.log('Compounding days:', pkg.daysCompleted, '/25');
//     console.log('Distribution days:', pkg.distributionDaysCompleted, '/25');
//     console.log('Original principal separated:', pkg.originalAmountSeparated);
//     console.log('Remaining ROI:', pkg.remainingAmount);
//     console.log('Day 26 ledger exists:', Boolean(day26Ledger));

//     console.log(
//         'Day 26 payout key exists:',
//         after.autoCompoundV2PayoutKeys?.includes(day26Key) || false
//     );

//     console.log('ROI transactions:', transactionCount);
//     console.log('ROI income before 26 check:', before.roiIncome);
//     console.log('ROI income after 26 check:', after.roiIncome);
//     console.log('Total ROI before 26 check:', before.totalRoiIncome);
//     console.log('Total ROI after 26 check:', after.totalRoiIncome);

//     if (
//         !day26Ledger &&
//         !after.autoCompoundV2PayoutKeys?.includes(day26Key) &&
//         Number(before.roiIncome) === Number(after.roiIncome) &&
//         Number(before.totalRoiIncome) === Number(after.totalRoiIncome) &&
//         transactionCount === 25
//     ) {
//         console.log('\nSUCCESS: Day 26 did not credit extra ROI.');
//     } else {
//         console.log('\nWARNING: Verification needs investigation.');
//     }
// }


// // ========================================
// // MAIN
// // ========================================
// async function main() {
//     try {
//         if (process.env.RUN_ORIGINAL_PACKAGE_TEST !== 'YES') {
//             throw new Error(
//                 'Safety lock: set RUN_ORIGINAL_PACKAGE_TEST=YES to proceed.'
//             );
//         }

//         await mongoose.connect(process.env.MONGO_URI);
//         console.log('MongoDB connected');

//         // Confirm exact package and owner.
//         const pkg = await AutoCompoundV2.findById(PACKAGE_ID).lean();

//         if (!pkg || pkg.userId !== USER_ID) {
//             throw new Error('Package ID / user ID mismatch');
//         }

//         // This script is intended for the exact state previously checked.
//         if (
//             pkg.status !== 'active' ||
//             Number(pkg.daysCompleted) !== 1 ||
//             Number(pkg.distributionDaysCompleted || 0) !== 0
//         ) {
//             throw new Error(
//                 'Starting state changed. Expected active package at compounding Day 1.'
//             );
//         }

//         const user = await User.findOne({ userId: USER_ID }).lean();

//         if (!user) {
//             throw new Error('User not found');
//         }

//         // FIX: Check the loaded Mongoose schema, not the old user's document.
//         if (!User.schema.path('autoCompoundV2PayoutKeys')) {
//             throw new Error(
//                 'autoCompoundV2PayoutKeys missing from loaded User model schema. ' +
//                 'Check ./models/User.js and the User model import.'
//             );
//         }

//         // Initialize the array only if it is absent on this target user.
//         // This does not credit ROI or change any balance.
//         await User.updateOne(
//             {
//                 userId: USER_ID,
//                 autoCompoundV2PayoutKeys: { $exists: false }
//             },
//             {
//                 $set: {
//                     autoCompoundV2PayoutKeys: []
//                 }
//             }
//         );

//         console.log('Payout key schema verified.');
//         console.log('Target user:', USER_ID);
//         console.log('Target package:', PACKAGE_ID);
//         console.log('Starting balance:', pkg.currentBalance);
//         console.log('Starting compounding day:', pkg.daysCompleted);

//         await completeCompounding();

//         console.log(
//             '\nCompounding finished. Starting ROI distribution...\n'
//         );

//         await completeDistribution();

//         console.log('\nChecking Day 26...\n');

//         await verifyDay26();

//     } catch (error) {
//         console.error('\nSCRIPT ERROR:', error);
//     } finally {
//         await mongoose.disconnect();
//         console.log('\nMongoDB disconnected');
//     }
// }

// main();



const mongoose = require('mongoose');
require('dotenv').config();

const AutoCompoundV2 = require('./models/AutoCompoundV2');
const AutoCompoundV2Ledger = require('./models/AutoCompoundV2Ledger');

// Apne test package ki details
const USER_ID = 'GW6558701';
const PACKAGE_ID = '6afc5bf2ef965544925eda3b';

const roundMoney = (value) =>
    Math.round((Number(value) + Number.EPSILON) * 100) / 100;

// ========================================
// LEDGER HELPER
// ========================================
async function getOrCreateLedger(data) {
    return AutoCompoundV2Ledger.findOneAndUpdate(
        {
            packageId: data.packageId,
            stage: data.stage,
            dayNumber: data.dayNumber
        },
        {
            $setOnInsert: data
        },
        {
            upsert: true,
            returnDocument: 'after',
            setDefaultsOnInsert: true
        }
    );
}

// ========================================
// COMPLETE 25 DAYS COMPOUNDING ONLY
// NO ROI CREDIT
// ========================================
async function completeCompounding() {
    while (true) {
        const pkg = await AutoCompoundV2.findById(PACKAGE_ID);

        if (!pkg) {
            throw new Error('Package not found');
        }

        if (String(pkg.userId) !== USER_ID) {
            throw new Error('Package owner mismatch');
        }

        if (pkg.status !== 'active') {
            throw new Error(
                'Package is not active. Current status: ' + pkg.status
            );
        }

        const oldDay = Number(pkg.daysCompleted || 0);
        const nextDay = oldDay + 1;
        const totalDays = Number(pkg.selectedDays);

        // Strictly allow only 25-day package
        if (totalDays !== 25) {
            throw new Error('This script only supports 25-day packages.');
        }

        if (nextDay > 25) {
            console.log('All 25 compounding days completed.');
            return;
        }

        const opening = Number(pkg.currentBalance);
        const rate = Number(pkg.demoDailyRate);

        if (
            !Number.isFinite(opening) ||
            opening <= 0 ||
            !Number.isFinite(rate) ||
            rate < 0
        ) {
            throw new Error('Invalid compounding values');
        }

        const growth = roundMoney(opening * rate);
        const closing = roundMoney(opening + growth);

        const processingDate = new Date().toISOString().slice(0, 10);

        // Create or retrieve the day's ledger
        const ledger = await getOrCreateLedger({
            packageId: pkg._id,
            userId: pkg.userId,
            stage: 'compounding',
            dayNumber: nextDay,
            openingBalance: opening,
            calculatedAmount: growth,
            closingBalance: closing,
            processingDate
        });

        const update = {
            currentBalance: Number(ledger.closingBalance),
            daysCompleted: nextDay,
            lastProcessedDate: processingDate
        };

        // On Day 25, separate principal and calculate profit.
        // DO NOT CREDIT ROI HERE.
        if (nextDay === 25) {
            const principal = Number(pkg.packageAmount);

            const profit = roundMoney(
                Number(ledger.closingBalance) - principal
            );

            const distributionDays =
                Number(pkg.distributionDays) || 25;

            if (profit < 0 || distributionDays !== 25) {
                throw new Error(
                    'Invalid profit or distribution duration'
                );
            }

            update.originalAmountSeparated = principal;
            update.remainingAmount = profit;
            update.dailyInstallment = roundMoney(profit / 25);
            update.status = 'distribution';
        }

        // Update only this exact package and expected old day.
        const result = await AutoCompoundV2.updateOne(
            {
                _id: pkg._id,
                status: 'active',
                daysCompleted: oldDay
            },
            {
                $set: update
            }
        );

        if (result.modifiedCount !== 1) {
            throw new Error(
                'Package update conflict. Stop and verify package state.'
            );
        }

        console.log(
            `COMPOUND DAY ${nextDay}/25 | ` +
            `Growth: ${growth} | ` +
            `Balance: ${ledger.closingBalance}`
        );

        if (nextDay === 25) {
            console.log('\n========== COMPOUNDING COMPLETE ==========');
            console.log('User:', USER_ID);
            console.log('Package:', PACKAGE_ID);
            console.log('Compounding Days: 25/25');
            console.log('Original Principal Separated:', principal);
            console.log('Total Profit:', profit);
            console.log('Daily Distribution:', update.dailyInstallment);
            console.log('Package Status: distribution');
            console.log('ROI credited: NO');
            console.log('==========================================\n');
            return;
        }
    }
}

// ========================================
// MAIN
// ========================================
async function main() {
    try {
        if (process.env.RUN_COMPOUNDING_ONLY_TEST !== 'YES') {
            throw new Error(
                'Safety lock: set RUN_COMPOUNDING_ONLY_TEST=YES'
            );
        }

        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB connected');

        const pkg = await AutoCompoundV2.findById(PACKAGE_ID).lean();

        if (!pkg || String(pkg.userId) !== USER_ID) {
            throw new Error('Package ID / User ID mismatch');
        }

     if (
    pkg.status !== 'active' ||
    Number(pkg.selectedDays) !== 25 ||
    Number(pkg.daysCompleted || 0) !== 4 ||
    Number(pkg.distributionDaysCompleted || 0) !== 0
) {
    throw new Error(
        'Starting state mismatch. Expected active 25-day package at Day 4.'
    );
}

        console.log('Target User:', USER_ID);
        console.log('Target Package:', PACKAGE_ID);
        console.log('Starting Balance:', pkg.currentBalance);
        console.log('Starting Day:', pkg.daysCompleted);

        await completeCompounding();

        console.log(
            'SUCCESS: Only 25-day compounding completed. No ROI distribution executed.'
        );

    } catch (error) {
        console.error('\nSCRIPT ERROR:', error.message);
    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
        console.log('MongoDB disconnected');
    }
}

main();
