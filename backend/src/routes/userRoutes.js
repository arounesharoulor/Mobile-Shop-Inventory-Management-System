const express = require('express');
const router = express.Router();
const {
  getUsers,
  createUser,
  updateUser,
  getUserSummary,
  getMyActivities,
  getStaffList,
} = require('../controllers/userController');
const { protect, adminOnly, employeeOrAdmin } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/my-activities', employeeOrAdmin, getMyActivities);
router.get('/staff/list', employeeOrAdmin, getStaffList);

router.get('/', adminOnly, getUsers);
router.post('/', adminOnly, createUser);
router.get('/:id/summary', adminOnly, getUserSummary);
router.put('/:id', adminOnly, updateUser);

module.exports = router;
