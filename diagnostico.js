require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Usuario = require('./models/Usuario');

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Conectado\n');

    console.log('📌 ADMIN_CORREO en .env:', JSON.stringify(process.env.ADMIN_CORREO));
    console.log('📌 ADMIN_PASSWORD en .env:', JSON.stringify(process.env.ADMIN_PASSWORD));
    console.log('   Longitud password:', process.env.ADMIN_PASSWORD ? process.env.ADMIN_PASSWORD.length : 0);
    console.log('');

    const usuarios = await Usuario.find({}).select('+password');
    console.log('👥 Usuarios en la BD:', usuarios.length, '\n');

    for (const u of usuarios) {
      console.log('---');
      console.log('Correo:', u.correo);
      console.log('Rol   :', u.rol);
      console.log('Hash  :', u.password);
      console.log('Hash empieza con $2:', u.password?.startsWith('$2'));
      console.log('Hash longitud:', u.password?.length);

      if (process.env.ADMIN_PASSWORD) {
        const coincide = await bcrypt.compare(process.env.ADMIN_PASSWORD, u.password);
        console.log('¿Coincide con ADMIN_PASSWORD del .env?:', coincide);

        // Prueba con variantes
        const variantes = [
          'Rmshoes1233#$',
          'Rmshoes1233#',
          'Rmshoes1233',
          'Rmshoes1233$'
        ];
        for (const v of variantes) {
          const ok = await bcrypt.compare(v, u.password);
          if (ok) console.log(`   ✅ Coincide con variante: "${v}"`);
        }
      }
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (e) {
    console.error('❌ Error:', e.message);
    process.exit(1);
  }
})();


