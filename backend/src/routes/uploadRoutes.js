const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadMiddleware');
const { configureCloudinary, uploadBufferToCloudinary } = require('../config/cloudinary');
const { protect, employeeOrAdmin } = require('../middleware/authMiddleware');

// @desc    Upload image to Cloudinary (with base64 data-URI fallback if Cloudinary env not set)
// @route   POST /api/uploads/image
// @access  Employee / Admin
router.post('/image', protect, employeeOrAdmin, upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file uploaded' });
    }

    const isCloudinaryReady = configureCloudinary();
    if (isCloudinaryReady) {
      const result = await uploadBufferToCloudinary(req.file.buffer, 'mobile-shop-erp');
      return res.status(201).json({ success: true, data: result });
    }

    const base64 = req.file.buffer.toString('base64');
    const dataUri = `data:${req.file.mimetype};base64,${base64}`;
    return res.status(201).json({
      success: true,
      data: {
        url: dataUri,
        publicId: `local-${Date.now()}`,
      },
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Upload base64 image to Cloudinary (with data-URI fallback if Cloudinary env not set)
// @route   POST /api/uploads/base64
// @access  Employee / Admin
router.post('/base64', protect, employeeOrAdmin, async (req, res, next) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg' } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ success: false, message: 'No image data provided' });
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({ success: false, message: 'Image must be smaller than 5MB' });
    }

    const isCloudinaryReady = configureCloudinary();
    if (isCloudinaryReady) {
      const result = await uploadBufferToCloudinary(buffer, 'mobile-shop-erp/bills');
      return res.status(201).json({ success: true, data: result });
    }

    const dataUri = `data:${mimeType};base64,${cleanBase64}`;
    return res.status(201).json({
      success: true,
      data: {
        url: dataUri,
        publicId: `local-${Date.now()}`,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
