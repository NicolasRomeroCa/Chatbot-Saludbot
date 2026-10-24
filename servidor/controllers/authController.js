import jwt from 'jsonwebtoken';
import Paciente from '../models/Paciente.js';
import Cita from '../models/Cita.js';

export async function login(req, res) {
  try {
    const { documento } = req.body;

    if (!documento || !/^\d{6,12}$/.test(documento)) {
      return res.status(400).json({ ok: false, mensaje: 'Documento inválido' });
    }

    // Buscar o crear paciente
    let paciente = await Paciente.findOne({ documento });
    if (!paciente) {
      paciente = new Paciente({ documento });
      await paciente.save();
    }

    // Generar token
    const token = jwt.sign(
      { id: paciente._id, documento: paciente.documento },
      process.env.JWT_SECRET,
      { expiresIn: '30m' }
    );

    res.json({ ok: true, token, documento: paciente.documento });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, mensaje: 'Error en autenticación' });
  }
}

export async function getPaciente(req, res) {
  try {
    const { documento } = req.params;
    const paciente = await Paciente.findOne({ documento });
    const cita = await Cita.findOne({ documento }).sort({ fechaSolicitud: -1 });

    if (!paciente) return res.json({ ok: false });
    const nombre = cita?.nombre || null;
    res.json({ ok: true, nombre });
  } catch (err) {
    res.status(500).json({ ok: false });
  }
}
