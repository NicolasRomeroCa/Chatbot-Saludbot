import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import ExcelJS from 'exceljs';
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
function calcularPuntaje(c) {
  let p = 0;
  const dolor = parseInt(c.dolor); // "4 Fuerte" -> 4
  if (!isNaN(dolor)) p += dolor - 1;
  if (c.tiempo === 'Más de 3 semanas') p += 3;
  else if (c.tiempo === 'Entre 1 y 3 semanas') p += 2;
  else p += 1;
  if (c.limitacion === 'Sí') p += 3;
  if (c.edad?.startsWith('Sí')) p += 2;
  if (c.reagenda?.startsWith('Sí')) p += 2;
  if (c.espera === 'Sí') p += 2;
  return p;
}

export async function exportarSimulacion(req, res) {
  try {
    const citas = await Cita.find().sort({ fechaSolicitud: 1 });

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Simulación');

    ws.columns = [
      { header: 'Participante', key: 'participante', width: 14 },
      { header: 'Especialidad', key: 'especialidad', width: 20 },
      { header: 'Dolor', key: 'dolor', width: 18 },
      { header: 'Tiempo síntomas', key: 'tiempo', width: 22 },
      { header: 'Limitación', key: 'limitacion', width: 12 },
      { header: 'Grupo prioritario', key: 'edad', width: 26 },
      { header: 'Reagendamiento', key: 'reagenda', width: 26 },
      { header: 'Espera prolongada', key: 'espera', width: 16 },
      { header: 'Puntaje', key: 'puntaje', width: 10 },
      { header: 'Clasificación', key: 'prioridad', width: 14 },
      { header: 'Radicado', key: 'radicado', width: 26 },
      { header: 'Estado', key: 'estado', width: 14 },
      { header: 'Fecha', key: 'fecha', width: 14 },
      { header: 'Correo', key: 'correo', width: 28 },
    ];

    citas.forEach((c, i) => {
      ws.addRow({
        participante: `U-${String(i + 1).padStart(2, '0')}`,
        especialidad: c.especialidad,
        dolor: c.dolor,
        tiempo: c.tiempo,
        limitacion: c.limitacion,
        edad: c.edad,
        reagenda: c.reagenda,
        espera: c.espera,
        puntaje: calcularPuntaje(c),
        prioridad: c.prioridad,
        radicado: c.radicado,
        estado: c.estado,
        fecha: c.fechaSolicitud?.toISOString().slice(0, 10),
        correo: c.correo || 'no proporcionado',
      });
    });

    const header = ws.getRow(1);
    header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    header.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0F6E56' },
    };

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=Informacion_Simulacion.xlsx'
    );
    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, mensaje: 'Error al exportar' });
  }
}
