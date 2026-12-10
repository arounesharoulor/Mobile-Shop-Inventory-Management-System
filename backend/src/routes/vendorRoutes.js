const express = require('express');
const router = express.Router();
const {
  getVendors,
  createVendor,
  getVendorById,
  updateVendor,
  deleteVendor,
  uploadVendorBill,
  deleteVendorBill,
} = require('../controllers/vendorController');
const { protect, adminOnly, employeeOrAdmin } = require('../middleware/authMiddleware');

router.use(protect, employeeOrAdmin);

router.route('/').get(getVendors).post(createVendor);
router.route('/:id').get(getVendorById).put(updateVendor).delete(deleteVendor);
router.route('/:id/bills').post(adminOnly, uploadVendorBill);
router.route('/:id/bills/:billId').delete(adminOnly, deleteVendorBill);

module.exports = router;
