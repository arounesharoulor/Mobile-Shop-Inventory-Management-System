const Payment = require('../models/Payment');
const Sale = require('../models/Sale');
const Invoice = require('../models/Invoice');
const RepairOrder = require('../models/RepairOrder');
const MobilePurchase = require('../models/MobilePurchase');
const { logActivity } = require('../utils/activityLogger');
const { getPagination, getDateRangeFilter } = require('../utils/pagination');

// @desc    Get payment records (Employees see only inbound customer payments they recorded or general customer payments; outbound/vendor payments are Admin only)
// @route   GET /api/payments
// @access  Employee / Admin
const getPayments = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { direction, referenceType, customer, vendor } = req.query;
    const dateFilter = getDateRangeFilter(req.query, 'paymentDate');

    const filter = { ...dateFilter };
    if (req.user.role === 'employee') {
      filter.direction = 'inbound';
    } else if (direction) {
      filter.direction = direction;
    }

    if (referenceType) filter.referenceType = referenceType;
    if (customer) filter.customer = customer;
    if (vendor && req.user.role === 'admin') filter.vendor = vendor;

    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .populate('customer', 'fullName phone')
        .populate('vendor', 'fullName phone')
        .populate('recordedBy', 'name')
        .sort({ paymentDate: -1 })
        .skip(skip)
        .limit(limit),
      Payment.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: payments,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Record customer due payment against a Sale or RepairOrder
// @route   POST /api/payments/customer
// @access  Employee / Admin
const recordCustomerPayment = async (req, res, next) => {
  try {
    const { saleId, repairId, amount, paymentMethod = 'Cash', notes = '' } = req.body;
    const payAmt = Number(amount);

    if ((!saleId && !repairId) || !payAmt || payAmt <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid saleId or repairId and positive amount are required',
      });
    }

    if (saleId) {
      const sale = await Sale.findById(saleId);
      if (!sale) return res.status(404).json({ success: false, message: 'Sale not found' });
      if (sale.pendingAmount <= 0) {
        return res.status(400).json({ success: false, message: 'No pending balance on this sale' });
      }
      const applied = Math.min(payAmt, sale.pendingAmount);
      sale.paidAmount += applied;
      sale.pendingAmount = Number(Math.max(0, sale.totalAmount - sale.paidAmount).toFixed(2));
      sale.paymentStatus = sale.pendingAmount === 0 ? 'Paid' : 'Partial';
      await sale.save();

      if (sale.invoice) {
        await Invoice.findByIdAndUpdate(sale.invoice, {
          paidAmount: sale.paidAmount,
          pendingAmount: sale.pendingAmount,
          paymentStatus: sale.paymentStatus,
        });
      }

      const payment = await Payment.create({
        direction: 'inbound',
        referenceType: 'customer_due',
        sale: sale._id,
        customer: sale.customer,
        amount: applied,
        paymentMethod,
        notes: notes || `Customer due payment for ${sale.saleId}`,
        recordedBy: req.user._id,
      });

      await logActivity({
        action: 'CUSTOMER_PAYMENT',
        module: 'Payments',
        entityType: 'Payment',
        entityId: payment._id,
        description: `Recorded customer payment of ${applied} for sale ${sale.saleId}`,
        user: req.user,
        ipAddress: req.ip,
      });

      return res.status(201).json({ success: true, data: payment });
    }

    if (repairId) {
      const repair = await RepairOrder.findById(repairId);
      if (!repair) return res.status(404).json({ success: false, message: 'Repair order not found' });
      if (repair.pendingAmount <= 0) {
        return res.status(400).json({ success: false, message: 'No pending balance on this repair' });
      }
      const applied = Math.min(payAmt, repair.pendingAmount);
      repair.paidAmount += applied;
      repair.pendingAmount = Number(Math.max(0, repair.customerServiceCharge - repair.paidAmount).toFixed(2));
      repair.paymentStatus = repair.pendingAmount === 0 ? 'Paid' : 'Partial';
      await repair.save();

      const payment = await Payment.create({
        direction: 'inbound',
        referenceType: 'repair',
        repairOrder: repair._id,
        customer: repair.customer,
        amount: applied,
        paymentMethod,
        notes: notes || `Repair payment for ${repair.repairId}`,
        recordedBy: req.user._id,
      });

      await logActivity({
        action: 'REPAIR_PAYMENT',
        module: 'Payments',
        entityType: 'Payment',
        entityId: payment._id,
        description: `Recorded repair payment of ${applied} for ${repair.repairId}`,
        user: req.user,
        ipAddress: req.ip,
      });

      return res.status(201).json({ success: true, data: payment });
    }
  } catch (err) {
    next(err);
  }
};

// @desc    Record vendor due payment against MobilePurchase (Admin only)
// @route   POST /api/payments/vendor
// @access  Admin
const recordVendorPayment = async (req, res, next) => {
  try {
    const { purchaseId, amount, paymentMethod = 'Cash', notes = '' } = req.body;
    const payAmt = Number(amount);

    if (!purchaseId || !payAmt || payAmt <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid purchaseId and positive amount are required',
      });
    }

    const purchase = await MobilePurchase.findById(purchaseId);
    if (!purchase) {
      return res.status(404).json({ success: false, message: 'Mobile purchase not found' });
    }
    if (purchase.pendingAmount <= 0) {
      return res.status(400).json({ success: false, message: 'No pending balance on this purchase' });
    }

    const applied = Math.min(payAmt, purchase.pendingAmount);
    purchase.paidAmount += applied;
    purchase.pendingAmount = Number(Math.max(0, purchase.purchaseAmount - purchase.paidAmount).toFixed(2));
    purchase.paymentStatus = purchase.pendingAmount === 0 ? 'Paid' : 'Partial';
    await purchase.save();

    const payment = await Payment.create({
      direction: 'outbound',
      referenceType: 'vendor_due',
      mobilePurchase: purchase._id,
      vendor: purchase.vendor,
      amount: applied,
      paymentMethod,
      notes: notes || `Vendor due payment for ${purchase.purchaseId}`,
      recordedBy: req.user._id,
    });

    await logActivity({
      action: 'VENDOR_PAYMENT',
      module: 'Payments',
      entityType: 'Payment',
      entityId: payment._id,
      description: `Paid ${applied} to vendor for purchase ${purchase.purchaseId}`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: payment });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPayments,
  recordCustomerPayment,
  recordVendorPayment,
};
