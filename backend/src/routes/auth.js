const express = require('express');
const router = express.Router();
const { activate, login, me, generateActivationCodes } = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const { hasRole } = require('../middleware/rbac');

router.post('/activate', activate);
router.post('/login', login);
router.get('/me', authenticateToken, me);
router.post(
  '/admin/activation-codes',
  authenticateToken,
  hasRole(['administrator']),
  generateActivationCodes
);

module.exports = router;
