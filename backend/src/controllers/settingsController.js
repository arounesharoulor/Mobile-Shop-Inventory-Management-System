const ShopSettings = require('../models/ShopSettings');
const { logActivity } = require('../utils/activityLogger');

// @desc    Get shop settings
// @route   GET /api/settings
// @access  Employee / Admin
const getSettings = async (req, res, next) => {
  try {
    let settings = await ShopSettings.findOne();
    if (!settings) {
      settings = await ShopSettings.create({});
    }
    res.json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
};

// @desc    Update shop settings (Admin only)
// @route   PUT /api/settings
// @access  Admin
const updateSettings = async (req, res, next) => {
  try {
    let settings = await ShopSettings.findOne();
    if (!settings) {
      settings = new ShopSettings();
    }

    const fields = [
      'shopName',
      'address',
      'phone',
      'email',
      'gstNumber',
      'currencySymbol',
      'defaultTaxRate',
      'invoicePrefix',
      'lowStockDefaultThreshold',
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) settings[f] = req.body[f];
    });
    settings.updatedBy = req.user._id;

    await settings.save();

    await logActivity({
      action: 'UPDATE_SETTINGS',
      module: 'Settings',
      entityType: 'ShopSettings',
      entityId: settings._id,
      description: 'Updated shop settings',
      user: req.user,
      ipAddress: req.ip,
    });

    res.json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
};

module.exports = { getSettings, updateSettings };
