const ExcelJS = require('exceljs');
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
          grossBillAmount: 0,
          returnedBillAmount: 0,
          totalBillAmount: 0,
          paidBillAmount: 0,
          pendingBillAmount: 0,
          latestBillDate: b.billDate || b.createdAt,
          hasLatestBillImage: Boolean(b.billImageUrl),
          recentCategories: [],
          recentItemsSummary: [],
          returnedSummary: [],
          bills: [],
        };
      }
      const billRet = b.returnedAmount || 0;
      const billGross = b.grossAmount !== undefined && b.grossAmount !== null ? b.grossAmount : (b.totalAmount || 0) + billRet;
      billSummaryByVendor[vid].billCount += 1;
      billSummaryByVendor[vid].grossBillAmount += billGross;
      billSummaryByVendor[vid].returnedBillAmount += billRet;
      billSummaryByVendor[vid].totalBillAmount += b.totalAmount || 0;
      billSummaryByVendor[vid].paidBillAmount += b.paidAmount || 0;
      billSummaryByVendor[vid].pendingBillAmount += b.pendingAmount || 0;
      if (b.materialCategory && !billSummaryByVendor[vid].recentCategories.includes(b.materialCategory)) {
        billSummaryByVendor[vid].recentCategories.push(b.materialCategory);
      }
      if (b.itemsDescription) {
        const bDate = new Date(b.billDate || b.createdAt).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });
        billSummaryByVendor[vid].recentItemsSummary.push(`[${bDate}] ${b.itemsDescription}`);
      }
      if (Array.isArray(b.returnedItems) && b.returnedItems.length > 0) {
        b.returnedItems.forEach((ri) => {
          const rDate = ri.returnedAt
            ? new Date(ri.returnedAt).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
            : '';
          billSummaryByVendor[vid].returnedSummary.push(
            `${ri.quantity || 1}x ${ri.itemName || 'Returned'} (₹${ri.amount || 0})${rDate ? ` • ${rDate}` : ''}`
          );
        });
      }
      if (req.user.role === 'admin') {
        billSummaryByVendor[vid].bills.push({
          _id: b._id,
          billId: b.billId,
          billNumber: b.billNumber,
          billDate: b.billDate,
          materialCategory: b.materialCategory,
          items: b.items || [],
          itemsDescription: b.itemsDescription,
          grossAmount: billGross,
          returnedAmount: billRet,
          returnedItems: b.returnedItems || [],
          paymentEntries: b.paymentEntries || [],
          totalAmount: b.totalAmount,
          paidAmount: b.paidAmount,
          pendingAmount: b.pendingAmount,
          paymentMethod: b.paymentMethod,
          paymentStatus: b.paymentStatus,
          billImageUrl: b.billImageUrl || '',
          notes: b.notes || '',
        });
      }
    }

    const enriched = vendors.map((v) => {
      const summary = billSummaryByVendor[String(v._id)] || {
        billCount: 0,
        grossBillAmount: 0,
        returnedBillAmount: 0,
        totalBillAmount: 0,
        paidBillAmount: 0,
        pendingBillAmount: 0,
        latestBillDate: null,
        hasLatestBillImage: false,
        recentCategories: [],
        recentItemsSummary: [],
        returnedSummary: [],
        bills: [],
      };
      return {
        ...v.toObject(),
        billCount: summary.billCount,
        latestBillDate: summary.latestBillDate,
        hasLatestBillImage: summary.hasLatestBillImage,
        recentCategories: summary.recentCategories,
        recentItemsSummary: summary.recentItemsSummary,
        returnedSummary: summary.returnedSummary,
        ...(req.user.role === 'admin'
          ? {
              grossBillAmount: summary.grossBillAmount,
              returnedBillAmount: summary.returnedBillAmount,
              totalBillAmount: summary.totalBillAmount,
              paidBillAmount: summary.paidBillAmount,
              pendingBillAmount: summary.pendingBillAmount,
              bills: summary.bills,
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
      const totalReturnedAmount = bills.reduce((sum, b) => sum + (b.returnedAmount || 0), 0);
      const totalGrossAmount = bills.reduce(
        (sum, b) =>
          sum +
          (b.grossAmount !== undefined && b.grossAmount !== null
            ? b.grossAmount
            : (b.totalAmount || 0) + (b.returnedAmount || 0)),
        0
      );
      const totalBillAmount = bills.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
      const totalBillPaid = bills.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
      const totalBillPending = bills.reduce((sum, b) => sum + (b.pendingAmount || 0), 0);
      const totalMobilePurchase = purchases.reduce((sum, p) => sum + (p.purchaseAmount || 0), 0);
      const totalMobilePaid = purchases.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
      const totalMobilePending = purchases.reduce((sum, p) => sum + (p.pendingAmount || 0), 0);
      responseData.financials = {
        totalGrossAmount,
        totalReturnedAmount,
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
const applyExcessPaymentToOlderBills = async ({
  vendorId,
  excludeBillId,
  excessAmount,
  paymentDate,
  paymentMethod,
  sourceBillId,
}) => {
  let remainingExcess = excessAmount;
  const olderPendingBills = await VendorBill.find({
    vendor: vendorId,
    _id: { $ne: excludeBillId },
    pendingAmount: { $gt: 0 },
  }).sort({ billDate: 1, createdAt: 1 });

  for (const oldBill of olderPendingBills) {
    if (remainingExcess <= 0) break;
    const applyAmt = Math.min(oldBill.pendingAmount || 0, remainingExcess);
    if (applyAmt <= 0) continue;
    oldBill.paidAmount = (oldBill.paidAmount || 0) + applyAmt;
    oldBill.pendingAmount = Math.max(0, (oldBill.totalAmount || 0) - oldBill.paidAmount);
    oldBill.paymentStatus =
      oldBill.pendingAmount === 0 && (oldBill.totalAmount || 0) > 0
        ? 'Paid'
        : oldBill.paidAmount > 0
        ? 'Partial'
        : 'Pending';
    oldBill.paymentEntries = Array.isArray(oldBill.paymentEntries) ? oldBill.paymentEntries : [];
    oldBill.paymentEntries.push({
      amount: applyAmt,
      paymentDate,
      paymentMethod,
      note: `Settled with bill ${sourceBillId}`,
    });
    await oldBill.save();

    if (oldBill.expense) {
      await Expense.findByIdAndUpdate(oldBill.expense, {
        paidAmount: oldBill.paidAmount,
        paymentStatus: oldBill.paymentStatus,
      });
    }
    remainingExcess -= applyAmt;
  }
};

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
      variety = '',
      items = [],
      itemsDescription = '',
      totalAmount,
      paidAmount,
      paymentMethod = 'Cash',
      billImageUrl = '',
      billImagePublicId = '',
      notes = '',
    } = req.body;

    const cleanItems = Array.isArray(items)
      ? items
          .filter((it) => it && (it.category || it.variety || it.itemName || Number(it.amount) > 0))
          .map((it) => {
            const qty = Math.max(1, Number(it.quantity) || 1);
            const rawAmount = Number(it.amount);
            const unitPrice = Number(it.unitPrice) || (rawAmount > 0 ? rawAmount / qty : 0);
            const amount = rawAmount > 0 ? rawAmount : unitPrice * qty;
            const cat = (it.category || materialCategory || 'Accessories').trim();
            const customCat = (it.customCategory || '').trim();
            return {
              category: cat,
              customCategory: customCat,
              variety: (it.variety || '').trim(),
              itemName: (it.itemName || it.variety || customCat || '').trim(),
              quantity: qty,
              unitPrice,
              amount,
            };
          })
      : [];

    const itemsTotal = cleanItems.reduce((s, it) => s + (it.amount || 0), 0);
    const totalNum = Number(totalAmount) > 0 ? Number(totalAmount) : itemsTotal;
    if (Number.isNaN(totalNum) || totalNum <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid bill amount greater than 0 is required',
      });
    }

    const itemCats = Array.from(new Set(cleanItems.map((it) => it.category).filter(Boolean)));
    const resolvedCategory =
      itemCats.length > 1
        ? 'Parts & Accessories'
        : ['Spare Parts', 'Accessories', 'Parts & Accessories', 'Other'].includes(itemCats[0])
        ? itemCats[0]
        : materialCategory;

    const derivedDescription =
      itemsDescription.trim() ||
      cleanItems
        .map((it) => {
          const catLabel = it.category === 'Other' && it.customCategory ? it.customCategory : it.category;
          return `${it.quantity}x ${it.itemName || it.variety} [${catLabel}] (₹${it.amount})`;
        })
        .join(', ') ||
      (variety ? `${variety} (${resolvedCategory})` : '');

    const requestedPaidStatus = req.body.paymentStatus;
    const rawPaidInput =
      paidAmount !== undefined && paidAmount !== '' ? Math.max(0, Number(paidAmount) || 0) : 0;
    const rawPaid =
      requestedPaidStatus === 'Pending'
        ? 0
        : requestedPaidStatus === 'Paid'
        ? Math.max(totalNum, rawPaidInput)
        : rawPaidInput;
    const paidNum = Math.min(totalNum, rawPaid);
    const excessTowardsOldDue = Math.max(0, rawPaid - totalNum);
    const pendingNum = Math.max(0, totalNum - paidNum);
    const paymentStatus = pendingNum === 0 && totalNum > 0 ? 'Paid' : paidNum > 0 ? 'Partial' : 'Pending';

    const expenseCategory = resolvedCategory === 'Spare Parts' ? 'spare_parts' : 'other';
    const expense = await Expense.create({
      expenseDate: billDate ? new Date(billDate) : new Date(),
      category: expenseCategory,
      title: `Vendor Bill - ${vendor.fullName}${billNumber ? ` (#${billNumber})` : ''}`,
      description: derivedDescription || `${resolvedCategory} purchased from ${vendor.fullName}`,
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
      materialCategory: resolvedCategory,
      variety: variety || cleanItems[0]?.variety || '',
      items: cleanItems,
      itemsDescription: derivedDescription,
      grossAmount: totalNum,
      returnedAmount: 0,
      returnedItems: [],
      totalAmount: totalNum,
      paidAmount: paidNum,
      pendingAmount: pendingNum,
      paymentMethod,
      paymentStatus,
      paymentEntries:
        paidNum > 0
          ? [
              {
                amount: paidNum,
                paymentDate: billDate ? new Date(billDate) : new Date(),
                paymentMethod,
                note: 'Initial payment',
              },
            ]
          : [],
      billImageUrl,
      billImagePublicId,
      notes,
      expense: expense._id,
      uploadedBy: req.user._id,
    });

    if (excessTowardsOldDue > 0) {
      await applyExcessPaymentToOlderBills({
        vendorId: vendor._id,
        excludeBillId: bill._id,
        excessAmount: excessTowardsOldDue,
        paymentDate: billDate ? new Date(billDate) : new Date(),
        paymentMethod,
        sourceBillId: bill.billId,
      });
    }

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

// @desc    Alter a vendor bill (record returned materials & auto-recalculate net total)
// @route   PUT /api/vendors/:id/bills/:billId
// @access  Admin
const updateVendorBill = async (req, res, next) => {
  try {
    const bill = await VendorBill.findOne({
      _id: req.params.billId,
      vendor: req.params.id,
    });
    if (!bill) {
      return res.status(404).json({ success: false, message: 'Vendor bill not found' });
    }

    const vendor = await Vendor.findById(req.params.id);
    const {
      billNumber,
      billDate,
      billImageUrl,
      billImagePublicId,
      items,
      grossAmount,
      returnedItems,
      returnedAmount,
      paymentEntries,
      paidAmount,
      paymentMethod,
      notes,
    } = req.body;

    if (Array.isArray(items) && items.length > 0) {
      const cleanItems = items
        .filter((it) => it && (it.category || it.variety || it.itemName || Number(it.amount) > 0))
        .map((it) => {
          const qty = Math.max(1, Number(it.quantity) || 1);
          const rawAmount = Number(it.amount);
          const unitPrice = Number(it.unitPrice) || (rawAmount > 0 ? rawAmount / qty : 0);
          const amount = rawAmount > 0 ? rawAmount : unitPrice * qty;
          const cat = (it.category || bill.materialCategory || 'Accessories').trim();
          const customCat = (it.customCategory || '').trim();
          return {
            category: cat,
            customCategory: customCat,
            variety: (it.variety || '').trim(),
            itemName: (it.itemName || it.variety || customCat || '').trim(),
            quantity: qty,
            unitPrice,
            amount,
          };
        });
      bill.items = cleanItems;
      bill.itemsDescription = cleanItems
        .map((it) => {
          const catLabel = it.category === 'Other' && it.customCategory ? it.customCategory : it.category;
          return `${it.quantity}x ${it.itemName || it.variety} [${catLabel}] (₹${it.amount})`;
        })
        .join(', ');
    }

    const itemsSum = (bill.items || []).reduce((s, it) => s + (Number(it.amount) || 0), 0);
    const existingGross =
      bill.grossAmount !== undefined && bill.grossAmount !== null
        ? bill.grossAmount
        : (bill.totalAmount || 0) + (bill.returnedAmount || 0);
    const resolvedGross =
      Number(grossAmount) > 0
        ? Number(grossAmount)
        : itemsSum > 0
        ? itemsSum
        : existingGross;

    let cleanReturns = bill.returnedItems || [];
    if (Array.isArray(returnedItems)) {
      cleanReturns = returnedItems
        .filter((ri) => ri && (ri.itemName?.trim() || Number(ri.amount) > 0))
        .map((ri) => ({
          itemName: String(ri.itemName || 'Returned Material').trim(),
          quantity: Math.max(1, Number(ri.quantity) || 1),
          amount: Math.max(0, Number(ri.amount) || 0),
          note: String(ri.note || '').trim(),
          returnedAt: ri.returnedAt ? new Date(ri.returnedAt) : new Date(),
        }));
    }

    const returnsSum = cleanReturns.reduce((s, ri) => s + (Number(ri.amount) || 0), 0);
    const resolvedReturned =
      returnedAmount !== undefined && returnedAmount !== '' && (!Array.isArray(returnedItems) || cleanReturns.length === 0)
        ? Math.max(0, Number(returnedAmount) || 0)
        : returnsSum;

    const netTotal = Math.max(0, resolvedGross - resolvedReturned);
    const prevPaid = bill.paidAmount || 0;
    let cleanPayments = bill.paymentEntries || [];
    if (Array.isArray(paymentEntries)) {
      cleanPayments = paymentEntries
        .filter((pe) => pe && Number(pe.amount) > 0)
        .map((pe) => ({
          amount: Math.max(0, Number(pe.amount) || 0),
          paymentDate: pe.paymentDate ? new Date(pe.paymentDate) : new Date(),
          paymentMethod: pe.paymentMethod || paymentMethod || 'Cash',
          note: String(pe.note || '').trim(),
        }));
    }
    const paymentsSum = cleanPayments.reduce((s, pe) => s + (Number(pe.amount) || 0), 0);
    const requestedStatus = req.body.paymentStatus;
    const rawPaidInput =
      paidAmount !== undefined && paidAmount !== '' ? Math.max(0, Number(paidAmount) || 0) : 0;
    let resolvedPaid = Array.isArray(paymentEntries)
      ? Math.min(netTotal, paymentsSum)
      : paidAmount !== undefined && paidAmount !== ''
      ? Math.min(netTotal, rawPaidInput)
      : Math.min(netTotal, prevPaid);
    if (requestedStatus === 'Paid') {
      resolvedPaid = netTotal;
    } else if (requestedStatus === 'Pending') {
      resolvedPaid = 0;
    }
    const excessTowardsOldDue =
      !Array.isArray(paymentEntries) && requestedStatus !== 'Pending'
        ? Math.max(0, rawPaidInput - netTotal)
        : 0;
    if (!Array.isArray(paymentEntries) && (paidAmount !== undefined || requestedStatus)) {
      cleanPayments =
        resolvedPaid > 0
          ? [
              {
                amount: resolvedPaid,
                paymentDate: bill.billDate || new Date(),
                paymentMethod: paymentMethod || bill.paymentMethod || 'Cash',
                note: 'Updated payment',
              },
            ]
          : [];
    }
    const resolvedPending = Math.max(0, netTotal - resolvedPaid);
    const resolvedStatus =
      requestedStatus === 'Partial' && resolvedPending > 0
        ? 'Partial'
        : resolvedPending === 0 && netTotal > 0
        ? 'Paid'
        : resolvedPaid > 0
        ? 'Partial'
        : 'Pending';

    if (billNumber !== undefined) bill.billNumber = String(billNumber).trim();
    if (billDate) bill.billDate = new Date(billDate);
    if (billImageUrl !== undefined) bill.billImageUrl = String(billImageUrl || '');
    if (billImagePublicId !== undefined) bill.billImagePublicId = String(billImagePublicId || '');
    if (paymentMethod) bill.paymentMethod = paymentMethod;
    if (notes !== undefined) bill.notes = String(notes).trim();

    bill.grossAmount = resolvedGross;
    bill.returnedItems = cleanReturns;
    bill.returnedAmount = resolvedReturned;
    bill.paymentEntries = cleanPayments;
    bill.totalAmount = netTotal;
    bill.paidAmount = resolvedPaid;
    bill.pendingAmount = resolvedPending;
    bill.paymentStatus = resolvedStatus;
    await bill.save();

    if (excessTowardsOldDue > 0) {
      await applyExcessPaymentToOlderBills({
        vendorId: vendor._id,
        excludeBillId: bill._id,
        excessAmount: excessTowardsOldDue,
        paymentDate: billDate ? new Date(billDate) : new Date(),
        paymentMethod: paymentMethod || bill.paymentMethod || 'Cash',
        sourceBillId: bill.billId,
      });
    }

    if (resolvedPaid > prevPaid && vendor) {
      await Payment.create({
        direction: 'outbound',
        referenceType: 'vendor_bill',
        vendor: vendor._id,
        amount: resolvedPaid - prevPaid,
        paymentMethod: bill.paymentMethod || 'Cash',
        notes: `Settlement on ${bill.billId}${cleanReturns.length ? ` (Returns: ₹${resolvedReturned})` : ''}`,
        recordedBy: req.user._id,
      });
    }

    if (bill.expense) {
      const retNote =
        resolvedReturned > 0
          ? ` | Returned: ₹${resolvedReturned}${cleanReturns.length ? ` (${cleanReturns.map((r) => `${r.quantity}x ${r.itemName}`).join(', ')})` : ''}`
          : '';
      await Expense.findByIdAndUpdate(bill.expense, {
        amount: netTotal,
        paidAmount: resolvedPaid,
        paymentStatus: resolvedStatus,
        paymentMethod: bill.paymentMethod,
        description: `${bill.itemsDescription || bill.materialCategory}${retNote}`,
      });
    }

    await logActivity({
      action: 'UPDATE_VENDOR_BILL',
      module: 'Vendors',
      entityType: 'VendorBill',
      entityId: bill._id,
      description: `Altered vendor bill ${bill.billId} for ${vendor?.fullName || 'Vendor'} (Gross ₹${resolvedGross}, Returned ₹${resolvedReturned}, Net ₹${netTotal})`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.json({ success: true, data: bill });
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

// @desc    Export all vendors & their material bills as Excel (.xlsx)
// @route   GET /api/vendors/export/excel
// @access  Admin
const exportVendorsExcel = async (req, res, next) => {
  try {
    const [vendors, bills] = await Promise.all([
      Vendor.find({ isActive: true }).sort({ createdAt: -1 }),
      VendorBill.find().populate('vendor', 'vendorId fullName phone').sort({ billDate: -1, createdAt: -1 }),
    ]);

    const billStats = {};
    for (const b of bills) {
      const vid = String(b.vendor?._id || b.vendor);
      if (!billStats[vid]) {
        billStats[vid] = { count: 0, total: 0, paid: 0, pending: 0, categories: new Set() };
      }
      billStats[vid].count += 1;
      billStats[vid].total += b.totalAmount || 0;
      billStats[vid].paid += b.paidAmount || 0;
      billStats[vid].pending += b.pendingAmount || 0;
      if (b.materialCategory) billStats[vid].categories.add(b.materialCategory);
    }

    const workbook = new ExcelJS.Workbook();
    const vendorSheet = workbook.addWorksheet('Vendors Summary');
    vendorSheet.columns = [
      { header: 'Vendor ID', key: 'vendorId', width: 16 },
      { header: 'Vendor Name', key: 'fullName', width: 26 },
      { header: 'Phone', key: 'phone', width: 16 },
      { header: 'ID / GST', key: 'idNumber', width: 20 },
      { header: 'Address', key: 'address', width: 26 },
      { header: 'Categories', key: 'categories', width: 24 },
      { header: 'Total Bills', key: 'billCount', width: 12 },
      { header: 'Total Amount (₹)', key: 'totalAmount', width: 18 },
      { header: 'Paid (₹)', key: 'paidAmount', width: 15 },
      { header: 'Pending (₹)', key: 'pendingAmount', width: 15 },
      { header: 'Registered Date', key: 'createdAt', width: 18 },
    ];
    vendorSheet.getRow(1).font = { bold: true };

    vendors.forEach((v) => {
      const st = billStats[String(v._id)] || { count: 0, total: 0, paid: 0, pending: 0, categories: new Set() };
      vendorSheet.addRow({
        vendorId: v.vendorId,
        fullName: v.fullName,
        phone: v.phone,
        idNumber: v.identificationNumber || '-',
        address: v.address || '-',
        categories: Array.from(st.categories).join(', ') || '-',
        billCount: st.count,
        totalAmount: st.total,
        paidAmount: st.paid,
        pendingAmount: st.pending,
        createdAt: new Date(v.createdAt).toLocaleDateString('en-IN'),
      });
    });

    const billSheet = workbook.addWorksheet('Material Bills');
    billSheet.columns = [
      { header: 'Bill ID', key: 'billId', width: 16 },
      { header: 'Date', key: 'billDate', width: 15 },
      { header: 'Vendor Name', key: 'vendorName', width: 24 },
      { header: 'Phone', key: 'vendorPhone', width: 16 },
      { header: 'Bill No.', key: 'billNumber', width: 14 },
      { header: 'Category', key: 'materialCategory', width: 20 },
      { header: 'Items / Varieties', key: 'itemsDescription', width: 42 },
      { header: 'Total (₹)', key: 'totalAmount', width: 14 },
      { header: 'Paid (₹)', key: 'paidAmount', width: 14 },
      { header: 'Pending (₹)', key: 'pendingAmount', width: 14 },
      { header: 'Payment Method', key: 'paymentMethod', width: 16 },
      { header: 'Status', key: 'paymentStatus', width: 12 },
    ];
    billSheet.getRow(1).font = { bold: true };

    bills.forEach((b) => {
      billSheet.addRow({
        billId: b.billId,
        billDate: new Date(b.billDate || b.createdAt).toLocaleDateString('en-IN'),
        vendorName: b.vendor?.fullName || '-',
        vendorPhone: b.vendor?.phone || '-',
        billNumber: b.billNumber || '-',
        materialCategory: b.materialCategory,
        itemsDescription: b.itemsDescription || b.variety || '-',
        totalAmount: b.totalAmount || 0,
        paidAmount: b.paidAmount || 0,
        pendingAmount: b.pendingAmount || 0,
        paymentMethod: b.paymentMethod || 'Cash',
        paymentStatus: b.paymentStatus || 'Paid',
      });
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename=vendors-report.xlsx');
    await workbook.xlsx.write(res);
    res.end();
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
  updateVendorBill,
  deleteVendorBill,
  exportVendorsExcel,
};
