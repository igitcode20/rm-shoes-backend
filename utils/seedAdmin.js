require('dotenv').config();
const mongoose = require('mongoose');
const path = require('path');

const Usuario = require(path.join(__dirname, '..', 'models', 'Usuario'));

const seedAdmin = async () => {
  try {
    console.log('🔌 Conectando a MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Conectado');

    if (!process.env.ADMIN_CORREO || !process.env.ADMIN_PASSWORD) {
      console.error('❌ Faltan ADMIN_CORREO o ADMIN_PASSWORD en el .env');
      process.exit(1);
    }

    const correoAdmin = process.env.ADMIN_CORREO.toLowerCase().trim();

    const existe = await Usuario.findOne({ correo: correoAdmin });
    if (existe) {
      console.log('⚠️  Admin ya existe:', existe.correo);
      await mongoose.disconnect();
      process.exit(0);
    }

    const admin = await Usuario.create({
      nombre: 'Administrador',
      apellido: 'RM Shoes',
      correo: correoAdmin,
      telefono: '50586177441',
      departamento: 'Juigalpa',
      password: process.env.ADMIN_PASSWORD,
      rol: 'admin'
    });

    console.log('✅ Admin creado correctamente:');
    console.log('   Usuario :', admin.correo);
    console.log('   Password:', process.env.ADMIN_PASSWORD);
    console.log('   Rol     :', admin.rol);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

seedAdmin();