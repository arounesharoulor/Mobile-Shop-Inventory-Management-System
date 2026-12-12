const mongoose = require('mongoose');
const { generateCode } = require('../utils/idGenerator');

const PRODUCT_CATEGORIES = [
  'Mobile cases',
  'Tempered glass',
  'Chargers',
  'Charging cables',
  'Earphones',
  'Headphones',
  'Bluetooth speakers',
  'Power banks',
  'Smart watches',
  'Adapters',
  'Other accessories',
];

const productSchema = new mongoose.Schema(
  {
    productId: {
      type: String,
      unique: true,
      default: () => generateCode('PROD'),
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    category: {
      type: String,
      trim: true,
      required: [true, 'Product category is required'],
    },
    compatibleModel: {
      type: String,
      trim: true,
      default: '',
    },
    brand: {
      type: String,
      trim: true,
      default: '',
    },
    sku: {
      type: String,
      required: [true, 'SKU or barcode is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    purchasePrice: {
      type: Number,
      required: [true, 'Purchase price is required'],
      min: 0,
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: 0,
    },
    availableQuantity: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    minimumStockLevel: {
      type: Number,
      default: 5,
      min: 0,
    },
    supplier: {
      type: String,
      trim: true,
      default: '',
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
    },
    image: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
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

productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ name: 'text', brand: 'text', sku: 'text' });

module.exports = mongoose.model('Product', productSchema);
module.exports.PRODUCT_CATEGORIES = PRODUCT_CATEGORIES;
