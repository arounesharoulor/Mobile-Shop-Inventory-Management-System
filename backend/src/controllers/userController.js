const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const Sale = require('../models/Sale');
const RepairOrder = require('../models/RepairOrder');
const MobilePurchase = require('../models/MobilePurchase');
const { logActivity } = require('../utils/activityLogger');
const { getPagination, getDateRangeFilter } = require('../utils/pagination');
const { sanitizeSaleForRole, sanitizeRepairForRole, sanitizeMobilePurchaseForRole } = require('../utils/sanitizer');

// @desc    Get all employees / users (Admin only)
// @route   GET /api/users
// @access  Admin
const getUsers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, role, isActive } = req.query;

    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined && isActive !== '') {
      filter.isActive = isActive === 'true';
    }
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { employeeId: { $regex: search, $options: 'i' } },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: users,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create new employee or admin (Admin only)
// @route   POST /api/users
// @access  Admin
const createUser = async (req, res, next) => {
  try {
    const { name, phone, email, password, address, joiningDate, role, salary } = req.body;

    if (!name || !phone || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, phone, email, and password are required',
      });
    }

    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email already exists',
      });
    }

    const user = await User.create({
      name,
      phone,
      email,
      password,
      address,
      joiningDate: joiningDate || Date.now(),
      role: role || 'employee',
      salary: salary || 0,
    });

    await logActivity({
      action: 'CREATE_USER',
      module: 'Employees',
      entityType: 'User',
      entityId: user._id,
      description: `Created ${user.role} account for ${user.name} (${user.employeeId})`,
      user: req.user,
      ipAddress: req.ip,
    });

    const userObj = user.toObject();
    delete userObj.password;

    res.status(201).json({
      success: true,
      data: userObj,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update employee info / status / credentials (Admin only)
// @route   PUT /api/users/:id
// @access  Admin
const updateUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const updatable = ['name', 'phone', 'email', 'address', 'joiningDate', 'role', 'isActive', 'salary'];
    updatable.forEach((field) => {
      if (req.body[field] !== undefined) {
        user[field] = req.body[field];
      }
    });

    if (req.body.password && req.body.password.length >= 6) {
      user.password = req.body.password;
    }

    await user.save();

    await logActivity({
      action: 'UPDATE_USER',
      module: 'Employees',
      entityType: 'User',
      entityId: user._id,
      description: `Updated employee ${user.name} (${user.employeeId})`,
      user: req.user,
      ipAddress: req.ip,
    });

    const userObj = user.toObject();
    delete userObj.password;

    res.json({ success: true, data: userObj });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single employee details with activity, sales, and repair assignments (Admin only)
// @route   GET /api/users/:id/summary
// @access  Admin
const getUserSummary = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const dateFilter = getDateRangeFilter(req.query, 'createdAt');

    const [activities, sales, repairs, purchases] = await Promise.all([
      ActivityLog.find({ performedBy: user._id, ...dateFilter }).sort({ createdAt: -1 }).limit(50),
      Sale.find({ soldBy: user._id, status: 'Completed', ...dateFilter }).sort({ saleDate: -1 }).limit(30),
      RepairOrder.find({
        $or: [{ technician: user._id }, { createdBy: user._id }],
        ...dateFilter,
      })
        .sort({ createdAt: -1 })
        .limit(30),
      MobilePurchase.find({ registeredBy: user._id, ...dateFilter }).sort({ purchaseDate: -1 }).limit(30),
    ]);

    const totalSalesAmount = sales.reduce((sum, s) => sum + (s.totalAmount || 0), 0);
    const completedRepairs = repairs.filter((r) => ['Completed', 'Delivered'].includes(r.status)).length;
    const pendingRepairs = repairs.filter((r) => !['Completed', 'Delivered', 'Cancelled'].includes(r.status)).length;

    res.json({
      success: true,
      data: {
        user,
        metrics: {
          totalSalesCount: sales.length,
          totalSalesAmount,
          completedRepairs,
          pendingRepairs,
          totalPurchasesRegistered: purchases.length,
        },
        activities,
        sales,
        repairs,
        purchases,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Employee views their OWN daily activities (Employee or Admin)
// @route   GET /api/users/my-activities
// @access  Private (Employee / Admin)
const getMyActivities = async (req, res, next) => {
  try {
    const dateFilter = getDateRangeFilter(req.query, 'createdAt');
    const saleDateFilter = getDateRangeFilter(req.query, 'saleDate');
    const purchaseDateFilter = getDateRangeFilter(req.query, 'purchaseDate');

    const [activities, sales, repairs, purchases] = await Promise.all([
      ActivityLog.find({ performedBy: req.user._id, ...dateFilter }).sort({ createdAt: -1 }).limit(50),
      Sale.find({ soldBy: req.user._id, ...saleDateFilter }).sort({ saleDate: -1 }).limit(30),
      RepairOrder.find({
        $or: [{ technician: req.user._id }, { createdBy: req.user._id }],
        ...dateFilter,
      })
        .sort({ createdAt: -1 })
        .limit(30),
      MobilePurchase.find({ registeredBy: req.user._id, ...purchaseDateFilter })
        .populate('vendor', 'fullName phone')
        .sort({ purchaseDate: -1 })
        .limit(30),
    ]);

    res.json({
      success: true,
      data: {
        activities,
        sales: sales.map((s) => sanitizeSaleForRole(s, req.user.role)),
        repairs: repairs.map((r) => sanitizeRepairForRole(r, req.user.role)),
        purchases: purchases.map((p) => sanitizeMobilePurchaseForRole(p, req.user.role)),
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get technicians list for repair assignment dropdown
// @route   GET /api/users/staff/list
// @access  Private
const getStaffList = async (req, res, next) => {
  try {
    const staff = await User.find({ isActive: true })
      .select('_id employeeId name role phone')
      .sort({ name: 1 });
    res.json({ success: true, data: staff });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getUsers,
  createUser,
  updateUser,
  getUserSummary,
  getMyActivities,
  getStaffList,
};
