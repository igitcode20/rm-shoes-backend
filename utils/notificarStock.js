const webpush = require('web-push');
const Usuario = require('../models/Usuario');

const notificarStockBajo = async (producto, talla, stockActual) => {
  try {
    const admins = await Usuario.find({
      rol: 'admin',
      suscripcionPush: { $ne: null }
    });

    const payload = JSON.stringify({
      title: '⚠️ Stock Bajo en RM Shoes',
      body: `${producto.nombre} (Talla ${talla}) solo tiene ${stockActual} unidades`,
      url: '/admin/productos'
    });

    for (const admin of admins) {
      try {
        await webpush.sendNotification(admin.suscripcionPush, payload);
      } catch (err) {
        console.error(`No se pudo notificar a ${admin.correo}:`, err.message);
      }
    }
  } catch (error) {
    console.error('Error notificando stock:', error.message);
  }
};

module.exports = { notificarStockBajo };