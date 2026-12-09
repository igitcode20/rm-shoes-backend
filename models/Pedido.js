const mongoose = require('mongoose');

const PedidoSchema = new mongoose.Schema({
  cliente: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
  items: [{
    producto: { type: mongoose.Schema.Types.ObjectId, ref: 'Producto', required: true },
    nombre: String,
    talla: String,
    cantidad: { type: Number, required: true, min: 1 },
    precioUnitario: Number
  }],
  total: { type: Number, required: true },
  estado: {
    type: String,
    enum: ['pendiente', 'pagado_whatsapp', 'enviado', 'entregado', 'cancelado'],
    default: 'pendiente'
  },
  vendedor: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario' }
}, { timestamps: true });

PedidoSchema.index({ createdAt: -1 });
PedidoSchema.index({ estado: 1 });

module.exports = mongoose.model('Pedido', PedidoSchema);