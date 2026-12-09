const mongoose = require('mongoose');

const shopSettingsSchema = new mongoose.Schema(
  {
    shopName: {
      type: String,
      default: 'SmartMobile Hub & Repair ERP',
      trim: true,
    },
    address: {
      type: String,
      default: '123 Tech Plaza, Main Market Road',
      trim: true,
    },
    phone: {
      type: String,
      default: '+91 9876543210',
      trim: true,
    },
    email: {
      type: String,
      default: 'contact@smartmobilehub.com',
      trim: true,
    },
    gstNumber: {
      type: String,
      default: '',
      trim: true,
    },
    currencySymbol: {
      type: String,
      default: '₹',
    },
    defaultTaxRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    invoicePrefix: {
      type: String,
      default: 'INV',
      trim: true,
    },
    lowStockDefaultThreshold: {
      type: Number,
      default: 5,
      min: 0,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ShopSettings', shopSettingsSchema);
