const express = require('express');
const router = express.Router();
const {
  getVendors,
  createVendor,
  getVendorById,
  updateVendor,
  deleteVendor,
  uploadVendorBill,
  updateVendorBill,
  deleteVendorBill,
  exportVendorsExcel,
} = require('../controllers/vendorController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.use(protect, adminOnly);

router.get('/export/excel', exportVendorsExcel);
router.route('/').get(getVendors).post(createVendor);
router.route('/:id').get(getVendorById).put(updateVendor).delete(deleteVendor);
router.route('/:id/bills').post(uploadVendorBill);
router.route('/:id/bills/:billId').put(updateVendorBill).delete(deleteVendorBill);

module.exports = router;
