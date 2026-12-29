const express = require('express');
const router = express.Router();
const {
  getProducts,
  createProduct,
  createProductsBulk,
  getProductById,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { protect, adminOnly, employeeOrAdmin } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/bulk', employeeOrAdmin, createProductsBulk);
router.route('/').get(employeeOrAdmin, getProducts).post(employeeOrAdmin, createProduct);
router
  .route('/:id')
  .get(employeeOrAdmin, getProductById)
  .put(employeeOrAdmin, updateProduct)
  .delete(adminOnly, deleteProduct);

module.exports = router;
