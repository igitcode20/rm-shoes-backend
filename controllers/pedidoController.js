const Pedido = require('../models/Pedido');
const Producto = require('../models/Producto');
const { notificarStockBajo } = require('../utils/notificarStock');
const { generarLinkWhatsApp } = require('../utils/whatsapp');

// Crear pedido (cliente autenticado)
exports.crearPedido = async (req, res) => {
  try {
    const { items } = req.body;
    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'El carrito está vacío' });
    }

    let total = 0;
    const itemsFinales = [];

    for (const item of items) {
      const producto = await Producto.findById(item.producto);
      if (!producto) return res.status(404).json({ message: `Producto no encontrado` });

      const tallaObj = producto.tallas.find((t) => t.talla === item.talla);
      if (!tallaObj) return res.status(400).json({ message: `Talla ${item.talla} no existe en ${producto.nombre}` });
      if (tallaObj.stock < item.cantidad) {
        return res.status(400).json({ message: `Stock insuficiente en ${producto.nombre} talla ${item.talla}` });
      }

      const precioFinal = producto.precio - (producto.precio * producto.descuento / 100);
      total += precioFinal * item.cantidad;

      itemsFinales.push({
        producto: producto._id,
        nombre: producto.nombre,
        talla: item.talla,
        cantidad: item.cantidad,
        precioUnitario: precioFinal
      });
    }

    const pedido = await Pedido.create({
      cliente: req.usuario._id,
      items: itemsFinales,
      total,
      estado: 'pendiente'
    });

    const pedidoConCliente = {
      ...pedido.toObject(),
      clienteNombre: `${req.usuario.nombre} ${req.usuario.apellido}`
    };

    const linkWhatsApp = generarLinkWhatsApp(pedidoConCliente, process.env.WHATSAPP_NUMBER);

    res.status(201).json({ pedido, linkWhatsApp });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Marcar como pagado por WhatsApp (cliente) — descuenta stock
exports.confirmarPago = async (req, res) => {
  try {
    const pedido = await Pedido.findById(req.params.id).populate('cliente', 'nombre apellido');
    if (!pedido) return res.status(404).json({ message: 'Pedido no encontrado' });

    if (pedido.cliente._id.toString() !== req.usuario._id.toString() && req.usuario.rol !== 'admin') {
      return res.status(403).json({ message: 'No autorizado' });
    }

    if (pedido.estado === 'pagado_whatsapp') {
      return res.status(400).json({ message: 'El pedido ya está pagado' });
    }

    // Descontar stock y notificar
    for (const item of pedido.items) {
      const producto = await Producto.findById(item.producto);
      const tallaObj = producto.tallas.find((t) => t.talla === item.talla);
      if (tallaObj) {
        tallaObj.stock = Math.max(0, tallaObj.stock - item.cantidad);
        if (tallaObj.stock <= 3) {
          await notificarStockBajo(producto, tallaObj.talla, tallaObj.stock);
        }
        // Actualizar estado del producto
        if (tallaObj.stock === 0) producto.estado = 'Agotado';
        else if (tallaObj.stock <= 3) producto.estado = 'Pocas unidades';
        await producto.save();
      }
    }

    pedido.estado = 'pagado_whatsapp';
    await pedido.save();

    // Emitir evento a Socket.IO (admin dashboard en vivo)
    if (req.io) req.io.to('admins').emit('nuevoPedido', pedido);

    res.json({ message: 'Pago confirmado', pedido });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Listar pedidos (admin ve todos, trabajador ve los propios, cliente ve los propios)
exports.getPedidos = async (req, res) => {
  try {
    let filtro = {};
    if (req.usuario.rol === 'cliente') filtro.cliente = req.usuario._id;
    if (req.usuario.rol === 'trabajador') filtro.vendedor = req.usuario._id;

    const pedidos = await Pedido.find(filtro)
      .populate('cliente', 'nombre apellido correo telefono')
      .populate('vendedor', 'nombre apellido')
      .sort({ createdAt: -1 })
      .limit(200);

    res.json(pedidos);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Actualizar estado (admin)
exports.actualizarEstado = async (req, res) => {
  try {
    const { estado } = req.body;
    const pedido = await Pedido.findByIdAndUpdate(req.params.id, { estado }, { new: true });
    if (!pedido) return res.status(404).json({ message: 'Pedido no encontrado' });
    res.json(pedido);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Ventas del día (trabajador)
exports.ventasDelDia = async (req, res) => {
  try {
    const inicio = new Date();
    inicio.setHours(0, 0, 0, 0);

    const filtro = { createdAt: { $gte: inicio }, estado: { $in: ['pagado_whatsapp', 'enviado', 'entregado'] } };
    if (req.usuario.rol === 'trabajador') filtro.vendedor = req.usuario._id;

    const pedidos = await Pedido.find(filtro).populate('cliente', 'nombre apellido');
    const totalDia = pedidos.reduce((s, p) => s + p.total, 0);

    res.json({ totalDia, cantidad: pedidos.length, pedidos });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Registrar venta presencial (trabajador)
exports.ventaPresencial = async (req, res) => {
  try {
    const { items } = req.body;
    let total = 0;
    const itemsFinales = [];

    for (const item of items) {
      const producto = await Producto.findById(item.producto);
      if (!producto) return res.status(404).json({ message: 'Producto no encontrado' });
      const tallaObj = producto.tallas.find((t) => t.talla === item.talla);
      if (!tallaObj || tallaObj.stock < item.cantidad) {
        return res.status(400).json({ message: `Stock insuficiente en ${producto.nombre}` });
      }
      const precioFinal = producto.precio - (producto.precio * producto.descuento / 100);
      total += precioFinal * item.cantidad;
      itemsFinales.push({
        producto: producto._id, nombre: producto.nombre, talla: item.talla,
        cantidad: item.cantidad, precioUnitario: precioFinal
      });

      tallaObj.stock -= item.cantidad;
      if (tallaObj.stock <= 3) await notificarStockBajo(producto, tallaObj.talla, tallaObj.stock);
      await producto.save();
    }

    const pedido = await Pedido.create({
      cliente: req.usuario._id, // se usa al vendedor como cliente temporal si no hay cliente
      items: itemsFinales, total, estado: 'pagado_whatsapp',
      vendedor: req.usuario._id
    });

    res.status(201).json(pedido);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};