const express = require('express');
const router = express.Router();
const {
  getPayments,
  recordCustomerPayment,
  recordVendorPayment,
} = require('../controllers/paymentController');
const { protect, adminOnly, employeeOrAdmin } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', employeeOrAdmin, getPayments);
router.post('/customer', employeeOrAdmin, recordCustomerPayment);
router.post('/vendor', adminOnly, recordVendorPayment);

module.exports = router;
