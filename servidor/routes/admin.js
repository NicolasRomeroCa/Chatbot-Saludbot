import express from 'express';
import {
  loginAdmin,
  getCitas,
  exportarSimulacion,
} from '../controllers/adminController.js';
import { verificarToken, soloAdmin } from '../middleware/auth.js';

const router = express.Router();

/**
 * @swagger
 * /api/admin/login:
 *   post:
 *     summary: Autenticar operador administrativo
 *     tags: [Admin]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [usuario, password]
 *             properties:
 *               usuario:
 *                 type: string
 *                 example: "admin"
 *               password:
 *                 type: string
 *                 example: "sivfi2026"
 *     responses:
 *       200:
 *         description: Token JWT de admin generado
 *       401:
 *         description: Credenciales incorrectas
 */
router.post('/login', loginAdmin);

/**
 * @swagger
 * /api/admin/citas:
 *   get:
 *     summary: Obtener todas las citas ordenadas por prioridad
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de citas
 *       401:
 *         description: Token requerido
 */
router.get('/citas', verificarToken, soloAdmin, getCitas);

/**
 * @swagger
 * /api/admin/exportar:
 *   get:
 *     summary: Exportar datos de simulación en formato JSON
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Datos exportados exitosamente
 *       401:
 *         description: Token requerido
 */
router.get('/exportar', verificarToken, soloAdmin, exportarSimulacion);

export default router;
