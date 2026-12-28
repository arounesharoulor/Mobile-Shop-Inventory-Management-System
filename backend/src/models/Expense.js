const mongoose = require('mongoose');
const { generateCode } = require('../utils/idGenerator');

const EXPENSE_CATEGORIES = [
  'tea_snacks',
  'shop_operating',
  'spare_parts',
  'repair_labour',
  'courier_transport',
  'stationery_packing',
  'utility_bill',
  'rent',
  'cleaning_maintenance',
  'employee_salary',
  'used_mobile_purchase',
  'personal',
  'other',
];

const expenseSchema = new mongoose.Schema(
  {
    expenseId: {
      type: String,
      unique: true,
      default: () => generateCode('EXP'),
    },
    expenseDate: {
      type: Date,
      default: Date.now,
    },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      required: [true, 'Expense category is required'],
    },
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    paidTo: {
      type: String,
      trim: true,
      default: '',
    },
    quantityOrUnit: {
      type: String,
      trim: true,
      default: '',
    },
    amount: {
      type: Number,
      required: [true, 'Expense amount is required'],
      min: 0,
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'GPay', 'UPI', 'Card', 'Bank Transfer', 'Other'],
      default: 'Cash',
    },
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Partial', 'Pending'],
      default: 'Paid',
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
    },
    repairOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RepairOrder',
    },
    mobilePurchase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MobilePurchase',
    },
    isMobileAdminPrivate: {
      type: Boolean,
      default: false,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

expenseSchema.index({ expenseDate: -1 });
expenseSchema.index({ category: 1 });

module.exports = mongoose.model('Expense', expenseSchema);
module.exports.EXPENSE_CATEGORIES = EXPENSE_CATEGORIES;
