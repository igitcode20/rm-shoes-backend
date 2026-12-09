const express = require('express');
const router = express.Router();
const multer = require('multer');
const { storage } = require('../config/db');
const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024 } }); // 20MB para video

const { protect, authorize } = require('../middleware/auth');
const {
  getPublicaciones, crearPublicacion, eliminarPublicacion
} = require('../controllers/publicacionController');

router.get('/', getPublicaciones);
router.post('/', protect, authorize('admin'), upload.single('archivo'), crearPublicacion);
router.delete('/:id', protect, authorize('admin'), eliminarPublicacion);

module.exports = router;