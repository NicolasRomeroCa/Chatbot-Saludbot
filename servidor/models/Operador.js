import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const OperadorSchema = new mongoose.Schema({
  usuario: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  nombre: { type: String },
  fechaCreacion: { type: Date, default: Date.now },
});

OperadorSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

export default mongoose.model('Operador', OperadorSchema);
