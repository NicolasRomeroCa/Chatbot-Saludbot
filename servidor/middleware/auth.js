import jwt from 'jsonwebtoken';

export function verificarToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ ok: false, mensaje: 'Token requerido' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = decoded;
    next();
  } catch {
    return res
      .status(403)
      .json({ ok: false, mensaje: 'Token inválido o expirado' });
  }
}
export function soloAdmin(req, res, next) {
  if (req.usuario?.rol !== 'admin') {
    return res
      .status(403)
      .json({ ok: false, mensaje: 'Acceso solo para operadores' });
  }
  next();
}
