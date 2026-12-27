const mongoose = require('mongoose');
const { generateCode } = require('../utils/idGenerator');

const paymentSchema = new mongoose.Schema(
  {
    paymentId: {
      type: String,
      unique: true,
      default: () => generateCode('PAY'),
    },
    paymentDate: {
      type: Date,
      default: Date.now,
    },
    direction: {
      type: String,
      enum: ['inbound', 'outbound'],
      required: true,
    },
    referenceType: {
      type: String,
      enum: ['sale', 'repair', 'mobile_purchase', 'expense', 'customer_due', 'vendor_due', 'vendor_bill', 'reversal'],
      required: true,
    },
    sale: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Sale',
    },
    repairOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RepairOrder',
    },
    mobilePurchase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MobilePurchase',
    },
    expense: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Expense',
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
    },
    amount: {
      type: Number,
      required: [true, 'Payment amount is required'],
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'GPay', 'UPI', 'Card', 'Bank Transfer', 'Other'],
      default: 'Cash',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

paymentSchema.index({ paymentDate: -1 });
paymentSchema.index({ customer: 1 });
paymentSchema.index({ vendor: 1 });
paymentSchema.index({ direction: 1, referenceType: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
