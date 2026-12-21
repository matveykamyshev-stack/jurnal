const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { minRole, hasRole } = require('../middleware/rbac');
const { list, create, update, remove, complete, completions } = require('../controllers/tasksController');

router.get('/', authenticateToken, list);
router.post('/', authenticateToken, minRole('senior_group'), create);
router.put('/:id', authenticateToken, minRole('senior_group'), update);
router.delete('/:id', authenticateToken, hasRole(['administrator']), remove);
router.post('/:id/complete', authenticateToken, minRole('senior_group'), complete);
router.get('/:id/completions', authenticateToken, completions);
router.get('/completions', authenticateToken, completions);

module.exports = router;
