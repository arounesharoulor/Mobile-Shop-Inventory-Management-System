const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { logActivity } = require('../utils/activityLogger');

const generateToken = (id, role) => {
  return jwt.sign(
    { id, role },
    process.env.JWT_SECRET || 'dev_fallback_secret_change_in_prod',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// @desc    Register a new user (Admin or Employee)
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const { name, email, phone, password, role = 'employee', address = '' } = req.body;
    if (!name || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, phone, and password are required',
      });
    }
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
    }

    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    const assignedRole = ['admin', 'employee'].includes(role) ? role : 'employee';
    if (assignedRole === 'admin') {
      const existingAdmin = await User.exists({ role: 'admin' });
      if (existingAdmin) {
        return res.status(403).json({
          success: false,
          message: 'An Admin account already exists. Only one Admin is allowed.',
        });
      }
    }
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      password,
      role: assignedRole,
      address: address.trim(),
      lastLogin: new Date(),
    });

    await logActivity({
      action: 'REGISTER',
      module: 'Auth',
      entityType: 'User',
      entityId: user._id,
      description: `${user.name} (${user.role}) registered`,
      user,
      ipAddress: req.ip,
    });

    const token = generateToken(user._id, user.role);
    res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        employeeId: user.employeeId,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive,
        joiningDate: user.joiningDate,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Login user (Admin or Employee)
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact Admin.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    user.lastLogin = new Date();
    await user.save();

    await logActivity({
      action: 'LOGIN',
      module: 'Auth',
      entityType: 'User',
      entityId: user._id,
      description: `${user.name} (${user.role}) logged in`,
      user,
      ipAddress: req.ip,
    });

    const token = generateToken(user._id, user.role);

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        employeeId: user.employeeId,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address || '',
        shopNotes: user.shopNotes || '',
        commonDivisions: user.commonDivisions || { accessories: true, service: true },
        role: user.role,
        isActive: user.isActive,
        joiningDate: user.joiningDate,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get current logged-in user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
};

// @desc    Change own password
// @route   PUT /api/auth/change-password
// @access  Private
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Valid current password and new password (min 6 chars) are required',
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password updated successfully',
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update current logged-in user profile & notes
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, email, address, shopNotes, commonDivisions } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (email && email.toLowerCase().trim() !== user.email) {
      const taken = await User.findOne({ email: email.toLowerCase().trim(), _id: { $ne: user._id } });
      if (taken) {
        return res.status(400).json({ success: false, message: 'Email is already in use' });
      }
      user.email = email.toLowerCase().trim();
    }
    if (name !== undefined && name.trim()) user.name = name.trim();
    if (phone !== undefined && phone.trim()) user.phone = phone.trim();
    if (address !== undefined) user.address = String(address).trim();
    if (shopNotes !== undefined) user.shopNotes = String(shopNotes).trim();
    if (commonDivisions && typeof commonDivisions === 'object') {
      user.commonDivisions = {
        accessories: commonDivisions.accessories !== false,
        service: commonDivisions.service !== false,
      };
    }

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated in backend',
      data: {
        _id: user._id,
        employeeId: user.employeeId,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address || '',
        shopNotes: user.shopNotes || '',
        commonDivisions: user.commonDivisions || { accessories: true, service: true },
        role: user.role,
        isActive: user.isActive,
        joiningDate: user.joiningDate,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Check if an Admin account already exists
// @route   GET /api/auth/admin-exists
// @access  Public
const adminExists = async (req, res, next) => {
  try {
    const exists = Boolean(await User.exists({ role: 'admin' }));
    res.json({ success: true, exists });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getMe, changePassword, updateProfile, adminExists };
