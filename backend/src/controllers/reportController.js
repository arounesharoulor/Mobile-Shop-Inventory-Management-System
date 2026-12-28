const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const Sale = require('../models/Sale');
const MobilePurchase = require('../models/MobilePurchase');
const Product = require('../models/Product');
const UsedMobile = require('../models/UsedMobile');
const RepairOrder = require('../models/RepairOrder');
const Customer = require('../models/Customer');
const Vendor = require('../models/Vendor');
const ActivityLog = require('../models/ActivityLog');
const Expense = require('../models/Expense');
const { getDateRangeFilter } = require('../utils/pagination');

const buildReportData = async (type, query) => {
  switch (type) {
    case 'sales': {
      const dateFilter = getDateRangeFilter(query, 'saleDate');
      const rows = await Sale.find({ status: 'Completed', ...dateFilter })
        .populate('soldBy', 'name')
        .sort({ saleDate: -1 });
      return {
        title: 'Sales Report',
        columns: ['Sale ID', 'Date', 'Customer', 'Type', 'Total', 'Paid', 'Pending', 'Method', 'Sold By'],
        rows: rows.map((s) => ({
          id: s.saleId,
          date: new Date(s.saleDate).toLocaleDateString(),
          customer: s.customerName,
          type: s.saleType,
          total: s.totalAmount,
          paid: s.paidAmount,
          pending: s.pendingAmount,
          method: s.paymentMethod,
          soldBy: s.soldBy?.name || '-',
        })),
      };
    }

    case 'purchases': {
      const dateFilter = getDateRangeFilter(query, 'purchaseDate');
      const rows = await MobilePurchase.find(dateFilter)
        .populate('vendor', 'fullName phone')
        .populate('sellerCustomer', 'fullName phone')
        .populate('registeredBy', 'name')
        .sort({ purchaseDate: -1 });
      return {
        title: 'Used Mobile Purchase Report',
        columns: ['Purchase ID', 'Date', 'Seller', 'Device', 'IMEI', 'Amount', 'Paid', 'Pending', 'Status'],
        rows: rows.map((p) => ({
          id: p.purchaseId,
          date: new Date(p.purchaseDate).toLocaleDateString(),
          vendor: p.vendor?.fullName || p.sellerCustomer?.fullName || '-',
          device: `${p.brand} ${p.model}`,
          imei: p.imei,
          amount: p.purchaseAmount,
          paid: p.paidAmount,
          pending: p.pendingAmount,
          status: p.paymentStatus,
        })),
      };
    }

    case 'accessories-stock': {
      const rows = await Product.find({ isActive: true }).sort({ name: 1 });
      return {
        title: 'Accessories Stock Report',
        columns: ['SKU', 'Name', 'Category', 'Qty', 'Min Level', 'Cost', 'Selling Price', 'Stock Value'],
        rows: rows.map((p) => ({
          sku: p.sku,
          name: p.name,
          category: p.category,
          qty: p.availableQuantity,
          minLevel: p.minimumStockLevel,
          cost: p.purchasePrice,
          sellingPrice: p.sellingPrice,
          stockValue: p.purchasePrice * p.availableQuantity,
        })),
      };
    }

    case 'used-mobile-stock': {
      const rows = await UsedMobile.find({}).populate('vendor', 'fullName').sort({ createdAt: -1 });
      return {
        title: 'Used Mobile Stock Report',
        columns: ['Mobile ID', 'Brand & Model', 'IMEI', 'Status', 'Purchase Cost', 'Repair Exp', 'Selling Price', 'Profit'],
        rows: rows.map((m) => ({
          id: m.mobileId,
          device: `${m.brand} ${m.model}`,
          imei: m.imei,
          status: m.status,
          purchaseCost: m.purchaseCost,
          repairExpenses: m.repairExpenses,
          sellingPrice: m.status === 'Sold' ? m.finalSellingPrice : m.expectedSellingPrice,
          profit: m.netProfit,
        })),
      };
    }

    case 'repairs': {
      const dateFilter = getDateRangeFilter(query, 'repairStartDate');
      const rows = await RepairOrder.find(dateFilter)
        .populate('technician', 'name')
        .sort({ repairStartDate: -1 });
      return {
        title: 'Repair Orders Report',
        columns: ['Repair ID', 'Model', 'IMEI', 'Type', 'Status', 'Technician', 'Parts Cost', 'Labour', 'Total Expense'],
        rows: rows.map((r) => ({
          id: r.repairId,
          model: r.mobileModel,
          imei: r.imei,
          type: r.isCustomerOwned ? 'Customer' : 'Shop Stock',
          status: r.status,
          technician: r.technician?.name || r.technicianName || '-',
          partsCost: r.sparePartsCost,
          labour: r.labourCharges,
          totalExpense: r.totalRepairExpense,
        })),
      };
    }

    case 'customers': {
      const rows = await Customer.find({ isActive: true }).sort({ fullName: 1 });
      return {
        title: 'Customer Report',
        columns: ['Customer ID', 'Name', 'Phone', 'Alt Phone', 'Email', 'Address'],
        rows: rows.map((c) => ({
          id: c.customerId,
          name: c.fullName,
          phone: c.phone,
          altPhone: c.alternativePhone || '-',
          email: c.email || '-',
          address: c.address || '-',
        })),
      };
    }

    case 'vendors': {
      const rows = await Vendor.find({ isActive: true }).sort({ fullName: 1 });
      return {
        title: 'Vendor Report',
        columns: ['Vendor ID', 'Name', 'Phone', 'Verification', 'ID Type', 'Address'],
        rows: rows.map((v) => ({
          id: v.vendorId,
          name: v.fullName,
          phone: v.phone,
          verification: v.verificationStatus,
          idType: v.identificationType || '-',
          address: v.address || '-',
        })),
      };
    }

    case 'employee-activity': {
      const dateFilter = getDateRangeFilter(query, 'createdAt');
      const rows = await ActivityLog.find(dateFilter)
        .populate('performedBy', 'name employeeId')
        .sort({ createdAt: -1 })
        .limit(200);
      return {
        title: 'Employee Activity Report',
        columns: ['Date', 'Employee', 'Role', 'Module', 'Action', 'Description'],
        rows: rows.map((a) => ({
          date: new Date(a.createdAt).toLocaleString(),
          employee: a.performedBy?.name || '-',
          role: a.role,
          module: a.module,
          action: a.action,
          description: a.description,
        })),
      };
    }

    case 'expenses': {
      const dateFilter = getDateRangeFilter(query, 'expenseDate');
      const rows = await Expense.find({ ...dateFilter, isMobileAdminPrivate: { $ne: true }, category: { $ne: 'personal' } }).sort({ expenseDate: -1 });
      return {
        title: 'Expense Report',
        columns: ['Expense ID', 'Date', 'Category', 'Title', 'Amount', 'Paid', 'Status'],
        rows: rows.map((e) => ({
          id: e.expenseId,
          date: new Date(e.expenseDate).toLocaleDateString(),
          category: e.category,
          title: e.title,
          amount: e.amount,
          paid: e.paidAmount,
          status: e.paymentStatus,
        })),
      };
    }

    case 'revenue':
    case 'profit-loss': {
      const saleDateFilter = getDateRangeFilter(query, 'saleDate');
      const expDateFilter = getDateRangeFilter(query, 'expenseDate');
      const repairDateFilter = getDateRangeFilter(query, 'repairStartDate');

      const [sales, repairs, expenses] = await Promise.all([
        Sale.find({ status: 'Completed', ...saleDateFilter }).populate('customer', 'fullName phone'),
        RepairOrder.find({ status: { $ne: 'Cancelled' }, ...repairDateFilter }).populate('customer', 'fullName phone'),
        Expense.find({ ...expDateFilter, isMobileAdminPrivate: { $ne: true }, category: { $ne: 'personal' } }),
      ]);

      let accRev = 0;
      let accCost = 0;
      let mobRev = 0;
      let mobCost = 0;
      const accessoryProfits = [];
      const usedMobileProfits = [];
      const repairProfits = [];

      for (const s of sales) {
        const custName = s.customer?.fullName || s.customerName || 'Walk-in Customer';
        const custPhone = s.customer?.phone || '';
        for (const item of s.items) {
          const itemRev = item.lineTotal || 0;
          if (item.itemType === 'product') {
            const cost = (item.unitCostPrice || 0) * (item.quantity || 0);
            accRev += itemRev;
            accCost += cost;
            accessoryProfits.push({
              name: item.itemName,
              skuOrImei: item.skuOrImei || '',
              customerName: custName,
              customerPhone: custPhone,
              quantity: item.quantity || 1,
              sellingPrice: itemRev,
              costPrice: cost,
              profit: itemRev - cost,
              date: s.saleDate,
              saleId: s.saleId,
            });
          } else {
            const cost = item.unitCostPrice || 0;
            mobRev += itemRev;
            mobCost += cost;
            usedMobileProfits.push({
              name: item.itemName,
              skuOrImei: item.skuOrImei || '',
              customerName: custName,
              customerPhone: custPhone,
              sellingPrice: itemRev,
              costPrice: cost,
              profit: itemRev - cost,
              date: s.saleDate,
              saleId: s.saleId,
            });
          }
        }
      }

      for (const r of repairs) {
        if (r.isCustomerOwned) {
          const rev = r.customerServiceCharge || 0;
          const cost = r.totalRepairExpense || 0;
          repairProfits.push({
            name: r.mobileModel,
            repairId: r.repairId,
            customerName: r.customer?.fullName || 'Customer',
            customerPhone: r.customer?.phone || '',
            sellingPrice: rev,
            costPrice: cost,
            profit: rev - cost,
            status: r.status,
            date: r.repairStartDate,
          });
        }
      }

      const custRepairRev = repairs
        .filter((r) => r.isCustomerOwned)
        .reduce((sum, r) => sum + (r.customerServiceCharge || 0), 0);
      const custRepairCost = repairs
        .filter((r) => r.isCustomerOwned)
        .reduce((sum, r) => sum + (r.totalRepairExpense || 0), 0);

      const operatingExp = expenses
        .filter((e) => ['shop_operating', 'employee_salary', 'other'].includes(e.category))
        .reduce((sum, e) => sum + (e.amount || 0), 0);

      const totalRevenue = accRev + mobRev + custRepairRev;
      const totalCogs = accCost + mobCost + custRepairCost;
      const grossProfit = totalRevenue - totalCogs;
      const netProfit = grossProfit - operatingExp;

      return {
        title: type === 'revenue' ? 'Revenue Report' : 'Profit & Loss Report',
        columns: ['Metric', 'Amount'],
        rows: [
          { metric: 'Accessories Sales Revenue', amount: accRev },
          { metric: 'Used Mobile Sales Revenue', amount: mobRev },
          { metric: 'Customer Repair Service Income', amount: custRepairRev },
          { metric: 'Total Revenue', amount: totalRevenue },
          { metric: 'Cost of Goods & Repair Direct Costs', amount: totalCogs },
          { metric: 'Gross Profit', amount: grossProfit },
          { metric: 'Operating & Salary Expenses', amount: operatingExp },
          { metric: 'Net Profit', amount: netProfit },
        ],
        breakdown: {
          accessoryProfits,
          usedMobileProfits,
          repairProfits,
        },
      };
    }

    case 'pending-payments': {
      const [sales, repairs, purchases] = await Promise.all([
        Sale.find({ status: 'Completed', pendingAmount: { $gt: 0 } }),
        RepairOrder.find({ isCustomerOwned: true, status: { $ne: 'Cancelled' }, pendingAmount: { $gt: 0 } }).populate('customer', 'fullName phone'),
        MobilePurchase.find({ pendingAmount: { $gt: 0 } }).populate('vendor', 'fullName phone'),
      ]);

      const rows = [
        ...sales.map((s) => ({
          type: 'Customer Sale',
          ref: s.saleId,
          party: s.customerName,
          total: s.totalAmount,
          paid: s.paidAmount,
          pending: s.pendingAmount,
        })),
        ...repairs.map((r) => ({
          type: 'Customer Repair',
          ref: r.repairId,
          party: r.customer?.fullName || '-',
          total: r.customerServiceCharge,
          paid: r.paidAmount,
          pending: r.pendingAmount,
        })),
        ...purchases.map((p) => ({
          type: 'Vendor Payable',
          ref: p.purchaseId,
          party: p.vendor?.fullName || '-',
          total: p.purchaseAmount,
          paid: p.paidAmount,
          pending: p.pendingAmount,
        })),
      ];

      return {
        title: 'Pending Payments Report',
        columns: ['Type', 'Reference', 'Customer/Vendor', 'Total', 'Paid', 'Pending'],
        rows,
      };
    }

    default:
      return null;
  }
};

// @desc    Get report JSON
// @route   GET /api/reports/:type
// @access  Admin
const getReport = async (req, res, next) => {
  try {
    const data = await buildReportData(req.params.type, req.query);
    if (!data) {
      return res.status(400).json({ success: false, message: 'Unknown report type' });
    }
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

// @desc    Export report to Excel (.xlsx) or PDF (.pdf)
// @route   GET /api/reports/:type/export?format=excel|pdf
// @access  Admin
const exportReport = async (req, res, next) => {
  try {
    const format = (req.query.format || 'excel').toLowerCase();
    const report = await buildReportData(req.params.type, req.query);
    if (!report) {
      return res.status(400).json({ success: false, message: 'Unknown report type' });
    }

    if (format === 'pdf') {
      const doc = new PDFDocument({ margin: 35, size: 'A4' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=${req.params.type}-report.pdf`);
      doc.pipe(res);

      doc.fontSize(16).font('Helvetica-Bold').text(report.title);
      doc.fontSize(9).font('Helvetica').text(`Generated: ${new Date().toLocaleString()}`);
      doc.moveDown();

      report.rows.forEach((row, idx) => {
        const line = Object.values(row).join(' | ');
        doc.fontSize(9).text(`${idx + 1}. ${line}`);
      });

      doc.end();
      return;
    }

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(report.title.slice(0, 30));
    sheet.columns = report.columns.map((h) => ({
      header: h,
      width: Math.max(14, String(h).length + 6),
    }));
    sheet.getRow(1).font = { bold: true };
    report.rows.forEach((r) => {
      sheet.addRow(Object.values(r));
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename=${req.params.type}-report.xlsx`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
};

module.exports = { getReport, exportReport };
