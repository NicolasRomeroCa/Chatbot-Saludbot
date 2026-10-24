import mongoose from 'mongoose';

const PacienteSchema = new mongoose.Schema({
  documento: { type: String, required: true, unique: true },
  nombre: { type: String },
  correo: { type: String },
  fechaRegistro: { type: Date, default: Date.now },
});

export default mongoose.model('Paciente', PacienteSchema);
