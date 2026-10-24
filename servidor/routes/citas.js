import express from 'express';
import multer from 'multer';
import {
  crearCita,
  consultarCita,
  cancelarCita,
  actualizarEstado,
} from '../controllers/citasController.js';
import { verificarToken } from '../middleware/auth.js';

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    const unico = `${Date.now()}-${file.originalname}`;
    cb(null, unico);
  },
});

const upload = multer({ storage });

/**
 * @swagger
 * /api/citas:
 *   post:
 *     summary: Crear nueva solicitud de cita médica
 *     tags: [Citas]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [documento, nombre, especialidad, prioridad, radicado]
 *             properties:
 *               documento:
 *                 type: string
 *               nombre:
 *                 type: string
 *               especialidad:
 *                 type: string
 *               dolor:
 *                 type: string
 *               tiempo:
 *                 type: string
 *               limitacion:
 *                 type: string
 *               edad:
 *                 type: string
 *               reagenda:
 *                 type: string
 *               espera:
 *                 type: string
 *               prioridad:
 *                 type: string
 *                 enum: [Alta, Media, Baja]
 *               radicado:
 *                 type: string
 *               correo:
 *                 type: string
 *               dias:
 *                 type: string
 *               ordenMedica:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Cita creada exitosamente
 *       401:
 *         description: Token requerido
 */
router.post('/', verificarToken, upload.single('ordenMedica'), crearCita);

/**
 * @swagger
 * /api/citas/{radicado}:
 *   get:
 *     summary: Consultar estado de cita por radicado
 *     tags: [Citas]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: radicado
 *         required: true
 *         schema:
 *           type: string
 *         example: "ORD-CAR-20260510-2961"
 *     responses:
 *       200:
 *         description: Cita encontrada
 *       403:
 *         description: Radicado no asociado al documento
 *       404:
 *         description: Cita no encontrada
 */
router.get('/:radicado', verificarToken, consultarCita);

/**
 * @swagger
 * /api/citas/{radicado}/cancelar:
 *   patch:
 *     summary: Cancelar cita desde el chatbot
 *     tags: [Citas]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: radicado
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Cita cancelada exitosamente
 *       400:
 *         description: La cita ya está cancelada
 *       403:
 *         description: Sin permiso para cancelar esta cita
 */
router.patch('/:radicado/cancelar', verificarToken, cancelarCita);

/**
 * @swagger
 * /api/citas/{radicado}/estado:
 *   patch:
 *     summary: Actualizar estado de cita desde el panel admin
 *     tags: [Citas]
 *     parameters:
 *       - in: path
 *         name: radicado
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               estado:
 *                 type: string
 *                 enum: [Solicitada, Priorizada, Asignada, Atendida, Cancelada]
 *               observacion:
 *                 type: string
 *               forzar:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Estado actualizado exitosamente
 */
router.patch('/:radicado/estado', actualizarEstado);

export default router;
