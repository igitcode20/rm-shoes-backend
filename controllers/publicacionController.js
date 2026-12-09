const Publicacion = require('../models/Publicacion');

// Listar publicaciones activas
exports.getPublicaciones = async (req, res) => {
  try {
    const publicaciones = await Publicacion.find({ activo: true })
      .populate('autor', 'nombre apellido')
      .sort({ createdAt: -1 });
    res.json(publicaciones);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Crear (admin)
exports.crearPublicacion = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Archivo requerido' });

    const { titulo, descripcion, tipo } = req.body;
    const publicacion = await Publicacion.create({
      titulo, descripcion,
      tipo: tipo || 'imagen',
      archivoId: req.file.id,
      autor: req.usuario._id
    });
    res.status(201).json(publicacion);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Eliminar (admin)
exports.eliminarPublicacion = async (req, res) => {
  try {
    const pub = await Publicacion.findByIdAndUpdate(req.params.id, { activo: false }, { new: true });
    if (!pub) return res.status(404).json({ message: 'No encontrada' });
    res.json({ message: 'Eliminada' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};