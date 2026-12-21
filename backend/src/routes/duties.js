const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { minRole, hasRole } = require('../middleware/rbac');
const { list, create, remove, complete, stats } = require('../controllers/dutiesController');

router.get('/', authenticateToken, list);
router.post('/', authenticateToken, minRole('senior_group'), create);
router.delete('/:id', authenticateToken, hasRole(['administrator']), remove);
router.post('/:id/complete', authenticateToken, minRole('senior_group'), complete);
router.get('/stats', authenticateToken, stats);

module.exports = router;
