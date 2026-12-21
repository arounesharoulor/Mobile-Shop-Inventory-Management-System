const mongoose = require('mongoose');
const { generateCode } = require('../utils/idGenerator');

const PAYMENT_METHODS = ['Cash', 'GPay', 'UPI', 'Card', 'Bank Transfer', 'Other'];

const saleItemSchema = new mongoose.Schema(
  {
    itemType: {
      type: String,
      enum: ['product', 'used_mobile', 'manual'],
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
    },
    usedMobile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UsedMobile',
    },
    name: {
      type: String,
      required: true,
    },
    skuOrImei: {
      type: String,
      default: '',
    },
    hsnSac: {
      type: String,
      default: '',
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unitSellingPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    unitCostPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    discount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lineTotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const saleSchema = new mongoose.Schema(
  {
    saleId: {
      type: String,
      unique: true,
      default: () => generateCode('SALE'),
    },
    saleDate: {
      type: Date,
      default: Date.now,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
    },
    customerName: {
      type: String,
      default: 'Walk-in Customer',
    },
    saleType: {
      type: String,
      enum: ['accessories', 'used_mobile', 'mixed'],
      default: 'accessories',
    },
    items: {
      type: [saleItemSchema],
      validate: [(v) => v && v.length > 0, 'At least one sale item is required'],
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    discount: {
      type: Number,
      default: 0,
      min: 0,
    },
    taxRate: {
      type: Number,
      default: 0,
      min: 0,
    },
    taxAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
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
      enum: PAYMENT_METHODS,
      default: 'Cash',
    },
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Partial', 'Pending'],
      default: 'Paid',
    },
    status: {
      type: String,
      enum: ['Completed', 'Cancelled'],
      default: 'Completed',
    },
    cancelledAt: {
      type: Date,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    cancellationReason: {
      type: String,
      default: '',
    },
    invoice: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Invoice',
    },
    soldBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

saleSchema.index({ saleDate: -1 });
saleSchema.index({ customer: 1 });
saleSchema.index({ soldBy: 1 });
saleSchema.index({ status: 1 });

module.exports = mongoose.model('Sale', saleSchema);
module.exports.PAYMENT_METHODS = PAYMENT_METHODS;
