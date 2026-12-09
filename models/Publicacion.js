const mongoose = require('mongoose');

const PublicacionSchema = new mongoose.Schema({
  titulo: { type: String, required: true },
  descripcion: { type: String, default: '' },
  tipo: { type: String, enum: ['imagen', 'video'], default: 'imagen' },
  archivoId: { type: mongoose.Schema.Types.ObjectId, required: true },
  autor: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
  activo: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Publicacion', PublicacionSchema);