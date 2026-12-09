const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getUsuarios, toggleBloqueo, actualizarUsuario, eliminarUsuario
} = require('../controllers/usuarioController');

router.use(protect, authorize('admin'));
router.get('/', getUsuarios);
router.put('/:id/bloqueo', toggleBloqueo);
router.put('/:id', actualizarUsuario);
router.delete('/:id', eliminarUsuario);

module.exports = router;