
const express = require('express');
const router = express.Router();
const multer = require('multer');
const { protect, authorize } = require('../middleware/auth');
const {
  getProductos, getProductoById, crearProducto, actualizarProducto,
  eliminarProducto, crearResena, revisarStock
} = require('../controllers/productoController');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }
});

router.get('/', getProductos);
router.get('/:id', getProductoById);
router.post('/:id/resena', protect, authorize('cliente'), crearResena);

router.post('/', protect, authorize('admin'), upload.array('imagenes', 4), crearProducto);
router.put('/:id', protect, authorize('admin'), upload.array('imagenes', 4), actualizarProducto);
router.delete('/:id', protect, authorize('admin'), eliminarProducto);
router.post('/revisar-stock', protect, authorize('admin'), revisarStock);

module.exports = router;
