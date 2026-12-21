const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { minRole, hasRole } = require('../middleware/rbac');
const { types, list, create, remove } = require('../controllers/punishmentsController');

router.get('/types', authenticateToken, types);
router.get('/', authenticateToken, list);
router.post('/', authenticateToken, minRole('senior_group'), create);
router.delete('/:id', authenticateToken, hasRole(['administrator']), remove);

module.exports = router;
