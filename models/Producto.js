const mongoose = require('mongoose');

const ProductoSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
  categoria: { type: String, required: true },
  estilo: { type: String, required: true },
  precio: { type: Number, required: true },
  descripcion: { type: String, default: '' },
  estado: {
    type: String,
    enum: ['Disponible', 'Pocas unidades', 'Agotado', 'Promoción'],
    default: 'Disponible'
  },
  descuento: { type: Number, default: 0 },
  tallas: [{
    talla: { type: String, required: true },
    stock: { type: Number, required: true, default: 0 }
  }],
  imagenes: [{ type: mongoose.Schema.Types.ObjectId }],
  activo: { type: Boolean, default: true }
}, { timestamps: true });

ProductoSchema.index({ nombre: 'text', estilo: 'text', categoria: 'text' });
ProductoSchema.index({ estado: 1, activo: 1 });

module.exports = mongoose.model('Producto', ProductoSchema);