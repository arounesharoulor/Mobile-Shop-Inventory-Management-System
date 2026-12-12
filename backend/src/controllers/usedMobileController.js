const UsedMobile = require('../models/UsedMobile');
const MobilePurchase = require('../models/MobilePurchase');
const MobileInspection = require('../models/MobileInspection');
const RepairOrder = require('../models/RepairOrder');
const { logActivity, createNotification } = require('../utils/activityLogger');
const { getPagination } = require('../utils/pagination');
const {
  sanitizeUsedMobileForRole,
  sanitizeRepairForRole,
} = require('../utils/sanitizer');

// @desc    Get all used mobiles in inventory
// @route   GET /api/used-mobiles
// @access  Employee / Admin
const getUsedMobiles = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, status, readyForSale } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (readyForSale === 'true') filter.status = 'Ready for Sale';
    if (search) {
      filter.$or = [
        { brand: { $regex: search, $options: 'i' } },
        { model: { $regex: search, $options: 'i' } },
        { imei: { $regex: search, $options: 'i' } },
        { mobileId: { $regex: search, $options: 'i' } },
      ];
    }

    const [mobiles, total] = await Promise.all([
      UsedMobile.find(filter)
        .populate('vendor', 'fullName phone')
        .populate('soldToCustomer', 'fullName phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      UsedMobile.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: mobiles.map((m) => sanitizeUsedMobileForRole(m, req.user.role)),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single used mobile with inspection & repair history
// @route   GET /api/used-mobiles/:id
// @access  Employee / Admin
const getUsedMobileById = async (req, res, next) => {
  try {
    const mobile = await UsedMobile.findById(req.params.id)
      .populate('vendor', 'fullName phone')
      .populate('soldToCustomer', 'fullName phone')
      .populate('soldBy', 'name employeeId');

    if (!mobile) {
      return res.status(404).json({ success: false, message: 'Used mobile not found' });
    }

    const [inspections, repairs] = await Promise.all([
      MobileInspection.find({ usedMobile: mobile._id })
        .populate('inspectedBy', 'name')
        .sort({ inspectionDate: -1 }),
      RepairOrder.find({ usedMobile: mobile._id })
        .populate('technician', 'name')
        .sort({ repairStartDate: -1 }),
    ]);

    res.json({
      success: true,
      data: {
        mobile: sanitizeUsedMobileForRole(mobile, req.user.role),
        inspections,
        repairs: repairs.map((r) => sanitizeRepairForRole(r, req.user.role)),
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update used mobile status, selling price, or direct expenses
// @route   PUT /api/used-mobiles/:id
// @access  Employee (status/notes/expectedSellingPrice) / Admin (all including otherDirectExpenses)
const updateUsedMobile = async (req, res, next) => {
  try {
    const mobile = await UsedMobile.findById(req.params.id);
    if (!mobile) {
      return res.status(404).json({ success: false, message: 'Used mobile not found' });
    }

    const prevPrice = mobile.expectedSellingPrice || 0;
    const allowedForAll = ['status', 'notes', 'physicalCondition', 'batteryCondition', 'displayCondition', 'brand', 'model'];
    allowedForAll.forEach((f) => {
      if (req.body[f] !== undefined) mobile[f] = req.body[f];
    });

    if (req.user.role === 'admin' && req.body.expectedSellingPrice !== undefined) {
      mobile.expectedSellingPrice = Number(req.body.expectedSellingPrice) || 0;
    }

    if (req.user.role === 'admin' && req.body.purchaseCost !== undefined) {
      mobile.purchaseCost = Number(req.body.purchaseCost) || 0;
      if (mobile.purchaseRecord) {
        await MobilePurchase.findByIdAndUpdate(mobile.purchaseRecord, {
          purchaseAmount: mobile.purchaseCost,
        });
      }
    }

    if (req.body.brand !== undefined || req.body.model !== undefined) {
      const fullModel = `${mobile.brand} ${mobile.model}`.trim();
      if (mobile.purchaseRecord) {
        await MobilePurchase.findByIdAndUpdate(mobile.purchaseRecord, {
          brand: mobile.brand,
          model: mobile.model,
        });
      }
      await RepairOrder.updateMany({ usedMobile: mobile._id }, { mobileModel: fullModel });
    }

    if (req.body.defectDescription !== undefined) {
      mobile.notes = req.body.defectDescription;
      await RepairOrder.updateMany(
        { usedMobile: mobile._id },
        { defectDescription: req.body.defectDescription }
      );
    }

    if (req.body.imei && String(req.body.imei).trim() !== mobile.imei) {
      const nextImei = String(req.body.imei).trim();
      const dup = await UsedMobile.findOne({ imei: nextImei, _id: { $ne: mobile._id } });
      if (dup) {
        return res.status(400).json({
          success: false,
          message: `Duplicate IMEI: ${nextImei} is already registered to another mobile.`,
        });
      }
      mobile.imei = nextImei;
      if (mobile.purchaseRecord) {
        await MobilePurchase.findByIdAndUpdate(mobile.purchaseRecord, { imei: nextImei });
      }
      await RepairOrder.updateMany({ usedMobile: mobile._id }, { imei: nextImei });
    }

    if (req.user.role === 'admin') {
      if (req.body.otherDirectExpenses !== undefined) {
        mobile.otherDirectExpenses = Number(req.body.otherDirectExpenses);
      }
    }

    await mobile.save();

    if (mobile.status === 'Ready for Sale') {
      await createNotification({
        title: 'Mobile Ready for Resale',
        message: `${mobile.brand} ${mobile.model} (IMEI: ${mobile.imei}) is now Ready for Sale.`,
        type: 'mobile_ready_for_resale',
        targetRole: 'all',
        relatedModel: 'UsedMobile',
        relatedId: mobile._id,
      });
    } else if (req.user.role === 'admin' && mobile.expectedSellingPrice !== prevPrice) {
      await createNotification({
        title: 'Resale Price Updated',
        message: `${mobile.brand} ${mobile.model} selling price set to ₹${mobile.expectedSellingPrice}.`,
        type: 'mobile_ready_for_resale',
        targetRole: 'employee',
        relatedModel: 'UsedMobile',
        relatedId: mobile._id,
      });
    }

    await logActivity({
      action: 'UPDATE_USED_MOBILE',
      module: 'UsedMobile',
      entityType: 'UsedMobile',
      entityId: mobile._id,
      description: `Updated ${mobile.brand} ${mobile.model} (${mobile.imei}) status to ${mobile.status}`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      data: sanitizeUsedMobileForRole(mobile, req.user.role),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getUsedMobiles,
  getUsedMobileById,
  updateUsedMobile,
};
