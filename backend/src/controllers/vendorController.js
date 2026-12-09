const Vendor = require('../models/Vendor');
const MobilePurchase = require('../models/MobilePurchase');
const UsedMobile = require('../models/UsedMobile');
const Payment = require('../models/Payment');
const { logActivity } = require('../utils/activityLogger');
const { getPagination } = require('../utils/pagination');
const { sanitizeMobilePurchaseForRole, sanitizeUsedMobileForRole } = require('../utils/sanitizer');

// @desc    Get all vendors
// @route   GET /api/vendors
// @access  Employee / Admin
const getVendors = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, verificationStatus, isActive } = req.query;

    const filter = {};
    if (isActive !== undefined && isActive !== '') {
      filter.isActive = isActive === 'true';
    } else {
      filter.isActive = true;
    }
    if (verificationStatus) filter.verificationStatus = verificationStatus;
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { vendorId: { $regex: search, $options: 'i' } },
      ];
    }

    const [vendors, total] = await Promise.all([
      Vendor.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Vendor.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: vendors,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Register vendor
// @route   POST /api/vendors
// @access  Employee / Admin
const createVendor = async (req, res, next) => {
  try {
    const {
      fullName,
      phone,
      alternativePhone,
      address,
      email,
      identificationType,
      identificationNumber,
      verificationStatus,
      notes,
    } = req.body;

    if (!fullName || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Vendor full name and phone number are required',
      });
    }

    const vendor = await Vendor.create({
      fullName,
      phone,
      alternativePhone,
      address,
      email,
      identificationType,
      identificationNumber,
      verificationStatus: verificationStatus || 'Pending',
      notes,
      createdBy: req.user._id,
    });

    await logActivity({
      action: 'CREATE_VENDOR',
      module: 'Vendors',
      entityType: 'Vendor',
      entityId: vendor._id,
      description: `Registered vendor ${vendor.fullName} (${vendor.phone})`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: vendor });
  } catch (err) {
    next(err);
  }
};

// @desc    Get vendor details, purchased mobiles, and (for Admin only) financial totals
// @route   GET /api/vendors/:id
// @access  Employee / Admin
const getVendorById = async (req, res, next) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ success: false, message: 'Vendor not found' });
    }

    const [purchases, mobiles] = await Promise.all([
      MobilePurchase.find({ vendor: vendor._id })
        .sort({ purchaseDate: -1 })
        .populate('registeredBy', 'name'),
      UsedMobile.find({ vendor: vendor._id }).sort({ createdAt: -1 }),
    ]);

    const responseData = {
      vendor,
      purchases: purchases.map((p) => sanitizeMobilePurchaseForRole(p, req.user.role)),
      mobiles: mobiles.map((m) => sanitizeUsedMobileForRole(m, req.user.role)),
    };

    // Financial totals only for Admin
    if (req.user.role === 'admin') {
      const payments = await Payment.find({ vendor: vendor._id }).sort({ paymentDate: -1 });
      const totalPurchaseAmount = purchases.reduce((sum, p) => sum + (p.purchaseAmount || 0), 0);
      const totalPaidAmount = purchases.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
      const totalPendingAmount = purchases.reduce((sum, p) => sum + (p.pendingAmount || 0), 0);
      responseData.financials = {
        totalPurchaseAmount,
        totalPaidAmount,
        totalPendingAmount,
        payments,
      };
    }

    res.json({ success: true, data: responseData });
  } catch (err) {
    next(err);
  }
};

// @desc    Update vendor
// @route   PUT /api/vendors/:id
// @access  Employee / Admin
const updateVendor = async (req, res, next) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ success: false, message: 'Vendor not found' });
    }

    const fields = [
      'fullName',
      'phone',
      'alternativePhone',
      'address',
      'email',
      'identificationType',
      'identificationNumber',
      'verificationStatus',
      'notes',
      'isActive',
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) vendor[f] = req.body[f];
    });

    await vendor.save();

    await logActivity({
      action: 'UPDATE_VENDOR',
      module: 'Vendors',
      entityType: 'Vendor',
      entityId: vendor._id,
      description: `Updated vendor ${vendor.fullName}`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.json({ success: true, data: vendor });
  } catch (err) {
    next(err);
  }
};

// @desc    Deactivate vendor
// @route   DELETE /api/vendors/:id
// @access  Admin
const deleteVendor = async (req, res, next) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ success: false, message: 'Vendor not found' });
    }

    vendor.isActive = false;
    await vendor.save();

    await logActivity({
      action: 'DEACTIVATE_VENDOR',
      module: 'Vendors',
      entityType: 'Vendor',
      entityId: vendor._id,
      description: `Deactivated vendor ${vendor.fullName}`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Vendor deactivated successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getVendors,
  createVendor,
  getVendorById,
  updateVendor,
  deleteVendor,
};
