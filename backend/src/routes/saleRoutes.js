const express = require('express');
const router = express.Router();
const {
  getSales,
  createSale,
  cancelSale,
  getSaleById,
} = require('../controllers/saleController');
const { protect, adminOnly, employeeOrAdmin } = require('../middleware/authMiddleware');

router.use(protect);

router.route('/').get(employeeOrAdmin, getSales).post(employeeOrAdmin, createSale);
router.get('/:id', employeeOrAdmin, getSaleById);
router.post('/:id/cancel', adminOnly, cancelSale);

module.exports = router;
