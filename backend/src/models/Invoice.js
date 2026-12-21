const mongoose = require('mongoose');
const { generateCode } = require('../utils/idGenerator');

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      unique: true,
      required: true,
      default: () => generateCode('INV'),
    },
    invoiceDate: {
      type: Date,
      default: Date.now,
    },
    sale: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Sale',
    },
    repairOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RepairOrder',
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
    },
    shopDetails: {
      shopName: { type: String, default: 'A2S COMMUNICATION' },
      address: {
        type: String,
        default: 'No 165, Chinnasubrayapillai Street, Lobourte Street Corner, (Near Balaji Bookstall), Puducherry - 605 001',
      },
      phone: { type: String, default: '76677 27873' },
      gstNumber: { type: String, default: '34AVPPV4994C2ZX' },
    },
    customerDetails: {
      name: { type: String, default: 'Walk-in Customer' },
      phone: { type: String, default: '' },
      address: { type: String, default: '' },
    },
    items: [
      {
        name: String,
        skuOrImei: String,
        hsnSac: String,
        quantity: Number,
        unitPrice: Number,
        discount: Number,
        total: Number,
      },
    ],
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
      enum: ['Cash', 'GPay', 'UPI', 'Card', 'Bank Transfer', 'Other'],
      default: 'Cash',
    },
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Partial', 'Pending', 'Cancelled'],
      default: 'Paid',
    },
    billType: {
      type: String,
      enum: ['non_gst', 'gst'],
      default: 'non_gst',
    },
    taxInclusive: {
      type: Boolean,
      default: true,
    },
    warranty: {
      type: String,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

invoiceSchema.index({ invoiceDate: -1 });
invoiceSchema.index({ customer: 1 });

module.exports = mongoose.model('Invoice', invoiceSchema);
