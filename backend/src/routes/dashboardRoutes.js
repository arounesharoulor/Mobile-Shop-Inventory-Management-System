const express = require('express');
const router = express.Router();
const {
  getAdminDashboard,
  getEmployeeDashboard,
} = require('../controllers/dashboardController');
const { protect, adminOnly, employeeOrAdmin } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/admin', adminOnly, getAdminDashboard);
router.get('/employee', employeeOrAdmin, getEmployeeDashboard);

module.exports = router;
