const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  crearPedido, confirmarPago, getPedidos, actualizarEstado,
  ventasDelDia, ventaPresencial
} = require('../controllers/pedidoController');

router.post('/', protect, crearPedido);
router.post('/:id/confirmar', protect, confirmarPago);
router.get('/', protect, getPedidos);
router.get('/ventas-hoy', protect, authorize('admin', 'trabajador'), ventasDelDia);
router.post('/presencial', protect, authorize('admin', 'trabajador'), ventaPresencial);
router.put('/:id/estado', protect, authorize('admin'), actualizarEstado);

module.exports = router;