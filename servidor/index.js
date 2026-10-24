import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import citasRoutes from './routes/citas.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import swaggerUi from 'swagger-ui-express';
import { specs } from './swagger.js';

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
  .then(() => {
    console.log('MongoDB conectado');
    app.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));
  })
  .catch((err) => console.error('Error conectando MongoDB:', err));
