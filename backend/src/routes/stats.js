const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { minRole } = require('../middleware/rbac');
const { overview, starsHistory, gradeStatsByGroup } = require('../controllers/statsController');

router.get('/overview', authenticateToken, overview);
router.get('/stars-history', authenticateToken, starsHistory);
router.get('/by-group', authenticateToken, minRole('senior_group'), gradeStatsByGroup);

module.exports = router;
