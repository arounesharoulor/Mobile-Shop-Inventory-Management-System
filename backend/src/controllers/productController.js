const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const Sale = require('../models/Sale');
const { logActivity, createNotification } = require('../utils/activityLogger');
const { getPagination } = require('../utils/pagination');
const { sanitizeProductForRole } = require('../utils/sanitizer');

// @desc    Get all accessory products (search, category filter, lowStock filter)
// @route   GET /api/products
// @access  Employee / Admin
const getProducts = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, category, lowStock, isActive } = req.query;

    const filter = {};
    if (isActive !== undefined && isActive !== '') {
      filter.isActive = isActive === 'true';
    } else {
      filter.isActive = true;
    }
    if (category) filter.category = category;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { brand: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { compatibleModel: { $regex: search, $options: 'i' } },
        { productId: { $regex: search, $options: 'i' } },
      ];
    }
    if (lowStock === 'true') {
      filter.$expr = { $lte: ['$availableQuantity', '$minimumStockLevel'] };
    }

    const [products, total] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Product.countDocuments(filter),
    ]);

    const sanitized = products.map((p) => sanitizeProductForRole(p, req.user.role));

    res.json({
      success: true,
      data: sanitized,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create accessory product
// @route   POST /api/products
// @access  Admin
const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      category,
      compatibleModel,
      brand,
      sku,
      purchasePrice,
      sellingPrice,
      availableQuantity,
      minimumStockLevel,
      supplier,
      vendor,
      image,
    } = req.body;

    if (!name || !category || !sku || purchasePrice === undefined || sellingPrice === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Name, category, SKU, purchase price, and selling price are required',
      });
    }

    const product = await Product.create({
      name,
      category: String(category).trim(),
      compatibleModel: compatibleModel ? String(compatibleModel).trim() : '',
      brand,
      sku: sku.toUpperCase().trim(),
      purchasePrice: Number(purchasePrice),
      sellingPrice: Number(sellingPrice),
      availableQuantity: Number(availableQuantity) || 0,
      minimumStockLevel: Number(minimumStockLevel) || 5,
      supplier,
      vendor: vendor || undefined,
      image: image || undefined,
      createdBy: req.user._id,
    });

    if (product.availableQuantity > 0) {
      await StockMovement.create({
        itemType: 'product',
        product: product._id,
        movementType: 'purchase',
        quantityChange: product.availableQuantity,
        previousStock: 0,
        newStock: product.availableQuantity,
        referenceType: 'initial_stock',
        referenceId: product._id,
        notes: 'Initial product stock',
        performedBy: req.user._id,
      });
    }

    if (product.availableQuantity <= product.minimumStockLevel) {
      await createNotification({
        title: 'Low Stock Alert',
        message: `${product.name} (${product.sku}) has low stock: ${product.availableQuantity} left.`,
        type: 'low_stock',
        targetRole: 'all',
        relatedModel: 'Product',
        relatedId: product._id,
      });
    }

    await logActivity({
      action: 'CREATE_PRODUCT',
      module: 'Products',
      entityType: 'Product',
      entityId: product._id,
      description: `Added product ${product.name} (${product.sku})`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

// @desc    Bulk create accessory product variants (e.g. same case for multiple mobile models)
// @route   POST /api/products/bulk
// @access  Admin
const createProductsBulk = async (req, res, next) => {
  try {
    const { baseName = '', category, brand = '', supplier = '', variants = [] } = req.body;
    if (!category || !Array.isArray(variants) || variants.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Category and at least one product variant are required',
      });
    }

    const created = [];
    for (let idx = 0; idx < variants.length; idx++) {
      const v = variants[idx];
      const modelLabel = (v.compatibleModel || '').trim();
      const resolvedName = (
        v.name ||
        (baseName && modelLabel ? `${baseName} - ${modelLabel}` : baseName || modelLabel)
      ).trim();

      if (!resolvedName || v.purchasePrice === undefined || v.sellingPrice === undefined) {
        return res.status(400).json({
          success: false,
          message: `Variant #${idx + 1} requires a name/model, purchase price, and selling price`,
        });
      }

      const rawSku = (v.sku || '').trim();
      const resolvedSku = rawSku
        ? rawSku.toUpperCase()
        : `ACC-${Date.now().toString().slice(-5)}-${idx + 1}-${Math.random()
            .toString(36)
            .slice(2, 5)
            .toUpperCase()}`;

      const product = await Product.create({
        name: resolvedName,
        category: String(category).trim(),
        compatibleModel: modelLabel,
        brand: (v.brand || brand || '').trim(),
        sku: resolvedSku,
        purchasePrice: Number(v.purchasePrice),
        sellingPrice: Number(v.sellingPrice),
        availableQuantity: Number(v.availableQuantity) || 0,
        minimumStockLevel: Number(v.minimumStockLevel) || 5,
        supplier: (v.supplier || supplier || '').trim(),
        image: v.image?.url ? v.image : undefined,
        createdBy: req.user._id,
      });

      if (product.availableQuantity > 0) {
        await StockMovement.create({
          itemType: 'product',
          product: product._id,
          movementType: 'purchase',
          quantityChange: product.availableQuantity,
          previousStock: 0,
          newStock: product.availableQuantity,
          referenceType: 'initial_stock',
          referenceId: product._id,
          notes: 'Initial bulk variant stock',
          performedBy: req.user._id,
        });
      }

      if (product.availableQuantity <= product.minimumStockLevel) {
        await Notification.create({
          title: 'Low Stock Alert',
          message: `${product.name} (${product.sku}) is at ${product.availableQuantity} units (Min: ${product.minimumStockLevel}).`,
          type: 'low_stock',
          referenceModel: 'Product',
          referenceId: product._id,
        });
      }

      created.push(product);
    }

    await logActivity({
      action: 'BULK_CREATE_PRODUCT',
      module: 'Products',
      entityType: 'Product',
      description: `Added ${created.length} ${category} variant(s)${baseName ? ` (${baseName})` : ''}`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single product with stock movement & sales history
// @route   GET /api/products/:id
// @access  Employee / Admin
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate('vendor', 'fullName phone');
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const [movements, recentSales] = await Promise.all([
      StockMovement.find({ product: product._id })
        .sort({ createdAt: -1 })
        .limit(30)
        .populate('performedBy', 'name'),
      Sale.find({ 'items.product': product._id, status: 'Completed' })
        .sort({ saleDate: -1 })
        .limit(20)
        .select('saleId saleDate customerName totalAmount items'),
    ]);

    res.json({
      success: true,
      data: {
        product: sanitizeProductForRole(product, req.user.role),
        movements,
        recentSales,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Admin
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const isAdmin = req.user.role === 'admin';
    const fields = isAdmin
      ? [
          'name',
          'category',
          'brand',
          'compatibleModel',
          'sku',
          'purchasePrice',
          'sellingPrice',
          'minimumStockLevel',
          'supplier',
          'vendor',
          'image',
          'isActive',
        ]
      : ['name', 'category', 'brand', 'compatibleModel', 'sellingPrice', 'minimumStockLevel'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) product[f] = req.body[f];
    });

    await product.save();

    if (product.availableQuantity <= product.minimumStockLevel) {
      await Notification.create({
        title: 'Low Stock Alert',
        message: `${product.name} (${product.sku}) is at ${product.availableQuantity} units (Min: ${product.minimumStockLevel}).`,
        type: 'low_stock',
        referenceModel: 'Product',
        referenceId: product._id,
      });
    }

    await logActivity({
      action: 'UPDATE_PRODUCT',
      module: 'Products',
      entityType: 'Product',
      entityId: product._id,
      description: `Updated product ${product.name} (${product.sku})`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

// @desc    Deactivate product
// @route   DELETE /api/products/:id
// @access  Admin
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    product.isActive = false;
    await product.save();

    if (product.availableQuantity <= product.minimumStockLevel) {
      await Notification.create({
        title: 'Low Stock Alert',
        message: `${product.name} (${product.sku}) is at ${product.availableQuantity} units (Min: ${product.minimumStockLevel}).`,
        type: 'low_stock',
        referenceModel: 'Product',
        referenceId: product._id,
      });
    }

    await logActivity({
      action: 'DEACTIVATE_PRODUCT',
      module: 'Products',
      entityType: 'Product',
      entityId: product._id,
      description: `Deactivated product ${product.name}`,
      user: req.user,
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Product deactivated successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getProducts,
  createProduct,
  createProductsBulk,
  getProductById,
  updateProduct,
  deleteProduct,
};
