const mongoose = require('mongoose');

const NOTIFICATION_TYPES = [
  'low_stock',
  'repair_completed',
  'repair_status_updated',
  'repair_delayed',
  'pending_customer_payment',
  'vendor_payment_reminder',
  'new_mobile_purchase',
  'mobile_ready_for_resale',
  'daily_sales_summary',
  'sale_invoice_generated',
  'repair_invoice_generated',
];

const notificationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    targetRole: {
      type: String,
      enum: ['admin', 'employee', 'all'],
      default: 'all',
    },
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    relatedModel: {
      type: String,
      default: '',
    },
    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    readBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  { timestamps: true }
);

notificationSchema.index({ targetRole: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
module.exports.NOTIFICATION_TYPES = NOTIFICATION_TYPES;
