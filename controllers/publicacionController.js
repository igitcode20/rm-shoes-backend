const Publicacion = require('../models/Publicacion');
const mongoose = require('mongoose');
const { getGfs } = require('../config/db');

// Función auxiliar para subir un buffer a GridFS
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
      archivoId: archivoId,
      autor: req.usuario._id
    });
    
    res.status(201).json(publicacion);
  } catch (error) {
    console.error("Error al crear publicación:", error);
    res.status(500).json({ message: error.message });
  }
};

// Actualizar (admin) - Solo texto o reemplazar imagen
exports.actualizarPublicacion = async (req, res) => {
  try {
    const { titulo, descripcion } = req.body;
    const publicacion = await Publicacion.findById(req.params.id);
    
    if (!publicacion) return res.status(404).json({ message: 'Publicación no encontrada' });

    // Si el admin sube una nueva imagen, la guardamos y borramos la vieja
    if (req.file) {
      const nuevoArchivoId = await subirAGridFS(req.file.buffer, req.file.originalname, req.file.mimetype);
      
      // Borrar el archivo viejo de GridFS (opcional pero recomendado)
      const gfs = getGfs();
      try {
        await gfs.delete(new mongoose.Types.ObjectId(publicacion.archivoId));
      } catch (err) {
        console.log("No se pudo borrar la imagen antigua:", err.message);
      }
      
      publicacion.archivoId = nuevoArchivoId;
    }

    publicacion.titulo = titulo || publicacion.titulo;
    publicacion.descripcion = descripcion || publicacion.descripcion;
    
    await publicacion.save();
    res.json(publicacion);
  } catch (error) {
    console.error("Error al actualizar publicación:", error);
    res.status(500).json({ message: error.message });
  }
};

// Eliminar (admin) - Borrado físico
exports.eliminarPublicacion = async (req, res) => {
  try {
    const publicacion = await Publicacion.findById(req.params.id);
    if (!publicacion) return res.status(404).json({ message: 'No encontrada' });

    // Borrar la imagen de GridFS
    const gfs = getGfs();
    try {
      await gfs.delete(new mongoose.Types.ObjectId(publicacion.archivoId));
    } catch (err) {
      console.log("No se pudo borrar el archivo de GridFS:", err.message);
    }

    // Borrar el documento de la base de datos
    await Publicacion.findByIdAndDelete(req.params.id);
    
    res.json({ message: 'Publicación eliminada correctamente' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};