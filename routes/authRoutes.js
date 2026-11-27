const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Direct login endpoint with no extra middleware
router.post('/login', authController.login);

module.exports = router;
