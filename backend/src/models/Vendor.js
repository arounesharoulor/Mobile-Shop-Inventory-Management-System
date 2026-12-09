const mongoose = require('mongoose');
const { generateCode } = require('../utils/idGenerator');

const vendorSchema = new mongoose.Schema(
  {
    vendorId: {
      type: String,
      unique: true,
      default: () => generateCode('VEND'),
    },
    fullName: {
      type: String,
      required: [true, 'Vendor full name is required'],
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
    identificationType: {
      type: String,
      enum: ['Aadhaar', 'PAN', 'Driving License', 'Passport', 'Voter ID', 'Other', ''],
      default: '',
    },
    identificationNumber: {
      type: String,
      trim: true,
      default: '',
    },
    verificationStatus: {
      type: String,
      enum: ['Pending', 'Verified', 'Rejected'],
      default: 'Pending',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    registrationDate: {
      type: Date,
      default: Date.now,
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

vendorSchema.index({ phone: 1 });
vendorSchema.index({ fullName: 'text', phone: 'text' });

module.exports = mongoose.model('Vendor', vendorSchema);
