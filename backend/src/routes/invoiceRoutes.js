const express = require('express');
const router = express.Router();
const {
  getInvoices,
  getInvoiceById,
  getInvoicePdf,
} = require('../controllers/invoiceController');
const { protect, employeeOrAdmin } = require('../middleware/authMiddleware');

router.use(protect, employeeOrAdmin);

router.get('/', getInvoices);
router.get('/:id', getInvoiceById);
router.get('/:id/pdf', getInvoicePdf);

module.exports = router;
