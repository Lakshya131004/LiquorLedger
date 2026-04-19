const express = require('express');
const router = express.Router();
const { getDailyReport, getSummaryReport, getLowStockProducts, getProfitReport } = require('../controllers/reportController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/daily', protect, adminOnly, getDailyReport);
router.get('/summary', protect, adminOnly, getSummaryReport);
router.get('/low-stock', protect, adminOnly, getLowStockProducts);
router.get('/profit', protect, adminOnly, getProfitReport);

module.exports = router;
