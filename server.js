require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const webpush = require('web-push');
const mongoose = require('mongoose');

const { connectDB, getGfs } = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const app = express();
const server = http.createServer(app);

// ===== Socket.IO =====
const io = new Server(server, {
  cors: { origin: process.env.FRONTEND_URL || '*', methods: ['GET', 'POST'] }
});

// Middleware para inyectar io en req
app.use((req, res, next) => {
  req.io = io;
  next();
});

// ===== Seguridad =====
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: process.env.FRONTEND_URL || '*', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Rate limit para login (seguridad)
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: 'Demasiados intentos, espera 15 minutos' });
app.use('/api/auth/login', loginLimiter);

// ===== Web Push =====
webpush.setVapidDetails(
  process.env.VAPID_EMAIL,
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

// ===== Conexión DB =====
connectDB();

// ===== Rutas =====
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/productos', require('./routes/productoRoutes'));
app.use('/api/pedidos', require('./routes/pedidoRoutes'));
app.use('/api/usuarios', require('./routes/usuarioRoutes'));
app.use('/api/publicaciones', require('./routes/publicacionRoutes'));
app.use('/api/reportes', require('./routes/reporteRoutes'));
app.use('/api/push', require('./routes/pushRoutes'));

// ===== Servir imágenes desde GridFS =====
app.get('/api/imagenes/:id', async (req, res) => {
  try {
    const gfs = getGfs();
    if (!gfs) return res.status(500).json({ message: 'GridFS no inicializado' });

    const _id = new mongoose.Types.ObjectId(req.params.id);
    const archivos = await gfs.find({ _id }).toArray();
    if (!archivos || archivos.length === 0) {
      return res.status(404).json({ message: 'Imagen no encontrada' });
    }

    res.set('Content-Type', archivos[0].contentType || 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=31536000');
    gfs.openDownloadStream(_id).pipe(res);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ===== Health Check (Render) =====
app.get('/health', (req, res) => res.status(200).send('OK'));
app.get('/', (req, res) => res.json({ message: 'RM Shoes API funcionando 🚀' }));

// ===== Socket.IO: Salas por rol =====
io.on('connection', (socket) => {
  console.log('🔌 Conectado:', socket.id);

  socket.on('unirseAdmin', () => {
    socket.join('admins');
    console.log(`Admin ${socket.id} unido a sala admins`);
  });

  socket.on('disconnect', () => {
    console.log('🔌 Desconectado:', socket.id);
  });
});

// ===== Manejo de errores =====
app.use(notFound);
app.use(errorHandler);

// ===== Start =====
const PORT = process.env.PORT || 10000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 RM Shoes API en puerto ${PORT}`);
});