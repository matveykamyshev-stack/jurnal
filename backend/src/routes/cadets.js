const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { hasRole, minRole } = require('../middleware/rbac');
const { list, getById, create, update, remove } = require('../controllers/cadetsController');

router.get('/', authenticateToken, list);
router.get('/:id', authenticateToken, getById);
router.post('/', authenticateToken, minRole('senior_group'), create);
router.put('/:id', authenticateToken, minRole('senior_group'), update);
router.delete('/:id', authenticateToken, hasRole(['administrator']), remove);

module.exports = router;
