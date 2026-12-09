const mongoose = require('mongoose');
const { generateCode } = require('../utils/idGenerator');

const DEFECT_CATEGORIES = [
  'Display problem',
  'Touch problem',
  'Battery problem',
  'Charging problem',
  'Speaker problem',
  'Microphone problem',
  'Camera problem',
  'Network problem',
  'Wi-Fi problem',
  'Motherboard problem',
  'Software problem',
  'Physical damage',
  'Other problems',
];

const INSPECTION_STATUSES = [
  'Not Inspected',
  'Inspection In Progress',
  'Defects Identified',
  'Repair Required',
  'No Repair Required',
];

const mobileInspectionSchema = new mongoose.Schema(
  {
    inspectionId: {
      type: String,
      unique: true,
      default: () => generateCode('INSP'),
    },
    usedMobile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UsedMobile',
      required: true,
    },
    imei: {
      type: String,
      required: true,
      trim: true,
    },
    inspectionDate: {
      type: Date,
      default: Date.now,
    },
    defectCategories: [
      {
        type: String,
        enum: DEFECT_CATEGORIES,
      },
    ],
    defectDescription: {
      type: String,
      trim: true,
      default: '',
    },
    inspectionResult: {
      type: String,
      trim: true,
      default: '',
    },
    inspectionStatus: {
      type: String,
      enum: INSPECTION_STATUSES,
      default: 'Not Inspected',
    },
    inspectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    images: [
      {
        url: String,
        publicId: String,
      },
    ],
  },
  { timestamps: true }
);

mobileInspectionSchema.index({ imei: 1 });
mobileInspectionSchema.index({ usedMobile: 1 });
mobileInspectionSchema.index({ inspectionDate: -1 });

module.exports = mongoose.model('MobileInspection', mobileInspectionSchema);
module.exports.DEFECT_CATEGORIES = DEFECT_CATEGORIES;
module.exports.INSPECTION_STATUSES = INSPECTION_STATUSES;
