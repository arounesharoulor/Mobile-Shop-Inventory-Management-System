const Vendor = require('../models/Vendor');
const VendorBill = require('../models/VendorBill');
const Expense = require('../models/Expense');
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

    const vendorIds = vendors.map((v) => v._id);
    const bills = await VendorBill.find({ vendor: { $in: vendorIds } }).sort({ billDate: -1, createdAt: -1 });

    const billSummaryByVendor = {};
    for (const b of bills) {
      const vid = String(b.vendor);
      if (!billSummaryByVendor[vid]) {
        billSummaryByVendor[vid] = {
          billCount: 0,
          totalBillAmount: 0,
          pendingBillAmount: 0,
          latestBillDate: b.billDate || b.createdAt,
          hasLatestBillImage: Boolean(b.billImageUrl),
        };
      }
      billSummaryByVendor[vid].billCount += 1;
      billSummaryByVendor[vid].totalBillAmount += b.totalAmount || 0;
      billSummaryByVendor[vid].pendingBillAmount += b.pendingAmount || 0;
    }

    const enriched = vendors.map((v) => {
      const summary = billSummaryByVendor[String(v._id)] || {
        billCount: 0,
        totalBillAmount: 0,
        pendingBillAmount: 0,
        latestBillDate: null,
        hasLatestBillImage: false,
      };
      return {
        ...v.toObject(),
        billCount: summary.billCount,
        latestBillDate: summary.latestBillDate,
        hasLatestBillImage: summary.hasLatestBillImage,
        ...(req.user.role === 'admin'
          ? {
              totalBillAmount: summary.totalBillAmount,
              pendingBillAmount: summary.pendingBillAmount,
            }
          : {}),
      };
    });

    res.json({
      success: true,
      data: enriched,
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
      verificationStatus: verificationStatus || 'Verified',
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

// @desc    Get vendor details, material bills, and (for Admin only) financial totals
// @route   GET /api/vendors/:id
// @access  Employee / Admin
const getVendorById = async (req, res, next) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ success: false, message: 'Vendor not found' });
    }

    const [bills, purchases, mobiles] = await Promise.all([
      VendorBill.find({ vendor: vendor._id })
        .sort({ billDate: -1, createdAt: -1 })
        .populate('uploadedBy', 'name'),
      MobilePurchase.find({ vendor: vendor._id })
        .sort({ purchaseDate: -1 })
        .populate('registeredBy', 'name'),
      UsedMobile.find({ vendor: vendor._id }).sort({ createdAt: -1 }),
    ]);

    const responseData = {
      vendor,
      bills:
        req.user.role === 'admin'
          ? bills
          : bills.map((b) => ({
              _id: b._id,
              billId: b.billId,
              billNumber: b.billNumber,
              billDate: b.billDate,
              materialCategory: b.materialCategory,
              itemsDescription: b.itemsDescription,
              billImageUrl: b.billImageUrl,
            })),
      purchases: purchases.map((p) => sanitizeMobilePurchaseForRole(p, req.user.role)),
      mobiles: mobiles.map((m) => sanitizeUsedMobileForRole(m, req.user.role)),
    };

    if (req.user.role === 'admin') {
      const payments = await Payment.find({ vendor: vendor._id }).sort({ paymentDate: -1 });
      const totalBillAmount = bills.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
      const totalBillPaid = bills.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
      const totalBillPending = bills.reduce((sum, b) => sum + (b.pendingAmount || 0), 0);
      const totalMobilePurchase = purchases.reduce((sum, p) => sum + (p.purchaseAmount || 0), 0);
      const totalMobilePaid = purchases.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
      const totalMobilePending = purchases.reduce((sum, p) => sum + (p.pendingAmount || 0), 0);
      responseData.financials = {
        totalBillAmount,
        totalBillPaid,
        totalBillPending,
        totalPurchaseAmount: totalBillAmount + totalMobilePurchase,
        totalPaidAmount: totalBillPaid + totalMobilePaid,
        totalPendingAmount: totalBillPending + totalMobilePending,
        payments,
      };
    }

    res.json({ success: true, data: responseData });
  } catch (err) {
    next(err);
  }
};

// @desc    Upload a material/parts/accessories purchase bill for a vendor
// @route   POST /api/vendors/:id/bills
// @access  Admin
const uploadVendorBill = async (req, res, next) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ success: false, message: 'Vendor not found' });
    }

    const {
      billNumber = '',
      billDate,
      materialCategory = 'Parts & Accessories',
      itemsDescription = '',
      totalAmount,
      paidAmount,
      paymentMethod = 'Cash',
      billImageUrl = '',
      billImagePublicId = '',
      notes = '',
    } = req.body;

    const totalNum = Number(totalAmount);
    if (Number.isNaN(totalNum) || totalNum <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid bill amount greater than 0 is required',
      });
    }

    const paidNum =
      paidAmount !== undefined && paidAmount !== ''
        ? Math.min(totalNum, Math.max(0, Number(paidAmount) || 0))
        : totalNum;
    const pendingNum = Math.max(0, totalNum - paidNum);
    const paymentStatus = pendingNum === 0 ? 'Paid' : paidNum > 0 ? 'Partial' : 'Pending';

    const expenseCategory = materialCategory === 'Spare Parts' ? 'spare_parts' : 'other';
    const expense = await Expense.create({
      expenseDate: billDate ? new Date(billDate) : new Date(),
      category: expenseCategory,
      title: `Vendor Bill - ${vendor.fullName}${billNumber ? ` (#${billNumber})` : ''}`,
      description: itemsDescription || `${materialCategory} purchased from ${vendor.fullName}`,
      amount: totalNum,
      paidAmount: paidNum,
      paymentMethod,
      paymentStatus,
      vendor: vendor._id,
      recordedBy: req.user._id,
    });

    const bill = await VendorBill.create({
      vendor: vendor._id,
      billNumber,
      billDate: billDate ? new Date(billDate) : new Date(),
      materialCategory,
      itemsDescription,
      totalAmount: totalNum,
      paidAmount: paidNum,
      pendingAmount: pendingNum,
      paymentMethod,
      paymentStatus,
      billImageUrl,
      billImagePublicId,
      notes,
      expense: expense._id,
      uploadedBy: req.user._id,
    });

    await logActivity({
      action: 'UPLOAD_VENDOR_BILL',
      module: 'Vendors',
      entityType: 'VendorBill',
      entityId: bill._id,
      description: `Uploaded vendor bill ${bill.billId} for ${vendor.fullName} (₹${totalNum})`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: bill });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete a vendor bill
// @route   DELETE /api/vendors/:id/bills/:billId
// @access  Admin
const deleteVendorBill = async (req, res, next) => {
  try {
    const bill = await VendorBill.findOne({
      _id: req.params.billId,
      vendor: req.params.id,
    });
    if (!bill) {
      return res.status(404).json({ success: false, message: 'Vendor bill not found' });
    }

    if (bill.expense) {
      await Expense.findByIdAndDelete(bill.expense);
    }
    await bill.deleteOne();

    await logActivity({
      action: 'DELETE_VENDOR_BILL',
      module: 'Vendors',
      entityType: 'VendorBill',
      entityId: bill._id,
      description: `Deleted vendor bill ${bill.billId}`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Vendor bill deleted' });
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
  uploadVendorBill,
  deleteVendorBill,
};
