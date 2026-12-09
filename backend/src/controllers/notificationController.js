const Notification = require('../models/Notification');

// @desc    Get notifications for current user role
// @route   GET /api/notifications
// @access  Employee / Admin
const getNotifications = async (req, res, next) => {
  try {
    const roleFilter =
      req.user.role === 'admin'
        ? { targetRole: { $in: ['admin', 'all'] } }
        : { targetRole: { $in: ['employee', 'all'] } };

    const notifications = await Notification.find({
      $or: [roleFilter, { targetUser: req.user._id }],
    })
      .sort({ createdAt: -1 })
      .limit(40);

    const data = notifications.map((n) => ({
      ...n.toObject(),
      isRead: n.readBy.some((id) => String(id) === String(req.user._id)),
    }));

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Employee / Admin
const markAsRead = async (req, res, next) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, {
      $addToSet: { readBy: req.user._id },
    });
    res.json({ success: true, message: 'Marked as read' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getNotifications, markAsRead };
