const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const User = require('../models/User');
const Deposit = require('../models/Deposit');
const Withdrawal = require('../models/Withdrawal');
const Transaction = require('../models/Transaction');
const Setting = require('../models/Setting');
 const TopUp = require('../models/TopUp');
const Package = require('../models/Package');
const ethers = require("ethers"); // ✅ add this
const DummyUser = require("../models/DummyUser"); 
const DummyTransaction = require("../models/DummyTransaction"); 
 
 const authMiddleware = require("../middleware/authMiddleware"); // sets req.user
const checkFeature = require("../middleware/checkFeatureEnabled");
// routes wali file ke sabse upar:
const walletController = require('../controllers/walletController');
const transferController = require('../controllers/transferController'); // Ye import hona zaroori hai

const withdrawalController = require('../controllers/withdrawalController'); // Apna naya controller import kiya
// Helper: Get Settings
const getSettings = async () => await Setting.findOne();
// 🔹 Get Wallet Balance
// ✅ Fetch wallet balance
// GET /api/wallet/:userId



router.get("/admin-address", (req, res) => {
  const address = process.env.PLATFORM_WALLET;
  res.json({ address });
});

 


 
 

 


// ==========================================
// ✅ HELPER: Get Lifetime Incomes (Har type ki total earning)
// ==========================================
 

// ==========================================
// ✅ HELPER: Get Lifetime Incomes (Har type ki total earning)
// ==========================================
const getLifetimeIncomes = async (userId) => {
  const numericId = Number(userId);

  // Fetch sum of all incomes from Transaction history (Added "reward_income")
  const txns = await Transaction.find({
    userId: numericId,
    type: { $in: ["direct_income", "level_income", "plan_income", "spin_income", "binary_income", "reward_income"] },
  });

  let direct = 0;
  let level  = 0;
  let plan   = 0;
  let spin   = 0;
  let binary = 0;
  let reward = 0; // Naya variable reward ke liye

  for (const t of txns) {
    const amt = t.amount ? parseFloat(t.amount.toString()) : 0;
    if (t.type === "direct_income")  direct += amt;
    if (t.type === "level_income")   level  += amt;
    if (t.type === "plan_income")    plan   += amt;
    if (t.type === "spin_income")    spin   += amt;
    if (t.type === "binary_income")  binary += amt;
    if (t.type === "reward_income")  reward += amt; // Reward amount jodo
  }

  return { direct, level, plan, spin, binary, reward };
};


const packageEarnings = {
    10: [2, 3, 5, 5, 5],
  30: [5, 10, 15, 15, 15],
  60: [10, 20, 30, 30, 30],
  120: [20, 40, 60, 60, 60],
  240: [40, 80, 120, 120, 120],
  480: [80, 160, 240, 240, 240],
  960: [160, 320, 480, 480, 480]
};

const unlockDays = [3, 13, 43, 73, 103];

// ✅ NEW FUNCTION
// ✅ UPDATED FUNCTION 1: calculatePackageEarnings
// 🔥 Aaj ki date set kar di (Cut-off date)
const RULE_CHANGE_DATE = new Date("2026-05-06T14:30:00+05:30").getTime();

// ✅ UPDATED FUNCTION 1: calculatePackageEarnings
const calculatePackageEarnings = (packages, planKey) => {
  const filtered = (packages || []).filter(p => p.plan === planKey);
  let total = 0;

  const package30 = (packages || []).find(p => p.amount === 30);

  filtered.forEach(pkg => {
    const earningsArray = packageEarnings[pkg.amount];
    if (!earningsArray) return;

    let effectiveStartDate = pkg.startDate; // Default: Original Date

    if (pkg.amount === 10) {
      if (!package30) {
        // Agar 30 nahi liya toh income 0 (Timer ruka hua hai)
        return; 
      } else {
        // Agar 30 liya hai, toh check karo kab liya?
        const pkg30Time = new Date(package30.startDate).getTime();
        if (pkg30Time >= RULE_CHANGE_DATE) {
          // Naya user: Aaj ya aaj ke baad 30 liya hai, toh 30 ki date use hogi
          effectiveStartDate = package30.startDate;
        }
        // Purane users ke liye else ki zaroorat nahi, wo original date hi use karenge
      }
    }

    const diffDays = Math.floor((Date.now() - new Date(effectiveStartDate)) / (1000 * 60 * 60 * 24));

    if (diffDays >= unlockDays[0]) total += earningsArray[0];
    if (diffDays >= unlockDays[1]) total += earningsArray[1];
    if (diffDays >= unlockDays[2]) total += earningsArray[2];
    if (diffDays >= unlockDays[3]) total += earningsArray[3];
    if (diffDays >= unlockDays[4]) total += earningsArray[4];
  });

  return total;
};


// ✅ UPDATED FUNCTION 2: getLevelUnlockData
const getLevelUnlockData = (pkg, level, packages) => {
  let effectiveStartDate = pkg.startDate; 

  if (pkg.amount === 10) {
    const package30 = (packages || []).find(p => p.amount === 30);
    if (!package30) {
      return { isUnlocked: false, timeLeft: "Activate the $30 package to start your timer." };
    } else {
      const pkg30Time = new Date(package30.startDate).getTime();
      if (pkg30Time >= RULE_CHANGE_DATE) {
         // Naya user
         effectiveStartDate = package30.startDate;
      }
    }
  }

  const diffDays = Math.floor((Date.now() - new Date(effectiveStartDate)) / (1000 * 60 * 60 * 24));
  const requiredDays = unlockDays[level];

  if (requiredDays === undefined) {
    return { isUnlocked: false, timeLeft: "Invalid Level" };
  }

  const isUnlocked = diffDays >= requiredDays;
  let timeLeft = "";

  if (!isUnlocked) {
    const daysLeft = requiredDays - diffDays;
    timeLeft = `${daysLeft} days remaining`;
  }

  return { isUnlocked, timeLeft };
};
 
 
// 🧾 GET /wallet/deposit-history/:userId
router.get('/deposit-history/:userId', authMiddleware, async (req, res) => {
    try {
    const { userId } = req.params;
    const numericUserId = Number(userId);

    if (isNaN(numericUserId)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    const deposits = await Deposit.find({ userId: numericUserId }).sort({ createdAt: -1 });
    res.json(deposits); // ✅ Backend directly array return kar raha hai []
  } catch (err) {
    console.error('Error fetching deposit history:', err);
    res.status(500).json({ message: 'Server error' });
  }
});


// 🔹 Wallet Transfer
const bcrypt = require('bcrypt');

 
 

// 🔹 Calculate total withdrawn from DB
async function getTotalWithdrawn(userId) {
  const result = await Withdrawal.aggregate([
    { $match: { userId, status: { $in: ["completed", "processed"] } } },
    { $group: { _id: null, total: { $sum: "$grossAmount" } } }
  ]);
  return result[0]?.total || 0;
}

 

// ======================================================
// 🚀 USDT BEP20 TRANSFER ROUTE (Strict Downline Only)
// ======================================================
// ======================================================
// 🚀 USDT BEP20 TRANSFER ROUTE (Strict Downline Only)
// ======================================================
router.post('/usdt-bep20-transfer', authMiddleware, async (req, res) => {
  try {
    // 🔥 FIX: Sender ki ID authMiddleware (req.user) se lenge
    const { toUserId, amount, transactionPassword } = req.body;
    const senderId = req.user.userId;

    // 🛑 Validation Checks
    if (!toUserId || !amount || !transactionPassword) {
        return res.status(400).json({ message: "Missing required fields." });
    }

    const [sender, receiver] = await Promise.all([
      User.findOne({ userId: Number(senderId) }),
      User.findOne({ userId: Number(toUserId) }),
    ]);

    if (!sender) return res.status(404).json({ message: 'Sender not found' });
    if (!receiver) return res.status(404).json({ message: 'Recipient not found' });

    // 🛑 SELF-TRANSFER BLOCK
    if (sender.userId === receiver.userId) {
        return res.status(400).json({ message: 'You cannot transfer funds to yourself.' });
    }

    const amt = Number(amount);
    
    // ✨ LIMIT CHECK: Minimum $10
    if (amt < 10) return res.status(400).json({ message: "Minimum transfer amount is $10" });

    // ✨ INTEGER CHECK: Koi decimal nahi
    if (amt % 1 !== 0) return res.status(400).json({ message: "Decimals not allowed. Please enter a whole number." });

    // 🔥 PROMO USER LOGIC 
    if (sender.role === "promo") {
        sender.usdtBep20Balance -= amt;
        receiver.usdtBep20Balance = (receiver.usdtBep20Balance || 0) + amt;
        await sender.save();
        await receiver.save();
        return res.json({ message: 'USDT BEP20 Transfer successful (Promo Mode)' });
    }

    // ============================================
    // 🛡️ STRICT RULES & CHECKS START
    // ============================================

    // 🛑 RULE 1: PASSWORD CHECK
    const isPasswordValid = (transactionPassword.toLowerCase() === sender.transactionPassword.toLowerCase());
    if (!isPasswordValid) {
      return res.status(403).json({ message: 'Invalid transaction password' });
    }

    // 🛑 RULE 2: USDT BEP20 BALANCE CHECK & LEADER RESERVE LOGIC 🔥
    const currentBalance = sender.usdtBep20Balance || 0;

    if (currentBalance < amt) {
      return res.status(400).json({ message: 'Insufficient USDT BEP20 balance' });
    }

    // NAYA LOGIC: Leader & Superleader ko transfer ke baad minimum $30 rakhna hoga
    if (sender.role === 'leader' ) {
        if ((currentBalance - amt) < 30) {
            const maxAllowed = Math.max(0, currentBalance - 30);
            return res.status(400).json({ 
                message: `Transfer Denied! you  must maintain a mandatory $30  in USDT BEP20 Wallet. You can transfer a maximum of $${maxAllowed}.` 
            });
        }
    }

    // 🛑 RULE 3: STRICT DOWNLINE CHECK
    let isDownline = false;
    let currentSponsorId = receiver.sponsorId;
    let depth = 0;
    const maxDepth = 1000; 

    while (currentSponsorId && depth < maxDepth) {
      if (Number(currentSponsorId) === Number(sender.userId)) {
        isDownline = true; 
        break;
      }
      
      const uplineUser = await User.findOne({ userId: Number(currentSponsorId) }).lean();
      if (!uplineUser) break; 
      
      currentSponsorId = uplineUser.sponsorId;
      depth++;
    }

    if (!isDownline) {
      return res.status(403).json({ message: 'Transfer restricted. You can only transfer USDT BEP20 to your direct or downline team members.' });
    }

    // ============================================
    // 💸 USDT BEP20 TRANSFER EXECUTION
    // ============================================
    sender.usdtBep20Balance -= amt;
    receiver.usdtBep20Balance = (receiver.usdtBep20Balance || 0) + amt;

    await sender.save();
    await receiver.save();

    const Transaction = require('../models/Transaction'); 
    
    // Sender Log
    await Transaction.create({
      userId: sender.userId,
      type: 'transfer', 
      source: 'usdt_bep20',
      fromUserId: sender.userId,
      toUserId: receiver.userId,
      amount: amt,
      grossAmount: amt,
      status: 'success',
      description: `Transferred $${amt} USDT BEP20 to Downline ID #${receiver.userId}`,
      date: new Date()
    });

    // Receiver Log 
    await Transaction.create({
      userId: receiver.userId,
      type: 'credit',
      source: 'usdt_bep20_transfer',
      fromUserId: sender.userId,
      toUserId: receiver.userId,
      amount: amt,
      grossAmount: amt,
      status: 'success',
      description: `Received $${amt} USDT BEP20 from Upline ID #${sender.userId}`,
      date: new Date()
    });

    res.json({ success: true, message: `Successfully transferred $${amt} USDT BEP20 to ${receiver.name}.` });

  } catch (err) {
    console.error("USDT BEP20 Transfer error:", err);
    res.status(500).json({ message: 'USDT BEP20 Transfer failed due to server error' });
  }
});


// ==============================================================
// 🔥 PROMO USDT BEP20 TRANSFER ROUTE (For Promo Users Only)
// ==============================================================
router.post("/promo-usdt-bep20-transfer", authMiddleware, async (req, res) => {
  try {
    const { amount, transactionPassword } = req.body;

    const currentUser = await User.findOne({ userId: req.user.userId });
    if (!currentUser) return res.status(404).json({ message: "User not found" });

    // 🛡️ Role Security Check
    if (currentUser.role !== "promo") {
      return res.status(403).json({ message: "Unauthorized: For promo users only." });
    }

    // 1. Password Check
    const isPasswordValid = (transactionPassword.toLowerCase() === currentUser.transactionPassword.toLowerCase());
    if (!isPasswordValid) return res.status(403).json({ message: "Invalid Transaction Password." });

    // 2. Amount Limits ($10 to $1000)
    const amt = Number(amount);
    if (amt < 10 || amt > 1000) {
      return res.status(400).json({ message: "Promo transfer amount must be between $10 and $1000." });
    }
    if (amt % 1 !== 0) {
      return res.status(400).json({ message: "Decimals not allowed. Please enter a whole number." });
    }

    // ==========================================
    // 3. 🔥 90% ARRAY / 10% DATABASE LOGIC
    // ==========================================
    const indianNames = [
        "Ruhan Abbasi", "Jagat Solanki", "Rajdeep Vanzara", "Hemant Chauda", "Pravin Dabhi",
        "Dharmesh Gohil", "Kalpesh Vadher", "Mahendra Chudasama", "Bharat Sarvaiya", "Kirit Khachar",
        "Nirav Barad", "Faizan Husaini", "Mikaeel Nizari", "Aqib Abbasi", "Shadman Faruqi",
        "Yahya Rizwan", "Sufyan Qadri", "Reyan Firdausi", "Arham Kashmiri", "Azaan Madani",
        "Huzaif Husaini", "Devjit Rongpi", "Bikram Terang", "Rupam Engti", "Pranjal Bey",
        "Madhab Daimary", "Rituram Basumatari", "Dipen Narzary", "Anup Teron", "Jitul Kemprai",
        "Bhaben Ronghang", "Moin Faruqi", "Naeem Abbasi", "Fardeen Nizari", "Talha Husaini",
        "Azeem Rizwan", "Sameeh Qadri", "Ariz Firdausi", "Noman Kashmiri", "Rafey Madani",
        "Ayaan Abbasi", "Shivendra Chaudhary", "Kundan Rajak", "Nawal Kishore", "Devesh Tanti",
        "Raghav Prasad", "Lalan Mandal", "Gautam Sinha", "Arun Chaurasia", "Bipin Sah",
        "Shashi Ranjan", "Ritesh Barnwal", "Madhav Rai", "Neeraj Keshri", "Ujjwal Bhagat",
        "Sudhanshu Kumar", "Pritam Das", "Dilip Mahto", "Vivekanand Pandit", "Anmol Raut",
        "Shivam Pasi", "Rajnish Goswami", "Chirag Teli", "Prakash Lohar", "Adarsh Kahar",
        "Hemant Nonia", "Sanjiv Beldar", "Anup Kanu", "Ravikant Sonar", "Ajeet Halwai",
        "Niranjan Baniya", "Mithun Koiri", "Rajan Mallah", "Rupesh Bind", "Satyendra Kevat",
        "Vikas Bharati", "Anil Tatwa", "Prashant Dom", "Manjeet Turha", "Sushil Hajam",
        "Dhananjay Kalwar", "Kartik Bhumihar", "Ashutosh Kamat", "Shubham Kaharwar", "Rohit Dhanuk",
        "Abhay Chero", "Nitesh Khatik", "Gaurav Bauri", "Mukul Pande", "Tej Narayan",
        "Harshvardhan Karna", "Lokesh Bisen", "Surendra Khawas", "Akhilesh Baitha", "Bhanu Rautia",
        "Vimal Godhi", "Pawan Kewat", "Chandan Kapar", "Rakesh Kurmi", "Aman Gaddi",
        "Dheeraj Thami", "Krishna Puri", "Ankit Nath", "Vivek Gorait", "Rajeev Kharwar",
        "Umesh Dangi", "Prem Rishi", "Mohan Bhar", "Kailash Giri", "Manoj Saday",
        "Shiv Kumar Mehto", "Rituraj Panika", "Nandan Aheer", "Saurabh Karmali", "Pradeep Bhuiyan",
        "Ravi Kharadi", "Yogesh Bhokta", "Ajay Bantar", "Deepak Mahuri", "Abhinav Basfor",
        "Vinod Pasiwan", "Pankaj Kharik", "Niraj Patwa", "Rajat Beldar", "Santosh Kori",
        "Shyam Dholi", "Pramod Chik", "Anurag Barhi", "Vikrant Rajwar", "Mukesh Banjara",
        "Sandeep Bhuihar", "Kundan Turi", "Harendra Khatikwar", "Shailesh Ghosh", "Amit Kewari",
        "Ranjan Paneri", "Brijesh Lohra", "Naveen Kharot", "Uday Bhaskar", "Rupak Dutta",
        "Mithilesh Dev", "Aravind Subramanian", "Harpreet Sandhu", "Vivek Tiwari", "Kishore Reddy",
        "Jignesh Patel", "Rakesh Mahato", "Karthikeyan Iyer", "Gurvinder Brar", "Anurag Shukla",
        "Srinivas Rao", "Dhaval Shah", "Prakash Munda", "Saravanan Krishnan", "Maninder Gill",
        "Amit Dwivedi", "Venkatesh Naidu", "Hardik Mehta", "Rajesh Soren", "Muthukumar Raman",
        "Ruhan Abbasi", "Jagat Solanki", "Rajdeep Vanzara", "Hemant Chauda", "Pravin Dabhi",
        "Dharmesh Gohil", "Kalpesh Vadher", "Mahendra Chudasama", "Bharat Sarvaiya", "Kirit Khachar",
        "Nirav Barad", "Faizan Husaini", "Mikaeel Nizari", "Aqib Abbasi", "Shadman Faruqi",
        "Yahya Rizwan", "Sufyan Qadri", "Reyan Firdausi", "Arham Kashmiri", "Azaan Madani",
        "Huzaif Husaini", "Devjit Rongpi", "Bikram Terang", "Rupam Engti", "Pranjal Bey",
        "Madhab Daimary", "Rituram Basumatari", "Dipen Narzary", "Anup Teron", "Jitul Kemprai",
        "Bhaben Ronghang", "Moin Faruqi", "Naeem Abbasi", "Fardeen Nizari", "Talha Husaini",
        "Azeem Rizwan", "Sameeh Qadri", "Ariz Firdausi", "Noman Kashmiri", "Rafey Madani",
        "Ayaan Abbasi", "Shivendra Chaudhary", "Kundan Rajak", "Nawal Kishore", "Devesh Tanti",
        "Raghav Prasad", "Lalan Mandal", "Gautam Sinha", "Arun Chaurasia", "Bipin Sah",
        "Shashi Ranjan", "Ritesh Barnwal", "Madhav Rai", "Neeraj Keshri", "Ujjwal Bhagat",
        "Sudhanshu Kumar", "Pritam Das", "Dilip Mahto", "Vivekanand Pandit", "Anmol Raut",
        "Shivam Pasi", "Rajnish Goswami", "Chirag Teli", "Prakash Lohar", "Adarsh Kahar",
        "Hemant Nonia", "Sanjiv Beldar", "Anup Kanu", "Ravikant Sonar", "Ajeet Halwai",
        "Niranjan Baniya", "Mithun Koiri", "Rajan Mallah", "Rupesh Bind", "Satyendra Kevat",
        "Vikas Bharati", "Anil Tatwa", "Prashant Dom", "Manjeet Turha", "Sushil Hajam",
        "Dhananjay Kalwar", "Kartik Bhumihar", "Ashutosh Kamat", "Shubham Kaharwar", "Rohit Dhanuk",
        "Abhay Chero", "Nitesh Khatik", "Gaurav Bauri", "Mukul Pande", "Tej Narayan",
        "Harshvardhan Karna", "Lokesh Bisen", "Surendra Khawas", "Akhilesh Baitha", "Bhanu Rautia",
        "Vimal Godhi", "Pawan Kewat", "Chandan Kapar", "Rakesh Kurmi", "Aman Gaddi",
        "Dheeraj Thami", "Krishna Puri", "Ankit Nath", "Vivek Gorait", "Rajeev Kharwar",
        "Umesh Dangi", "Prem Rishi", "Mohan Bhar", "Kailash Giri", "Manoj Saday",
        "Shiv Kumar Mehto", "Rituraj Panika", "Nandan Aheer", "Saurabh Karmali", "Pradeep Bhuiyan",
        "Ravi Kharadi", "Yogesh Bhokta", "Ajay Bantar", "Deepak Mahuri", "Abhinav Basfor",
        "Vinod Pasiwan", "Pankaj Kharik", "Niraj Patwa", "Rajat Beldar", "Santosh Kori",
        "Shyam Dholi", "Pramod Chik", "Anurag Barhi", "Vikrant Rajwar", "Mukesh Banjara",
        "Sandeep Bhuihar", "Kundan Turi", "Harendra Khatikwar", "Shailesh Ghosh", "Amit Kewari",
        "Ranjan Paneri", "Brijesh Lohra", "Naveen Kharot", "Uday Bhaskar", "Rupak Dutta",
        "Mithilesh Dev", "Aravind Subramanian", "Harpreet Sandhu", "Vivek Tiwari", "Kishore Reddy",
        "Jignesh Patel", "Rakesh Mahato", "Karthikeyan Iyer", "Gurvinder Brar", "Anurag Shukla",
        "Srinivas Rao", "Dhaval Shah", "Prakash Munda", "Saravanan Krishnan", "Maninder Gill",
        "Amit Dwivedi", "Venkatesh Naidu", "Hardik Mehta", "Rajesh Soren", "Muthukumar Raman",
        
        // 🔥 Naye Add Kiye Gaye 5x Names (Mixed Indian Regions)
        "Rahul Sharma", "Vikram Singh", "Anand Desai", "Rajat Verma", "Gaurav Joshi",
        "Kunal Kapoor", "Naveen Yadav", "Sanjay Gupta", "Punit Malhotra", "Varun Chauhan",
        "Sunil Agarwal", "Vishal Thakur", "Kamal Kadam", "Arjun Nair", "Suresh Pillai",
        "Ajit Pawar", "Prateek Jain", "Rohan Mehta", "Tariq Ansari", "Zeeshan Ali",
        "Imran Sheikh", "Farhan Khan", "Danish Qureshi", "Armaan Malik", "Salman Baig",
        "Abhishek Banerjee", "Sourav Chatterjee", "Arup Dasgupta", "Tapas Bose", "Bimal Sen",
        "Kamlesh Oza", "Mayank Trivedi", "Ronak Bhatt", "Parth Mistry", "Dhruv Patel",
        "Navjot Sidhu", "Harjinder Dhillon", "Amritpal Singh", "Tejinder Kaur", "Paramjit Grewal",
        "Pranav Kulkarni", "Tejas Deshmukh", "Nitin Shinde", "Swapnil Kale", "Ganesh Patil",
        "Yusuf Pathan", "Firoz Sayyad", "Riyaz Ahmed", "Shabbir Hussain", "Wasim Akram",
        "Aditya Chaurasia", "Rishabh Pandey", "Sachin Tiwari", "Gagan Tripathi", "Bhuvan Bam",
        "Manish Sisodia", "Lalit Modi", "Karan Johar", "Tarun Gogoi", "Hiranya Borah",
        "Jeetendra Kalita", "Bhaskar Phukan", "Anshuman Barua", "Nayan Saikia", "Kishore Hazarika",
        "Babu Namboothiri", "Jayan Menon", "Krishnan Nambiar", "Madhavan Varma", "Rajan Kurien",
        "Sundar Pichai", "Narayan Murthy", "Satya Nadella", "Chetan Bhagat", "Ashish Vidyarthi",
        "Milind Soman", "Rahul Dravid", "Sourav Ganguly", "VVS Laxman", "Zaheer Khan",
        "Irfan Pathan", "Mohammad Kaif", "Anil Kumble", "Javagal Srinath", "Ashish Nehra",
        "Murali Kartik", "Parthiv Patel", "Dinesh Karthik", "Robin Uthappa", "Manish Pandey",
        "Kedar Jadhav", "Ambati Rayudu", "Stuart Binny", "Piyush Chawla", "Amit Mishra",
        "Jaydev Unadkat", "Umesh Yadav", "Mohammed Shami", "Bhuvneshwar Kumar", "Ishant Sharma",
        "Nadeem Saifi", "Shravan Rathod", "Anand Milind", "Jatin Pandit", "Lalit Pandit",
        "Sameer Anjaan", "Javed Akhtar", "Gulzar Deenvi", "Prasoon Joshi", "Irshad Kamil",
        "Amitabh Bhattacharya", "Swanand Kirkire", "Manoj Muntashir", "Kausar Munir", "Varun Grover",
        "Piyush Mishra", "Arijit Singh", "Shaan Mukherjee", "Sonu Nigam", "Udit Narayan",
        "Kumar Sanu", "Abhijeet Bhattacharya", "Babul Supriyo", "Kailash Kher", "Mohit Chauhan",
        "Rajat Tokas", "Paridhi Sharma", "Karan Singh Grover", "Karan Wahi", "Rithvik Dhanjani",
        "Ravi Dubey", "Sargun Mehta", "Nia Sharma", "Krystle D'Souza", "Hina Khan",
        "Divyanka Tripathi", "Anita Hassanandani", "Surbhi Jyoti", "Surbhi Chandna", "Shivangi Joshi",
        "Mohsin Khan", "Harshad Chopda", "Shaheer Sheikh", "Zain Imam", "Pearl V Puri",
        "Dheeraj Dhoopar", "Shraddha Arya", "Ruhi Chaturvedi", "Manit Joura", "Sanjay Gagnani",
        "Vikas Gupta", "Shilpa Shinde", "Gauahar Khan", "Tanishaa Mukerji", "Karishma Tanna",
        "Gautam Gulati", "Prince Narula", "Rishabh Sinha", "Manveer Gurjar", "Bani Judge",
        "Shilpa Shetty", "Raj Kundra", "Shamita Shetty", "Rajiv Adatia", "Rakhi Sawant",
        "Rahul Vaidya", "Aly Goni", "Jasmin Bhasin", "Rubina Dilaik", "Abhinav Shukla",
        "Eijaz Khan", "Pavitra Punia", "Nishant Bhat", "Pratik Sehajpal", "Divya Agarwal",
        "Varun Sood", "Rannvijay Singha", "Neha Dhupia", "Karan Kundrra", "Tejasswi Prakash",
        "Shiv Thakare", "Priyanka Chahar", "Ankit Gupta", "Archana Gautam", "Soundarya Sharma",
        "Shalin Bhanot", "Tina Datta", "Gautam Vig", "Nimrit Ahluwalia", "Abdu Rozik",
        "MC Stan", "Sajid Khan", "Sumbul Touqeer", "Sreejita De", "Vikkas Manaktala",
        "Anurag Kashyap", "Vikramaditya Motwane", "Dibakar Banerjee", "Zoya Akhtar", "Kiran Rao",
        "Farhan Akhtar", "Ritesh Sidhwani", "Aditya Chopra", "Yash Chopra", "Karan Johar",
        "Sanjay Bhansali", "Rajkumar Hirani", "Vidhu Vinod", "Rakeysh Omprakash", "Ashutosh Gowariker",
        "Rohit Shetty", "Imtiaz Ali", "Vishal Bhardwaj", "Shoojit Sircar", "Neeraj Pandey",
        "Kabir Khan", "Ali Abbas", "Prabhu Deva", "Remo D'Souza", "Farah Khan",
        "Sajid Nadiadwala", "Boney Kapoor", "Anil Kapoor", "Sanjay Kapoor", "Arjun Kapoor",
        "Janhvi Kapoor", "Khushi Kapoor", "Sonam Kapoor", "Rhea Kapoor", "Harsh Varrdhan",
        "Pankaj Tripathi", "Nawazuddin Siddiqui", "Manoj Bajpayee", "Kay Kay Menon", "Rajkummar Rao",
        "Ayushmann Khurrana", "Vicky Kaushal", "Sushant Singh", "Varun Dhawan", "Sidharth Malhotra",
        "Karthik Aaryan", "Tiger Shroff", "Ranveer Singh", "Ranbir Kapoor", "Imran Khan",
        "Abhishek Bachchan", "Amitabh Bachchan", "Shah Rukh Khan", "Salman Khan", "Aamir Khan",
        "Saif Ali Khan", "Akshay Kumar", "Ajay Devgn", "Suniel Shetty", "Jackie Shroff",
        "Govinda Ahuja", "Mithun Chakraborty", "Dharmendra Deol", "Sunny Deol", "Bobby Deol",
        "Rishi Kapoor", "Randhir Kapoor", "Rajeev Kapoor", "Shashi Kapoor", "Shammi Kapoor",
        "Raj Kapoor", "Dilip Kumar", "Dev Anand", "Guru Dutt", "Ashok Kumar",
        "Kishore Kumar", "Pran Sikand", "Amrish Puri", "Om Puri", "Anupam Kher",
        "Naseeruddin Shah", "Paresh Rawal", "Boman Irani", "Kader Khan", "Shakti Kapoor",
        "Gulshan Grover", "Prakash Raj", "Sonu Sood", "Rana Daggubati", "Prabhas Raju",
        "Allu Arjun", "Ram Charan", "N. T. Rama Rao", "Mahesh Babu", "Pawan Kalyan",
        "Chiranjeevi Konidela", "Nagarjuna Akkineni", "Venkatesh Daggubati", "Balakrishna Nandamuri", "Ravi Teja",
        "Vijay Chandrasekhar", "Ajith Kumar", "Suriya Sivakumar", "Vikram Kennedy", "Dhanush Kasthuri",
        "Silambarasan Thesingu", "Karthi Sivakumar", "Vishal Reddy", "Arya Jamshad", "Jayam Ravi",
        "Sivakarthikeyan Doss", "Vijay Sethupathi", "Fahadh Faasil", "Dulquer Salmaan", "Nivin Pauly",
        "Tovino Thomas", "Prithviraj Sukumaran", "Asif Ali", "Biju Menon", "Kunchacko Boban",
        "Jayaram Subramaniam", "Dileep Gopalakrishnan", "Mammootty Panaparambil", "Mohanlal Viswanathan", "Suresh Gopi",
        "Upendra Rao", "Puneeth Rajkumar", "Shiva Rajkumar", "Sudeep Sanjeev", "Darshan Thoogudeepa",
        "Yash Gowda", "Rakshit Shetty", "Rishab Shetty", "Dhruva Sarja", "Ganesh Balakrishna",
        "Sriimurali Vidyasagar", "Prem Kumar", "Prajwal Devaraj", "Chiranjeevi Sarja", "Nenapirali Prem",
        "Ravi Chandran", "Ambarish Amar", "Vishnuvardhan Sampath", "Shankar Nag", "Ananth Nag",
        "Saurav Ganguly", "Rahul Dravid", "V. V. S. Laxman", "Sachin Tendulkar", "Virender Sehwag",
        "Gautam Gambhir", "Shikhar Dhawan", "Rohit Sharma", "Virat Kohli", "Cheteshwar Pujara",
        "Ajinkya Rahane", "K. L. Rahul", "Shreyas Iyer", "Manish Pandey", "Suryakumar Yadav",
        "Rishabh Pant", "Hardik Pandya", "Krunal Pandya", "Ravindra Jadeja", "Ravichandran Ashwin",
        "Harbhajan Singh", "Anil Kumble", "Pragyan Ojha", "Amit Mishra", "Yuzvendra Chahal",
        "Kuldeep Yadav", "Zaheer Khan", "Ashish Nehra", "Irfan Pathan", "Munaf Patel",
        "Ishant Sharma", "Umesh Yadav", "Mohammed Shami", "Bhuvneshwar Kumar", "Jasprit Bumrah",
        "Mohammed Siraj", "Shardul Thakur", "Navdeep Saini", "T. Natarajan", "Deepak Chahar",
        "Piyush Chawla", "Rahul Chahar", "Washington Sundar", "Axar Patel", "Rahul Tewatia",
        "Shivendra Shekhawat", "Rananjay Rathore", "Bhairav Singh", "Umed Singh", "Tejpal Bhati",
        "Narayan Das", "Shambhu Nath", "Kamleshwar Prasad", "Ghanshyam Tiwari", "Hariom Gupta",
        "Purushottam Lal", "Radheshyam Sharma", "Kanhaiya Lal", "Sitaram Verma", "Ramlal Chaudhary",
        "Govind Ballabh", "Kedar Nath", "Badrinath Pandey", "Shivshankar Menon", "Gauri Shankar",
        "Uma Shankar", "Bhavani Shankar", "Ravi Shankar", "Uday Shankar", "Abhay Shankar",
        "Dinbandhu Mahato", "Kripasindhu Das", "Anukul Chandra", "Bhabatosh Manna", "Subhashis Roy",
        "Prosenjit Chatterjee", "Dev Adhikari", "Jeet Madnani", "Abir Chatterjee", "Parambrata Biswas",
        "Jisshu Sengupta", "Rudranil Ghosh", "Saswata Chatterjee", "Ankush Hazra", "Soham Chakraborty",
        "Hiran Chatterjee", "Rahul Banerjee", "Ritwick Chakraborty", "Abanindranath Tagore", "Gaganendranath Tagore",
        "Satyajit Ray", "Ritwik Ghatak", "Mrinal Sen", "Tapan Sinha", "Tarun Majumdar",
        "Uttam Kumar", "Soumitra Chatterjee", "Chhabi Biswas", "Pahari Sanyal", "Bhanu Bandyopadhyay",
        "Robi Ghosh", "Utpal Dutt", "Amol Palekar", "Farooq Shaikh", "Deven Verma",
        "Asrani", "Jagdeep", "Johnny Walker", "Mehmood Ali", "Mukri",
        "Tun Tun", "Johnny Lever", "Rajpal Yadav", "Sanjay Mishra", "Vijay Raaz",
        "Brahmanandam Kanneganti", "Ali Basha", "Sunil Varma", "Vennela Kishore", "Raghu Babu"
    ];

    let randomName = "";
    let randomFakeId = "";
    const chance = Math.random() * 100;

    if (chance <= 30) {
      // 90% CHANCE: Naya 7-digit ID
      randomName = indianNames[Math.floor(Math.random() * indianNames.length)];
      randomFakeId = Math.floor(1000000 + Math.random() * 9000000);
    } else {
      // 10% CHANCE: Purana FakeUser
      const FakeUser = require('../models/FakeUser'); 
      const threeDaysAgo = new Date();
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

      const fakeUsers = await FakeUser.aggregate([
        { $match: { date: { $lte: threeDaysAgo } } },
        { $sample: { size: 1 } }
      ]);

      if (fakeUsers && fakeUsers.length > 0) {
        randomName = fakeUsers[0].name;
        randomFakeId = fakeUsers[0].userId;
      } else {
        randomName = indianNames[Math.floor(Math.random() * indianNames.length)];
        randomFakeId = Math.floor(1000000 + Math.random() * 9000000);
      }
    }

    // ==========================================
    // 4. RECORD IN DUMMY TRANSACTION
    // ==========================================
    const DummyTransaction = require('../models/DummyTransaction'); 

    await DummyTransaction.create({
      userId: currentUser.userId,
      generatedId: randomFakeId, 
      amount: amt, 
      type: "transfer", // "usdt_bep20_transfer" bhi rakh sakte hain agar alag identify karna ho
      description: `Demo USDT BEP20 transfer of $${amt} sent to promo ID ${randomFakeId}`,
      date: new Date()
    });

    return res.json({ 
      success: true, 
      generatedId: randomFakeId, 
      name: randomName,
      message: `Promo USDT BEP20 transfer of $${amt} processed successfully.` 
    });

  } catch (err) {
    console.error("Promo USDT BEP20 Transfer Simulation Error:", err);
    res.status(500).json({ message: "Server processing error: " + err.message });
  }
});


 


// ==========================================
// 🔥 PROMO USER TRANSFER API (Auto Generate ID & Name)
// ==========================================
router.post("/promo-transfer", authMiddleware, async (req, res) => {
  try {
    const { amount, transactionPassword } = req.body;

    const currentUser = await User.findOne({ userId: req.user.userId });
    if (!currentUser) return res.status(404).json({ message: "User not found" });

    // 🛡️ Role Security Check
    if (currentUser.role !== "promo") {
      return res.status(403).json({ message: "Unauthorized: For promo users only." });
    }

    // 1. Password Check
    const isPasswordValid = (transactionPassword.toLowerCase() === currentUser.transactionPassword.toLowerCase());
    if (!isPasswordValid) return res.status(403).json({ message: "Invalid Transaction Password." });

    // 2. Amount Limits ($10 to $1000)
    const amt = Number(amount);
    if (amt < 10 || amt > 1000) {
      return res.status(400).json({ message: "Promo transfer amount must be between $10 and $1000." });
    }

    // ==========================================
    // 3. 🔥 90% ARRAY / 10% DATABASE LOGIC
    // ==========================================
    const indianNames = [
"Ruhan Abbasi", "Jagat Solanki", "Rajdeep Vanzara", "Hemant Chauda", "Pravin Dabhi",
    "Dharmesh Gohil", "Kalpesh Vadher", "Mahendra Chudasama", "Bharat Sarvaiya", "Kirit Khachar",
    "Nirav Barad", "Faizan Husaini", "Mikaeel Nizari", "Aqib Abbasi", "Shadman Faruqi",
    "Yahya Rizwan", "Sufyan Qadri", "Reyan Firdausi", "Arham Kashmiri", "Azaan Madani",
    "Huzaif Husaini", "Devjit Rongpi", "Bikram Terang", "Rupam Engti", "Pranjal Bey",
    "Madhab Daimary", "Rituram Basumatari", "Dipen Narzary", "Anup Teron", "Jitul Kemprai",
    "Bhaben Ronghang", "Moin Faruqi", "Naeem Abbasi", "Fardeen Nizari", "Talha Husaini",
    "Azeem Rizwan", "Sameeh Qadri", "Ariz Firdausi", "Noman Kashmiri", "Rafey Madani",
    "Ayaan Abbasi", "Shivendra Chaudhary", "Kundan Rajak", "Nawal Kishore", "Devesh Tanti",
    "Raghav Prasad", "Lalan Mandal", "Gautam Sinha", "Arun Chaurasia", "Bipin Sah",
    "Shashi Ranjan", "Ritesh Barnwal", "Madhav Rai", "Neeraj Keshri", "Ujjwal Bhagat",
    "Sudhanshu Kumar", "Pritam Das", "Dilip Mahto", "Vivekanand Pandit", "Anmol Raut",
    "Shivam Pasi", "Rajnish Goswami", "Chirag Teli", "Prakash Lohar", "Adarsh Kahar",
    "Hemant Nonia", "Sanjiv Beldar", "Anup Kanu", "Ravikant Sonar", "Ajeet Halwai",
    "Niranjan Baniya", "Mithun Koiri", "Rajan Mallah", "Rupesh Bind", "Satyendra Kevat",
    "Vikas Bharati", "Anil Tatwa", "Prashant Dom", "Manjeet Turha", "Sushil Hajam",
    "Dhananjay Kalwar", "Kartik Bhumihar", "Ashutosh Kamat", "Shubham Kaharwar", "Rohit Dhanuk",
    "Abhay Chero", "Nitesh Khatik", "Gaurav Bauri", "Mukul Pande", "Tej Narayan",
    "Harshvardhan Karna", "Lokesh Bisen", "Surendra Khawas", "Akhilesh Baitha", "Bhanu Rautia",
    "Vimal Godhi", "Pawan Kewat", "Chandan Kapar", "Rakesh Kurmi", "Aman Gaddi",
    "Dheeraj Thami", "Krishna Puri", "Ankit Nath", "Vivek Gorait", "Rajeev Kharwar",
    "Umesh Dangi", "Prem Rishi", "Mohan Bhar", "Kailash Giri", "Manoj Saday",
    "Shiv Kumar Mehto", "Rituraj Panika", "Nandan Aheer", "Saurabh Karmali", "Pradeep Bhuiyan",
    "Ravi Kharadi", "Yogesh Bhokta", "Ajay Bantar", "Deepak Mahuri", "Abhinav Basfor",
    "Vinod Pasiwan", "Pankaj Kharik", "Niraj Patwa", "Rajat Beldar", "Santosh Kori",
    "Shyam Dholi", "Pramod Chik", "Anurag Barhi", "Vikrant Rajwar", "Mukesh Banjara",
    "Sandeep Bhuihar", "Kundan Turi", "Harendra Khatikwar", "Shailesh Ghosh", "Amit Kewari",
    "Ranjan Paneri", "Brijesh Lohra", "Naveen Kharot", "Uday Bhaskar", "Rupak Dutta",
    "Mithilesh Dev", "Aravind Subramanian", "Harpreet Sandhu", "Vivek Tiwari", "Kishore Reddy",
    "Jignesh Patel", "Rakesh Mahato", "Karthikeyan Iyer", "Gurvinder Brar", "Anurag Shukla",
    "Srinivas Rao", "Dhaval Shah", "Prakash Munda", "Saravanan Krishnan", "Maninder Gill",
    "Amit Dwivedi", "Venkatesh Naidu", "Hardik Mehta", "Rajesh Soren", "Muthukumar Raman",
    ];

    let randomName = "";
    let randomFakeId = "";
    const chance = Math.random() * 100;

    if (chance <= 30) {
      // 90% CHANCE: Naya 7-digit ID
      randomName = indianNames[Math.floor(Math.random() * indianNames.length)];
      randomFakeId = Math.floor(1000000 + Math.random() * 9000000);
    } else {
      // 10% CHANCE: Purana FakeUser
      const FakeUser = require('../models/FakeUser'); // Path adjust kar lena agar alag folder me ho
      const threeDaysAgo = new Date();
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

      const fakeUsers = await FakeUser.aggregate([
        { $match: { date: { $lte: threeDaysAgo } } },
        { $sample: { size: 1 } }
      ]);

      if (fakeUsers && fakeUsers.length > 0) {
        randomName = fakeUsers[0].name;
        randomFakeId = fakeUsers[0].userId;
      } else {
        randomName = indianNames[Math.floor(Math.random() * indianNames.length)];
        randomFakeId = Math.floor(1000000 + Math.random() * 9000000);
      }
    }

    // ==========================================
    // 4. RECORD IN DUMMY TRANSACTION
    // ==========================================
    const DummyTransaction = require('../models/DummyTransaction'); 

    await DummyTransaction.create({
      userId: currentUser.userId,
      generatedId: randomFakeId, 
      amount: amt, 
      type: "transfer", 
      description: `Demo transfer of $${amt} sent to promo ID ${randomFakeId}`,
      date: new Date()
    });

    return res.json({ 
      success: true, 
      generatedId: randomFakeId, 
      name: randomName,
      message: `Promo transfer of $${amt} processed successfully.` 
    });

  } catch (err) {
    console.error("Promo Transfer Simulation Error:", err);
    res.status(500).json({ message: "Server processing error: " + err.message });
  }
});
// ==========================================
// 🚀 LEADER SPECIAL: TRANSFER ROUTE
// ==========================================
// router.post(
//   '/leader-transfer',
//   authMiddleware,
//   async (req, res) => {
//     try {
//       const { toUserId, amount, transactionPassword } = req.body;
//       const fromUserId = req.user.userId;

//       // Amount ko Number me convert kar lete hain taaki validation sahi se ho
//       const transferAmount = Number(amount);

//       // 🔥 1. MINIMUM $10 CHECK
//       if (!toUserId || !transferAmount || transferAmount < 10) {
//         return res.status(400).json({ message: " Minimum transfer amount is $10." });
//       }

//       // 🔥 2. INTEGER CHECK (10, 11, 12 allowed, 10.5 nahi)
//       if (!Number.isInteger(transferAmount)) {
//         return res.status(400).json({ message: "Transfer amount must be a whole number (e.g., 10, 11, 12). Decimals are not allowed." });
//       }

//       if (!transactionPassword) {
//         return res.status(400).json({ message: "Transaction password is required." });
//       }

//       // 🔹 1. Leader (Sender) Check
//       const sender = await User.findOne({ userId: fromUserId });
//       if (!sender) return res.status(404).json({ message: "Sender not found." });

//       if (sender.role !== 'leader') {
//           return res.status(403).json({ message: "Access denied. Only leaders can use this route." });
//       }

//       const isValidPassword = (transactionPassword.toLowerCase() === sender.transactionPassword.toLowerCase());
//       if (!isValidPassword) return res.status(403).json({ message: "Invalid transaction password." });

//       if (String(fromUserId) === String(toUserId)) {
//         return res.status(400).json({ message: "You cannot transfer funds to yourself." });
//       }

//       const receiver = await User.findOne({ userId: toUserId });
//       if (!receiver) return res.status(404).json({ message: "Target user not found." });

//       // =======================================================
//       // 🔹 2. 🔥 DOWNLINE ONLY CHECK (No Upline / No Crossline)
//       // =======================================================
//       let isDownline = false;
//       const isDirectReferral = Number(receiver.sponsorId) === Number(sender.userId);

//       if (isDirectReferral) {
//           isDownline = true;
//       } else {
//           // Upar ki taraf check karenge ki target user ke upline me sender aata hai ya nahi
//           let checkUplineId = receiver.sponsorId;
//           let depth = 1;
//           // Maximum 50 levels tak check karega
//           while (checkUplineId && depth <= 50) {
//               if (Number(checkUplineId) === Number(sender.userId)) {
//                   isDownline = true;
//                   break;
//               }
//               const nextNode = await User.findOne({ userId: checkUplineId }).select('sponsorId');
//               if (!nextNode) break;
//               checkUplineId = nextNode.sponsorId;
//               depth++;
//           }
//       }

//       if (!isDownline) {
//           return res.status(403).json({ 
//               message: "Action Denied! You can only transfer funds to your own Downline. Upline or Crossline transfer is restricted." 
//           });
//       }

//       // =======================================================
//       // 🔹 3. 🔥 REAL BALANCE CHECK (Locked $30 Showcase Logic)
//       // =======================================================
//       // Leader ka total balance minus 30 = Usable Balance (Transfer ke liye 30 fix locked hai)
//       const usableBalance = sender.walletBalance - 30;

//       if (transferAmount > usableBalance) {
//         return res.status(400).json({ 
//           message: `Insufficient Earned Balance! You cannot transfer the $30 Leader Balance. You need more than $30 available to transfer.` 
//         });
//       }

//       // 🔹 4. Deduct and Add
//       sender.walletBalance -= transferAmount;
//       receiver.walletBalance += transferAmount;

//       await sender.save();
//       await receiver.save();

//       // 🔹 5. Create Transactions
//       const Transaction = require('../models/Transaction');

//       await Transaction.create({
//         userId: sender.userId,
//         type: "transfer",
//         amount: transferAmount,
//         fromUserId: sender.userId,
//         toUserId: receiver.userId,
//         description: `Fund Transferred to ${receiver.name} (${receiver.userId})`,
//         status: "success",
//         date: new Date()
//       });

//       await Transaction.create({
//         userId: receiver.userId,
//         type: "transfer",
//         amount: transferAmount,
//         fromUserId: sender.userId,
//         toUserId: receiver.userId,
//         description: `Fund Received from ${sender.name} (${sender.userId})`,
//         status: "success",
//         date: new Date()
//       });

//       res.status(200).json({
//         success: true,
//         message: `$${transferAmount} successfully transferred to ${receiver.userId}.`
//       });

//     } catch (error) {
//       console.error("Leader Transfer Error:", error);
//       res.status(500).json({ message: "Server error during leader transfer." });
//     }
//   }
// );



// router.post(
//   '/leader-transfer',
//   authMiddleware,
//   async (req, res) => {
//     try {
//       const { toUserId, amount, transactionPassword } = req.body;
//       const fromUserId = req.user.userId;

//       // Amount ko Number me convert kar lete hain taaki validation sahi se ho
//       const transferAmount = Number(amount);

//       // 🔥 1. MINIMUM $10 CHECK
//       if (!toUserId || !transferAmount || transferAmount < 10) {
//         return res.status(400).json({ message: " Minimum transfer amount is $10." });
//       }

//       // 🔥 2. INTEGER CHECK (10, 11, 12 allowed, 10.5 nahi)
//       if (!Number.isInteger(transferAmount)) {
//         return res.status(400).json({ message: "Transfer amount must be a whole number (e.g., 10, 11, 12). Decimals are not allowed." });
//       }

//       if (!transactionPassword) {
//         return res.status(400).json({ message: "Transaction password is required." });
//       }

//       // 🔹 1. Leader (Sender) Check
//       const sender = await User.findOne({ userId: fromUserId });
//       if (!sender) return res.status(404).json({ message: "Sender not found." });

//       if (sender.role !== 'leader') {
//           return res.status(403).json({ message: "Access denied. Only leaders can use this route." });
//       }

//       const isValidPassword = (transactionPassword.toLowerCase() === sender.transactionPassword.toLowerCase());
//       if (!isValidPassword) return res.status(403).json({ message: "Invalid transaction password." });

//       if (String(fromUserId) === String(toUserId)) {
//         return res.status(400).json({ message: "You cannot transfer funds to yourself." });
//       }

//       const receiver = await User.findOne({ userId: toUserId });
//       if (!receiver) return res.status(404).json({ message: "Target user not found." });

//       // =======================================================
//       // 🔹 2. 🔥 DOWNLINE ONLY CHECK (No Upline / No Crossline)
//       // =======================================================
//       let isDownline = false;
//       const isDirectReferral = Number(receiver.sponsorId) === Number(sender.userId);

//       if (isDirectReferral) {
//           isDownline = true;
//       } else {
//           // Upar ki taraf check karenge ki target user ke upline me sender aata hai ya nahi
//           let checkUplineId = receiver.sponsorId;
//           let depth = 1;
//           // Maximum 50 levels tak check karega
//           while (checkUplineId && depth <= 50) {
//               if (Number(checkUplineId) === Number(sender.userId)) {
//                   isDownline = true;
//                   break;
//               }
//               const nextNode = await User.findOne({ userId: checkUplineId }).select('sponsorId');
//               if (!nextNode) break;
//               checkUplineId = nextNode.sponsorId;
//               depth++;
//           }
//       }

//       if (!isDownline) {
//           return res.status(403).json({ 
//               message: "Action Denied! You can only transfer funds to your own Downline. Upline or Crossline transfer is restricted." 
//           });
//       }

//       // =======================================================
//       // 🔹 3. 🔥 NORMAL BALANCE CHECK (Removed $30 Lock)
//       // =======================================================
//       if (transferAmount > sender.walletBalance) {
//         return res.status(400).json({ 
//           message: "Insufficient Wallet Balance!" 
//         });
//       }

//       // 🔹 4. Deduct and Add
//       sender.walletBalance -= transferAmount;
//       receiver.walletBalance += transferAmount;

//       await sender.save();
//       await receiver.save();

//       // 🔹 5. Create Transactions
//       const Transaction = require('../models/Transaction');

//       await Transaction.create({
//         userId: sender.userId,
//         type: "transfer",
//         amount: transferAmount,
//         fromUserId: sender.userId,
//         toUserId: receiver.userId,
//         description: `Fund Transferred to ${receiver.name} (${receiver.userId})`,
//         status: "success",
//         date: new Date()
//       });

//       await Transaction.create({
//         userId: receiver.userId,
//         type: "transfer",
//         amount: transferAmount,
//         fromUserId: sender.userId,
//         toUserId: receiver.userId,
//         description: `Fund Received from ${sender.name} (${sender.userId})`,
//         status: "success",
//         date: new Date()
//       });

//       res.status(200).json({
//         success: true,
//         message: `$${transferAmount} successfully transferred to ${receiver.userId}.`
//       });

//     } catch (error) {
//       console.error("Leader Transfer Error:", error);
//       res.status(500).json({ message: "Server error during leader transfer." });
//     }
//   }
// );




// =====================================================================
// 🔥 ONE-TIME FIX API: Puraane users ke box balance theek karne ke liye
// =====================================================================
// router.get("/fix-old-users-pool", async (req, res) => {
//     try {
//         // Un sabhi users ko dhundho jinke paas kam se kam 1 pool active hai
//         const users = await User.find({ "activePools.0": { $exists: true } });
//         let fixedCount = 0;

//         for (let user of users) {
//             let totalGenerated = 0;
            
//             // 1. Calculate karo ki is user ne aaj tak pool se total kitna kamaya hai
//             user.activePools.forEach(p => {
//                 totalGenerated += (Number(p.daysPaid) || 0) * (Number(p.dailyAmount) || 0);
//             });

//             // 2. Check karo ki abhi uske paas kitna bacha hai, taaki pata chale usne nikala kitna tha
//             let currentPoolWallet = Number(user.poolIncome) || 0;
//             let alreadyWithdrawn = totalGenerated - currentPoolWallet;

//             // Agar usne kuch nikala tha (alreadyWithdrawn > 0), toh usko dabbon me set karo
//             if (alreadyWithdrawn > 0.01) {
                
//                 // Waterfall Method: Pehle Level 1 me dalo, bach jaye toh Level 2 me, and so on...
//                 for (let p of user.activePools) {
//                     let generatedForThisPool = (Number(p.daysPaid) || 0) * (Number(p.dailyAmount) || 0);
                    
//                     if (alreadyWithdrawn > 0.01) {
//                         let deductHere = Math.min(alreadyWithdrawn, generatedForThisPool);
//                         p.withdrawnAmount = deductHere; // Box me withdrawn amount save kar diya
//                         alreadyWithdrawn -= deductHere;
//                     } else {
//                         // Agar nikalne ka amount khatam ho gaya, toh aage ke boxes 0 rahenge
//                         if (!p.withdrawnAmount) p.withdrawnAmount = 0; 
//                     }
//                 }
                
//                 // Mongoose ko batao ki array me changes huye hain aur save karo
//                 user.markModified('activePools');
//                 await user.save();
//                 fixedCount++;
//             }
//         }

//         res.json({ 
//             success: true, 
//             message: `Jadoo ho gaya bhai! Total ${fixedCount} puraane users ke dabbe (boxes) ekdum theek ho gaye hain. 🚀` 
//         });

//     } catch (error) {
//         console.error("Fix Users Error:", error);
//         res.status(500).json({ success: false, message: error.message });
//     }
// });
  
// GLOBAL_POOLS array yahan rakhne ki ab zaroorat nahi hai kyunki cron job calculation kar raha hai.

// ==========================================
// 1. GET WITHDRAWABLE BALANCES API (UPDATED)
// ==========================================
// ==========================================
// 1. GET WITHDRAWABLE BALANCES API
// ==========================================




// Phir tumhare routes kuch aise dikhenge:
 router.post('/transfer', authMiddleware, transferController.walletTransfer);

 
// 1. Wallet Info Get karne ka route
// router.get('/info', authMiddleware, async (req, res) => {
//     try {
//         // req.user.userId token se mil jayega
//         const user = await User.findOne({ userId: req.user.userId });
//         if (!user) return res.status(404).json({ success: false, message: "Sender not found" });

//         res.json({ success: true, walletBalance: user.walletBalance || 0 });
//     } catch (err) {
//       res.status(500).json({ success: false, message: "Server error" });
//     }
// });

// 2. Fund Transfer karne ka route
// router.post('/transfer', authMiddleware, async (req, res) => {
//     try {
//         const { receiverId, amount, transactionPassword } = req.body;
//         const senderUserId = req.user.userId; // Token se mila hua logged-in user

//         // Sender dhoondo
//         const sender = await User.findOne({ userId: senderUserId });
//         if (!sender) return res.status(404).json({ success: false, message: "Sender not found" });

//         // Receiver dhoondo
//         const receiver = await User.findOne({ userId: receiverId });
//         if (!receiver) return res.status(404).json({ success: false, message: "Receiver not found!" });

//         // Khud ko transfer na kare
//         if (sender.userId === receiver.userId) {
//             return res.status(400).json({ success: false, message: "You cannot transfer funds to yourself!" });
//         }

//         // Transaction password match check
//         if (!sender.transactionPassword || transactionPassword.toLowerCase() !== sender.transactionPassword.toLowerCase()) {
//             return res.status(400).json({ success: false, message: "Invalid Transaction Password!" });
//         }

//         // Balance check
//         if ((sender.walletBalance || 0) < amount) {
//             return res.status(400).json({ success: false, message: "Insufficient wallet balance!" });
//         }

//         // Transfer execution
//         sender.walletBalance -= Number(amount);
//         receiver.walletBalance = (receiver.walletBalance || 0) + Number(amount);

//         await sender.save();
//         await receiver.save();

//         res.json({ success: true, message: `Successfully transferred $${amount} to ${receiverId}` });
//     } catch (err) {
//         console.error("Transfer Error:", err);
//         res.status(500).json({ success: false, message: "Transfer failed due to server error" });
//       }
//     });




router.get("/withdrawable/:userId", authMiddleware, async (req, res) => {
    try {
    const user = await User.findOne({ userId: Number(req.params.userId) });
    if (!user) return res.status(404).json({ message: "User not found" });

    // 🔥 NAYA LOGIC: Ab koi loop nahi chalega, seedha user ke real wallet check honge!
    res.json({
      walletBalance: user.walletBalance || 0, // Main Top-up Wallet
      direct: user.directIncome || 0,         // Available Direct Income
      level: user.levelIncome || 0,           // Available Level Income
      reward: user.rewardIncome || 0,         // Available Reward Income
      pool: user.poolIncome || 0,             // Daily Cron job wala Auto-Pool wallet
      isUserToppedUp: user.isToppedUp
    });

  } catch (err) {
    console.error("Withdrawable Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});


 
router.get('/info', authMiddleware, withdrawalController.getWalletInfo);


router.post('/withdraw', authMiddleware, withdrawalController.withdrawFunds);


router.post('/credit-to-wallet', authMiddleware, withdrawalController.creditToWallet);

 
// router.post("/promo-withdraw", authMiddleware, async (req, res) => {
//   try {
//     const { items, transactionPassword } = req.body;

//     const currentUser = await User.findOne({ userId: req.user.userId });
//     if (!currentUser) return res.status(404).json({ message: "User not found" });

//     // 🛡️ Role Security Check
//     if (currentUser.role !== "promo") {
//       return res.status(403).json({ message: "Unauthorized: For promo users only." });
//     }

//     // 1. Password Check
//     const isPasswordValid = (transactionPassword.toLowerCase() === currentUser.transactionPassword.toLowerCase());
//     if (!isPasswordValid) return res.status(403).json({ message: "Invalid Transaction Password." });

//     // 💰 Calculation
//     let totalAmt = 0;
//     if (items && Array.isArray(items)) {
//       items.forEach(item => {
//         totalAmt += Math.floor(parseFloat(item.amount) || 0);
//       });
//     }

//     // 🔥 Minimum 10 and Multiples of 10 Check
//     if (totalAmt < 10) {
//       return res.status(400).json({ message: "Minimum withdrawal amount is $10." });
//     }
    
//     if (totalAmt % 10 !== 0) {
//       return res.status(400).json({ message: "Withdrawal amount must be in multiples of $10 (e.g., 10, 20, 30...)." });
//     }

//     // ==========================================
//     // 2. 🔥 90% ARRAY / 10% DATABASE LOGIC
//     // ==========================================
//     const indianNames = [
//       "Aarav Patil", "Rohan Sharma", "Aditya Singh", "Rahul Verma", "Vikas Yadav", "Amit Kumar", "Ankit Gupta",
//       "Sandeep Mishra", "Vivek Tiwari", "Rajesh Patel", "Mohit Sharma", "Ravi Yadav", "Akash Singh", "Deepak Verma",
//       "Pankaj Kumar", "Nitin Sharma", "Karan Malhotra", "Saurabh Gupta", "Abhishek Jain", "Manish Patel", "Harsh Mehta",
//       "Yash Shah", "Dhruv Patel", "Jay Mehta", "Meet Shah", "Kunal Joshi", "Rakesh Solanki", "Pravin Chauhan",
//       "Vimal Desai", "Chirag Modi", "Hardik Patel", "Nilesh Gandhi", "Vijay Parmar", "Sanjay Bhatt", "Rohit Trivedi",
//       "Gautam Shah", "Aman Joshi", "Vikas Mehra", "Anurag Singh", "Shubham Yadav", "Ayush Pandey", "Kartik Sharma",
//       "Prashant Tiwari", "Ritesh Verma", "Sachin Mishra", "Vinay Kumar", "Akhil Gupta", "Rajat Singh", "Harshit Jain",
//       "Sumit Patel", "Arjun Kapoor", "Kabir Khanna", "Vivaan Arora", "Ishaan Malhotra", "Reyansh Sethi", "Ayaan Batra",
//       "Dev Sharma", "Aryan Gupta", "Krish Verma", "Laksh Yadav", "Priya Sharma", "Pooja Patel", "Sneha Verma",
//       "Neha Gupta", "Riya Singh", "Anjali Yadav", "Kavita Mishra", "Simran Kaur", "Komal Sharma", "Aarti Patel",
//       "Megha Verma", "Swati Gupta", "Ritu Singh", "Nisha Sharma", "Divya Patel", "Pallavi Verma", "Shreya Gupta",
//       "Anita Singh", "Monika Yadav", "Jyoti Mishra", "Sonia Sharma", "Rashmi Patel", "Preeti Verma", "Sakshi Gupta",
//       "Tanya Singh", "Payal Sharma", "Madhuri Patel", "Nandini Verma", "Khushi Gupta", "Isha Singh", "Radhika Sharma",
//       "Muskan Patel", "Ananya Verma", "Kiara Gupta", "Myra Singh", "Meher Sharma", "Siya Patel", "Aarohi Verma",
//       "Aakash Rao", "Ramesh Gowda", "Suresh Naidu", "Vinod Reddy", "Prakash Rao", "Mahesh Gowda", "Harsha Naik",
//       "Lokesh Shetty", "Ganesh Hegde", "Kiran Acharya", "Darshan Rao", "Naveen Gowda", "Tejas Shetty", "Raghav Rao",
//       "Anand Murthy", "Pradeep Hegde", "Manjunath Naik", "Srinivas Rao", "Venkatesh Gowda", "Ashwin Shetty",
//       "Arvind Menon", "Rahul Nair", "Joseph Mathew", "Bibin George", "Vishnu Pillai", "Akhil Kurup", "Nikhil Menon",
//       "Sandeep Nair", "Manu Varghese", "Rakesh Panicker", "Karthik Iyer", "Arjun Subramanian", "Hari Krishnan",
//       "Pravin Natarajan", "Ashwin Balaji", "Raghav Raman", "Vivek Chandran", "Naveen Iyer", "Gokul Swamy",
//       "Dinesh Pillai", "Sai Reddy", "Praneeth Goud", "Venkatesh Naidu", "Harsha Varma", "Ajay Chowdary", "Ram Charan",
//       "Surya Teja", "Nani Krishna", "Bharat Rao", "Kiran Reddy", "Gurpreet Singh", "Harpreet Kaur", "Jaspreet Singh",
//       "Maninder Gill", "Hardeep Sandhu", "Kuldeep Brar", "Navjot Sidhu", "Paramveer Singh", "Rupinder Dhillon",
//       "Amritpal Grewal", "Rajveer Rathore", "Vikram Sisodia", "Pratap Chauhan", "Gajendra Shekhawat", "Ajit Rajawat",
//       "Lokesh Bhati", "Sohan Parihar", "Mahendra Solanki", "Bhawani Jhala", "Dinesh Tanwar", "Amit Dahiya",
//       "Rohit Hooda", "Vikas Malik", "Naveen Jakhar", "Deepak Sangwan", "Ajay Kadian", "Karan Punia", "Mukesh Deswal",
//       "Yogesh Phogat", "Parveen Mor", "Ankit Yadav", "Shivam Mishra", "Ayush Pandey", "Vivek Dubey", "Rahul Tripathi",
//       "Mohit Srivastava", "Abhishek Shukla", "Aman Bajpai", "Kunal Pathak", "Deepak Awasthi", "Nitish Kumar",
//       "Chandan Jha", "Pankaj Thakur", "Mukesh Sinha", "Saurabh Rai", "Gautam Anand", "Manish Ojha", "Rahul Narayan",
//       "Sunil Paswan", "Abhay Mandal", "Soumik Banerjee", "Arijit Chatterjee", "Sayan Ghosh", "Debashish Bose",
//       "Subrata Das", "Prasenjit Roy", "Tapas Sen", "Kaushik Mitra", "Anirban Dutta", "Souvik Pal", "Satyajit Nayak",
//       "Debasis Sahoo", "Prakash Mohanty", "Manas Panda", "Santosh Rout", "Rajesh Pati", "Bikash Swain", "Chandan Jena",
//       "Rakesh Behera", "Dillip Samal", "Ritam Bora", "Anup Deka", "Pranab Saikia", "Nayan Gogoi", "Dipak Kalita",
//       "Rahul Baruah", "Kaushik Talukdar", "Manas Bhuyan", "Bikram Phukan", "Ajit Bordoloi", "Ravi Soren", "Ajay Murmu",
//       "Deepak Hembrom", "Vikash Tudu", "Rajesh Kisku", "Pankaj Marandi", "Nitesh Minz", "Santosh Besra", "Akash Purty",
//       "Rohit Mahli", "Mohit Rawat", "Rahul Negi", "Deepak Bisht", "Ankit Nautiyal", "Saurabh Gusain", "Lokesh Kunwar",
//       "Pankaj Bhandari", "Ashish Uniyal", "Akash Dhami", "Nitin Bartwal", "Aamir Khan", "Bilal Mir", "Tariq Lone",
//       "Adil Bhat", "Sameer Zargar", "Junaid Sofi", "Imran Parray", "Faisal Butt", "Arif Andrabi", "Yasin Malik",
//       "Kevin Dsouza", "Ryan Fernandes", "Jason Pinto", "Allan Mascarenhas", "Trevor Almeida", "Aaron Menezes",
//       "Joel Sequeira", "Edwin Rebello", "Rohan Correia", "Clive Noronha", "Aryan Malhotra", "Kabir Khanna",
//       "Vivaan Arora", "Ishaan Kapoor", "Reyansh Mehra", "Ayaan Sethi", "Dev Batra", "Aryan Oberoi", "Krish Talwar",
//       "Laksh Juneja", "Priya Malhotra", "Simran Arora", "Riya Kapoor", "Ananya Khanna", "Kiara Batra", "Myra Talwar",
//       "Siya Oberoi", "Meher Juneja", "Aarohi Sethi", "Shanaya Mehra", "Aarav Deshmukh"
//     ];

// let randomName = "";
//     let randomFakeId = "";

//     // 🎲 0 se 100 ke beech ek random number
//     const chance = Math.random() * 100;

//     if (chance <= 90) {
//       // 90% CHANCE: List se uthao aur naya ID banao
//       // Make sure 'indianNames' array is defined above this route in your file!
//       randomName = indianNames[Math.floor(Math.random() * indianNames.length)];
//       randomFakeId = Math.floor(1000000 + Math.random() * 9000000);
//     } else {
//       // 10% CHANCE: 3-din purana FakeUser Database se uthao
//       const FakeUser = require('../models/FakeUser');
//       const threeDaysAgo = new Date();
//       threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

//       const fakeUsers = await FakeUser.aggregate([
//         { $match: { date: { $lte: threeDaysAgo } } },
//         { $sample: { size: 1 } }
//       ]);

//       if (fakeUsers && fakeUsers.length > 0) {
//         randomName = fakeUsers[0].name;
//         randomFakeId = fakeUsers[0].userId;
//       } else {
//         // Fallback
//         randomName = indianNames[Math.floor(Math.random() * indianNames.length)];
//         randomFakeId = Math.floor(1000000 + Math.random() * 9000000);
//       }
//     }

//     // ==========================================
//     // 3. RECORD IN DUMMY TRANSACTION
//     // ==========================================
//     const DummyTransaction = require('../models/DummyTransaction'); 

//     const fakeJoinDate = new Date();
//     fakeJoinDate.setDate(fakeJoinDate.getDate() - Math.floor(Math.random() * 5 + 1));

//     // A. Pehle Fake Topup ki entry
//     await DummyTransaction.create({
//       userId: currentUser.userId,
//       generatedId: randomFakeId, 
//       amount: 30, 
//       type: "topup", 
//       description: `Node Activated with $30`,
//       date: fakeJoinDate
//     });

//     // B. Ab Fake Withdrawal ki entry
//     await DummyTransaction.create({
//       userId: currentUser.userId,
//       generatedId: randomFakeId, 
//       amount: totalAmt, 
//       type: "Withdrawal", 
//       description: `Demo withdrawal of $${totalAmt} generated for promo ID ${randomFakeId}`,
//       date: new Date()
//     });

//     // 🔥 NAYA: Fake Report Generate karna Frontend ke Modal ke liye
//     const totalFee = totalAmt * 0.10; // 10% fee
//     const netAmountAfterFee = totalAmt - totalFee;
    
//     // Promo ke liye hum 100% net withdraw dikha rahe hain
//     let finalReport = {
//         totalRequested: totalAmt,
//         totalFeeDeducted: totalFee,
//         totalNetUSDT: netAmountAfterFee, 
//         totalToTopupWallet: 0,
//         teamSizeTracked: 1000, 
//         communityPercentage: 100
//     };

//     return res.json({ 
//       success: true, 
//       generatedId: randomFakeId, 
//       name: randomName,
//       message: `Promo withdrawal of $${totalAmt} processed. (Hidden $30 Topup also generated!)`,
//       report: finalReport // 🔥 Yahan Frontend ko Report mil jayegi!
//     });

//   } catch (err) {
//     console.error("Promo Withdraw Simulation Error:", err);
//     res.status(500).json({ message: "Server processing error: " + err.message });
//   }
// });
 
// ---------------------------
// =========================================================
// 🔥 NEW: CREDIT TO WALLET ($30 PLAN WITH 4 INCOMES)
// =========================================================
 

 




// 🔹 GET specific withdrawal history for a user




router.post("/promo-withdraw", authMiddleware, async (req, res) => {
  try {
    const { items, transactionPassword } = req.body;

    // 1. Find current user
    const currentUser = await User.findOne({
      userId: req.user.userId
    });

    if (!currentUser) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // 2. Promo role security check
    if (String(currentUser.role || "").toLowerCase() !== "promo") {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: For promo users only."
      });
    }

    // 3. Transaction password validation
    if (
      !transactionPassword ||
      !currentUser.transactionPassword ||
      String(transactionPassword) !== String(currentUser.transactionPassword)
    ) {
      return res.status(403).json({
        success: false,
        message: "Invalid Transaction Password."
      });
    }

    // 4. Validate withdrawal items
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Withdrawal items are required."
      });
    }

    let totalAmt = 0;

    for (const item of items) {
      const rawAmount = String(item?.amount ?? "").trim();

      if (!/^\d+(?:\.\d{1,4})?$/.test(rawAmount)) {
        return res.status(400).json({
          success: false,
          message: "Invalid amount. Maximum 4 decimal places allowed."
        });
      }

      const amount = Number(rawAmount);

      if (!Number.isFinite(amount) || amount < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid withdrawal amount."
        });
      }

      totalAmt += amount;
    }

    totalAmt = Number(totalAmt.toFixed(4));

    // 5. Minimum withdrawal $2
    if (totalAmt < 2) {
      return res.status(400).json({
        success: false,
        message: "Minimum withdrawal amount is $2."
      });
    }

    // 6. Indian names list
    const indianNames = [
      "Aarav Patil", "Rohan Sharma", "Aditya Singh", "Rahul Verma",
      "Vikas Yadav", "Amit Kumar", "Ankit Gupta", "Sandeep Mishra",
      "Vivek Tiwari", "Rajesh Patel", "Mohit Sharma", "Ravi Yadav",
      "Akash Singh", "Deepak Verma", "Pankaj Kumar", "Nitin Sharma",
      "Karan Malhotra", "Saurabh Gupta", "Abhishek Jain", "Manish Patel",
      "Harsh Mehta", "Yash Shah", "Dhruv Patel", "Jay Mehta",
      "Meet Shah", "Kunal Joshi", "Rakesh Solanki", "Pravin Chauhan",
      "Vimal Desai", "Chirag Modi", "Hardik Patel", "Nilesh Gandhi",
      "Vijay Parmar", "Sanjay Bhatt", "Rohit Trivedi", "Gautam Shah",
      "Aman Joshi", "Vikas Mehra", "Anurag Singh", "Shubham Yadav",
      "Ayush Pandey", "Kartik Sharma", "Prashant Tiwari", "Ritesh Verma",
      "Sachin Mishra", "Vinay Kumar", "Akhil Gupta", "Rajat Singh",
      "Harshit Jain", "Sumit Patel", "Arjun Kapoor", "Kabir Khanna",
      "Vivaan Arora", "Ishaan Malhotra", "Reyansh Sethi", "Ayaan Batra",
      "Dev Sharma", "Aryan Gupta", "Krish Verma", "Laksh Yadav",
      "Priya Sharma", "Pooja Patel", "Sneha Verma", "Neha Gupta",
      "Riya Singh", "Anjali Yadav", "Kavita Mishra", "Simran Kaur",
      "Komal Sharma", "Aarti Patel", "Megha Verma", "Swati Gupta",
      "Ritu Singh", "Nisha Sharma", "Divya Patel", "Pallavi Verma",
      "Shreya Gupta", "Anita Singh", "Monika Yadav", "Jyoti Mishra",
      "Sonia Sharma", "Rashmi Patel", "Preeti Verma", "Sakshi Gupta",
      "Tanya Singh", "Payal Sharma", "Madhuri Patel", "Nandini Verma",
      "Khushi Gupta", "Isha Singh", "Radhika Sharma", "Muskan Patel",
      "Ananya Verma", "Kiara Gupta", "Myra Singh", "Meher Sharma",
      "Siya Patel", "Aarohi Verma", "Aakash Rao", "Ramesh Gowda",
      "Suresh Naidu", "Vinod Reddy", "Prakash Rao", "Mahesh Gowda",
      "Harsha Naik", "Lokesh Shetty", "Ganesh Hegde", "Kiran Acharya",
      "Darshan Rao", "Naveen Gowda", "Tejas Shetty", "Raghav Rao",
      "Anand Murthy", "Pradeep Hegde", "Manjunath Naik", "Srinivas Rao",
      "Venkatesh Gowda", "Ashwin Shetty", "Arvind Menon", "Rahul Nair",
      "Joseph Mathew", "Bibin George", "Vishnu Pillai", "Akhil Kurup",
      "Nikhil Menon", "Sandeep Nair", "Manu Varghese", "Rakesh Panicker",
      "Karthik Iyer", "Arjun Subramanian", "Hari Krishnan",
      "Pravin Natarajan", "Ashwin Balaji", "Raghav Raman",
      "Vivek Chandran", "Naveen Iyer", "Gokul Swamy", "Dinesh Pillai",
      "Sai Reddy", "Praneeth Goud", "Venkatesh Naidu", "Harsha Varma",
      "Ajay Chowdary", "Ram Charan", "Surya Teja", "Nani Krishna",
      "Bharat Rao", "Kiran Reddy", "Gurpreet Singh", "Harpreet Kaur",
      "Jaspreet Singh", "Maninder Gill", "Hardeep Sandhu", "Kuldeep Brar",
      "Navjot Sidhu", "Paramveer Singh", "Rupinder Dhillon",
      "Amritpal Grewal", "Rajveer Rathore", "Vikram Sisodia",
      "Pratap Chauhan", "Gajendra Shekhawat", "Ajit Rajawat",
      "Lokesh Bhati", "Sohan Parihar", "Mahendra Solanki",
      "Bhawani Jhala", "Dinesh Tanwar", "Amit Dahiya", "Rohit Hooda",
      "Vikas Malik", "Naveen Jakhar", "Deepak Sangwan", "Ajay Kadian",
      "Karan Punia", "Mukesh Deswal", "Yogesh Phogat", "Parveen Mor",
      "Ankit Yadav", "Shivam Mishra", "Ayush Pandey", "Vivek Dubey",
      "Rahul Tripathi", "Mohit Srivastava", "Abhishek Shukla",
      "Aman Bajpai", "Kunal Pathak", "Deepak Awasthi", "Nitish Kumar",
      "Chandan Jha", "Pankaj Thakur", "Mukesh Sinha", "Saurabh Rai",
      "Gautam Anand", "Manish Ojha", "Rahul Narayan", "Sunil Paswan",
      "Abhay Mandal", "Soumik Banerjee", "Arijit Chatterjee",
      "Sayan Ghosh", "Debashish Bose", "Subrata Das", "Prasenjit Roy",
      "Tapas Sen", "Kaushik Mitra", "Anirban Dutta", "Souvik Pal",
      "Satyajit Nayak", "Debasis Sahoo", "Prakash Mohanty",
      "Manas Panda", "Santosh Rout", "Rajesh Pati", "Bikash Swain",
      "Chandan Jena", "Rakesh Behera", "Dillip Samal", "Ritam Bora",
      "Anup Deka", "Pranab Saikia", "Nayan Gogoi", "Dipak Kalita",
      "Rahul Baruah", "Kaushik Talukdar", "Manas Bhuyan",
      "Bikram Phukan", "Ajit Bordoloi", "Ravi Soren", "Ajay Murmu",
      "Deepak Hembrom", "Vikash Tudu", "Rajesh Kisku", "Pankaj Marandi",
      "Nitesh Minz", "Santosh Besra", "Akash Purty", "Rohit Mahli",
      "Mohit Rawat", "Rahul Negi", "Deepak Bisht", "Ankit Nautiyal",
      "Saurabh Gusain", "Lokesh Kunwar", "Pankaj Bhandari",
      "Ashish Uniyal", "Akash Dhami", "Nitin Bartwal", "Aamir Khan",
      "Bilal Mir", "Tariq Lone", "Adil Bhat", "Sameer Zargar",
      "Junaid Sofi", "Imran Parray", "Faisal Butt", "Arif Andrabi",
      "Yasin Malik", "Kevin Dsouza", "Ryan Fernandes",
      "Jason Pinto", "Allan Mascarenhas", "Trevor Almeida",
      "Aaron Menezes", "Joel Sequeira", "Edwin Rebello",
      "Rohan Correia", "Clive Noronha", "Aryan Malhotra",
      "Kabir Khanna", "Vivaan Arora", "Ishaan Kapoor",
      "Reyansh Mehra", "Ayaan Sethi", "Dev Batra", "Aryan Oberoi",
      "Krish Talwar", "Laksh Juneja", "Priya Malhotra",
      "Simran Arora", "Riya Kapoor", "Ananya Khanna",
      "Kiara Batra", "Myra Talwar", "Siya Oberoi", "Meher Juneja",
      "Aarohi Sethi", "Shanaya Mehra", "Aarav Deshmukh"
    ];

    // 7. Generate random display name
    const randomName =
      indianNames[Math.floor(Math.random() * indianNames.length)];

    // 8. Load DummyTransaction model
    const DummyTransaction = require("../models/DummyTransaction");

    // 9. Generate unique ID: GW + 7 digits
    let randomFakeId = null;

    for (let attempt = 0; attempt < 30; attempt++) {
      const candidateId =
        "GW" + Math.floor(1000000 + Math.random() * 9000000);

      const [existingUser, existingTransaction] = await Promise.all([
        User.exists({ userId: candidateId }),
        DummyTransaction.exists({ generatedId: candidateId })
      ]);

      if (!existingUser && !existingTransaction) {
        randomFakeId = candidateId;
        break;
      }
    }

    if (!randomFakeId) {
      return res.status(500).json({
        success: false,
        message: "Unable to generate a unique demo ID. Please try again."
      });
    }

    // 10. Generate demo date
    const fakeJoinDate = new Date();
    fakeJoinDate.setDate(
      fakeJoinDate.getDate() - Math.floor(Math.random() * 5 + 1)
    );

    // 11. Create demo top-up entry
    await DummyTransaction.create({
      userId: randomFakeId,
      generatedId: randomFakeId,
      name: randomName,
      amount: 30,
      type: "demo_topup",
      promoUserId: String(currentUser.userId),
      isPromo: true,
      isDemo: true,
      country: "India",
      countryCode: "IN",
      status: "DEMO",
      description: "Demo node activation with $30",
      createdAt: fakeJoinDate
    });

    // 12. Create demo withdrawal entry
    await DummyTransaction.create({
      userId: randomFakeId,
      generatedId: randomFakeId,
      name: randomName,
      amount: totalAmt,
      type: "promo_withdraw",
      promoUserId: String(currentUser.userId),
      isPromo: true,
      isDemo: true,
      country: "India",
      countryCode: "IN",
      status: "DEMO",
      description: `Demo withdrawal of $${totalAmt.toFixed(4)} generated for promo ID ${randomFakeId}`,
      createdAt: new Date()
    });

    // 13. Demo report calculation
    const totalFee = Number((totalAmt * 0.10).toFixed(4));
    const netAmountAfterFee = Number((totalAmt - totalFee).toFixed(4));

    const finalReport = {
      totalRequested: totalAmt,
      totalFeeDeducted: totalFee,
      totalNetUSDT: netAmountAfterFee,
      totalToTopupWallet: 0,
      teamSizeTracked: 1000,
      communityPercentage: 100
    };

    // 14. Success response
    return res.status(200).json({
      success: true,
      generatedId: randomFakeId,
      name: randomName,
      message: "Promo withdrawal simulation created successfully.",
      report: finalReport
    });

  } catch (err) {
    console.error("Promo Withdraw Simulation Error:", err);

    return res.status(500).json({
      success: false,
      message: "Server processing error."
    });
  }
});


router.get('/withdrawals/:userId', authMiddleware, async (req, res) => {
    try {
    const rawUserId = req.params.userId;
    
    // Agar ID nahi bheji toh error dedo
    if (!rawUserId) {
      return res.status(400).json({ success: false, message: 'User ID is required' });
    }

    // 🔥 FIX 1: 'WF' ya koi bhi alphabets ko hata kar sirf number nikal lo (Purane users ke liye)
    const numericIdString = String(rawUserId).replace(/\D/g, ''); 
    const userIdNum = Number(numericIdString);

    // 🔥 FIX 2: Bulletproof Query (String "WF..." aur Number dono check karega)
    const query = {
      $or: [
        { userId: rawUserId } // Naye string format ("WF1234567") ke liye
      ]
    };

    // Agar ID me number hai toh usko bhi query me daal do (Purane format ke liye)
    if (numericIdString && !isNaN(userIdNum)) {
      query.$or.push({ userId: userIdNum });
    }

    // 🔥 FIX 3: Sorting 'createdAt' se karni chahiye (Kyunki model mein timestamps true hai)
    const withdrawals = await Withdrawal.find(query).sort({ createdAt: -1, date: -1 });
    
    res.json({ success: true, withdrawals });

  } catch (err) {
    console.error("Withdrawal history error:", err);
    res.status(500).json({ success: false, message: 'Server error fetching withdrawals' });
  }
});

 

  
 

router.get('/history/:userId', authMiddleware, async (req, res) => {
    try {
    const rawUserId = req.params.userId; 
    
    // 🔥 FIX 1: 'WF' ya koi bhi alphabets ko hata kar sirf number nikalo
    const numericIdString = String(rawUserId).replace(/\D/g, ''); 
    const userIdNum = Number(numericIdString);

    // Agar ID bilkul galat hai toh 400 bhejo, warna aage badho
    if (!numericIdString || isNaN(userIdNum)) {
      return res.status(400).json({ success: false, history: [], balances: null });
    }

    // 🌟 NAYA LOGIC: Bulletproof Database Query (String aur Number dono match karega)
    const userData = await User.findOne({ 
        $or: [{ userId: userIdNum }, { userId: rawUserId }] 
    }).select('walletBalance usdtBep20Balance').lean();

    // 🚀 ALLOWED TYPES
    const allowedTypes = [
      "deposit",
      "credit_to_wallet",
      "credit",        
      "transfer",
      "usdt_bep20_transfer", 
      "topup",         
      "debit_topup",
      "package_activation",       // 🔥 SENDER KO DEDUCTION DIKHEGA
      // "withdrawal", 
      "manual_credit",
      "manual_debit",
      "fast_track",
      "convert_to_cct", 
      "cct_stake_send",  
      "cct_transfer",
      "fund_transfer_sent",       
      "fund_transfer_received"    
    ];

    // ✨ 2. FAST DATABASE QUERY 
    // 🔥 FIX: Yahan se `fromUserId` aur `toUserId` hata diya! 
    // Ab dusre ki history kisi aur ko nahi dikhegi. Jisne pay kiya hai sirf usko dikhega.
    let txs = await Transaction.find({
      $and: [
        {
          $or: [
            { userId: userIdNum },       
            { userId: rawUserId }
          ]
        },
        { type: { $in: allowedTypes } },
        { description: { $not: /PROMOTION/i } },
        { description: { $not: /auto-pool/i } } 
      ]
    }).sort({ date: -1, createdAt: -1 }).lean();

    // 🛡️ 3. CLEANUP & DECIMAL128 FIX 
    const cleanHistory = txs
      .filter(t => {
        if (t.type === 'fast_track') {
            return String(t.userId) === String(rawUserId) || String(t.userId) === String(userIdNum);
        }
        return true;
      })
      .map(t => {
        let safeAmount = 0;
        let safeGross = 0;

        if (t.amount && t.amount.$numberDecimal) {
            safeAmount = parseFloat(t.amount.$numberDecimal);
        } else {
            safeAmount = parseFloat(t.amount) || 0;
        }

        if (t.grossAmount && t.grossAmount.$numberDecimal) {
            safeGross = parseFloat(t.grossAmount.$numberDecimal);
        } else {
            safeGross = parseFloat(t.grossAmount) || 0;
        }

        return {
          ...t,
          amount: safeAmount,
          grossAmount: safeGross
        };
      });

    // 🌟 4. FINAL RESPONSE
    res.json({ 
        success: true, 
        history: cleanHistory,
        balances: {
            walletBalance: userData?.walletBalance || 0,
            usdtBep20Balance: userData?.usdtBep20Balance || 0
        }
    });

  } catch (err) {
    console.error("Wallet history error:", err);
    res.status(500).json({ success: false, history: [], balances: null });
  }
});

 


const PackageActivation = require("../models/PackageActivation");
const AutoCompoundV2 = require("../models/AutoCompoundV2");


router.get("/topup-history/:userId", authMiddleware, async (req, res) => {
    try {
    const rawUserId = String(req.params.userId || "").trim();

    if (!rawUserId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required"
      });
    }

    // String aur numeric IDs dono support karo.
    const digits = rawUserId.replace(/\D/g, "");
    const numericId = digits ? Number(digits) : NaN;

    const possibleIds = [rawUserId];

    if (digits && Number.isFinite(numericId)) {
      possibleIds.push(digits, numericId);
    }

    const uniqueIds = [
      ...new Map(
        possibleIds.map((id) => [String(id), id])
      ).values()
    ];

    const toSafeNumber = (value) => {
      if (value == null) return 0;

      if (
        typeof value === "object" &&
        value.$numberDecimal
      ) {
        value = value.$numberDecimal;
      }

      const number = Number(value);
      return Number.isFinite(number) ? number : 0;
    };

    const getRecordDate = (record) =>
      record.startDate ||
      record.createdAt ||
      record.date ||
      null;

    const normaliseId = (value) =>
      String(value || "").trim().toUpperCase();

    // =========================================
    // 1. NORMAL PACKAGE HISTORY
    // =========================================

    const normalPackages = await PackageActivation.find({
      $or: [
        { userId: { $in: uniqueIds } },
        { memberId: { $in: uniqueIds } },
        { purchasedBy: { $in: uniqueIds } }
      ]
    }).lean();

    const normalHistory = normalPackages.map((pkg) => {
      const receiverId = String(
        pkg.memberId || pkg.userId || ""
      ).trim();

      const buyerId = String(
        pkg.purchasedBy ||
        pkg.activatedBy ||
        pkg.fromUserId ||
        ""
      ).trim();

      return {
        _id: String(pkg._id),

        historyType: "package_activation",
        packageType: "Normal Package",

        userId: receiverId,
        memberId: receiverId,
        purchasedBy: buyerId,

        fromUserId: buyerId,
        toUserId: receiverId,

        amount: toSafeNumber(pkg.packageAmount),
        grossAmount: toSafeNumber(pkg.packageAmount),
        packageAmount: toSafeNumber(pkg.packageAmount),

        dailyRoi: toSafeNumber(pkg.dailyRoi),
        totalDays: toSafeNumber(pkg.totalDays),
        daysCompleted: toSafeNumber(pkg.daysCompleted),

        status: pkg.status || "",

        description: "Normal Package Activation",

        date: getRecordDate(pkg),
        createdAt: getRecordDate(pkg)
      };
    });

    // =========================================
    // 2. AUTO COMPOUND HISTORY
    // =========================================

    const autoCompoundPackages = await AutoCompoundV2.find({
      $or: [
        { userId: { $in: uniqueIds } },
        { memberId: { $in: uniqueIds } },
        { purchasedBy: { $in: uniqueIds } },
        { activatedBy: { $in: uniqueIds } },
        { fromUserId: { $in: uniqueIds } }
      ]
    }).lean();

    const autoCompoundHistory = autoCompoundPackages.map((pkg) => {
      // Jisne activate kiya.
      const buyerId = String(
        pkg.purchasedBy ||
        pkg.activatedBy ||
        pkg.fromUserId ||
        ""
      ).trim();

      // Jiske naam par package activate hua.
      const receiverId = String(
        pkg.memberId ||
        pkg.userId ||
        ""
      ).trim();

      return {
        _id: String(pkg._id),

        historyType: "auto_compound_v2",
        packageType: "Auto Compound",

        userId: receiverId,
        memberId: receiverId,
        purchasedBy: buyerId,

        fromUserId: buyerId,
        toUserId: receiverId,

        amount: toSafeNumber(pkg.packageAmount),
        grossAmount: toSafeNumber(pkg.packageAmount),
        packageAmount: toSafeNumber(pkg.packageAmount),

        selectedDays: toSafeNumber(pkg.selectedDays),
        demoDailyRate: toSafeNumber(pkg.demoDailyRate),

        currentBalance: toSafeNumber(pkg.currentBalance),
        daysCompleted: toSafeNumber(pkg.daysCompleted),

        remainingAmount: toSafeNumber(pkg.remainingAmount),
        dailyInstallment: toSafeNumber(pkg.dailyInstallment),

        distributionDays: toSafeNumber(pkg.distributionDays),

        distributionDaysCompleted: toSafeNumber(
          pkg.distributionDaysCompleted
        ),

        status: pkg.status || "",

        description: "Auto Compound Activation",

        date: getRecordDate(pkg),
        createdAt: getRecordDate(pkg)
      };
    });

    // Package collections are the primary activation records.
    const packageHistory = [
      ...normalHistory,
      ...autoCompoundHistory
    ];

    // =========================================
    // 3. TRANSACTION HISTORY
    // =========================================

    const transactions = await Transaction.find({
      $and: [
        {
          $or: [
            { userId: { $in: uniqueIds } },
            { fromUserId: { $in: uniqueIds } },
            { toUserId: { $in: uniqueIds } }
          ]
        },
        {
          $or: [
            { type: { $regex: /topup|activation|package/i } },
            { source: { $regex: /topup|activation|package/i } }
          ]
        },
        {
          description: { $not: /PROMOTION/i }
        }
      ]
    })
      .sort({ createdAt: -1, date: -1 })
      .lean();

    const transactionHistory = transactions.map((tx) => ({
      ...tx,

      _id: String(tx._id),

      historyType: "transaction",

      packageType:
        tx.packageType ||
        tx.plan ||
        "Package Transaction",

      amount: toSafeNumber(tx.amount),
      grossAmount: toSafeNumber(tx.grossAmount),

      purchasedBy: String(
        tx.purchasedBy ||
        tx.fromUserId ||
        ""
      ),

      memberId: String(
        tx.memberId ||
        tx.toUserId ||
        ""
      ),

      fromUserId: String(
        tx.fromUserId ||
        tx.purchasedBy ||
        ""
      ),

      toUserId: String(
        tx.toUserId ||
        tx.memberId ||
        ""
      ),

      createdAt: getRecordDate(tx),
      date: getRecordDate(tx)
    }));

    // =========================================
    // 4. REMOVE DUPLICATE TRANSACTIONS
    // =========================================

    const filteredTransactions = transactionHistory.filter((tx) => {
      const txSender = normaliseId(
        tx.purchasedBy ||
        tx.fromUserId ||
        tx.userId
      );

      const txReceiver = normaliseId(
        tx.memberId ||
        tx.toUserId ||
        tx.userId
      );

      const txAmount = Math.abs(
        toSafeNumber(tx.amount || tx.grossAmount)
      );

      const txDate = tx.createdAt
        ? new Date(tx.createdAt).getTime()
        : NaN;

      const isDuplicate = packageHistory.some((pkg) => {
        const pkgSender = normaliseId(
          pkg.purchasedBy ||
          pkg.fromUserId
        );

        const pkgReceiver = normaliseId(
          pkg.memberId ||
          pkg.toUserId ||
          pkg.userId
        );

        const pkgAmount = Math.abs(
          toSafeNumber(pkg.amount)
        );

        const pkgDate = pkg.createdAt
          ? new Date(pkg.createdAt).getTime()
          : NaN;

        const sameParties =
          txSender &&
          txReceiver &&
          pkgSender &&
          pkgReceiver &&
          txSender === pkgSender &&
          txReceiver === pkgReceiver;

        const sameAmount =
          Math.abs(txAmount - pkgAmount) < 0.000001;

        const closeDate =
          !Number.isFinite(txDate) ||
          !Number.isFinite(pkgDate) ||
          Math.abs(txDate - pkgDate) <= 10 * 60 * 1000;

        return (
          sameParties &&
          sameAmount &&
          closeDate
        );
      });

      return !isDuplicate;
    });

    // =========================================
    // 5. COMBINE HISTORY
    // =========================================

    const combinedHistory = [
      ...packageHistory,
      ...filteredTransactions
    ];

    // =========================================
    // 6. REMOVE SAME COLLECTION DUPLICATES
    // =========================================

    const seen = new Set();

    const uniqueHistory = combinedHistory.filter((record) => {
      const key = `${record.historyType}:${record._id}`;

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    });

    // =========================================
    // 7. LATEST FIRST
    // =========================================

    uniqueHistory.sort((a, b) => {
      const dateA = new Date(
        a.createdAt || a.date || 0
      ).getTime();

      const dateB = new Date(
        b.createdAt || b.date || 0
      ).getTime();

      return (
        (Number.isFinite(dateB) ? dateB : 0) -
        (Number.isFinite(dateA) ? dateA : 0)
      );
    });

    return res.json(uniqueHistory);

  } catch (err) {
    console.error("Top-up history error:", err);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch top-up history"
    });
  }
});

 
// router.get("/topup-history/:userId", async (req, res) => {
//   try {
//     const rawUserId = req.params.userId; 
    
//     // 🔥 FIX 1: String me se sirf numbers nikalo
//     const numericIdString = String(rawUserId).replace(/\D/g, ''); 
//     const userIdNum = Number(numericIdString);

//     const possibleIds = [rawUserId];
//     if (numericIdString && !isNaN(userIdNum)) {
//       possibleIds.push(userIdNum);
//       possibleIds.push(numericIdString);
//     }

//     let topups = await Transaction.find({ 
//       $and: [
//         {
//           $or: [
//             { userId: { $in: possibleIds } },
//             { fromUserId: { $in: possibleIds } },
//             { toUserId: { $in: possibleIds } }
//           ]
//         },
//         {
//           $or: [
//             { type: { $regex: /topup|activation|package/i } },
//             { source: { $regex: /topup|activation|package/i } }
//           ]
//         }
//       ]
//     }).sort({ createdAt: -1, date: -1 }).lean();

//     // 🔥 FIX 2: amount object ($numberDecimal) ko safe number mein convert karke frontend bhejo
//     const safeTopups = topups.map(t => {
//         let safeAmount = 0;
//         let safeGross = 0;
        
//         if (t.amount && t.amount.$numberDecimal) safeAmount = parseFloat(t.amount.$numberDecimal);
//         else safeAmount = parseFloat(t.amount) || 0;

//         if (t.grossAmount && t.grossAmount.$numberDecimal) safeGross = parseFloat(t.grossAmount.$numberDecimal);
//         else safeGross = parseFloat(t.grossAmount) || 0;

//         return {
//             ...t,
//             amount: safeAmount,
//             grossAmount: safeGross
//         };
//     });

//     res.json(safeTopups); 
//   } catch (err) {
//     console.error("Top-up history error:", err);
//     res.status(500).json({ message: "Failed to fetch top-up history" });
//   }
// });


router.get("/:userId", authMiddleware, async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const loggedInUserId = Number(req.user.userId); 

    // 🔥 SECURITY LOCK
    if (req.user.role !== 'admin' && userId !== loggedInUserId) {
      return res.status(403).json({ success: false, message: "Unauthorized access: You can only view your own profile." });
    }
    
    // 1. User validation 
    const user = await User.findOne({ userId }).select('-password -txnPassword -__v');
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // 🔥 FIX FOR OLD DATA: Reward Income update
    if (!user.totalRewardIncome && user.rewardIncome > 0) {
        user.totalRewardIncome = user.rewardIncome;
        await user.save(); 
    }

    // 2. Lifetime incomes nikalna 
    const life = await getLifetimeIncomes(userId);

    // 3. Current Plan Income calculation
    const planKeys = ["plan1", "plan2", "plan3", "plan4", "plan5", "plan6"];
    let currentTotalPlanIncome = 0;

    planKeys.forEach(key => {
      currentTotalPlanIncome += calculatePackageEarnings(user.packages, key);
    });

    // =========================================================
    // 🔥 NAYA: ACTIVE DOWNLINE TEAM CALCULATION (For Dashboard)
    // =========================================================
    const allUsersForTeam = await User.find({}, 'userId sponsorId isToppedUp').lean();
    const directMap = new Map();
    for (let u of allUsersForTeam) {
        if (u.sponsorId) {
            if (!directMap.has(u.sponsorId)) directMap.set(u.sponsorId, []);
            directMap.get(u.sponsorId).push(u);
        }
    }
    
    let totalPaidTeam = 0;
    let paidDirects = 0;
    let queue = [...(directMap.get(user.userId) || [])];
    
    for (let d of queue) {
        if (d.isToppedUp) paidDirects++;
    }

    while (queue.length > 0) {
        const current = queue.shift();
        if (current.isToppedUp) totalPaidTeam++; 
        const children = directMap.get(current.userId) || [];
        for (let child of children) queue.push(child);
    }

    // Withdrawal ke logic ke hisaab se directs ko minus kar rahe hain
    let validTeamSize = Math.max(0, totalPaidTeam - paidDirects);

    // 🔥 VIP ID Ke Liye Custom Boost
    if (user.userId === "1054948" || user.userId === 1054948) { 
        validTeamSize += 10000; 
    }

    // 4. Final Response 
    res.json({
      success: true,
      user: user, 
      walletBalance: user.walletBalance || 0,
      
      // 🔥 YAHAN ACTIVE DOWNLINE COUNT BHEJ DIYA FRONTEND KE LIYE
      activeDownlineCount: validTeamSize,
      
      // ✅ DASHBOARD LIFETIME TOTALS (Inka data box me dikhta hai)
      income: {
         totalDirectIncome: life.direct || user.totalDirectIncome || user.directIncome || 0,
         totalLevelIncome:  life.level  || user.totalLevelIncome || user.levelIncome || 0,
         totalRewardIncome: life.reward || user.totalRewardIncome || user.rewardIncome || 0,
         totalSpinIncome:   life.spin   || user.totalSpinIncome || user.spinIncome || 0,
         totalFastTrackIncome: user.totalFastTrackIncome || user.fastTrackIncome || 0,
         planIncome: currentTotalPlanIncome || 0,
         
    
      },

      // ✅ CURRENT WITHDRAWABLE BALANCES
      directIncome: user.directIncome || 0,
      levelIncome:  user.levelIncome || 0,
      spinIncome:   user.spinIncome || 0,
      rewardIncome: user.rewardIncome || 0, 
      fastTrackIncome: user.fastTrackIncome || 0, 

      // Sabka total (Staking isme alag rakha hai dashboard design ke hisaab se)
      totalLifetimeIncome: (
        (life.direct || 0) + 
        (life.level || 0) + 
        (currentTotalPlanIncome || 0) + 
        (life.spin || 0) + 
        (life.reward || 0) + 
        (user.totalFastTrackIncome || 0)
      )
    });

  } catch (err) {
    console.error("Fetch Wallet Error:", err);
    res.status(500).json({ success: false, message: "Server error while fetching wallet" });
  }
});

module.exports = router;