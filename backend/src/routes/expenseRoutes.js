const express = require('express');
const router = express.Router();
const {
  getExpenses,
  createExpense,
  deleteExpense,
} = require('../controllers/expenseController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.use(protect, adminOnly);

router.route('/').get(getExpenses).post(createExpense);
router.delete('/:id', deleteExpense);

module.exports = router;
