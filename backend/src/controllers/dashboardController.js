const Sale = require('../models/Sale');
const Product = require('../models/Product');
const UsedMobile = require('../models/UsedMobile');
const MobilePurchase = require('../models/MobilePurchase');
const RepairOrder = require('../models/RepairOrder');
const Expense = require('../models/Expense');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');

// @desc    Admin Dashboard KPIs & Charts (real MongoDB calculations)
// @route   GET /api/dashboard/admin
// @access  Admin
const getAdminDashboard = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const sevenDaysAgo = new Date(startOfToday);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);

    const includeMobileAdmin = req.query.includeMobileAdmin === 'true';

    const [
      completedSales,
      products,
      usedMobiles,
      purchases,
      repairs,
      expenses,
      personalExpenses,
    ] = await Promise.all([
      Sale.find({ status: 'Completed' }).populate('items.product', 'category').populate('soldBy', 'name employeeId role'),
      Product.find({ isActive: true }),
      UsedMobile.find({}),
      MobilePurchase.find({}),
      RepairOrder.find({}).populate('createdBy', 'name employeeId role'),
      Expense.find({ isMobileAdminPrivate: { $ne: true }, category: { $ne: 'personal' } }),
      includeMobileAdmin
        ? Expense.find({ $or: [{ category: 'personal' }, { isMobileAdminPrivate: true }] })
        : Promise.resolve([]),
    ]);

    // Today & Month sales (POS Sales + Customer Repair Service Revenue)
    const salesToday = completedSales.filter((s) => new Date(s.saleDate) >= startOfToday);
    const salesThisMonth = completedSales.filter((s) => new Date(s.saleDate) >= startOfMonth);

    const customerRepairs = repairs.filter((r) => r.isCustomerOwned && r.status !== 'Cancelled');
    const repairsToday = customerRepairs.filter((r) => new Date(r.repairStartDate) >= startOfToday);
    const repairsThisMonth = customerRepairs.filter((r) => new Date(r.repairStartDate) >= startOfMonth);

    const totalSalesToday =
      salesToday.reduce((sum, s) => sum + (s.totalAmount || 0), 0) +
      repairsToday.reduce((sum, r) => sum + (r.paidAmount || r.customerServiceCharge || 0), 0);
    const totalSalesThisMonth =
      salesThisMonth.reduce((sum, s) => sum + (s.totalAmount || 0), 0) +
      repairsThisMonth.reduce((sum, r) => sum + (r.paidAmount || r.customerServiceCharge || 0), 0);

    // Accessories sold & profit
    let totalAccessoriesSold = 0;
    let accessoriesRevenue = 0;
    let accessoriesCost = 0;
    const categorySalesMap = {};

    for (const sale of completedSales) {
      for (const item of sale.items) {
        if (item.itemType === 'product') {
          totalAccessoriesSold += item.quantity || 0;
          accessoriesRevenue += item.lineTotal || 0;
          accessoriesCost += (item.unitCostPrice || 0) * (item.quantity || 0);

          const cat = item.product?.category || 'Other accessories';
          categorySalesMap[cat] = (categorySalesMap[cat] || 0) + (item.lineTotal || 0);
        }
      }
    }

    const accessoriesGrossProfit = accessoriesRevenue - accessoriesCost;

    // Used mobiles stats & profit: Net Profit = Selling Price - Purchase Cost - Repair Expenses - Other Direct Expenses
    const soldMobiles = usedMobiles.filter((m) => m.status === 'Sold');
    const unsoldMobiles = usedMobiles.filter((m) => !['Sold', 'Damaged', 'Returned'].includes(m.status));

    let usedMobileRevenue = 0;
    let usedMobileProfit = 0;
    for (const m of soldMobiles) {
      usedMobileRevenue += m.finalSellingPrice || 0;
      usedMobileProfit +=
        (m.finalSellingPrice || 0) -
        (m.purchaseCost || 0) -
        (m.repairExpenses || 0) -
        (m.otherDirectExpenses || 0);
    }

    // Repairs stats
    const totalRepairOrders = repairs.length;
    const pendingRepairOrders = repairs.filter(
      (r) => !['Completed', 'Delivered', 'Cancelled'].includes(r.status)
    ).length;

    const customerRepairRevenue = customerRepairs.reduce(
      (s, r) => s + (r.customerServiceCharge || r.paidAmount || 0),
      0
    );
    const customerRepairExpense = customerRepairs.reduce((s, r) => s + (r.totalRepairExpense || 0), 0);
    const customerRepairProfit = customerRepairRevenue - customerRepairExpense;

    // Inventory Value
    const accessoriesInventoryValue = products.reduce(
      (sum, p) => sum + (p.purchasePrice || 0) * (p.availableQuantity || 0),
      0
    );
    const mobilesInventoryValue = unsoldMobiles.reduce(
      (sum, m) => sum + (m.purchaseCost || 0) + (m.repairExpenses || 0) + (m.otherDirectExpenses || 0),
      0
    );
    const totalInventoryValue = accessoriesInventoryValue + mobilesInventoryValue;

    // Expenses (operating, salaries, other)
    const operatingExpenses = expenses
      .filter((e) => ['shop_operating', 'employee_salary', 'other'].includes(e.category))
      .reduce((sum, e) => sum + (e.amount || 0), 0);
    const allRecordedExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const allRepairExpenses = repairs
      .filter((r) => r.status !== 'Cancelled')
      .reduce((sum, r) => sum + (r.totalRepairExpense || 0), 0);

    const totalBusinessExpenses = operatingExpenses + allRepairExpenses + allRecordedExpenses - operatingExpenses;
    const personalExpensesTotal = includeMobileAdmin
      ? personalExpenses.reduce((sum, e) => sum + (e.amount || 0), 0)
      : 0;

    const grossProfit = Number((accessoriesGrossProfit + usedMobileProfit + customerRepairProfit).toFixed(2));
    const netProfit = Number((grossProfit - operatingExpenses).toFixed(2));

    // Pending Payments
    const pendingSalePayments = completedSales.reduce((sum, s) => sum + (s.pendingAmount || 0), 0);
    const pendingRepairPayments = customerRepairs.reduce((sum, r) => sum + (r.pendingAmount || 0), 0);
    const pendingCustomerPayments = pendingSalePayments + pendingRepairPayments;

    const vendorOutstandingPayments = purchases.reduce((sum, p) => sum + (p.pendingAmount || 0), 0);

    // Low stock
    const lowStockProducts = products.filter((p) => p.availableQuantity <= p.minimumStockLevel);

    const calcWindowMetrics = (startDate, endDate) => {
      const winSales = completedSales.filter((s) => {
        const sd = new Date(s.saleDate);
        return sd >= startDate && sd < endDate;
      });
      const winRepairs = customerRepairs.filter((r) => {
        const rd = new Date(r.repairStartDate);
        return rd >= startDate && rd < endDate;
      });

      const posRevenue = winSales.reduce((sum, s) => sum + (s.totalAmount || 0), 0);
      const posProfit = winSales.reduce((sum, s) => {
        const cost = (s.items || []).reduce(
          (c, item) => c + (item.unitCostPrice || 0) * (item.quantity || 1),
          0
        );
        const netRev = (s.subtotal || 0) - (s.discount || 0);
        return sum + (netRev - cost);
      }, 0);

      const repairRevenue = winRepairs.reduce(
        (sum, r) => sum + (r.paidAmount || r.customerServiceCharge || 0),
        0
      );
      const repairProfit = winRepairs.reduce(
        (sum, r) =>
          sum + ((r.paidAmount || r.customerServiceCharge || 0) - (r.totalRepairExpense || 0)),
        0
      );

      return {
        revenue: Number((posRevenue + repairRevenue).toFixed(2)),
        profit: Number((posProfit + repairProfit).toFixed(2)),
        ordersCount: winSales.length + winRepairs.length,
      };
    };

    // Daily sales chart (last 7 days)
    const dailySalesChart = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(startOfToday);
      d.setDate(d.getDate() - i);
      const nextD = new Date(d);
      nextD.setDate(nextD.getDate() + 1);

      const metrics = calcWindowMetrics(d, nextD);

      dailySalesChart.push({
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        fullLabel: d.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' }),
        date: d.toISOString().slice(0, 10),
        value: metrics.revenue,
        profit: metrics.profit,
        ordersCount: metrics.ordersCount,
      });
    }

    // Monthly revenue & purchase vs sales chart (last 6 months)
    const monthlyRevenueChart = [];
    const purchaseVsSalesChart = [];
    for (let i = 5; i >= 0; i--) {
      const mStart = new Date(now.getFullYear(), now.getMonth() - i, 1, 0, 0, 0, 0);
      const mEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 1, 0, 0, 0, 0);
      const label = mStart.toLocaleDateString('en-US', { month: 'short' });

      const metrics = calcWindowMetrics(mStart, mEnd);

      const monthPurchases = purchases
        .filter((p) => {
          const pd = new Date(p.purchaseDate);
          return pd >= mStart && pd < mEnd;
        })
        .reduce((sum, p) => sum + (p.purchaseAmount || 0), 0);

      monthlyRevenueChart.push({
        label,
        fullLabel: mStart.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
        value: metrics.revenue,
        profit: metrics.profit,
        ordersCount: metrics.ordersCount,
      });
      purchaseVsSalesChart.push({
        label,
        purchases: Number(monthPurchases.toFixed(2)),
        sales: metrics.revenue,
      });
    }

    // Used mobile status breakdown
    const mobileStatusCounts = {};
    for (const m of usedMobiles) {
      mobileStatusCounts[m.status] = (mobileStatusCounts[m.status] || 0) + 1;
    }

    // Live per-employee revenue & activity tracking
    const empMap = {};
    const ensureEmp = (userObj) => {
      if (!userObj || !userObj._id || userObj.role !== 'employee') return null;
      const id = String(userObj._id);
      if (!empMap[id]) {
        empMap[id] = {
          name: userObj.name || 'Staff',
          employeeId: userObj.employeeId || '',
          salesCount: 0,
          repairsCount: 0,
          totalRevenue: 0,
        };
      }
      return empMap[id];
    };

    for (const s of completedSales) {
      const entry = ensureEmp(s.soldBy);
      if (entry) {
        entry.salesCount += 1;
        entry.totalRevenue += s.totalAmount || 0;
      }
    }
    for (const r of customerRepairs) {
      const entry = ensureEmp(r.createdBy);
      if (entry) {
        entry.repairsCount += 1;
        entry.totalRevenue += r.paidAmount || r.customerServiceCharge || 0;
      }
    }
    const employeePerformance = Object.values(empMap).sort((a, b) => b.totalRevenue - a.totalRevenue);

    res.json({
      success: true,
      data: {
        kpis: {
          totalSalesToday: Number(totalSalesToday.toFixed(2)),
          totalSalesThisMonth: Number(totalSalesThisMonth.toFixed(2)),
          totalAccessoriesSold,
          totalUsedMobilesPurchased: purchases.length,
          totalUsedMobilesSold: soldMobiles.length,
          totalRepairOrders,
          pendingRepairOrders,
          totalInventoryValue: Number(totalInventoryValue.toFixed(2)),
          totalBusinessExpenses: Number(totalBusinessExpenses.toFixed(2)),
          personalExpensesTotal: Number(personalExpensesTotal.toFixed(2)),
          grossProfit,
          netProfit,
          pendingCustomerPayments: Number(pendingCustomerPayments.toFixed(2)),
          vendorOutstandingPayments: Number(vendorOutstandingPayments.toFixed(2)),
          lowStockAlertsCount: lowStockProducts.length,
        },
        lowStockProducts: lowStockProducts.slice(0, 10),
        charts: {
          dailySalesChart,
          monthlyRevenueChart,
          purchaseVsSalesChart,
          profitAnalysis: [
            { label: 'Accessories', value: Number(accessoriesGrossProfit.toFixed(2)) },
            { label: 'Used Mobiles', value: Number(usedMobileProfit.toFixed(2)) },
            { label: 'Repairs', value: Number(customerRepairProfit.toFixed(2)) },
          ],
          accessoriesSalesAnalysis: Object.entries(categorySalesMap).map(([label, value]) => ({
            label,
            value: Number(value.toFixed(2)),
          })),
          usedMobileAnalysis: Object.entries(mobileStatusCounts).map(([label, value]) => ({
            label,
            value,
          })),
          employeePerformance,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Employee Dashboard (No sensitive company financials, costs, or profits!)
// @route   GET /api/dashboard/employee
// @access  Employee / Admin
const getEmployeeDashboard = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

    const [
      mySalesTodayCount,
      myPurchasesTodayCount,
      pendingRepairsCount,
      readyForSaleMobilesCount,
      inspectionPendingCount,
      lowStockCount,
      activeRepairsList,
      lowStockList,
      notifications,
    ] = await Promise.all([
      Sale.countDocuments({ soldBy: req.user._id, status: 'Completed', saleDate: { $gte: startOfToday } }),
      MobilePurchase.countDocuments({ registeredBy: req.user._id, purchaseDate: { $gte: startOfToday } }),
      RepairOrder.countDocuments({ status: { $nin: ['Completed', 'Delivered', 'Cancelled'] } }),
      UsedMobile.countDocuments({ status: 'Ready for Sale' }),
      UsedMobile.countDocuments({ status: 'Inspection Pending' }),
      Product.countDocuments({
        isActive: true,
        $expr: { $lte: ['$availableQuantity', '$minimumStockLevel'] },
      }),
      RepairOrder.find({ status: { $nin: ['Completed', 'Delivered', 'Cancelled'] } })
        .populate('customer', 'fullName phone')
        .select('repairId mobileModel defectDescription status isCustomerOwned repairStartDate customer')
        .sort({ repairStartDate: -1 })
        .limit(8),
      Product.find({
        isActive: true,
        $expr: { $lte: ['$availableQuantity', '$minimumStockLevel'] },
      })
        .select('name sku category availableQuantity minimumStockLevel sellingPrice')
        .sort({ availableQuantity: 1 })
        .limit(6),
      Notification.find({ targetRole: { $in: ['employee', 'all'] } })
        .sort({ createdAt: -1 })
        .limit(10),
    ]);

    res.json({
      success: true,
      data: {
        stats: {
          mySalesTodayCount,
          myPurchasesTodayCount,
          pendingRepairsCount,
          readyForSaleMobilesCount,
          inspectionPendingCount,
          lowStockCount,
        },
        activeRepairsList,
        lowStockList,
        notifications,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAdminDashboard,
  getEmployeeDashboard,
};
