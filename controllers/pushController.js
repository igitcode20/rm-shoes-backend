const Usuario = require('../models/Usuario');

exports.suscribir = async (req, res) => {
  try {
    await Usuario.findByIdAndUpdate(req.usuario._id, { suscripcionPush: req.body });
    res.status(201).json({ message: 'Suscripción guardada' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.vapidPublicKey = (req, res) => {
  res.json({ publicKey: process.env.VAPID_PUBLIC_KEY });
};