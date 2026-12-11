const express = require('express');
const router = express.Router();
const multer = require('multer');
const { protect, authorize } = require('../middleware/auth');
const { 
  getPublicaciones, 
  crearPublicacion, 
  actualizarPublicacion, 
  eliminarPublicacion 
} = require('../controllers/publicacionController');

// Usar memoryStorage para que los archivos vayan directo a la base de datos
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 } // 20MB para video
});

router.get('/', getPublicaciones);
router.post('/', protect, authorize('admin'), upload.single('archivo'), crearPublicacion);
router.put('/:id', protect, authorize('admin'), upload.single('archivo'), actualizarPublicacion); // <-- NUEVA RUTA
router.delete('/:id', protect, authorize('admin'), eliminarPublicacion);

module.exports = router;