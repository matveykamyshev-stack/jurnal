const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { hasRole } = require('../middleware/rbac');
const { users, updateUser, activationCodes, actionLog, notifications } = require('../controllers/adminController');

router.get('/users', authenticateToken, hasRole(['administrator']), users);
router.put('/users/:id', authenticateToken, hasRole(['administrator']), updateUser);
router.get('/activation-codes', authenticateToken, hasRole(['administrator']), activationCodes);
router.get('/action-log', authenticateToken, hasRole(['administrator']), actionLog);
router.get('/notifications', authenticateToken, hasRole(['administrator']), notifications);

module.exports = router;
