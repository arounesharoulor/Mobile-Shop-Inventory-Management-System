const MobileInspection = require('../models/MobileInspection');
const UsedMobile = require('../models/UsedMobile');
const RepairOrder = require('../models/RepairOrder');
const { logActivity, createNotification } = require('../utils/activityLogger');
const { getPagination } = require('../utils/pagination');

// @desc    Get all mobile inspections
// @route   GET /api/inspections
// @access  Employee / Admin
const getInspections = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { inspectionStatus, usedMobile, search } = req.query;

    const filter = {};
    if (inspectionStatus) filter.inspectionStatus = inspectionStatus;
    if (usedMobile) filter.usedMobile = usedMobile;
    if (search) {
      filter.$or = [
        { imei: { $regex: search, $options: 'i' } },
        { inspectionId: { $regex: search, $options: 'i' } },
        { defectDescription: { $regex: search, $options: 'i' } },
      ];
    }

    const [inspections, total] = await Promise.all([
      MobileInspection.find(filter)
        .populate('usedMobile', 'mobileId brand model imei status')
        .populate('inspectedBy', 'name employeeId')
        .sort({ inspectionDate: -1 })
        .skip(skip)
        .limit(limit),
      MobileInspection.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: inspections,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create mobile inspection & update UsedMobile status
// @route   POST /api/inspections
// @access  Employee / Admin
const createInspection = async (req, res, next) => {
  try {
    const {
      usedMobile,
      defectCategories,
      defectDescription,
      inspectionResult,
      inspectionStatus,
      notes,
      images,
    } = req.body;

    if (!usedMobile || !inspectionStatus) {
      return res.status(400).json({
        success: false,
        message: 'Used mobile ID and inspection status are required',
      });
    }

    const mobile = await UsedMobile.findById(usedMobile);
    if (!mobile) {
      return res.status(404).json({ success: false, message: 'Used mobile not found' });
    }

    const inspection = await MobileInspection.create({
      usedMobile: mobile._id,
      imei: mobile.imei,
      defectCategories: Array.isArray(defectCategories) ? defectCategories : [],
      defectDescription: defectDescription || '',
      inspectionResult: inspectionResult || '',
      inspectionStatus,
      inspectedBy: req.user._id,
      notes: notes || '',
      images: Array.isArray(images) ? images : [],
    });

    // Automatically update UsedMobile status based on inspection result
    if (inspectionStatus === 'No Repair Required') {
      mobile.status = 'Ready for Sale';
      await mobile.save();

      await createNotification({
        title: 'Mobile Ready for Resale',
        message: `${mobile.brand} ${mobile.model} (IMEI: ${mobile.imei}) passed inspection and is Ready for Sale.`,
        type: 'mobile_ready_for_resale',
        targetRole: 'all',
        relatedModel: 'UsedMobile',
        relatedId: mobile._id,
      });
    } else if (['Repair Required', 'Defects Identified'].includes(inspectionStatus)) {
      mobile.status = 'Under Repair';
      await mobile.save();

      const existingActiveRepair = await RepairOrder.findOne({
        usedMobile: mobile._id,
        status: { $nin: ['Completed', 'Delivered', 'Cancelled'] },
      });
      if (!existingActiveRepair) {
        await RepairOrder.create({
          isCustomerOwned: false,
          usedMobile: mobile._id,
          imei: mobile.imei,
          mobileModel: `${mobile.brand} ${mobile.model}`,
          defectDescription:
            defectDescription ||
            (Array.isArray(defectCategories) && defectCategories.length > 0
              ? defectCategories.join(', ')
              : 'Defects identified during inspection'),
          status: 'Pending',
          history: [
            {
              status: 'Pending',
              note: 'Auto-created from Mobile Inspection',
              updatedBy: req.user._id,
            },
          ],
          createdBy: req.user._id,
        });
      }
    } else if (inspectionStatus === 'Inspection In Progress') {
      mobile.status = 'Inspection Pending';
      await mobile.save();
    }

    await logActivity({
      action: 'CREATE_INSPECTION',
      module: 'Inspections',
      entityType: 'MobileInspection',
      entityId: inspection._id,
      description: `Inspected ${mobile.brand} ${mobile.model} (${mobile.imei}) - Status: ${inspectionStatus}`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: inspection });
  } catch (err) {
    next(err);
  }
};

// @desc    Update inspection
// @route   PUT /api/inspections/:id
// @access  Employee / Admin
const updateInspection = async (req, res, next) => {
  try {
    const inspection = await MobileInspection.findById(req.params.id);
    if (!inspection) {
      return res.status(404).json({ success: false, message: 'Inspection not found' });
    }

    const fields = [
      'defectCategories',
      'defectDescription',
      'inspectionResult',
      'inspectionStatus',
      'notes',
      'images',
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) inspection[f] = req.body[f];
    });
    await inspection.save();

    if (req.body.inspectionStatus) {
      const mobile = await UsedMobile.findById(inspection.usedMobile);
      if (mobile && mobile.status !== 'Sold') {
        if (req.body.inspectionStatus === 'No Repair Required') {
          mobile.status = 'Ready for Sale';
          await mobile.save();
        } else if (['Repair Required', 'Defects Identified'].includes(req.body.inspectionStatus)) {
          mobile.status = 'Under Repair';
          await mobile.save();
        }
      }
    }

    res.json({ success: true, data: inspection });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getInspections,
  createInspection,
  updateInspection,
};
