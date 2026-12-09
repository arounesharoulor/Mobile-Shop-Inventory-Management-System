const MobilePurchase = require('../models/MobilePurchase');
const UsedMobile = require('../models/UsedMobile');
const RepairOrder = require('../models/RepairOrder');
const Payment = require('../models/Payment');
const Vendor = require('../models/Vendor');
const { logActivity, createNotification } = require('../utils/activityLogger');
const { getPagination, getDateRangeFilter } = require('../utils/pagination');
const { sanitizeMobilePurchaseForRole } = require('../utils/sanitizer');

// @desc    Get all mobile purchases
// @route   GET /api/mobile-purchases
// @access  Employee / Admin
const getMobilePurchases = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, paymentStatus, vendor } = req.query;
    const dateFilter = getDateRangeFilter(req.query, 'purchaseDate');

    const filter = { ...dateFilter };
    if (paymentStatus && req.user.role === 'admin') filter.paymentStatus = paymentStatus;
    if (vendor) filter.vendor = vendor;
    if (search) {
      filter.$or = [
        { brand: { $regex: search, $options: 'i' } },
        { model: { $regex: search, $options: 'i' } },
        { imei: { $regex: search, $options: 'i' } },
        { purchaseId: { $regex: search, $options: 'i' } },
      ];
    }

    // Employees can only see their own registered purchases unless they are admin
    if (req.user.role === 'employee') {
      filter.registeredBy = req.user._id;
    }

    const [purchases, total] = await Promise.all([
      MobilePurchase.find(filter)
        .populate('vendor', 'fullName phone verificationStatus')
        .populate('usedMobile', 'mobileId status expectedSellingPrice')
        .populate('registeredBy', 'name employeeId')
        .sort({ purchaseDate: -1 })
        .skip(skip)
        .limit(limit),
      MobilePurchase.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: purchases.map((p) => sanitizeMobilePurchaseForRole(p, req.user.role)),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Check if IMEI is already registered
// @route   GET /api/mobile-purchases/check-imei/:imei
// @access  Employee / Admin
const checkImeiUnique = async (req, res, next) => {
  try {
    const imei = (req.params.imei || '').trim();
    if (!imei) {
      return res.status(400).json({ success: false, message: 'IMEI is required' });
    }
    const existing = await UsedMobile.findOne({ imei }).select('mobileId brand model status imei');
    res.json({
      success: true,
      isUnique: !existing,
      existingMobile: existing || null,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Register second-hand mobile purchase from vendor
// @route   POST /api/mobile-purchases
// @access  Employee / Admin
const createMobilePurchase = async (req, res, next) => {
  try {
    const {
      vendor,
      brand,
      model,
      imei,
      serialNumber,
      ram,
      storage,
      colour,
      physicalCondition,
      batteryCondition,
      displayCondition,
      purchaseAmount,
      paidAmount,
      paymentMethod,
      paymentStatus,
      images,
      ownershipChecklist,
      expectedSellingPrice,
      needsRepair = false,
      defectDescription = '',
      notes,
      purchaseDate,
    } = req.body;

    if (!vendor || !brand || !model || purchaseAmount === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Vendor, brand, model, and purchase amount are required',
      });
    }

    const cleanImei =
      imei && String(imei).trim()
        ? String(imei).trim()
        : `PENDING-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    const [existingMobile, existingPurchase, vendorDoc] = await Promise.all([
      UsedMobile.findOne({ imei: cleanImei }),
      MobilePurchase.findOne({ imei: cleanImei }),
      Vendor.findById(vendor),
    ]);

    if (!vendorDoc) {
      return res.status(404).json({ success: false, message: 'Vendor not found' });
    }

    if (existingMobile || existingPurchase) {
      return res.status(400).json({
        success: false,
        message: `Duplicate IMEI: A mobile with IMEI ${cleanImei} is already registered.`,
      });
    }

    // Validate ownership & verification checklist
    const checklist = ownershipChecklist || {};
    if (
      !checklist.idProofVerified ||
      !checklist.imeiMatchesBoxOrDevice ||
      !checklist.notStolenOrBlacklisted
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Ownership verification checklist incomplete: ID proof, IMEI match, and non-blacklisted checks are mandatory.',
      });
    }

    const totalCost = Number(purchaseAmount);
    const paid =
      paidAmount !== undefined
        ? Number(paidAmount)
        : paymentStatus === 'Pending'
        ? 0
        : totalCost;
    const pending = Math.max(0, totalCost - paid);
    const computedStatus =
      pending === 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Pending';

    // Create UsedMobile inventory item
    const usedMobile = await UsedMobile.create({
      imei: cleanImei,
      serialNumber: serialNumber || '',
      brand,
      model,
      ram: ram || '',
      storage: storage || '',
      colour: colour || '',
      physicalCondition: physicalCondition || 'Good',
      batteryCondition: batteryCondition || 'Good',
      displayCondition: displayCondition || 'Good',
      vendor: vendorDoc._id,
      purchaseCost: totalCost,
      expectedSellingPrice: Number(expectedSellingPrice) || 0,
      status: needsRepair ? 'Under Repair' : 'Inspection Pending',
      images: Array.isArray(images) ? images : [],
      notes: notes || '',
    });

    const purchase = await MobilePurchase.create({
      purchaseDate: purchaseDate || Date.now(),
      vendor: vendorDoc._id,
      usedMobile: usedMobile._id,
      brand,
      model,
      imei: cleanImei,
      serialNumber: serialNumber || '',
      ram: ram || '',
      storage: storage || '',
      colour: colour || '',
      physicalCondition: physicalCondition || 'Good',
      batteryCondition: batteryCondition || 'Good',
      displayCondition: displayCondition || 'Good',
      purchaseAmount: totalCost,
      paidAmount: paid,
      pendingAmount: pending,
      paymentMethod: paymentMethod || 'Cash',
      paymentStatus: computedStatus,
      images: Array.isArray(images) ? images : [],
      ownershipChecklist: {
        idProofVerified: Boolean(checklist.idProofVerified),
        imeiMatchesBoxOrDevice: Boolean(checklist.imeiMatchesBoxOrDevice),
        noFindMyOrFrpLock: Boolean(checklist.noFindMyOrFrpLock),
        notStolenOrBlacklisted: Boolean(checklist.notStolenOrBlacklisted),
        sellerDeclarationSigned: Boolean(checklist.sellerDeclarationSigned),
      },
      registeredBy: req.user._id,
      notes: notes || '',
    });

    usedMobile.purchaseRecord = purchase._id;
    await usedMobile.save();

    if (needsRepair) {
      await RepairOrder.create({
        isCustomerOwned: false,
        usedMobile: usedMobile._id,
        imei: cleanImei,
        mobileModel: `${brand} ${model}`,
        defectDescription: defectDescription || 'Vendor device repair before resale',
        status: 'Pending',
        history: [
          {
            status: 'Pending',
            note: 'Auto-created from Used Mobile Purchase',
            updatedBy: req.user._id,
          },
        ],
        createdBy: req.user._id,
      });
    }

    if (paid > 0) {
      await Payment.create({
        direction: 'outbound',
        referenceType: 'mobile_purchase',
        mobilePurchase: purchase._id,
        vendor: vendorDoc._id,
        amount: paid,
        paymentMethod: paymentMethod || 'Cash',
        notes: `Used mobile purchase payment (${brand} ${model}, IMEI: ${cleanImei})`,
        recordedBy: req.user._id,
      });
    }

    await createNotification({
      title: 'New Used Mobile Purchased',
      message: `${req.user.name} registered ${brand} ${model} (IMEI: ${cleanImei}) from ${vendorDoc.fullName}.`,
      type: 'new_mobile_purchase',
      targetRole: 'admin',
      relatedModel: 'MobilePurchase',
      relatedId: purchase._id,
    });

    await logActivity({
      action: 'CREATE_MOBILE_PURCHASE',
      module: 'MobilePurchase',
      entityType: 'MobilePurchase',
      entityId: purchase._id,
      description: `Purchased used mobile ${brand} ${model} (IMEI: ${cleanImei}) from ${vendorDoc.fullName}`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      data: sanitizeMobilePurchaseForRole(purchase, req.user.role),
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single mobile purchase
// @route   GET /api/mobile-purchases/:id
// @access  Employee / Admin
const getMobilePurchaseById = async (req, res, next) => {
  try {
    const purchase = await MobilePurchase.findById(req.params.id)
      .populate('vendor', 'fullName phone address verificationStatus')
      .populate('usedMobile')
      .populate('registeredBy', 'name employeeId');

    if (!purchase) {
      return res.status(404).json({ success: false, message: 'Purchase record not found' });
    }

    res.json({
      success: true,
      data: sanitizeMobilePurchaseForRole(purchase, req.user.role),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getMobilePurchases,
  checkImeiUnique,
  createMobilePurchase,
  getMobilePurchaseById,
};
