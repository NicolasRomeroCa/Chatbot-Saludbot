import Cita from '../models/Cita.js';
import { enviarCorreoResumen } from '../services/correo.js';

export async function crearCita(req, res) {
  try {
    const {
      documento,
      nombre,
      especialidad,
      dolor,
      tiempo,
      limitacion,
      edad,
      reagenda,
      espera,
      prioridad,
      radicado,
      correo,
      dias,
    } = req.body;

    const ordenMedica = req.file ? req.file.originalname : null;

    const nueva = new Cita({
      documento,
      nombre,
      especialidad,
      dolor,
      tiempo,
      limitacion,
      edad,
      reagenda,
      espera,
      prioridad,
      radicado,
      ordenMedica,
      correo,
      ordenMedicaData: req.file?.buffer,
      ordenMedicaTipo: req.file?.mimetype,
    });

    await nueva.save();

    // Enviar correo si el usuario lo proporcionó
    if (correo && correo.toLowerCase() !== 'no') {
      try {
        await enviarCorreoResumen({
          nombre,
          documento,
          especialidad,
          radicado,
          prioridad,
          dias,
          correo,
        });
      } catch (err) {
        console.error('Error enviando correo:', err.message);
      }
    }

    res
      .status(201)
      .json({ ok: true, radicado: nueva.radicado, prioridad: nueva.prioridad });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, mensaje: 'Error al guardar la cita' });
  }
}

export async function consultarCita(req, res) {
  try {
    const { radicado } = req.params;
    const cita = await Cita.findOne({ radicado });

    if (!cita)
      return res.status(404).json({ ok: false, mensaje: 'Cita no encontrada' });

    // Verificar que el radicado pertenece al documento del token
    if (cita.documento !== req.usuario.documento) {
      return res.status(403).json({
        ok: false,
        mensaje: 'Este radicado no está asociado a tu número de documento',
      });
    }

    res.json({ ok: true, cita });
  } catch (err) {
    res.status(500).json({ ok: false, mensaje: 'Error al consultar la cita' });
  }
}

export async function cancelarCita(req, res) {
  try {
    const { radicado } = req.params;
    const cita = await Cita.findOne({ radicado });

    if (!cita)
      return res.status(404).json({ ok: false, mensaje: 'Cita no encontrada' });

    // Verificar que pertenece al documento del token
    if (cita.documento !== req.usuario.documento) {
      return res.status(403).json({
        ok: false,
        mensaje: 'No tienes permiso para cancelar esta cita',
      });
    }

    if (cita.estado === 'Cancelada') {
      return res
        .status(400)
        .json({ ok: false, mensaje: 'La cita ya está cancelada' });
    }

    cita.estado = 'Cancelada';
    await cita.save();

    res.json({ ok: true, mensaje: 'Cita cancelada exitosamente' });
  } catch (err) {
    res.status(500).json({ ok: false, mensaje: 'Error al cancelar la cita' });
  }
}

import { enviarCorreoActualizacion } from '../services/correo.js';
export async function actualizarEstado(req, res) {
  try {
    const { radicado } = req.params;
    const { estado, forzar, observacion } = req.body;

    const estadosValidos = [
      'Solicitada',
      'Priorizada',
      'Asignada',
      'Atendida',
      'Cancelada',
    ];
    if (!estadosValidos.includes(estado)) {
      return res.status(400).json({ ok: false, mensaje: 'Estado no válido' });
    }

    const cita = await Cita.findOne({ radicado });
    if (!cita)
      return res.status(404).json({ ok: false, mensaje: 'Cita no encontrada' });

    if (!cita.correo && !forzar) {
      return res.status(200).json({
        ok: false,
        sinCorreo: true,
        mensaje: 'Este usuario no tiene correo registrado.',
      });
    }

    const estadoAnterior = cita.estado;
    cita.estado = estado;
    if (observacion) cita.observacion = observacion;
    await cita.save();

    if (cita.correo && cita.correo.toLowerCase() !== 'no') {
      try {
        await enviarCorreoActualizacion({
          nombre: cita.nombre,
          especialidad: cita.especialidad,
          radicado: cita.radicado,
          estadoAnterior,
          estadoNuevo: estado,
          correo: cita.correo,
          observacion: observacion || null,
        });
      } catch (err) {
        console.error('Error enviando notificación:', err.message);
      }
    }

    res.json({ ok: true, mensaje: `Estado actualizado a ${estado}`, cita });
  } catch (err) {
    res.status(500).json({ ok: false, mensaje: 'Error al actualizar estado' });
  }
}

export async function descargarOrden(req, res) {
  try {
    if (req.usuario.rol !== 'admin') {
      return res.status(403).json({ ok: false, mensaje: 'Sin permiso' });
    }
    const cita = await Cita.findOne({ radicado: req.params.radicado }).select(
      '+ordenMedicaData'
    );
    if (!cita?.ordenMedicaData) {
      return res
        .status(404)
        .json({ ok: false, mensaje: 'Esta cita no tiene orden médica' });
    }
    res.setHeader('Content-Type', cita.ordenMedicaTipo || 'application/pdf');
    res.setHeader('Content-Disposition', 'inline');
    res.send(cita.ordenMedicaData);
  } catch {
    res.status(500).json({ ok: false, mensaje: 'Error al obtener la orden' });
  }
}
