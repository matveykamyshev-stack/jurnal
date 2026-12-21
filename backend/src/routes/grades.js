const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { minRole, hasRole } = require('../middleware/rbac');
const { list, create, update, remove } = require('../controllers/gradesController');

router.get('/', authenticateToken, list);
router.post('/', authenticateToken, minRole('senior_group'), create);
router.put('/:id', authenticateToken, minRole('senior_group'), update);
router.delete('/:id', authenticateToken, hasRole(['administrator']), remove);

module.exports = router;
