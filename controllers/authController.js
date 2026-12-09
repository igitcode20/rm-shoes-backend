const Usuario = require('../models/Usuario');
const generarToken = require('../utils/generarToken');

// Registro público (solo clientes)
exports.registroCliente = async (req, res) => {
  const { nombre, apellido, correo, telefono, departamento, password, fotoPerfilId } = req.body;
  try {
    const existe = await Usuario.findOne({ correo: correo.toLowerCase() });
    if (existe) return res.status(400).json({ message: 'El correo ya está registrado' });

    const usuario = await Usuario.create({
      nombre, apellido, correo, telefono, departamento, password,
      fotoPerfilId: fotoPerfilId || null,
      rol: 'cliente'
    });

    res.status(201).json({
      _id: usuario._id,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      correo: usuario.correo,
      rol: usuario.rol,
      token: generarToken(usuario._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Login general
exports.login = async (req, res) => {
  const { correo, password } = req.body;
  try {
    const usuario = await Usuario.findOne({ correo: correo.toLowerCase() });
    if (!usuario) return res.status(401).json({ message: 'Credenciales inválidas' });
    if (usuario.bloqueado) return res.status(403).json({ message: 'Usuario bloqueado' });

    const coincide = await usuario.compararPassword(password);
    if (!coincide) return res.status(401).json({ message: 'Credenciales inválidas' });

    res.json({
      _id: usuario._id,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      correo: usuario.correo,
      rol: usuario.rol,
      fotoPerfilId: usuario.fotoPerfilId,
      token: generarToken(usuario._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Admin crea trabajador
exports.crearTrabajador = async (req, res) => {
  const { nombre, apellido, correo, telefono, departamento, password } = req.body;
  try {
    const existe = await Usuario.findOne({ correo: correo.toLowerCase() });
    if (existe) return res.status(400).json({ message: 'Correo ya registrado' });

    const trabajador = await Usuario.create({
      nombre, apellido, correo, telefono, departamento, password,
      rol: 'trabajador'
    });

    res.status(201).json(trabajador);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Perfil propio
exports.miPerfil = async (req, res) => {
  res.json(req.usuario);
};

// Cambiar contraseña
exports.cambiarPassword = async (req, res) => {
  const { passwordActual, passwordNueva } = req.body;
  try {
    const usuario = await Usuario.findById(req.usuario._id);
    const ok = await usuario.compararPassword(passwordActual);
    if (!ok) return res.status(400).json({ message: 'Contraseña actual incorrecta' });

    usuario.password = passwordNueva;
    await usuario.save();
    res.json({ message: 'Contraseña actualizada' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};