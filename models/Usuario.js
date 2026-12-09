const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UsuarioSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
  apellido: { type: String, required: true, trim: true },
  correo: { type: String, required: true, unique: true, trim: true, lowercase: true },
  telefono: { type: String, required: true },
  departamento: {
    type: String,
    enum: ['Juigalpa', 'Santo Tomás', 'La Libertad', 'El Ayote', 'Acoyapa', 'Santo Domingo', 'Managua', 'Nueva Guinea', 'Boaco'],
    required: true
  },
  password: { type: String, required: true, minlength: 6 },
  rol: { type: String, enum: ['admin', 'trabajador', 'cliente'], default: 'cliente' },
  fotoPerfilId: { type: mongoose.Schema.Types.ObjectId },
  bloqueado: { type: Boolean, default: false },
  suscripcionPush: { type: Object, default: null }
}, { timestamps: true });

// Hook compatible con Mongoose 8: async sin next
UsuarioSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

UsuarioSchema.methods.compararPassword = function (password) {
  return bcrypt.compare(password, this.password);
};

module.exports = mongoose.model('Usuario', UsuarioSchema);