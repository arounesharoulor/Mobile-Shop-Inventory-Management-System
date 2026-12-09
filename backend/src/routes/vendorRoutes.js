const express = require('express');
const router = express.Router();
const {
  getVendors,
  createVendor,
  getVendorById,
  updateVendor,
  deleteVendor,
} = require('../controllers/vendorController');
const { protect, adminOnly, employeeOrAdmin } = require('../middleware/authMiddleware');

router.use(protect, employeeOrAdmin);

router.route('/').get(getVendors).post(createVendor);
router.route('/:id').get(getVendorById).put(updateVendor).delete(adminOnly, deleteVendor);

module.exports = router;
