const express = require('express');
const router = express.Router();
const {
  adjustStock,
  getLowStockAlerts,
  getStockMovements,
  getSpareParts,
  createSparePart,
  requestRestock,
} = require('../controllers/inventoryController');
const { protect, adminOnly, employeeOrAdmin } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/adjust', employeeOrAdmin, adjustStock);
router.post('/restock-request', employeeOrAdmin, requestRestock);
router.get('/low-stock', employeeOrAdmin, getLowStockAlerts);
router.get('/movements', employeeOrAdmin, getStockMovements);
router.route('/spare-parts').get(employeeOrAdmin, getSpareParts).post(adminOnly, createSparePart);

module.exports = router;
