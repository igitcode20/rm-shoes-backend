const mongoose = require('mongoose');

const ResenaSchema = new mongoose.Schema({
  producto: { type: mongoose.Schema.Types.ObjectId, ref: 'Producto', required: true },
  cliente: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
  calificacion: { type: Number, required: true, min: 1, max: 5 },
  comentario: { type: String, default: '' }
}, { timestamps: true });

// Un cliente solo puede dejar una reseña por producto
ResenaSchema.index({ producto: 1, cliente: 1 }, { unique: true });

module.exports = mongoose.model('Resena', ResenaSchema);