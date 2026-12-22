const Customer = require('../models/Customer');
const Sale = require('../models/Sale');
const RepairOrder = require('../models/RepairOrder');
const UsedMobile = require('../models/UsedMobile');
const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
const { logActivity } = require('../utils/activityLogger');
const { getPagination } = require('../utils/pagination');
const { sanitizeSaleForRole, sanitizeRepairForRole } = require('../utils/sanitizer');

// @desc    Get all customers with search & pagination
// @route   GET /api/customers
// @access  Employee / Admin
const getCustomers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, isActive } = req.query;

    const filter = {};
    if (isActive !== undefined && isActive !== '') {
      filter.isActive = isActive === 'true';
    } else {
      filter.isActive = true;
    }

    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { alternativePhone: { $regex: search, $options: 'i' } },
        { customerId: { $regex: search, $options: 'i' } },
      ];
    }

    const [customers, total] = await Promise.all([
      Customer.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Customer.countDocuments(filter),
    ]);

    const customerIds = customers.map((c) => c._id);
    const [repairs, usedMobiles, sales] = await Promise.all([
      RepairOrder.find({
        customer: { $in: customerIds },
        isCustomerOwned: true,
      }).sort({ repairStartDate: -1 }),
      UsedMobile.find({
        sellerCustomer: { $in: customerIds },
      }).sort({ createdAt: -1 }),
      Sale.find({
        customer: { $in: customerIds },
        status: 'Completed',
      }).sort({ saleDate: -1 }),
    ]);

    const saleMap = {};
    for (const s of sales) {
      const cid = String(s.customer);
      if (!saleMap[cid]) {
        const firstItem = s.items?.[0];
        const summary =
          s.items?.length > 1
            ? `${firstItem?.itemName || 'Item'} +${s.items.length - 1} more`
            : firstItem?.itemName || 'POS Purchase';
        saleMap[cid] = {
          _id: s._id,
          saleId: s.saleId,
          saleDate: s.saleDate,
          itemsSummary: summary,
          imei: firstItem?.skuOrImei || '',
          totalAmount: s.totalAmount || 0,
          paidAmount: s.paidAmount || 0,
          pendingAmount: s.pendingAmount || 0,
          paymentStatus: s.paymentStatus || 'Paid',
          totalSalePending: 0,
        };
      }
      saleMap[cid].totalSalePending += s.pendingAmount || 0;
    }

    const usedMobileIds = usedMobiles.map((m) => m._id);
    const usedMobileRepairs = usedMobileIds.length
      ? await RepairOrder.find({ usedMobile: { $in: usedMobileIds } }).sort({ createdAt: -1 })
      : [];
    const usedRepairByMobile = {};
    for (const ur of usedMobileRepairs) {
      const mid = String(ur.usedMobile);
      if (!usedRepairByMobile[mid]) usedRepairByMobile[mid] = ur;
    }

    const usedMobileMap = {};
    for (const m of usedMobiles) {
      const cid = String(m.sellerCustomer);
      if (!usedMobileMap[cid]) {
        const rep = usedRepairByMobile[String(m._id)];
        usedMobileMap[cid] = {
          _id: m._id,
          mobileId: m.mobileId,
          brand: m.brand,
          model: m.model,
          fullModel: `${m.brand} ${m.model}`.trim(),
          imei: m.imei,
          status: m.status,
          defectDescription: rep?.defectDescription || m.notes || '',
          usedRepairId: rep?._id || null,
          createdAt: m.createdAt,
          ...(req.user.role === 'admin' ? { purchaseCost: m.purchaseCost } : {}),
        };
      }
    }

    const repairMap = {};
    for (const r of repairs) {
      const cid = String(r.customer);
      if (!repairMap[cid]) {
        repairMap[cid] = {
          latestRepair: {
            _id: r._id,
            repairId: r.repairId,
            mobileModel: r.mobileModel,
            defectDescription: r.defectDescription,
            repairStartDate: r.repairStartDate,
            repairCompletionDate: r.repairCompletionDate,
            status: r.status,
            customerServiceCharge: r.customerServiceCharge || 0,
            paidAmount: r.paidAmount || 0,
            pendingAmount: r.pendingAmount || 0,
            paymentStatus: r.paymentStatus,
            paymentMethod: r.paymentMethod || 'Cash',
            imei: r.imei || '',
            devicePassword: r.devicePassword || '',
          },
          totalPaid: 0,
          totalPending: 0,
        };
      }
      repairMap[cid].totalPaid += r.paidAmount || 0;
      if (r.status !== 'Cancelled') {
        repairMap[cid].totalPending += r.pendingAmount || 0;
      }
    }

    const enriched = customers.map((c) => {
      const info = repairMap[String(c._id)] || { latestRepair: null, totalPaid: 0, totalPending: 0 };
      const saleInfo = saleMap[String(c._id)] || null;
      const totalDueAmount = (info.totalPending || 0) + (saleInfo?.totalSalePending || 0);
      const dueDate =
        (info.latestRepair?.pendingAmount > 0 && info.latestRepair?.repairStartDate) ||
        (saleInfo?.pendingAmount > 0 && saleInfo?.saleDate) ||
        info.latestRepair?.repairStartDate ||
        saleInfo?.saleDate ||
        c.createdAt;
      return {
        ...c.toObject(),
        latestRepair: info.latestRepair,
        latestUsedMobile: usedMobileMap[String(c._id)] || null,
        latestSale: saleInfo,
        totalRepairPaid: info.totalPaid,
        totalDueAmount,
        dueDate,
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

// @desc    Create customer
// @route   POST /api/customers
// @access  Employee / Admin
const createCustomer = async (req, res, next) => {
  try {
    const { fullName, phone, alternativePhone, address, email, notes } = req.body;
    if (!fullName || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Full name and phone number are required',
      });
    }

    const customer = await Customer.create({
      fullName,
      phone,
      alternativePhone,
      address,
      email,
      notes,
      createdBy: req.user._id,
    });

    await logActivity({
      action: 'CREATE_CUSTOMER',
      module: 'Customers',
      entityType: 'Customer',
      entityId: customer._id,
      description: `Added customer ${customer.fullName} (${customer.phone})`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: customer });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single customer + full history (purchases, repairs, invoices, pending payments, transactions)
// @route   GET /api/customers/:id
// @access  Employee / Admin
const getCustomerById = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    const [sales, repairs, invoices, payments] = await Promise.all([
      Sale.find({ customer: customer._id }).sort({ saleDate: -1 }).populate('soldBy', 'name'),
      RepairOrder.find({ customer: customer._id }).sort({ repairStartDate: -1 }).populate('technician', 'name'),
      Invoice.find({ customer: customer._id }).sort({ invoiceDate: -1 }),
      Payment.find({ customer: customer._id }).sort({ paymentDate: -1 }).populate('recordedBy', 'name'),
    ]);

    const pendingSales = sales
      .filter((s) => s.status === 'Completed' && s.pendingAmount > 0)
      .reduce((sum, s) => sum + s.pendingAmount, 0);

    const pendingRepairs = repairs
      .filter((r) => r.status !== 'Cancelled' && r.pendingAmount > 0)
      .reduce((sum, r) => sum + r.pendingAmount, 0);

    res.json({
      success: true,
      data: {
        customer,
        sales: sales.map((s) => sanitizeSaleForRole(s, req.user.role)),
        repairs: repairs.map((r) => sanitizeRepairForRole(r, req.user.role)),
        invoices,
        payments,
        pendingAmount: pendingSales + pendingRepairs,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update customer
// @route   PUT /api/customers/:id
// @access  Employee / Admin
const updateCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    const fields = ['fullName', 'phone', 'alternativePhone', 'address', 'email', 'notes', 'isActive'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) customer[f] = req.body[f];
    });

    await customer.save();

    await logActivity({
      action: 'UPDATE_CUSTOMER',
      module: 'Customers',
      entityType: 'Customer',
      entityId: customer._id,
      description: `Updated customer ${customer.fullName}`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.json({ success: true, data: customer });
  } catch (err) {
    next(err);
  }
};

// @desc    Deactivate (soft delete) customer
// @route   DELETE /api/customers/:id
// @access  Employee / Admin
const deleteCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    customer.isActive = false;
    await customer.save();

    await logActivity({
      action: 'DEACTIVATE_CUSTOMER',
      module: 'Customers',
      entityType: 'Customer',
      entityId: customer._id,
      description: `Deactivated customer ${customer.fullName}`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Customer deactivated successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getCustomers,
  createCustomer,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
};
