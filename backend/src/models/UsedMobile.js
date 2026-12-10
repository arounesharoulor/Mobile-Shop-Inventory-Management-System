const mongoose = require('mongoose');
const { generateCode } = require('../utils/idGenerator');

const USED_MOBILE_STATUSES = [
  'Purchased',
  'Inspection Pending',
  'Under Repair',
  'Ready for Sale',
  'Reserved',
  'Sold',
  'Returned',
  'Damaged',
];

const usedMobileSchema = new mongoose.Schema(
  {
    mobileId: {
      type: String,
      unique: true,
      default: () => generateCode('MOB'),
    },
    imei: {
      type: String,
      required: [true, 'IMEI number is required'],
      unique: true,
      trim: true,
    },
    serialNumber: {
      type: String,
      trim: true,
      default: '',
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
    },
    model: {
      type: String,
      required: [true, 'Model is required'],
      trim: true,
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
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
    },
    sellerCustomer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
    },
    purchaseRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MobilePurchase',
    },
    purchaseCost: {
      type: Number,
      required: true,
      min: 0,
    },
    repairExpenses: {
      type: Number,
      default: 0,
      min: 0,
    },
    otherDirectExpenses: {
      type: Number,
      default: 0,
      min: 0,
    },
    expectedSellingPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    finalSellingPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: USED_MOBILE_STATUSES,
      default: 'Inspection Pending',
    },
    images: [
      {
        url: String,
        publicId: String,
      },
    ],
    soldDate: {
      type: Date,
    },
    soldToCustomer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
    },
    soldBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    saleRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Sale',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

usedMobileSchema.index({ status: 1 });
usedMobileSchema.index({ brand: 'text', model: 'text', imei: 'text' });

usedMobileSchema.virtual('netProfit').get(function () {
  if (this.status !== 'Sold') return 0;
  return (
    (this.finalSellingPrice || 0) -
    (this.purchaseCost || 0) -
    (this.repairExpenses || 0) -
    (this.otherDirectExpenses || 0)
  );
});

usedMobileSchema.set('toJSON', { virtuals: true });
usedMobileSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('UsedMobile', usedMobileSchema);
module.exports.USED_MOBILE_STATUSES = USED_MOBILE_STATUSES;
