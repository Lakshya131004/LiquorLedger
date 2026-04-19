const express = require('express');
const router  = express.Router();
const { sendSMS, sendWhatsApp } = require('../controllers/smsController');
const { protect } = require('../middleware/auth');

router.post('/send',     protect, sendSMS);
router.post('/whatsapp', protect, sendWhatsApp);

module.exports = router;
