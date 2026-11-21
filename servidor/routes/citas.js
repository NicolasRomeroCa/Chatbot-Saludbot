import express from 'express';
import multer from 'multer';
import {
  crearCita,
  consultarCita,
  cancelarCita,
  actualizarEstado,
  descargarOrden,
} from '../controllers/citasController.js';
import { verificarToken, soloAdmin } from '../middleware/auth.js';

const router = express.Router();

// El PDF se guarda en memoria y luego en MongoDB (máximo 5 MB, solo PDF)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, file.mimetype === 'application/pdf'),
});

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
 * /api/citas/{radicado}/orden:
 *   get:
 *     summary: Descargar la orden médica en PDF (solo operador admin)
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
 *         description: Archivo PDF de la orden médica
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 *       403:
 *         description: Sin permiso (el token no es de administrador)
 *       404:
 *         description: La cita no tiene orden médica guardada
 */
router.get('/:radicado/orden', verificarToken, descargarOrden);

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
 *     security:
 *       - bearerAuth: []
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
router.patch('/:radicado/estado', verificarToken, soloAdmin, actualizarEstado);

export default router;
