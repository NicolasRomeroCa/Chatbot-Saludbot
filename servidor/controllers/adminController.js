import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Operador from '../models/Operador.js';
import Cita from '../models/Cita.js';

export async function loginAdmin(req, res) {
  try {
    const { usuario, password } = req.body;

    const operador = await Operador.findOne({ usuario });
    if (!operador) {
      return res
        .status(401)
        .json({ ok: false, mensaje: 'Credenciales incorrectas' });
    }

    const valido = await bcrypt.compare(password, operador.password);
    if (!valido) {
      return res
        .status(401)
        .json({ ok: false, mensaje: 'Credenciales incorrectas' });
    }

    const token = jwt.sign(
      { id: operador._id, usuario: operador.usuario, rol: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({ ok: true, token, nombre: operador.nombre });
  } catch (err) {
    res.status(500).json({ ok: false, mensaje: 'Error en autenticación' });
  }
}

export async function getCitas(req, res) {
  try {
    const citas = await Cita.find().sort({
      prioridad: 1,
      fechaSolicitud: 1,
    });

    // Ordenar por prioridad: Alta primero
    const orden = { Alta: 0, Media: 1, Baja: 2 };
    citas.sort((a, b) => (orden[a.prioridad] ?? 3) - (orden[b.prioridad] ?? 3));

    res.json({ ok: true, citas });
  } catch (err) {
    res.status(500).json({ ok: false, mensaje: 'Error al obtener citas' });
  }
}
export async function exportarSimulacion(req, res) {
  try {
    const citas = await Cita.find().sort({ fechaSolicitud: 1 });

    const datos = citas.map((c, i) => ({
      participante: `U-${String(i + 1).padStart(2, '0')}`,
      especialidad: c.especialidad,
      dolor: c.dolor,
      tiempo: c.tiempo,
      limitacion: c.limitacion,
      edad: c.edad,
      reagenda: c.reagenda,
      espera: c.espera,
      prioridad: c.prioridad,
      radicado: c.radicado,
      estado: c.estado,
      fecha: c.fechaSolicitud?.toISOString().slice(0, 10),
      correo: c.correo || 'no proporcionado',
      flujoCompletado: 'Sí',
    }));

    res.json({ ok: true, total: datos.length, datos });
  } catch (err) {
    res.status(500).json({ ok: false, mensaje: 'Error al exportar' });
  }
}
