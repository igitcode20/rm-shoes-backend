const Usuario = require('../models/Usuario');

// Listar todos los usuarios (admin)
exports.getUsuarios = async (req, res) => {
  try {
    const { rol, search } = req.query;
    const filtro = {};
    if (rol) filtro.rol = rol;
    if (search) {
      filtro.$or = [
        { nombre: { $regex: search, $options: 'i' } },
        { correo: { $regex: search, $options: 'i' } }
      ];
    }
    const usuarios = await Usuario.find(filtro).select('-password').sort({ createdAt: -1 });
    res.json(usuarios);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Bloquear / desbloquear
exports.toggleBloqueo = async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.params.id);
    if (!usuario) return res.status(404).json({ message: 'No encontrado' });
    if (usuario.rol === 'admin') return res.status(400).json({ message: 'No puedes bloquear un admin' });

    usuario.bloqueado = !usuario.bloqueado;
    await usuario.save();
    res.json({ message: usuario.bloqueado ? 'Bloqueado' : 'Desbloqueado', usuario });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Editar usuario (admin)
exports.actualizarUsuario = async (req, res) => {
  try {
    const { nombre, apellido, telefono, departamento, rol } = req.body;
    const usuario = await Usuario.findById(req.params.id);
    if (!usuario) return res.status(404).json({ message: 'No encontrado' });

    if (nombre) usuario.nombre = nombre;
    if (apellido) usuario.apellido = apellido;
    if (telefono) usuario.telefono = telefono;
    if (departamento) usuario.departamento = departamento;
    if (rol && req.usuario.rol === 'admin') usuario.rol = rol;

    await usuario.save();
    res.json(usuario);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Eliminar usuario
exports.eliminarUsuario = async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.params.id);
    if (!usuario) return res.status(404).json({ message: 'No encontrado' });
    if (usuario.rol === 'admin') return res.status(400).json({ message: 'No puedes eliminar un admin' });

    await Usuario.findByIdAndDelete(req.params.id);
    res.json({ message: 'Usuario eliminado' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};