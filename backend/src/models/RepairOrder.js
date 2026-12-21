const mongoose = require('mongoose');
const { generateCode } = require('../utils/idGenerator');

const REPAIR_STATUSES = [
  'Pending',
  'Under Inspection',
  'Waiting for Spare Parts',
  'Repair In Progress',
  'Testing',
  'Completed',
  'Delivered',
  'Cancelled',
];

const repairOrderSchema = new mongoose.Schema(
  {
    repairId: {
      type: String,
      unique: true,
      default: () => generateCode('REP'),
    },
    isCustomerOwned: {
      type: Boolean,
      default: false,
    },
    usedMobile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UsedMobile',
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
    },
    imei: {
      type: String,
      required: [true, 'IMEI is required'],
      trim: true,
    },
    mobileModel: {
      type: String,
      required: [true, 'Mobile model is required'],
      trim: true,
    },
    defectDescription: {
      type: String,
      required: [true, 'Defect description is required'],
      trim: true,
    },
    devicePassword: {
      type: String,
      trim: true,
      default: '',
    },
    requiredSpareParts: [
      {
        sparePart: { type: mongoose.Schema.Types.ObjectId, ref: 'SparePart' },
        name: { type: String, required: true },
        quantity: { type: Number, default: 1, min: 1 },
        unitCost: { type: Number, default: 0, min: 0 },
      },
    ],
    technician: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    technicianName: {
      type: String,
      trim: true,
      default: '',
    },
    repairStartDate: {
      type: Date,
      default: Date.now,
    },
    expectedDeliveryDate: {
      type: Date,
    },
    repairCompletionDate: {
      type: Date,
    },
    labourCharges: {
      type: Number,
      default: 0,
      min: 0,
    },
    sparePartsCost: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalRepairExpense: {
      type: Number,
      default: 0,
      min: 0,
    },
    // For customer-owned repairs, customerServiceCharge is the billed amount to customer
    customerServiceCharge: {
      type: Number,
      default: 0,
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
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Partial', 'Pending', 'Not Applicable'],
      default: 'Not Applicable',
    },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'GPay', 'UPI', 'Card', 'Bank Transfer', 'Other'],
      default: 'Cash',
    },
    status: {
      type: String,
      enum: REPAIR_STATUSES,
      default: 'Pending',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    history: [
      {
        status: String,
        note: String,
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

repairOrderSchema.index({ imei: 1 });
repairOrderSchema.index({ status: 1 });
repairOrderSchema.index({ repairStartDate: -1 });
repairOrderSchema.index({ usedMobile: 1 });
repairOrderSchema.index({ customer: 1 });

module.exports = mongoose.model('RepairOrder', repairOrderSchema);
module.exports.REPAIR_STATUSES = REPAIR_STATUSES;
