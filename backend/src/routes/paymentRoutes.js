const express = require('express');
const router = express.Router();
const {
  getPayments,
  recordCustomerPayment,
  recordVendorPayment,
} = require('../controllers/paymentController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.use(protect, adminOnly);

router.get('/', getPayments);
router.post('/customer', recordCustomerPayment);
router.post('/vendor', recordVendorPayment);

module.exports = router;
