import express from 'express';
import { login, getPaciente } from '../controllers/authController.js';
import { verificarToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Autenticar paciente por número de documento
 *     tags: [Autenticación]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [documento]
 *             properties:
 *               documento:
 *                 type: string
 *                 example: "51980966"
 *     responses:
 *       200:
 *         description: Token JWT generado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 ok:
 *                   type: boolean
 *                 token:
 *                   type: string
 *                 documento:
 *                   type: string
 *       400:
 *         description: Documento inválido
 */
router.post('/login', login);

/**
 * @swagger
 * /api/auth/paciente/{documento}:
 *   get:
 *     summary: Obtener nombre del paciente por documento
 *     tags: [Autenticación]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: documento
 *         required: true
 *         schema:
 *           type: string
 *         example: "51980966"
 *     responses:
 *       200:
 *         description: Nombre del paciente encontrado
 *       404:
 *         description: Paciente no encontrado
 */
router.get('/paciente/:documento', verificarToken, getPaciente);

export default router;
