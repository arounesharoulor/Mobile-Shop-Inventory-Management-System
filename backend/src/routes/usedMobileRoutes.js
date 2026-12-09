const express = require('express');
const router = express.Router();
const {
  getUsedMobiles,
  getUsedMobileById,
  updateUsedMobile,
} = require('../controllers/usedMobileController');
const { protect, employeeOrAdmin } = require('../middleware/authMiddleware');

router.use(protect, employeeOrAdmin);

router.get('/', getUsedMobiles);
router.route('/:id').get(getUsedMobileById).put(updateUsedMobile);

module.exports = router;
