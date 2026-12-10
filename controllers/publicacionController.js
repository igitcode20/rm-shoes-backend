const Publicacion = require('../models/Publicacion');
const mongoose = require('mongoose');
const { getGfs } = require('../config/db');

// Función auxiliar para subir un buffer a GridFS (Igual que en productos)
const subirAGridFS = (buffer, filename, mimetype) => {
  return new Promise((resolve, reject) => {
    const gfs = getGfs();
    if (!gfs) return reject(new Error('GridFS no inicializado'));

    const uploadStream = gfs.openUploadStream(filename, {
      contentType: mimetype
    });

    uploadStream.on('finish', () => resolve(uploadStream.id));
    uploadStream.on('error', reject);
    uploadStream.end(buffer);
  });
};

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
    
    // Subimos el archivo desde el buffer a GridFS
    const archivoId = await subirAGridFS(req.file.buffer, req.file.originalname, req.file.mimetype);

    const publicacion = await Publicacion.create({
      titulo, 
      descripcion,
      tipo: tipo || 'imagen',
      archivoId: archivoId, // Usamos el ID que nos devuelve GridFS
      autor: req.usuario._id
    });
    
    res.status(201).json(publicacion);
  } catch (error) {
    console.error("Error al crear publicación:", error);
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