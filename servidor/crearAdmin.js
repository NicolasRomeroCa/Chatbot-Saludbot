import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Operador from './models/Operador.js';

dotenv.config();

await mongoose.connect(process.env.MONGO_URI);

const existe = await Operador.findOne({ usuario: 'admin' });
if (existe) {
  console.log('El operador ya existe');
} else {
  await Operador.create({
    usuario: 'admin',
    password: 'sivfi2026',
    nombre: 'Administrador SIVFI',
  });
  console.log('✅ Operador creado — usuario: admin, password: sivfi2026');
}

await mongoose.disconnect();
