const express = require('express');
const router = express.Router();
const {
  getProducts,
  createProduct,
  getProductById,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { protect, adminOnly, employeeOrAdmin } = require('../middleware/authMiddleware');

router.use(protect);

router.route('/').get(employeeOrAdmin, getProducts).post(adminOnly, createProduct);
router
  .route('/:id')
  .get(employeeOrAdmin, getProductById)
  .put(adminOnly, updateProduct)
  .delete(adminOnly, deleteProduct);

module.exports = router;
