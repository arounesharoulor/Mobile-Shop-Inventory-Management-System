const mongoose = require('mongoose');
const { generateCode } = require('../utils/idGenerator');

const vendorBillSchema = new mongoose.Schema(
  {
    billId: {
      type: String,
      unique: true,
      default: () => generateCode('VBILL'),
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: [true, 'Vendor is required'],
    },
    billNumber: {
      type: String,
      trim: true,
      default: '',
    },
    billDate: {
      type: Date,
      default: Date.now,
    },
    materialCategory: {
      type: String,
      enum: ['Spare Parts', 'Accessories', 'Parts & Accessories', 'Other'],
      default: 'Parts & Accessories',
    },
    variety: {
      type: String,
      trim: true,
      default: '',
    },
    items: [
      {
        category: { type: String, trim: true, default: 'Accessories' },
        customCategory: { type: String, trim: true, default: '' },
        variety: { type: String, trim: true, default: '' },
        itemName: { type: String, trim: true, default: '' },
        quantity: { type: Number, default: 1, min: 1 },
        unitPrice: { type: Number, default: 0, min: 0 },
        amount: { type: Number, default: 0, min: 0 },
      },
    ],
    itemsDescription: {
      type: String,
      trim: true,
      default: '',
    },
    totalAmount: {
      type: Number,
      required: [true, 'Bill amount is required'],
      min: 0,
    },
    grossAmount: {
      type: Number,
      min: 0,
    },
    returnedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    returnedItems: [
      {
        itemName: { type: String, trim: true, default: '' },
        quantity: { type: Number, default: 1, min: 1 },
        amount: { type: Number, default: 0, min: 0 },
        note: { type: String, trim: true, default: '' },
        returnedAt: { type: Date, default: Date.now },
      },
    ],
    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    pendingAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'GPay', 'UPI', 'Card', 'Bank Transfer', 'Other'],
      default: 'Cash',
    },
    paymentEntries: [
      {
        amount: { type: Number, default: 0, min: 0 },
        paymentDate: { type: Date, default: Date.now },
        paymentMethod: {
          type: String,
          enum: ['Cash', 'GPay', 'UPI', 'Card', 'Bank Transfer', 'Other'],
          default: 'Cash',
        },
        note: { type: String, trim: true, default: '' },
      },
    ],
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Partial', 'Pending'],
      default: 'Paid',
    },
    billImageUrl: {
      type: String,
      default: '',
    },
    billImagePublicId: {
      type: String,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    expense: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Expense',
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

vendorBillSchema.index({ vendor: 1, billDate: -1 });

module.exports = mongoose.model('VendorBill', vendorBillSchema);
