const express = require('express');
const router = express.Router();
const { getReport, exportReport } = require('../controllers/reportController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.use(protect, adminOnly);

router.get('/:type/export', exportReport);
router.get('/:type', getReport);

module.exports = router;
