const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.usuario = await Usuario.findById(decoded.id).select('-password');

      if (!req.usuario) return res.status(401).json({ message: 'Usuario no encontrado' });
      if (req.usuario.bloqueado) return res.status(403).json({ message: 'Usuario bloqueado' });

      return next();
    } catch (error) {
      return res.status(401).json({ message: 'Token inválido o expirado' });
    }
  }
  return res.status(401).json({ message: 'No autorizado, sin token' });
};

const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.usuario.rol)) {
    return res.status(403).json({ message: `Rol ${req.usuario.rol} sin permiso` });
  }
  next();
};

module.exports = { protect, authorize };