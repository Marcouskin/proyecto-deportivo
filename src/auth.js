const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { pool } = require('./db');

let SECRETO = process.env.JWT_SECRET;
if (!SECRETO) {
  SECRETO = crypto.randomBytes(32).toString('hex');
  console.warn('JWT_SECRET no definido: las sesiones se cerrarán al reiniciar el servidor.');
}

const COOKIE = 'sesion';
const DURACION_MS = 7 * 24 * 60 * 60 * 1000;

function iniciarSesion(res, usuario) {
  const token = jwt.sign({ id: usuario.id_usuario }, SECRETO, { expiresIn: '7d' });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: DURACION_MS,
  });
}

function cerrarSesion(res) {
  res.clearCookie(COOKIE);
}

// Adjunta req.usuario si hay una sesión válida; nunca rechaza. Los roles y el
// estado de la cuenta se leen de la base para que un cambio de rol o una baja
// surtan efecto de inmediato.
async function sesionOpcional(req, _res, next) {
  const token = req.cookies && req.cookies[COOKIE];
  if (!token) return next();
  let id;
  try {
    id = jwt.verify(token, SECRETO).id;
  } catch {
    return next(); // token inválido o vencido: se trata como invitado
  }
  const { rows } = await pool.query(
    `SELECT u.id_usuario AS id, u.nombre, u.correo, u.id_unidad, u.debe_cambiar_contrasena,
            COALESCE(array_agg(r.nombre) FILTER (WHERE r.nombre IS NOT NULL), '{}') AS roles
     FROM usuario u LEFT JOIN usuario_rol ur USING (id_usuario) LEFT JOIN rol r USING (id_rol)
     WHERE u.id_usuario = $1 AND u.activo GROUP BY u.id_usuario`,
    [id]
  );
  if (rows.length) req.usuario = rows[0];
  next();
}

function requiereSesion(req, res, next) {
  if (!req.usuario) return res.status(401).json({ error: 'Inicia sesión para continuar.' });
  next();
}

function requiereAdmin(req, res, next) {
  if (!req.usuario) return res.status(401).json({ error: 'Inicia sesión para continuar.' });
  if (!req.usuario.roles.includes('administrador')) {
    return res.status(403).json({ error: 'Se requiere el rol de administrador.' });
  }
  next();
}

module.exports = { iniciarSesion, cerrarSesion, sesionOpcional, requiereSesion, requiereAdmin };
