const mongoose = require('mongoose');
const { generateCode } = require('../utils/idGenerator');

const sparePartSchema = new mongoose.Schema(
  {
    partId: {
      type: String,
      unique: true,
      default: () => generateCode('PART'),
    },
    name: {
      type: String,
      required: [true, 'Spare part name is required'],
      trim: true,
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
    },
    compatibleModels: {
      type: String,
      trim: true,
      default: '',
    },
    sku: {
      type: String,
      unique: true,
      required: [true, 'SKU is required'],
      trim: true,
      uppercase: true,
    },
    purchasePrice: {
      type: Number,
      required: true,
      min: 0,
    },
    sellingPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    availableQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    minimumStockLevel: {
      type: Number,
      default: 3,
      min: 0,
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

sparePartSchema.index({ name: 'text', compatibleModels: 'text', sku: 'text' });

module.exports = mongoose.model('SparePart', sparePartSchema);
