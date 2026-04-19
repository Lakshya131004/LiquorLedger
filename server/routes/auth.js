const express = require('express');
const router = express.Router();
const { register, login, getMe, getUsers, verifyAdmin } = require('../controllers/authController');
const { protect, adminOnly } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.get('/users', protect, adminOnly, getUsers);
router.post('/verify-admin', protect, verifyAdmin);

module.exports = router;
