const mongoose = require('mongoose');
const { generateCode } = require('../utils/idGenerator');

const stockMovementSchema = new mongoose.Schema(
  {
    movementId: {
      type: String,
      unique: true,
      default: () => generateCode('STK'),
    },
    itemType: {
      type: String,
      enum: ['product', 'spare_part'],
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
    },
    sparePart: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SparePart',
    },
    movementType: {
      type: String,
      enum: ['purchase', 'sale', 'repair_use', 'adjustment', 'return', 'cancellation_reversal'],
      required: true,
    },
    quantityChange: {
      type: Number,
      required: true,
    },
    previousStock: {
      type: Number,
      required: true,
    },
    newStock: {
      type: Number,
      required: true,
    },
    referenceType: {
      type: String,
      default: 'manual',
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

stockMovementSchema.index({ product: 1, createdAt: -1 });
stockMovementSchema.index({ sparePart: 1, createdAt: -1 });

module.exports = mongoose.model('StockMovement', stockMovementSchema);
