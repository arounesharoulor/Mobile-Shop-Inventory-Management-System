const express = require('express');
const router = express.Router();
const {
  getRepairs,
  createRepair,
  updateRepair,
  getRepairById,
} = require('../controllers/repairController');
const { protect, employeeOrAdmin } = require('../middleware/authMiddleware');

router.use(protect, employeeOrAdmin);

router.route('/').get(getRepairs).post(createRepair);
router.route('/:id').get(getRepairById).put(updateRepair);

module.exports = router;
