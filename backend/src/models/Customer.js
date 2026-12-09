const mongoose = require('mongoose');
const { generateCode } = require('../utils/idGenerator');

const customerSchema = new mongoose.Schema(
  {
    customerId: {
      type: String,
      unique: true,
      default: () => generateCode('CUST'),
    },
    fullName: {
      type: String,
      required: [true, 'Customer full name is required'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    alternativePhone: {
      type: String,
      trim: true,
      default: '',
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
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

customerSchema.index({ phone: 1 });
customerSchema.index({ fullName: 'text', phone: 'text' });

module.exports = mongoose.model('Customer', customerSchema);
