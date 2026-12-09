const express = require('express');
const router = express.Router();
const {
  getMobilePurchases,
  checkImeiUnique,
  createMobilePurchase,
  getMobilePurchaseById,
} = require('../controllers/mobilePurchaseController');
const { protect, employeeOrAdmin } = require('../middleware/authMiddleware');

router.use(protect, employeeOrAdmin);

router.get('/check-imei/:imei', checkImeiUnique);
router.route('/').get(getMobilePurchases).post(createMobilePurchase);
router.route('/:id').get(getMobilePurchaseById);

module.exports = router;
