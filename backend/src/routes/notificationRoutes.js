const express = require('express');
const router = express.Router();
const { getNotifications, markAsRead } = require('../controllers/notificationController');
const { protect, employeeOrAdmin } = require('../middleware/authMiddleware');

router.use(protect, employeeOrAdmin);

router.get('/', getNotifications);
router.put('/:id/read', markAsRead);

module.exports = router;
