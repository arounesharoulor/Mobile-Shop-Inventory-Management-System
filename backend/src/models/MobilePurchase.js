const mongoose = require('mongoose');
const { generateCode } = require('../utils/idGenerator');

const mobilePurchaseSchema = new mongoose.Schema(
  {
    purchaseId: {
      type: String,
      unique: true,
      default: () => generateCode('PUR'),
    },
    purchaseDate: {
      type: Date,
      default: Date.now,
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
    },
    sellerCustomer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
    },
    usedMobile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UsedMobile',
    },
    brand: {
      type: String,
      required: [true, 'Mobile brand is required'],
      trim: true,
    },
    model: {
      type: String,
      required: [true, 'Mobile model is required'],
      trim: true,
    },
    imei: {
      type: String,
      required: [true, 'IMEI number is required'],
      unique: true,
      trim: true,
    },
    aadharNumber: {
      type: String,
      trim: true,
      default: '',
    },
    devicePassword: {
      type: String,
      trim: true,
      default: '',
    },
    serialNumber: {
      type: String,
      trim: true,
      default: '',
    },
    ram: {
      type: String,
      trim: true,
      default: '',
    },
    storage: {
      type: String,
      trim: true,
      default: '',
    },
    colour: {
      type: String,
      trim: true,
      default: '',
    },
    physicalCondition: {
      type: String,
      trim: true,
      default: 'Good',
    },
    batteryCondition: {
      type: String,
      trim: true,
      default: 'Good',
    },
    displayCondition: {
      type: String,
      trim: true,
      default: 'Good',
    },
    purchaseAmount: {
      type: Number,
      required: [true, 'Purchase amount is required'],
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
      enum: ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Other'],
      default: 'Cash',
    },
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Partial', 'Pending'],
      default: 'Paid',
    },
    images: [
      {
        url: String,
        publicId: String,
      },
    ],
    ownershipChecklist: {
      idProofVerified: { type: Boolean, default: false },
      imeiMatchesBoxOrDevice: { type: Boolean, default: false },
      noFindMyOrFrpLock: { type: Boolean, default: false },
      notStolenOrBlacklisted: { type: Boolean, default: false },
      sellerDeclarationSigned: { type: Boolean, default: false },
    },
    registeredBy: {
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

mobilePurchaseSchema.index({ purchaseDate: -1 });
mobilePurchaseSchema.index({ vendor: 1 });

module.exports = mongoose.model('MobilePurchase', mobilePurchaseSchema);
