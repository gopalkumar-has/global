
const express = require('express');
const router = express.Router();

const authMiddleware = require('../middleware/authMiddleware');

const {
  getOfferStatus,
  activateFreePackage,
  getOfferLedger,
  getAdminOffers
} = require('../controllers/freeOfferController');

router.get('/', authMiddleware, getOfferStatus);
router.post('/activate', authMiddleware, activateFreePackage);
router.get('/ledger', authMiddleware, getOfferLedger);
router.get('/admin', authMiddleware, getAdminOffers);

module.exports = router;
