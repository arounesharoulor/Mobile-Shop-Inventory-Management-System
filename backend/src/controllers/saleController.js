const Sale = require('../models/Sale');
const Invoice = require('../models/Invoice');
const Product = require('../models/Product');
const UsedMobile = require('../models/UsedMobile');
const Customer = require('../models/Customer');
const Payment = require('../models/Payment');
const StockMovement = require('../models/StockMovement');
const ShopSettings = require('../models/ShopSettings');
const { logActivity, createNotification } = require('../utils/activityLogger');
const { getPagination, getDateRangeFilter } = require('../utils/pagination');
const { sanitizeSaleForRole } = require('../utils/sanitizer');
const { generateCode } = require('../utils/idGenerator');

// @desc    Get all sales
// @route   GET /api/sales
// @access  Employee / Admin
const getSales = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { status, paymentStatus, search, customer } = req.query;
    const dateFilter = getDateRangeFilter(req.query, 'saleDate');

    const filter = { ...dateFilter };
    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (customer) filter.customer = customer;
    if (search) {
      filter.$or = [
        { saleId: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
      ];
    }

    const [sales, total] = await Promise.all([
      Sale.find(filter)
        .populate('customer', 'fullName phone')
        .populate('invoice', 'invoiceNumber paymentStatus')
        .populate('soldBy', 'name employeeId')
        .sort({ saleDate: -1 })
        .skip(skip)
        .limit(limit),
      Sale.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: sales.map((s) => sanitizeSaleForRole(s, req.user.role)),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create POS sale + deduct stock + update UsedMobile + generate Invoice + record Payment
// @route   POST /api/sales
// @access  Employee / Admin
const createSale = async (req, res, next) => {
  try {
    const {
      customer,
      customerName,
      customerPhone,
      items,
      discount = 0,
      taxRate,
      billType = 'non_gst',
      taxInclusive = true,
      warranty = '',
      paidAmount,
      paymentMethod = 'Cash',
      notes = '',
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one item is required for billing',
      });
    }

    let customerDoc = null;
    if (customer) {
      customerDoc = await Customer.findById(customer);
      if (!customerDoc) {
        return res.status(404).json({ success: false, message: 'Customer not found' });
      }
    } else if (customerName && customerPhone) {
      customerDoc = await Customer.findOne({ phone: String(customerPhone).trim() });
      if (!customerDoc) {
        customerDoc = await Customer.create({
          fullName: String(customerName).trim(),
          phone: String(customerPhone).trim(),
          createdBy: req.user._id,
        });
      }
    }

    const settings = (await ShopSettings.findOne()) || {
      shopName: 'A2S COMMUNICATION',
      address: 'No 165, Chinnasubrayapillai Street, Lobourte Street Corner, (Near Balaji Bookstall), Puducherry - 605 001',
      phone: '76677 27873',
      gstNumber: '34AVPPV4994C2ZX',
      defaultTaxRate: 0,
      invoicePrefix: 'INV',
    };

    // Pre-validate all items before mutating stock
    const resolvedItems = [];
    const seenMobileIds = new Set();
    let hasProduct = false;
    let hasMobile = false;

    for (const rawItem of items) {
      const itemType = rawItem.itemType;
      const qty = Math.max(1, Number(rawItem.quantity) || 1);
      const itemDiscount = Math.max(0, Number(rawItem.discount) || 0);

      if (itemType === 'product') {
        hasProduct = true;
        const product = await Product.findById(rawItem.product);
        if (!product || !product.isActive) {
          return res.status(404).json({ success: false, message: 'Accessory product not found or inactive' });
        }
        if (product.availableQuantity < qty) {
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for ${product.name}. Available: ${product.availableQuantity}`,
          });
        }
        const unitSellingPrice =
          rawItem.unitSellingPrice !== undefined ? Number(rawItem.unitSellingPrice) : product.sellingPrice;
        const lineTotal = Math.max(0, unitSellingPrice * qty - itemDiscount);

        resolvedItems.push({
          doc: product,
          itemType: 'product',
          product: product._id,
          name: product.name,
          skuOrImei: product.sku,
          quantity: qty,
          unitSellingPrice,
          unitCostPrice: product.purchasePrice,
          discount: itemDiscount,
          lineTotal,
        });
      } else if (itemType === 'used_mobile') {
        hasMobile = true;
        const mobileIdStr = String(rawItem.usedMobile);
        if (seenMobileIds.has(mobileIdStr)) {
          return res.status(400).json({
            success: false,
            message: 'Duplicate used mobile in the same bill',
          });
        }
        seenMobileIds.add(mobileIdStr);

        const mobile = await UsedMobile.findById(rawItem.usedMobile);
        if (!mobile) {
          return res.status(404).json({ success: false, message: 'Used mobile not found' });
        }
        if (mobile.status !== 'Ready for Sale') {
          return res.status(400).json({
            success: false,
            message: `Mobile ${mobile.brand} ${mobile.model} (${mobile.imei}) is '${mobile.status}' and cannot be sold. Only 'Ready for Sale' mobiles can be billed.`,
          });
        }

        const unitSellingPrice =
          rawItem.unitSellingPrice !== undefined
            ? Number(rawItem.unitSellingPrice)
            : mobile.expectedSellingPrice || 0;
        const lineTotal = Math.max(0, unitSellingPrice - itemDiscount);

        resolvedItems.push({
          doc: mobile,
          itemType: 'used_mobile',
          usedMobile: mobile._id,
          name: `${mobile.brand} ${mobile.model}`,
          skuOrImei: mobile.imei,
          hsnSac: rawItem.hsnSac || '8517',
          quantity: 1,
          unitSellingPrice,
          unitCostPrice: (mobile.purchaseCost || 0) + (mobile.repairExpenses || 0) + (mobile.otherDirectExpenses || 0),
          discount: itemDiscount,
          lineTotal,
        });
      } else if (itemType === 'manual') {
        hasProduct = true;
        const itemName = String(rawItem.name || '').trim();
        if (!itemName) {
          return res.status(400).json({ success: false, message: 'Manual bill item name is required' });
        }
        const unitSellingPrice = Math.max(0, Number(rawItem.unitSellingPrice) || 0);
        const lineTotal = Math.max(0, unitSellingPrice * qty - itemDiscount);
        resolvedItems.push({
          doc: null,
          itemType: 'manual',
          name: itemName,
          skuOrImei: rawItem.skuOrImei || '',
          hsnSac: rawItem.hsnSac || '',
          quantity: qty,
          unitSellingPrice,
          unitCostPrice: 0,
          discount: itemDiscount,
          lineTotal,
        });
      } else {
        return res.status(400).json({ success: false, message: `Invalid itemType: ${itemType}` });
      }
    }

    const subtotal = resolvedItems.reduce((sum, i) => sum + i.lineTotal, 0);
    const billDiscount = Math.max(0, Number(discount) || 0);
    const taxableAmount = Math.max(0, subtotal - billDiscount);
    const resolvedBillType = billType === 'gst' || (billType !== 'non_gst' && Number(taxRate) > 0) ? 'gst' : 'non_gst';
    const effectiveTaxRate =
      resolvedBillType === 'gst'
        ? Number(taxRate) > 0
          ? Number(taxRate)
          : settings.defaultTaxRate > 0
            ? settings.defaultTaxRate
            : 18
        : 0;
    const isTaxInclusive = resolvedBillType === 'gst' ? taxInclusive !== false : false;
    let taxAmount = 0;
    let totalAmount = Number(taxableAmount.toFixed(2));
    if (resolvedBillType === 'gst' && effectiveTaxRate > 0) {
      if (isTaxInclusive) {
        const baseBeforeTax = Number((taxableAmount / (1 + effectiveTaxRate / 100)).toFixed(2));
        taxAmount = Number((taxableAmount - baseBeforeTax).toFixed(2));
        totalAmount = Number(taxableAmount.toFixed(2));
      } else {
        taxAmount = Number(((taxableAmount * effectiveTaxRate) / 100).toFixed(2));
        totalAmount = Number((taxableAmount + taxAmount).toFixed(2));
      }
    }

    const paid = paidAmount !== undefined ? Math.min(totalAmount, Math.max(0, Number(paidAmount))) : totalAmount;
    const pending = Number(Math.max(0, totalAmount - paid).toFixed(2));
    const paymentStatus = pending === 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Pending';
    const saleType = hasProduct && hasMobile ? 'mixed' : hasMobile ? 'used_mobile' : 'accessories';

    const sale = await Sale.create({
      customer: customerDoc ? customerDoc._id : undefined,
      customerName: customerDoc ? customerDoc.fullName : customerName || 'Walk-in Customer',
      saleType,
      items: resolvedItems.map(({ doc, ...rest }) => rest),
      subtotal,
      discount: billDiscount,
      taxRate: effectiveTaxRate,
      taxAmount,
      totalAmount,
      paidAmount: paid,
      pendingAmount: pending,
      paymentMethod,
      paymentStatus,
      status: 'Completed',
      soldBy: req.user._id,
      notes,
    });

    // Deduct stock & mark used mobiles as Sold
    for (const item of resolvedItems) {
      if (item.itemType === 'product') {
        const prev = item.doc.availableQuantity;
        item.doc.availableQuantity -= item.quantity;
        await item.doc.save();

        await StockMovement.create({
          itemType: 'product',
          product: item.doc._id,
          movementType: 'sale',
          quantityChange: -item.quantity,
          previousStock: prev,
          newStock: item.doc.availableQuantity,
          referenceType: 'sale',
          referenceId: sale._id,
          notes: `Sold via ${sale.saleId}`,
          performedBy: req.user._id,
        });

        if (item.doc.availableQuantity <= item.doc.minimumStockLevel) {
          await createNotification({
            title: 'Low Stock Alert',
            message: `${item.doc.name} (${item.doc.sku}) dropped to ${item.doc.availableQuantity} units.`,
            type: 'low_stock',
            targetRole: 'all',
            relatedModel: 'Product',
            relatedId: item.doc._id,
          });
        }
      } else if (item.itemType === 'used_mobile') {
        item.doc.status = 'Sold';
        item.doc.soldDate = sale.saleDate;
        item.doc.soldToCustomer = customerDoc ? customerDoc._id : undefined;
        item.doc.soldBy = req.user._id;
        item.doc.finalSellingPrice = item.lineTotal;
        item.doc.saleRecord = sale._id;
        await item.doc.save();
      }
    }

    // Generate unique Invoice
    const invoice = await Invoice.create({
      invoiceNumber: generateCode(settings.invoicePrefix || 'INV'),
      invoiceDate: sale.saleDate,
      sale: sale._id,
      customer: customerDoc ? customerDoc._id : undefined,
      shopDetails: {
        shopName: settings.shopName,
        address: settings.address,
        phone: settings.phone,
        gstNumber: settings.gstNumber || '',
      },
      customerDetails: {
        name: sale.customerName,
        phone: customerDoc ? customerDoc.phone : '',
        address: customerDoc ? customerDoc.address : '',
      },
      items: resolvedItems.map((i) => ({
        name: i.name,
        skuOrImei: i.skuOrImei,
        hsnSac: i.hsnSac || '',
        quantity: i.quantity,
        unitPrice: i.unitSellingPrice,
        discount: i.discount,
        total: i.lineTotal,
      })),
      subtotal,
      discount: billDiscount,
      taxRate: effectiveTaxRate,
      taxAmount,
      totalAmount,
      paidAmount: paid,
      pendingAmount: pending,
      paymentMethod,
      paymentStatus,
      billType: resolvedBillType,
      taxInclusive: isTaxInclusive,
      warranty: String(warranty || '').trim(),
      createdBy: req.user._id,
    });

    sale.invoice = invoice._id;
    await sale.save();

    if (paid > 0) {
      await Payment.create({
        direction: 'inbound',
        referenceType: 'sale',
        sale: sale._id,
        customer: customerDoc ? customerDoc._id : undefined,
        amount: paid,
        paymentMethod,
        notes: `POS payment for ${invoice.invoiceNumber}`,
        recordedBy: req.user._id,
      });
    }

    if (pending > 0) {
      await createNotification({
        title: 'Pending Customer Payment',
        message: `Invoice ${invoice.invoiceNumber} for ${sale.customerName} has pending balance of ₹${pending.toLocaleString('en-IN')}.`,
        type: 'pending_customer_payment',
        targetRole: 'all',
        relatedModel: 'Invoice',
        relatedId: invoice._id,
      });
    }

    const totalItemDiscounts = resolvedItems.reduce((sum, i) => sum + (i.discount || 0), 0);
    const totalDiscountGiven = Number((billDiscount + totalItemDiscounts).toFixed(2));
    const saleDateLabel = new Date(sale.saleDate).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const itemSummary = resolvedItems
      .map(
        (i) =>
          `${i.name}${i.skuOrImei ? ` (${i.skuOrImei})` : ''} x${i.quantity} @ ₹${Number(
            i.unitSellingPrice || 0
          ).toLocaleString('en-IN')} = ₹${Number(i.lineTotal || 0).toLocaleString('en-IN')}`
      )
      .join(', ');
    const saleLabel =
      saleType === 'used_mobile'
        ? 'Used Mobile Sold'
        : saleType === 'mixed'
        ? 'Mobile & Accessories Sold'
        : 'Accessories Sold';

    await createNotification({
      title: `${saleLabel} • ${invoice.invoiceNumber}`,
      message: `By ${req.user.name} (${req.user.role}) on ${saleDateLabel} | Customer: ${sale.customerName} | Items: ${itemSummary} | Discount: ₹${totalDiscountGiven.toLocaleString(
        'en-IN'
      )} | Tax (${effectiveTaxRate}%): ₹${taxAmount.toLocaleString('en-IN')} | Total: ₹${totalAmount.toLocaleString(
        'en-IN'
      )} | Paid: ₹${paid.toLocaleString('en-IN')}${
        pending > 0 ? ` | Due: ₹${pending.toLocaleString('en-IN')}` : ''
      }`,
      type: 'sale_invoice_generated',
      targetRole: 'admin',
      relatedModel: 'Invoice',
      relatedId: invoice._id,
    });

    await logActivity({
      action: 'CREATE_SALE',
      module: 'POS',
      entityType: 'Sale',
      entityId: sale._id,
      description: `Completed sale ${sale.saleId} (${invoice.invoiceNumber}) Total: ${totalAmount}`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      data: {
        sale: sanitizeSaleForRole(sale, req.user.role),
        invoice,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Cancel a sale and reverse stock/mobile status/payments
// @route   POST /api/sales/:id/cancel
// @access  Admin
const cancelSale = async (req, res, next) => {
  try {
    const sale = await Sale.findById(req.params.id);
    if (!sale) {
      return res.status(404).json({ success: false, message: 'Sale not found' });
    }
    if (sale.status === 'Cancelled') {
      return res.status(400).json({ success: false, message: 'Sale is already cancelled' });
    }

    for (const item of sale.items) {
      if (item.itemType === 'product' && item.product) {
        const product = await Product.findById(item.product);
        if (product) {
          const prev = product.availableQuantity;
          product.availableQuantity += item.quantity;
          await product.save();

          await StockMovement.create({
            itemType: 'product',
            product: product._id,
            movementType: 'cancellation_reversal',
            quantityChange: item.quantity,
            previousStock: prev,
            newStock: product.availableQuantity,
            referenceType: 'sale_cancellation',
            referenceId: sale._id,
            notes: `Stock reversed from cancelled sale ${sale.saleId}`,
            performedBy: req.user._id,
          });
        }
      } else if (item.itemType === 'used_mobile' && item.usedMobile) {
        await UsedMobile.findByIdAndUpdate(item.usedMobile, {
          status: 'Ready for Sale',
          soldDate: null,
          soldToCustomer: null,
          soldBy: null,
          finalSellingPrice: 0,
          saleRecord: null,
        });
      }
    }

    if (sale.paidAmount > 0) {
      await Payment.create({
        direction: 'outbound',
        referenceType: 'reversal',
        sale: sale._id,
        customer: sale.customer || undefined,
        amount: sale.paidAmount,
        paymentMethod: sale.paymentMethod,
        notes: `Refund/reversal for cancelled sale ${sale.saleId}`,
        recordedBy: req.user._id,
      });
    }

    sale.status = 'Cancelled';
    sale.cancelledAt = new Date();
    sale.cancelledBy = req.user._id;
    sale.cancellationReason = req.body.reason || 'Cancelled by Admin';
    await sale.save();

    if (sale.invoice) {
      await Invoice.findByIdAndUpdate(sale.invoice, { paymentStatus: 'Cancelled' });
    }

    await logActivity({
      action: 'CANCEL_SALE',
      module: 'POS',
      entityType: 'Sale',
      entityId: sale._id,
      description: `Cancelled sale ${sale.saleId} and reversed stock/payments`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: 'Sale cancelled and stock/payments reversed',
      data: sale,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single sale
// @route   GET /api/sales/:id
// @access  Employee / Admin
const getSaleById = async (req, res, next) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate('customer', 'fullName phone address')
      .populate('invoice')
      .populate('soldBy', 'name employeeId');

    if (!sale) {
      return res.status(404).json({ success: false, message: 'Sale not found' });
    }

    res.json({
      success: true,
      data: sanitizeSaleForRole(sale, req.user.role),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSales,
  createSale,
  cancelSale,
  getSaleById,
};
