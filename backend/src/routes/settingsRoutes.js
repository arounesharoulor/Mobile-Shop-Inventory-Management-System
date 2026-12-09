const express = require('express');
const router = express.Router();
const { getSettings, updateSettings } = require('../controllers/settingsController');
const { protect, adminOnly, employeeOrAdmin } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', employeeOrAdmin, getSettings);
router.put('/', adminOnly, updateSettings);

module.exports = router;
