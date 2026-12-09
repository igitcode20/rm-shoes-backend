
const Producto = require('../models/Producto');
const Resena = require('../models/Resena');
const { getGfs } = require('../config/db');
const { notificarStockBajo } = require('../utils/notificarStock');

// Sube un buffer a GridFS y devuelve el _id del archivo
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

exports.getProductos = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const { search, categoria, estado, minPrecio, maxPrecio } = req.query;

    const query = { activo: true };
    if (search) {
      query.$or = [
        { nombre: { $regex: search, $options: 'i' } },
        { estilo: { $regex: search, $options: 'i' } }
      ];
    }
    if (categoria) query.categoria = categoria;
    if (estado) query.estado = estado;
    if (minPrecio || maxPrecio) {
      query.precio = {};
      if (minPrecio) query.precio.$gte = Number(minPrecio);
      if (maxPrecio) query.precio.$lte = Number(maxPrecio);
    }

    const [productos, total] = await Promise.all([
      Producto.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Producto.countDocuments(query)
    ]);

    res.json({ productos, page, totalPages: Math.ceil(total / limit), total });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getProductoById = async (req, res) => {
  try {
    const producto = await Producto.findById(req.params.id);
    if (!producto) return res.status(404).json({ message: 'Producto no encontrado' });

    const resenas = await Resena.find({ producto: producto._id }).populate('cliente', 'nombre apellido');
    const promedio = resenas.length
      ? (resenas.reduce((s, r) => s + r.calificacion, 0) / resenas.length).toFixed(1)
      : 0;

    res.json({ producto, resenas, promedio });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.crearProducto = async (req, res) => {
  try {
    const { nombre, categoria, estilo, precio, descripcion, estado, descuento, tallas } = req.body;

    const producto = await Producto.create({
      nombre, categoria, estilo,
      precio: Number(precio),
      descripcion,
      estado: estado || 'Disponible',
      descuento: Number(descuento) || 0,
      tallas: typeof tallas === 'string' ? JSON.parse(tallas) : tallas
    });

    // Subir imágenes a GridFS
    if (req.files && req.files.length > 0) {
      const ids = [];
      for (const file of req.files) {
        const id = await subirAGridFS(file.buffer, file.originalname, file.mimetype);
        ids.push(id);
      }
      producto.imagenes = ids;
      await producto.save();
    }

    res.status(201).json(producto);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.actualizarProducto = async (req, res) => {
  try {
    const producto = await Producto.findById(req.params.id);
    if (!producto) return res.status(404).json({ message: 'Producto no encontrado' });

    const campos = ['nombre', 'categoria', 'estilo', 'precio', 'descripcion', 'estado', 'descuento', 'activo'];
    campos.forEach((c) => {
      if (req.body[c] !== undefined) producto[c] = req.body[c];
    });

    if (req.body.tallas) {
      producto.tallas = typeof req.body.tallas === 'string'
        ? JSON.parse(req.body.tallas)
        : req.body.tallas;
    }

    if (req.files && req.files.length > 0) {
      const ids = [];
      for (const file of req.files) {
        const id = await subirAGridFS(file.buffer, file.originalname, file.mimetype);
        ids.push(id);
      }
      producto.imagenes = ids;
    }

    await producto.save();
    res.json(producto);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.eliminarProducto = async (req, res) => {
  try {
    const producto = await Producto.findByIdAndUpdate(req.params.id, { activo: false }, { new: true });
    if (!producto) return res.status(404).json({ message: 'Producto no encontrado' });
    res.json({ message: 'Producto desactivado', producto });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.crearResena = async (req, res) => {
  try {
    const { calificacion, comentario } = req.body;
    const resena = await Resena.create({
      producto: req.params.id,
      cliente: req.usuario._id,
      calificacion,
      comentario
    });
    res.status(201).json(resena);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Ya has reseñado este producto' });
    }
    res.status(500).json({ message: error.message });
  }
};

exports.revisarStock = async (req, res) => {
  try {
    const productos = await Producto.find({ activo: true });
    const alertas = [];
    for (const p of productos) {
      for (const t of p.tallas) {
        if (t.stock <= 3) {
          alertas.push({ producto: p.nombre, talla: t.talla, stock: t.stock });
          await notificarStockBajo(p, t.talla, t.stock);
        }
      }
    }
    res.json({ alertas });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
