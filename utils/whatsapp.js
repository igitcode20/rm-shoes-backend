const generarLinkWhatsApp = (pedido, numeroTienda) => {
  const lineas = pedido.items.map(
    (i) => `• ${i.nombre} (Talla ${i.talla}) x${i.cantidad} = C$${i.precioUnitario * i.cantidad}`
  ).join('%0A');

  const mensaje = `Hola RM Shoes 👋%0A%0AQuiero pagar mi pedido:%0A${lineas}%0A%0A*Total: C$${pedido.total}*%0A%0AMi nombre es: ${pedido.clienteNombre}`;
  return `https://wa.me/${numeroTienda}?text=${mensaje}`;
};

module.exports = { generarLinkWhatsApp };