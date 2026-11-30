const express = require('express');
const router = express.Router();
const {
  getAdminAnalytics,
  getUsers,
  updateUserRole,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));

router.get('/analytics', getAdminAnalytics);
router.get('/users', getUsers);
router.patch('/users/:id/role', updateUserRole);

module.exports = router;
