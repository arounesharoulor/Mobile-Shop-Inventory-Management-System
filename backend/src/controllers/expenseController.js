const Expense = require('../models/Expense');
const Payment = require('../models/Payment');
const { logActivity } = require('../utils/activityLogger');
const { getPagination, getDateRangeFilter } = require('../utils/pagination');

// @desc    Get all expenses (Admin only)
// @route   GET /api/expenses
// @access  Admin
const getExpenses = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { category, search } = req.query;
    const dateFilter = getDateRangeFilter(req.query, 'expenseDate');

    const filter = { ...dateFilter };
    if (req.query.includeMobileAdmin !== 'true') {
      filter.isMobileAdminPrivate = { $ne: true };
      filter.category = { $ne: 'personal' };
    }
    if (category) filter.category = category;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { paidTo: { $regex: search, $options: 'i' } },
        { expenseId: { $regex: search, $options: 'i' } },
      ];
    }

    const [expenses, total] = await Promise.all([
      Expense.find(filter)
        .populate('vendor', 'fullName')
        .populate('recordedBy', 'name')
        .sort({ expenseDate: -1 })
        .skip(skip)
        .limit(limit),
      Expense.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: expenses,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create business expense (Admin only)
// @route   POST /api/expenses
// @access  Admin
const createExpense = async (req, res, next) => {
  try {
    const {
      category,
      title,
      description,
      paidTo,
      quantityOrUnit,
      amount,
      paidAmount,
      paymentMethod = 'Cash',
      expenseDate,
      vendor,
      isMobileAdminPrivate = false,
    } = req.body;

    if (!category || !title || amount === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Category, title, and amount are required',
      });
    }

    const totalAmt = Number(amount);
    const paid = paidAmount !== undefined ? Number(paidAmount) : totalAmt;
    const status = paid >= totalAmt ? 'Paid' : paid > 0 ? 'Partial' : 'Pending';

    const isPrivateMobileAdmin = Boolean(isMobileAdminPrivate) || category === 'personal';
    const expense = await Expense.create({
      expenseDate: expenseDate || Date.now(),
      category,
      title,
      description: description || '',
      paidTo: paidTo || '',
      quantityOrUnit: quantityOrUnit || '',
      amount: totalAmt,
      paidAmount: paid,
      paymentMethod,
      paymentStatus: status,
      vendor: vendor || undefined,
      isMobileAdminPrivate: isPrivateMobileAdmin,
      recordedBy: req.user._id,
    });

    if (paid > 0 && !isPrivateMobileAdmin) {
      await Payment.create({
        direction: 'outbound',
        referenceType: 'expense',
        expense: expense._id,
        vendor: vendor || undefined,
        amount: paid,
        paymentMethod,
        notes: `Expense: ${title}`,
        recordedBy: req.user._id,
      });
    }

    await logActivity({
      action: 'CREATE_EXPENSE',
      module: 'Expenses',
      entityType: 'Expense',
      entityId: expense._id,
      description: `Recorded expense ${title} (${category}): ${totalAmt}`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: expense });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete expense (Admin only)
// @route   DELETE /api/expenses/:id
// @access  Admin
const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }
    await expense.deleteOne();
    res.json({ success: true, message: 'Expense deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getExpenses,
  createExpense,
  deleteExpense,
};
