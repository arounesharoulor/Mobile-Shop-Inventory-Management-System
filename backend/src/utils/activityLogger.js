const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');

const logActivity = async ({
  action,
  module,
  entityType = '',
  entityId = null,
  description,
  metadata = {},
  user,
  ipAddress = '',
}) => {
  try {
    if (!user || !user._id) return null;
    return await ActivityLog.create({
      action,
      module,
      entityType,
      entityId,
      description,
      metadata,
      performedBy: user._id,
      role: user.role,
      ipAddress,
    });
  } catch (err) {
    console.error('ActivityLog error:', err.message);
    return null;
  }
};

const createNotification = async ({
  title,
  message,
  type,
  targetRole = 'admin',
  targetUser = null,
  relatedModel = '',
  relatedId = null,
}) => {
  try {
    return await Notification.create({
      title,
      message,
      type,
      targetRole,
      targetUser,
      relatedModel,
      relatedId,
    });
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
};

module.exports = {
  logActivity,
  createNotification,
};
