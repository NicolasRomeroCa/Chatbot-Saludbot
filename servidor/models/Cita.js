import mongoose from 'mongoose';

const CitaSchema = new mongoose.Schema({
  documento: { type: String, required: true },
  nombre: { type: String, required: true },
  ordenMedica: { type: String },
  especialidad: { type: String, required: true },
  dolor: { type: String },
  tiempo: { type: String },
  limitacion: { type: String },
  edad: { type: String },
  reagenda: { type: String },
  espera: { type: String },
  correo: { type: String, default: null },
  observacion: { type: String, default: null },
  prioridad: { type: String, enum: ['Alta', 'Media', 'Baja'] },
  radicado: { type: String, unique: true },
  estado: {
    type: String,
    enum: ['Solicitada', 'Priorizada', 'Asignada', 'Atendida', 'Cancelada'],
    default: 'Solicitada',
  },
  fechaSolicitud: { type: Date, default: Date.now },
  ordenMedicaData: { type: Buffer, select: false },
  ordenMedicaTipo: { type: String },
});

export default mongoose.model('Cita', CitaSchema);
