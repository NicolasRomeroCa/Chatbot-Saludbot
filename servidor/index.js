import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import citasRoutes from './routes/citas.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import swaggerUi from 'swagger-ui-express';
import { specs } from './swagger.js';
import Operador from './models/Operador.js'; // 1. Importa tu modelo de Operador

dotenv.config();
console.log('EMAIL_USER cargado:', process.env.EMAIL_USER);
console.log('EMAIL_PASS cargado:', process.env.EMAIL_PASS ? 'sí' : 'no');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));
app.use('/api/auth', authRoutes);
app.use('/api/citas', citasRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

app.get('/', (req, res) => {
  res.json({ mensaje: 'Servidor funcionando' });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('MongoDB conectado');

    // 🌟 2. CREACIÓN AUTOMÁTICA DEL ADMIN (GRATIS EN RENDER) 🌟
    try {
      const existe = await Operador.findOne({ usuario: 'admin' });
      if (existe) {
        console.log('El operador administrador ya existe.');
      } else {
        await Operador.create({
          usuario: 'admin',
          password: 'sivfi2026',
          nombre: 'Administrador SIVFI',
        });
        console.log('✅ Operador administrador creado automáticamente en Atlas.');
      }
    } catch (error) {
      console.error('Error al verificar/crear el operador:', error);
    }

    // 3. Encender el servidor
    app.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));
  })
  .catch((err) => console.error('Error conectando MongoDB:', err));
