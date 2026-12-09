const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  registroCliente, login, crearTrabajador, miPerfil, cambiarPassword
} = require('../controllers/authController');

router.post('/registro', registroCliente);
router.post('/login', login);
router.get('/me', protect, miPerfil);
router.put('/cambiar-password', protect, cambiarPassword);
router.post('/trabajador', protect, authorize('admin'), crearTrabajador);

module.exports = router;