// Registro, sesión y acciones del estudiante: guardar, reportar, notificaciones.
const express = require('express');
const bcrypt = require('bcryptjs');
const { pool, transaccion } = require('../db');
const { iniciarSesion, cerrarSesion, requiereSesion } = require('../auth');

const router = express.Router();
const CORREO = /^[a-z0-9._-]+@alumno\.ipn\.mx$/;

router.post('/auth/registro', async (req, res) => {
  const nombre = String(req.body.nombre || '').trim();
  const correo = String(req.body.correo || '').trim().toLowerCase();
  const contrasena = String(req.body.contrasena || '');
  const idUnidad = Number.parseInt(req.body.id_unidad, 10) || null;

  if (nombre.length < 2 || nombre.length > 150) return res.status(400).json({ error: 'Escribe tu nombre.' });
  if (!CORREO.test(correo) || correo.length > 200) {
    return res.status(400).json({ error: 'Regístrate con tu correo institucional @alumno.ipn.mx.' });
  }
  if (contrasena.length < 8 || contrasena.length > 72) {
    return res.status(400).json({ error: 'La contraseña debe tener entre 8 y 72 caracteres.' });
  }

  const hash = await bcrypt.hash(contrasena, 10);
  try {
    const usuario = await transaccion(async (db) => {
      const { rows } = await db.query(
        `INSERT INTO usuario (nombre, correo, contrasena_hash, id_unidad)
         VALUES ($1, $2, $3, $4) RETURNING id_usuario, nombre`,
        [nombre, correo, hash, idUnidad]
      );
      await db.query(
        `INSERT INTO usuario_rol (id_usuario, id_rol) SELECT $1, id_rol FROM rol WHERE nombre = 'estudiante'`,
        [rows[0].id_usuario]
      );
      return { ...rows[0], roles: ['estudiante'] };
    });
    iniciarSesion(res, usuario);
    res.status(201).json({ ok: true });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Ya existe una cuenta con ese correo.' });
    if (e.code === '23503') return res.status(400).json({ error: 'Unidad académica no válida.' });
    throw e;
  }
});

router.post('/auth/login', async (req, res) => {
  const correo = String(req.body.correo || '').trim().toLowerCase();
  const contrasena = String(req.body.contrasena || '');
  const { rows } = await pool.query(
    'SELECT id_usuario, contrasena_hash FROM usuario WHERE correo = $1 AND activo',
    [correo]
  );
  const ok = rows.length && (await bcrypt.compare(contrasena, rows[0].contrasena_hash));
  if (!ok) return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });

  iniciarSesion(res, rows[0]);
  res.json({ ok: true });
});

router.post('/auth/logout', (_req, res) => {
  cerrarSesion(res);
  res.status(204).end();
});

router.get('/auth/yo', (req, res) => res.json(req.usuario || null));

router.post('/auth/contrasena', requiereSesion, async (req, res) => {
  const actual = String(req.body.actual || '');
  const nueva = String(req.body.nueva || '');
  if (nueva.length < 8 || nueva.length > 72) {
    return res.status(400).json({ error: 'La contraseña nueva debe tener entre 8 y 72 caracteres.' });
  }
  if (nueva === actual) return res.status(400).json({ error: 'La contraseña nueva debe ser distinta de la actual.' });
  const { rows } = await pool.query('SELECT contrasena_hash FROM usuario WHERE id_usuario = $1', [req.usuario.id]);
  if (!(await bcrypt.compare(actual, rows[0].contrasena_hash))) {
    return res.status(400).json({ error: 'La contraseña actual no coincide.' });
  }
  await pool.query('UPDATE usuario SET contrasena_hash = $1, debe_cambiar_contrasena = FALSE WHERE id_usuario = $2', [
    await bcrypt.hash(nueva, 10),
    req.usuario.id,
  ]);
  res.status(204).end();
});

// ----- Perfil y preferencias -----

router.put('/perfil', requiereSesion, async (req, res) => {
  const nombre = String(req.body.nombre || '').trim();
  if (nombre.length < 2 || nombre.length > 150) return res.status(400).json({ error: 'Escribe tu nombre.' });
  try {
    await pool.query('UPDATE usuario SET nombre = $1, id_unidad = $2 WHERE id_usuario = $3', [
      nombre,
      Number.parseInt(req.body.id_unidad, 10) || null,
      req.usuario.id,
    ]);
  } catch (e) {
    if (e.code === '23503') return res.status(400).json({ error: 'Unidad académica no válida.' });
    throw e;
  }
  res.status(204).end();
});

router.get('/preferencias', requiereSesion, async (req, res) => {
  const { rows } = await pool.query('SELECT id_disciplina FROM usuario_disciplina WHERE id_usuario = $1', [req.usuario.id]);
  res.json(rows.map((r) => r.id_disciplina));
});

router.put('/preferencias', requiereSesion, async (req, res) => {
  const ids = [...new Set((Array.isArray(req.body.disciplinas) ? req.body.disciplinas : [])
    .map((x) => Number.parseInt(x, 10)).filter((x) => x > 0))].slice(0, 60);
  await transaccion(async (db) => {
    await db.query('DELETE FROM usuario_disciplina WHERE id_usuario = $1', [req.usuario.id]);
    await db.query(
      `INSERT INTO usuario_disciplina (id_usuario, id_disciplina)
       SELECT $1, id_disciplina FROM disciplina WHERE id_disciplina = ANY($2::int[])`,
      [req.usuario.id, ids]
    );
  });
  res.status(204).end();
});

// Oportunidades vigentes de las disciplinas preferidas que aplican en la unidad del usuario.
router.get('/recomendadas', requiereSesion, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT DISTINCT o.id_oportunidad, o.titulo, o.tipo, o.estado_vigencia, o.destacada
     FROM oportunidad o
     JOIN oportunidad_disciplina od USING (id_oportunidad)
     JOIN usuario_disciplina ud ON ud.id_disciplina = od.id_disciplina AND ud.id_usuario = $1
     WHERE o.activo AND o.estado_vigencia <> 'cerrada'
       AND ($2::int IS NULL OR EXISTS (SELECT 1 FROM oportunidad_unidad ou
             WHERE ou.id_oportunidad = o.id_oportunidad AND ou.id_unidad = $2))
       AND NOT EXISTS (SELECT 1 FROM oportunidad_guardada g
             WHERE g.id_oportunidad = o.id_oportunidad AND g.id_usuario = $1)
     ORDER BY o.destacada DESC, o.titulo LIMIT 12`,
    [req.usuario.id, req.usuario.id_unidad]
  );
  res.json(rows);
});

// ----- Oportunidades guardadas -----

router.get('/guardadas', requiereSesion, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT o.id_oportunidad, o.titulo, o.tipo, o.estado_vigencia, g.fecha_guardado
     FROM oportunidad_guardada g JOIN oportunidad o USING (id_oportunidad)
     WHERE g.id_usuario = $1 AND o.activo ORDER BY g.fecha_guardado DESC`,
    [req.usuario.id]
  );
  res.json(rows);
});

router.put('/guardadas/:id', requiereSesion, async (req, res) => {
  try {
    await pool.query(
      `INSERT INTO oportunidad_guardada (id_usuario, id_oportunidad) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [req.usuario.id, Number.parseInt(req.params.id, 10) || 0]
    );
  } catch (e) {
    if (e.code === '23503') return res.status(404).json({ error: 'Oportunidad no encontrada.' });
    throw e;
  }
  res.status(204).end();
});

router.delete('/guardadas/:id', requiereSesion, async (req, res) => {
  await pool.query('DELETE FROM oportunidad_guardada WHERE id_usuario = $1 AND id_oportunidad = $2', [
    req.usuario.id,
    Number.parseInt(req.params.id, 10) || 0,
  ]);
  res.status(204).end();
});

// ----- Reportes -----

const MOTIVOS = ['informacion_incorrecta', 'desactualizada', 'enlace_roto', 'otro'];

router.post('/oportunidades/:id/reportes', requiereSesion, async (req, res) => {
  const motivo = req.body.motivo;
  if (!MOTIVOS.includes(motivo)) return res.status(400).json({ error: 'Elige un motivo.' });
  try {
    await pool.query(
      'INSERT INTO reporte (id_usuario, id_oportunidad, motivo, descripcion) VALUES ($1, $2, $3, $4)',
      [
        req.usuario.id,
        Number.parseInt(req.params.id, 10) || 0,
        motivo,
        String(req.body.descripcion || '').trim().slice(0, 1000) || null,
      ]
    );
  } catch (e) {
    if (e.code === '23503') return res.status(404).json({ error: 'Oportunidad no encontrada.' });
    throw e;
  }
  res.status(201).json({ ok: true });
});

// ----- Notificaciones -----

router.get('/notificaciones', requiereSesion, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id_notificacion, id_oportunidad, mensaje, tipo, fecha_envio, leida
     FROM notificacion WHERE id_usuario = $1 ORDER BY fecha_envio DESC LIMIT 50`,
    [req.usuario.id]
  );
  res.json(rows);
});

router.post('/notificaciones/leidas', requiereSesion, async (req, res) => {
  await pool.query('UPDATE notificacion SET leida = TRUE WHERE id_usuario = $1 AND NOT leida', [req.usuario.id]);
  res.status(204).end();
});

module.exports = router;
