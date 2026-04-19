const express = require('express');
const router = express.Router();
const { createBill, getBills, getBillById } = require('../controllers/billController');
const { protect } = require('../middleware/auth');

router.post('/', protect, createBill);
router.get('/', protect, getBills);
router.get('/:id', protect, getBillById);

module.exports = router;
