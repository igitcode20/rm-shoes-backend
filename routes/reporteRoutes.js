const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  exportarExcel, exportarPDF, dashboardMetricas
} = require('../controllers/reporteController');

router.use(protect, authorize('admin'));
router.get('/excel', exportarExcel);
router.get('/pdf', exportarPDF);
router.get('/dashboard', dashboardMetricas);

module.exports = router;