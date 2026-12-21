const RepairOrder = require('../models/RepairOrder');
const UsedMobile = require('../models/UsedMobile');
const Customer = require('../models/Customer');
const SparePart = require('../models/SparePart');
const StockMovement = require('../models/StockMovement');
const Payment = require('../models/Payment');
const Invoice = require('../models/Invoice');
const ShopSettings = require('../models/ShopSettings');
const { logActivity, createNotification } = require('../utils/activityLogger');
const { getPagination, getDateRangeFilter } = require('../utils/pagination');
const { sanitizeRepairForRole } = require('../utils/sanitizer');
const { generateCode } = require('../utils/idGenerator');

const syncUsedMobileRepairCost = async (usedMobileId) => {
  if (!usedMobileId) return;
  const repairs = await RepairOrder.find({
    usedMobile: usedMobileId,
    status: { $ne: 'Cancelled' },
  });
  const total = repairs.reduce((sum, r) => sum + (r.totalRepairExpense || 0), 0);
  await UsedMobile.findByIdAndUpdate(usedMobileId, { repairExpenses: total });
};

// @desc    Get all repair orders
// @route   GET /api/repairs
// @access  Employee / Admin
const getRepairs = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { status, isCustomerOwned, search, technician } = req.query;
    const dateFilter = getDateRangeFilter(req.query, 'repairStartDate');

    const filter = { ...dateFilter };
    if (status) filter.status = status;
    if (technician) filter.technician = technician;
    if (isCustomerOwned !== undefined && isCustomerOwned !== '') {
      filter.isCustomerOwned = isCustomerOwned === 'true';
    }
    if (search) {
      filter.$or = [
        { repairId: { $regex: search, $options: 'i' } },
        { imei: { $regex: search, $options: 'i' } },
        { mobileModel: { $regex: search, $options: 'i' } },
        { defectDescription: { $regex: search, $options: 'i' } },
      ];
    }

    const [repairs, total] = await Promise.all([
      RepairOrder.find(filter)
        .populate('customer', 'fullName phone')
        .populate('usedMobile', 'mobileId brand model imei status')
        .populate('technician', 'name employeeId')
        .sort({ repairStartDate: -1 })
        .skip(skip)
        .limit(limit),
      RepairOrder.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: repairs.map((r) => sanitizeRepairForRole(r, req.user.role)),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create repair order (for purchased UsedMobile or Customer-owned phone)
// @route   POST /api/repairs
// @access  Employee / Admin
const createRepair = async (req, res, next) => {
  try {
    const {
      isCustomerOwned = false,
      usedMobile,
      customer,
      customerName,
      customerPhone,
      imei,
      mobileModel,
      defectDescription,
      devicePassword = '',
      requiredSpareParts = [],
      technician,
      technicianName,
      expectedDeliveryDate,
      labourCharges = 0,
      customerServiceCharge = 0,
      paidAmount = 0,
      paymentMethod = 'Cash',
      notes = '',
    } = req.body;

    if (!imei || !mobileModel || !defectDescription) {
      return res.status(400).json({
        success: false,
        message: 'IMEI, mobile model, and defect description are required',
      });
    }

    let resolvedCustomerId = customer;
    if (isCustomerOwned && !resolvedCustomerId) {
      if (customerName && customerPhone) {
        let existingCust = await Customer.findOne({ phone: customerPhone.trim() });
        if (!existingCust) {
          existingCust = await Customer.create({
            fullName: customerName.trim(),
            phone: customerPhone.trim(),
            createdBy: req.user._id,
          });
        }
        resolvedCustomerId = existingCust._id;
      } else {
        return res.status(400).json({
          success: false,
          message: 'Customer reference or customer name & phone are required for customer-owned repairs',
        });
      }
    }

    if (!isCustomerOwned && !usedMobile) {
      return res.status(400).json({
        success: false,
        message: 'Used mobile reference is required for shop-owned repairs',
      });
    }

    // Resolve and deduct spare parts if provided
    let computedPartsCost = 0;
    const resolvedParts = [];
    for (const item of requiredSpareParts) {
      const qty = Number(item.quantity) || 1;
      let unitCost = Number(item.unitCost) || 0;
      let partName = item.name || 'Spare Part';

      if (item.sparePart) {
        const partDoc = await SparePart.findById(item.sparePart);
        if (!partDoc) {
          return res.status(404).json({ success: false, message: 'Spare part not found' });
        }
        if (partDoc.availableQuantity < qty) {
          return res.status(400).json({
            success: false,
            message: `Insufficient spare part stock for ${partDoc.name}. Available: ${partDoc.availableQuantity}`,
          });
        }
        const prev = partDoc.availableQuantity;
        partDoc.availableQuantity -= qty;
        await partDoc.save();

        await StockMovement.create({
          itemType: 'spare_part',
          sparePart: partDoc._id,
          movementType: 'repair_use',
          quantityChange: -qty,
          previousStock: prev,
          newStock: partDoc.availableQuantity,
          referenceType: 'repair_order',
          notes: `Used in repair for ${mobileModel} (${imei})`,
          performedBy: req.user._id,
        });

        partName = partDoc.name;
        if (!unitCost) unitCost = partDoc.purchasePrice;
      }

      computedPartsCost += unitCost * qty;
      resolvedParts.push({
        sparePart: item.sparePart || undefined,
        name: partName,
        quantity: qty,
        unitCost,
      });
    }

    const labour = Number(labourCharges) || 0;
    const totalExpense = labour + computedPartsCost;

    const serviceCharge = isCustomerOwned ? Number(customerServiceCharge) || 0 : 0;
    const paid = isCustomerOwned ? Number(paidAmount) || 0 : 0;
    const pending = isCustomerOwned ? Math.max(0, serviceCharge - paid) : 0;
    const pStatus = !isCustomerOwned
      ? 'Not Applicable'
      : pending === 0 && serviceCharge > 0
      ? 'Paid'
      : paid > 0
      ? 'Partial'
      : 'Pending';

    const repair = await RepairOrder.create({
      isCustomerOwned: Boolean(isCustomerOwned),
      usedMobile: !isCustomerOwned ? usedMobile : undefined,
      customer: isCustomerOwned ? resolvedCustomerId : undefined,
      imei: String(imei).trim(),
      mobileModel,
      defectDescription,
      devicePassword: String(devicePassword || '').trim(),
      paymentMethod,
      requiredSpareParts: resolvedParts,
      technician: technician || undefined,
      technicianName: technicianName || '',
      expectedDeliveryDate: expectedDeliveryDate || undefined,
      labourCharges: labour,
      sparePartsCost: computedPartsCost,
      totalRepairExpense: totalExpense,
      customerServiceCharge: serviceCharge,
      paidAmount: paid,
      pendingAmount: pending,
      paymentStatus: pStatus,
      status: 'Pending',
      notes,
      history: [
        {
          status: 'Pending',
          note: 'Repair order created',
          updatedBy: req.user._id,
        },
      ],
      createdBy: req.user._id,
    });

    if (!isCustomerOwned && usedMobile) {
      await UsedMobile.findByIdAndUpdate(usedMobile, { status: 'Under Repair' });
      await syncUsedMobileRepairCost(usedMobile);
    }

    if (isCustomerOwned && paid > 0) {
      await Payment.create({
        direction: 'inbound',
        referenceType: 'repair',
        repairOrder: repair._id,
        customer: resolvedCustomerId,
        amount: paid,
        paymentMethod,
        notes: `Advance/payment for repair ${repair.repairId}`,
        recordedBy: req.user._id,
      });
    }

    await logActivity({
      action: 'CREATE_REPAIR',
      module: 'Repairs',
      entityType: 'RepairOrder',
      entityId: repair._id,
      description: `Created repair order ${repair.repairId} for ${mobileModel} (${imei})`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      data: sanitizeRepairForRole(repair, req.user.role),
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update repair status, technician, expenses, or notes
// @route   PUT /api/repairs/:id
// @access  Employee (status/notes/expectedDeliveryDate/technician) / Admin (all including labourCharges & parts cost)
const updateRepair = async (req, res, next) => {
  try {
    const repair = await RepairOrder.findById(req.params.id);
    if (!repair) {
      return res.status(404).json({ success: false, message: 'Repair order not found' });
    }

    const prevStatus = repair.status;
    if (req.user.role !== 'admin') {
      if (req.body.status === 'Delivered') {
        return res.status(403).json({
          success: false,
          message: 'Only Admin can mark a repair as Delivered and record the final payment.',
        });
      }
      if (req.body.paidAmount !== undefined || req.body.customerServiceCharge !== undefined) {
        return res.status(403).json({
          success: false,
          message: 'Only Admin can set or update the final repair amount and payment.',
        });
      }
    }
    const allowedAll = ['status', 'technician', 'technicianName', 'expectedDeliveryDate', 'repairCompletionDate', 'notes', 'defectDescription', 'mobileModel', 'imei', 'devicePassword'];
    allowedAll.forEach((f) => {
      if (req.body[f] !== undefined) repair[f] = req.body[f];
    });

    if (repair.isCustomerOwned) {
      const targetStatus = req.body.status || repair.status;
      if (
        req.body.paidAmount !== undefined &&
        Number(req.body.paidAmount) > (repair.paidAmount || 0) &&
        !['Completed', 'Delivered'].includes(targetStatus)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Repair payment can only be updated once the repair is Completed or Delivered.',
        });
      }
      if (req.body.customerServiceCharge !== undefined) {
        repair.customerServiceCharge = Number(req.body.customerServiceCharge) || 0;
      }
      if (req.body.paymentMethod) {
        repair.paymentMethod = req.body.paymentMethod;
        await Promise.all([
          Invoice.updateMany({ repairOrder: repair._id }, { $set: { paymentMethod: req.body.paymentMethod } }),
          Payment.updateMany({ repairOrder: repair._id }, { $set: { paymentMethod: req.body.paymentMethod } }),
        ]);
      }
      if (req.body.paidAmount !== undefined) {
        const newPaid = Number(req.body.paidAmount) || 0;
        const delta = newPaid - (repair.paidAmount || 0);
        repair.paidAmount = newPaid;
        if (delta > 0) {
          await Payment.create({
            direction: 'inbound',
            referenceType: 'repair',
            repairOrder: repair._id,
            customer: repair.customer,
            amount: delta,
            paymentMethod: req.body.paymentMethod || repair.paymentMethod || 'Cash',
            notes: `Payment on repair ${repair.repairId}`,
            recordedBy: req.user._id,
          });
        }
      }
      repair.pendingAmount = Math.max(0, (repair.customerServiceCharge || 0) - (repair.paidAmount || 0));
      repair.paymentStatus =
        repair.pendingAmount === 0 && (repair.customerServiceCharge || 0) > 0
          ? 'Paid'
          : (repair.paidAmount || 0) > 0
          ? 'Partial'
          : 'Pending';
    }

    if (req.user.role === 'admin') {
      if (req.body.labourCharges !== undefined) repair.labourCharges = Number(req.body.labourCharges);
      if (req.body.sparePartsCost !== undefined) repair.sparePartsCost = Number(req.body.sparePartsCost);
      repair.totalRepairExpense = (repair.labourCharges || 0) + (repair.sparePartsCost || 0);
    }

    if (req.body.status && req.body.status !== prevStatus) {
      repair.history.push({
        status: req.body.status,
        note: req.body.statusNote || `Status updated to ${req.body.status}`,
        updatedBy: req.user._id,
      });

      if (['Completed', 'Delivered'].includes(req.body.status)) {
        repair.repairCompletionDate = new Date();
      }
    }

    await repair.save();

    let repairInvoice = null;
    if (
      repair.isCustomerOwned &&
      (['Completed', 'Delivered'].includes(repair.status) ||
        (repair.paidAmount || 0) > 0 ||
        req.body.generateInvoice)
    ) {
      const settings = (await ShopSettings.findOne()) || {
        shopName: 'A2S COMMUNICATION',
        address: 'No 165, Chinnasubrayapillai Street, Lobourte Street Corner, (Near Balaji Bookstall), Puducherry - 605 001',
        phone: '76677 27873',
        gstNumber: '34AVPPV4994C2ZX',
        defaultTaxRate: 0,
        invoicePrefix: 'INV',
      };
      const customerDoc = repair.customer ? await Customer.findById(repair.customer) : null;
      const subtotal = Number(repair.customerServiceCharge || 0);
      const discount = Math.max(0, Number(req.body.discount) || 0);
      const effectiveTaxRate =
        req.body.taxRate !== undefined ? Number(req.body.taxRate) : settings.defaultTaxRate || 0;
      const taxable = Math.max(0, subtotal - discount);
      const taxAmount = Number(((taxable * effectiveTaxRate) / 100).toFixed(2));
      const totalAmount = Number((taxable + taxAmount).toFixed(2));
      const paid = Math.min(totalAmount, Math.max(0, Number(repair.paidAmount) || 0));
      const pending = Number(Math.max(0, totalAmount - paid).toFixed(2));
      const invPayStatus =
        pending === 0 && totalAmount > 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Pending';
      const method = req.body.paymentMethod || repair.paymentMethod || 'Cash';
      repair.paymentMethod = method;

      const invPayload = {
        invoiceDate: new Date(),
        repairOrder: repair._id,
        customer: customerDoc ? customerDoc._id : repair.customer || undefined,
        shopDetails: {
          shopName: settings.shopName,
          address: settings.address,
          phone: settings.phone,
          gstNumber: settings.gstNumber || '',
        },
        customerDetails: {
          name: customerDoc?.fullName || 'Customer',
          phone: customerDoc?.phone || '',
          address: customerDoc?.address || '',
        },
        items: [
          {
            name: `${repair.mobileModel} — Repair (${repair.repairId})`,
            skuOrImei: repair.imei || repair.repairId,
            quantity: 1,
            unitPrice: subtotal,
            discount,
            total: Math.max(0, subtotal - discount),
          },
        ],
        subtotal,
        discount,
        taxRate: effectiveTaxRate,
        taxAmount,
        totalAmount,
        paidAmount: paid,
        pendingAmount: pending,
        paymentMethod: method,
        paymentStatus: invPayStatus,
      };

      repairInvoice = await Invoice.findOne({ repairOrder: repair._id });
      const isNewInvoice = !repairInvoice;
      if (repairInvoice) {
        Object.assign(repairInvoice, invPayload);
        await repairInvoice.save();
      } else {
        repairInvoice = await Invoice.create({
          ...invPayload,
          invoiceNumber: generateCode(settings.invoicePrefix || 'INV'),
          createdBy: req.user._id,
        });
      }

      if (isNewInvoice || (req.body.status && req.body.status !== prevStatus) || req.body.paidAmount !== undefined) {
        const repairDateLabel = new Date(repairInvoice.invoiceDate).toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
        await createNotification({
          title: `Repair Invoice • ${repairInvoice.invoiceNumber}`,
          message: `By ${req.user.name} (${req.user.role}) on ${repairDateLabel} | Customer: ${invPayload.customerDetails.name} | Device: ${repair.mobileModel} (${repair.repairId}) | Charge: ₹${subtotal.toLocaleString(
            'en-IN'
          )} | Discount: ₹${discount.toLocaleString('en-IN')} | Tax (${effectiveTaxRate}%): ₹${taxAmount.toLocaleString(
            'en-IN'
          )} | Total: ₹${totalAmount.toLocaleString('en-IN')} | Paid: ₹${paid.toLocaleString(
            'en-IN'
          )}${pending > 0 ? ` | Due: ₹${pending.toLocaleString('en-IN')}` : ''}`,
          type: 'repair_invoice_generated',
          targetRole: 'admin',
          relatedModel: 'Invoice',
          relatedId: repairInvoice._id,
        });
      }
    }

    if (!repair.isCustomerOwned && repair.usedMobile) {
      await syncUsedMobileRepairCost(repair.usedMobile);
      const mobile = await UsedMobile.findById(repair.usedMobile);
      if (mobile) {
        if (
          req.user.role === 'admin' &&
          req.body.expectedSellingPrice !== undefined &&
          Number(req.body.expectedSellingPrice) > 0
        ) {
          mobile.expectedSellingPrice = Number(req.body.expectedSellingPrice);
        }
        if (
          ['Completed', 'Delivered'].includes(repair.status) &&
          !['Ready for Sale', 'Sold'].includes(mobile.status)
        ) {
          mobile.status = 'Ready for Sale';

          await createNotification({
            title: 'Mobile Ready for Resale',
            message: `${mobile.brand} ${mobile.model} (IMEI: ${mobile.imei}) repair completed and Ready for Sale.`,
            type: 'mobile_ready_for_resale',
            targetRole: 'all',
            relatedModel: 'UsedMobile',
            relatedId: mobile._id,
          });
        }
        await mobile.save();
      }
    }

    if (req.body.status && req.body.status !== prevStatus) {
      await createNotification({
        title: req.body.status === 'Completed' ? 'Repair Completed' : 'Repair Stage Updated',
        message: `${req.user.name} (${req.user.role}) moved ${repair.repairId} (${repair.mobileModel}) from ${prevStatus} to ${repair.status}.`,
        type: req.body.status === 'Completed' ? 'repair_completed' : 'repair_status_updated',
        targetRole: 'admin',
        relatedModel: 'RepairOrder',
        relatedId: repair._id,
      });
    }

    await logActivity({
      action: 'UPDATE_REPAIR',
      module: 'Repairs',
      entityType: 'RepairOrder',
      entityId: repair._id,
      description: `Updated repair ${repair.repairId} status: ${prevStatus} -> ${repair.status}`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      data: sanitizeRepairForRole(repair, req.user.role),
      invoice: repairInvoice || undefined,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single repair order
// @route   GET /api/repairs/:id
// @access  Employee / Admin
const getRepairById = async (req, res, next) => {
  try {
    const repair = await RepairOrder.findById(req.params.id)
      .populate('customer', 'fullName phone address')
      .populate('usedMobile', 'mobileId brand model imei status')
      .populate('technician', 'name employeeId')
      .populate('history.updatedBy', 'name role');

    if (!repair) {
      return res.status(404).json({ success: false, message: 'Repair order not found' });
    }

    res.json({
      success: true,
      data: sanitizeRepairForRole(repair, req.user.role),
      invoice: repairInvoice || undefined,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getRepairs,
  createRepair,
  updateRepair,
  getRepairById,
};
