const express = require('express');
const router = express.Router();
const {
  getInspections,
  createInspection,
  updateInspection,
} = require('../controllers/inspectionController');
const { protect, employeeOrAdmin } = require('../middleware/authMiddleware');

router.use(protect, employeeOrAdmin);

router.route('/').get(getInspections).post(createInspection);
router.route('/:id').put(updateInspection);

module.exports = router;
