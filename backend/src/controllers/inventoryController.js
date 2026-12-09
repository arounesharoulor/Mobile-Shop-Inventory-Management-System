const Product = require('../models/Product');
const SparePart = require('../models/SparePart');
const StockMovement = require('../models/StockMovement');
const { logActivity, createNotification } = require('../utils/activityLogger');
const { getPagination } = require('../utils/pagination');
const { sanitizeProductForRole, sanitizeSparePartForRole } = require('../utils/sanitizer');

// @desc    Update product stock (restock / adjustment)
// @route   POST /api/inventory/adjust
// @access  Employee / Admin
const adjustStock = async (req, res, next) => {
  try {
    const { itemType = 'product', itemId, quantityChange, movementType = 'adjustment', notes = '' } = req.body;
    const change = Number(quantityChange);

    if (!itemId || Number.isNaN(change) || change === 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid itemId and non-zero quantityChange are required',
      });
    }

    const Model = itemType === 'spare_part' ? SparePart : Product;
    const item = await Model.findById(itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Inventory item not found' });
    }

    const previousStock = item.availableQuantity;
    const newStock = previousStock + change;
    if (newStock < 0) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock. Available: ${previousStock}`,
      });
    }

    item.availableQuantity = newStock;
    await item.save();

    const movement = await StockMovement.create({
      itemType,
      ...(itemType === 'spare_part' ? { sparePart: item._id } : { product: item._id }),
      movementType,
      quantityChange: change,
      previousStock,
      newStock,
      referenceType: 'manual_adjustment',
      referenceId: item._id,
      notes,
      performedBy: req.user._id,
    });

    if (newStock <= item.minimumStockLevel) {
      await createNotification({
        title: 'Low Stock Alert',
        message: `${item.name} (${item.sku}) is at ${newStock} units (Min: ${item.minimumStockLevel}).`,
        type: 'low_stock',
        targetRole: 'all',
        relatedModel: itemType === 'spare_part' ? 'SparePart' : 'Product',
        relatedId: item._id,
      });
    }

    await logActivity({
      action: 'STOCK_ADJUSTMENT',
      module: 'Inventory',
      entityType: itemType === 'spare_part' ? 'SparePart' : 'Product',
      entityId: item._id,
      description: `Adjusted stock for ${item.name}: ${previousStock} -> ${newStock} (${change > 0 ? '+' : ''}${change})`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      data: {
        item:
          itemType === 'spare_part'
            ? sanitizeSparePartForRole(item, req.user.role)
            : sanitizeProductForRole(item, req.user.role),
        movement,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get low-stock alerts
// @route   GET /api/inventory/low-stock
// @access  Employee / Admin
const getLowStockAlerts = async (req, res, next) => {
  try {
    const [products, spareParts] = await Promise.all([
      Product.find({
        isActive: true,
        $expr: { $lte: ['$availableQuantity', '$minimumStockLevel'] },
      }).sort({ availableQuantity: 1 }),
      SparePart.find({
        isActive: true,
        $expr: { $lte: ['$availableQuantity', '$minimumStockLevel'] },
      }).sort({ availableQuantity: 1 }),
    ]);

    res.json({
      success: true,
      data: {
        products: products.map((p) => sanitizeProductForRole(p, req.user.role)),
        spareParts: spareParts.map((s) => sanitizeSparePartForRole(s, req.user.role)),
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get stock movement history
// @route   GET /api/inventory/movements
// @access  Employee / Admin
const getStockMovements = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { itemType, movementType } = req.query;

    const filter = {};
    if (itemType) filter.itemType = itemType;
    if (movementType) filter.movementType = movementType;

    const [movements, total] = await Promise.all([
      StockMovement.find(filter)
        .populate('product', 'name sku')
        .populate('sparePart', 'name sku')
        .populate('performedBy', 'name role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      StockMovement.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: movements,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all spare parts
// @route   GET /api/inventory/spare-parts
// @access  Employee / Admin
const getSpareParts = async (req, res, next) => {
  try {
    const { search } = req.query;
    const filter = { isActive: true };
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
        { compatibleModels: { $regex: search, $options: 'i' } },
      ];
    }
    const parts = await SparePart.find(filter).sort({ name: 1 });
    res.json({
      success: true,
      data: parts.map((p) => sanitizeSparePartForRole(p, req.user.role)),
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create spare part
// @route   POST /api/inventory/spare-parts
// @access  Admin
const createSparePart = async (req, res, next) => {
  try {
    const { name, category, compatibleModels, sku, purchasePrice, sellingPrice, availableQuantity, minimumStockLevel } = req.body;
    if (!name || !sku || purchasePrice === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Name, SKU, and purchase price are required',
      });
    }

    const part = await SparePart.create({
      name,
      category,
      compatibleModels,
      sku: sku.toUpperCase().trim(),
      purchasePrice: Number(purchasePrice),
      sellingPrice: Number(sellingPrice) || 0,
      availableQuantity: Number(availableQuantity) || 0,
      minimumStockLevel: Number(minimumStockLevel) || 3,
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, data: part });
  } catch (err) {
    next(err);
  }
};

// @desc    Employee pushes immediate restock notification to Admin
// @route   POST /api/inventory/restock-request
// @access  Employee / Admin
const requestRestock = async (req, res, next) => {
  try {
    const { productId, note = '' } = req.body;
    if (!productId) {
      return res.status(400).json({ success: false, message: 'productId is required' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const notification = await createNotification({
      title: 'Restock Requested by Staff',
      message: `${req.user.name} requested restock for ${product.name} (${product.sku}). Current stock: ${product.availableQuantity} units.${note ? ` Note: ${note}` : ''}`,
      type: 'low_stock',
      targetRole: 'admin',
      relatedModel: 'Product',
      relatedId: product._id,
    });

    await logActivity({
      action: 'RESTOCK_REQUEST',
      module: 'Inventory',
      entityType: 'Product',
      entityId: product._id,
      description: `${req.user.name} sent restock alert to Admin for ${product.name} (Qty: ${product.availableQuantity})`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: 'Restock notification sent to Admin',
      data: notification,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  adjustStock,
  getLowStockAlerts,
  getStockMovements,
  getSpareParts,
  createSparePart,
  requestRestock,
};
