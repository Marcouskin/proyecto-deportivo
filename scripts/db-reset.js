// Crea el esquema y carga la información real de db/datos.js.
// ATENCIÓN: borra todas las tablas existentes.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { pool, transaccion } = require('../src/db');
const D = require('../db/datos');

// Cuentas iniciales. Las contraseñas son temporales: el sistema obliga a
// cambiarlas en el primer inicio de sesión.
const CLAVE_TEMPORAL = process.env.CLAVE_TEMPORAL || 'temp4now';
const ADMIN = { nombre: 'Administrador Deportes Poli', correo: 'admin@deportespoli.mx', unidad: null, roles: ['estudiante', 'administrador'] };
const ESTUDIANTE = { nombre: 'Marcos Daniel Sánchez Martínez', correo: 'msanchezm1905@alumno.ipn.mx', unidad: 'ESCOM', roles: ['estudiante'] };

async function main() {
  await pool.query(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));

  await transaccion(async (db) => {
    const uno = async (sql, params) => (await db.query(sql, params)).rows[0];
    const ids = { unidad: {}, sede: {}, disciplina: {}, organizador: {} };

    for (const [siglas, nombre, nivel] of D.unidades) {
      ids.unidad[siglas] = (await uno(
        `INSERT INTO unidad_academica (nombre, siglas, nivel_educativo, zona) VALUES ($1,$2,$3,'Zacatenco') RETURNING id_unidad`,
        [nombre, siglas, nivel])).id_unidad;
    }
    for (const [clave, [unidad, nombre, direccion, lat, lon, acceso]] of Object.entries(D.sedes)) {
      ids.sede[clave] = (await uno(
        `INSERT INTO sede (id_unidad, nombre, direccion, latitud, longitud, horario_acceso) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id_sede`,
        [ids.unidad[unidad], nombre, direccion, lat, lon, acceso])).id_sede;
    }
    for (const [categoria, nombres] of Object.entries(D.disciplinas)) {
      for (const nombre of nombres) {
        ids.disciplina[nombre] = (await uno(
          `INSERT INTO disciplina (nombre, categoria) VALUES ($1,$2) RETURNING id_disciplina`, [nombre, categoria])).id_disciplina;
      }
    }
    for (const nombre of ['estudiante', 'administrador']) {
      await db.query(`INSERT INTO rol (nombre, descripcion) VALUES ($1,$2)`, [
        nombre,
        nombre === 'estudiante'
          ? 'Consulta, guarda y reporta oportunidades'
          : 'Captura, edita y verifica oportunidades; atiende reportes; gestiona usuarios y sedes',
      ]);
    }

    const hash = await bcrypt.hash(CLAVE_TEMPORAL, 10);
    const cuenta = async (c) => {
      const u = await uno(
        `INSERT INTO usuario (nombre, correo, contrasena_hash, id_unidad, debe_cambiar_contrasena)
         VALUES ($1,$2,$3,$4,TRUE) RETURNING id_usuario`,
        [c.nombre, c.correo, hash, c.unidad ? ids.unidad[c.unidad] : null]);
      await db.query(
        `INSERT INTO usuario_rol (id_usuario, id_rol) SELECT $1, id_rol FROM rol WHERE nombre = ANY($2::text[])`,
        [u.id_usuario, c.roles]);
      return u;
    };
    const admin = await cuenta(ADMIN);
    await cuenta(ESTUDIANTE);

    const organizador = async (nombre, tipo, contactos) => {
      if (ids.organizador[nombre]) return ids.organizador[nombre];
      const { id_organizador: id } = await uno(
        `INSERT INTO organizador (nombre, tipo_organizador) VALUES ($1,$2) RETURNING id_organizador`, [nombre, tipo]);
      for (const [tipoContacto, valor] of contactos.filter((c) => c[1])) {
        await db.query(`INSERT INTO contacto (id_organizador, tipo_contacto, valor) VALUES ($1,$2,$3)`, [id, tipoContacto, valor]);
      }
      return (ids.organizador[nombre] = id);
    };

    // Inserta una oportunidad completa y registra su verificación inicial.
    const oportunidad = async (o) => {
      const { id_oportunidad: id } = await uno(
        `INSERT INTO oportunidad (id_organizador, titulo, descripcion, tipo, estado_vigencia, url_oficial, destacada)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id_oportunidad`,
        [o.organizador, o.titulo, o.descripcion, o.tipo, o.estado || 'vigente', o.url, Boolean(o.destacada)]);
      const x = o.detalle || {};
      if (o.tipo === 'actividad') {
        await db.query(`INSERT INTO actividad (id_oportunidad, nivel_deportivo, cupo, costo) VALUES ($1,$2,$3,$4)`,
          [id, x.nivel ?? null, null, x.costo ?? null]);
      } else if (o.tipo === 'beca') {
        await db.query(`INSERT INTO beca (id_oportunidad, monto, beneficios, periodo) VALUES ($1,$2,$3,$4)`,
          [id, x.monto, x.beneficios, x.periodo]);
      } else {
        await db.query(`INSERT INTO convocatoria (id_oportunidad, evento, url_inscripcion) VALUES ($1,$2,NULL)`, [id, x.evento]);
      }
      for (const siglas of o.unidades) {
        await db.query(`INSERT INTO oportunidad_unidad VALUES ($1,$2)`, [id, ids.unidad[siglas]]);
      }
      for (const d of o.disciplinas) {
        if (!ids.disciplina[d]) throw new Error(`Disciplina desconocida: ${d}`);
        await db.query(`INSERT INTO oportunidad_disciplina VALUES ($1,$2)`, [id, ids.disciplina[d]]);
      }
      for (const [dias, inicio, fin, sede] of o.horarios || []) {
        for (const dia of dias) {
          await db.query(
            `INSERT INTO horario (id_oportunidad, id_sede, dia_semana, hora_inicio, hora_fin) VALUES ($1,$2,$3,$4,$5)`,
            [id, ids.sede[sede], Number(dia), inicio, fin]);
        }
      }
      for (const r of o.requisitos || []) {
        await db.query(`INSERT INTO requisito (id_oportunidad, descripcion) VALUES ($1,$2)`, [id, r]);
      }
      for (const [nombre, url, tipo] of o.fuentes) {
        await db.query(
          `INSERT INTO fuente (id_oportunidad, nombre, url, tipo_fuente, fecha_consulta) VALUES ($1,$2,$3,$4,$5)`,
          [id, nombre, url, tipo || 'portal', D.CONSULTA]);
      }
      await db.query(
        `INSERT INTO verificacion (id_usuario, id_oportunidad, resultado, observaciones) VALUES ($1,$2,'vigente',$3)`,
        [admin.id_usuario, id, `Carga inicial: cotejada con la fuente oficial consultada el ${D.CONSULTA}.`]);
      await db.query(
        `INSERT INTO historial_cambio (id_usuario, tabla_afectada, id_registro, accion, detalle) VALUES ($1,'oportunidad',$2,'crear',$3)`,
        [admin.id_usuario, id, o.titulo]);
    };

    // ----- Actividades de la DAD -----
    for (const a of D.actividadesDAD) {
      const nombreOrg = `DAD · ${a.titulo || a.d}`;
      const org = await organizador(nombreOrg, 'Enlace institucional de la DAD', [
        ['presencial', a.enlace ? `${a.enlace} · ${a.ubic}` : a.ubic],
        ['correo', a.correo],
        ['telefono', a.tel || D.TEL],
        ['web', D.URL_DISC(a.pag)],
      ]);
      await oportunidad({
        organizador: org, tipo: 'actividad', titulo: a.titulo || a.d, destacada: a.destacada,
        descripcion: `Entrenamientos de la Dirección de Actividades Deportivas del IPN en Zacatenco, abiertos a la comunidad politécnica. ${a.grupos}`,
        url: D.URL_DISC(a.pag), unidades: D.TODAS, disciplinas: [a.d], horarios: a.horarios,
        requisitos: a.requisitos || D.REQ_DAD, detalle: { costo: a.costo },
        fuentes: [[`IPN. Dirección de Actividades Deportivas. Disciplinas: ${a.titulo || a.d}`, D.URL_DISC(a.pag)]],
      });
    }

    // ----- Actividades de ESCOM -----
    const orgEscom = await organizador('ESCOM · Actividades Culturales y Deportivas', 'Unidad académica', [
      ['presencial', 'Lic. Martha Angélica Gasca Cervantes, Departamento de Servicios Estudiantiles'],
      ['telefono', '55 5729 6000 ext. 52063'],
      ['correo', 'cultura_y_deportes_escom@ipn.mx'],
      ['web', D.URL_ESCOM],
    ]);
    for (const a of D.actividadesESCOM) {
      await oportunidad({
        organizador: orgEscom, tipo: 'actividad', titulo: a.titulo, descripcion: a.desc, destacada: a.destacada,
        url: D.URL_ESCOM, unidades: ['ESCOM'], disciplinas: [a.d], horarios: a.horarios,
        requisitos: ['Ser estudiante de ESCOM'],
        fuentes: [['IPN. ESCOM. Actividades deportivas', D.URL_ESCOM]],
      });
    }

    // ----- Becas -----
    const orgDaes = await organizador('Dirección de Apoyos a Estudiantes (DAES)', 'Dirección de área', [
      ['web', D.URL_BECAS],
      ['web', 'https://www.sibec.ipn.mx/'],
    ]);
    for (const b of D.becas) {
      await oportunidad({
        organizador: orgDaes, tipo: 'beca', titulo: b.titulo, descripcion: b.desc, estado: 'cerrada', destacada: b.destacada,
        url: b.url, unidades: D.TODAS, disciplinas: [], requisitos: b.requisitos,
        detalle: { monto: b.monto, beneficios: b.beneficios, periodo: b.periodo },
        fuentes: [[`IPN. Dirección de Apoyos a Estudiantes. ${b.titulo}`, b.url], ['IPN. DAES. Becas (preguntas frecuentes)', D.URL_BECAS]],
      });
    }

    // ----- Convocatorias -----
    const orgDad = await organizador('Dirección de Actividades Deportivas (DAD)', 'Dirección de área', [
      ['web', D.URL_DAD],
      ['telefono', D.TEL],
      ['presencial', 'Oficinas de la alberca en Zacatenco'],
    ]);
    for (const c of D.convocatorias) {
      await oportunidad({
        organizador: orgDad, tipo: 'convocatoria', titulo: c.titulo, estado: c.estado, destacada: c.destacada,
        descripcion: c.desc || `Convocatoria publicada por la Dirección de Actividades Deportivas. ${c.evento}. Las bases, categorías y fechas de inscripción están en el documento oficial (PDF).`,
        url: c.url || D.PDF_CONV(c.pdf), unidades: D.TODAS, disciplinas: c.d, detalle: { evento: c.evento },
        requisitos: c.requisitos || ['Los que establece la convocatoria oficial (PDF)'],
        fuentes: c.fuentes || [['IPN. DAD. Convocatorias deportivas 2026', D.URL_CONV], [`Convocatoria: ${c.titulo}`, D.PDF_CONV(c.pdf), 'convocatoria']],
      });
    }

    // SEDE — ofrece — DISCIPLINA, derivado de los horarios capturados.
    await db.query(
      `INSERT INTO sede_disciplina (id_sede, id_disciplina)
       SELECT DISTINCT h.id_sede, od.id_disciplina FROM horario h JOIN oportunidad_disciplina od USING (id_oportunidad)`);
  });

  const { rows } = await pool.query(`SELECT tipo, count(*)::int AS n FROM oportunidad GROUP BY tipo ORDER BY tipo`);
  console.log('Base de datos lista:', rows.map((r) => `${r.n} ${r.tipo}`).join(', '));
  console.log(`Administrador: ${ADMIN.correo}`);
  console.log(`Estudiante:    ${ESTUDIANTE.correo}`);
  console.log(`Contraseña temporal de ambas: ${CLAVE_TEMPORAL} (se pedirá cambiarla al entrar)`);
}

main()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => pool.end());
