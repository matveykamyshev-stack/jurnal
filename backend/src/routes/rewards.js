const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { minRole, hasRole } = require('../middleware/rbac');
const { catalog, create, update, remove, exchange, exchanges } = require('../controllers/rewardsController');

router.get('/', authenticateToken, catalog);
router.post('/', authenticateToken, minRole('senior_group'), create);
router.put('/:id', authenticateToken, minRole('senior_group'), update);
router.delete('/:id', authenticateToken, hasRole(['administrator']), remove);
router.post('/exchange', authenticateToken, exchange);
router.get('/exchanges', authenticateToken, exchanges);

module.exports = router;
