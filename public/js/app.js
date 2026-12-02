// Núcleo de la aplicación: utilidades, navegación y vistas públicas.
// Las vistas de cuenta y administración están en cuenta.js y admin.js.
'use strict';

const vista = document.getElementById('vista');
const nav = document.getElementById('nav');
const estado = { usuario: null, catalogos: null, sinLeer: 0 };

const DIAS = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const TIPOS = { actividad: 'Actividad', beca: 'Beca', convocatoria: 'Convocatoria' };
const CLASE_TIPO = { actividad: '', beca: 'dorada', convocatoria: 'azul' };
const ESTADOS = { vigente: ['Vigente', 'ok'], proxima: ['Próxima', 'alerta'], cerrada: ['Cerrada', 'neutra'] };
const MOTIVOS = {
  informacion_incorrecta: 'Información incorrecta',
  desactualizada: 'Está desactualizada',
  enlace_roto: 'El enlace no funciona',
  otro: 'Otro',
};

// ---------- Utilidades ----------

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const urlSegura = (u) => (/^https?:\/\//i.test(u || '') ? esc(u) : '');
const fecha = (v) =>
  v ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T12:00:00` : v).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const esAdmin = () => Boolean(estado.usuario && estado.usuario.roles.includes('administrador'));
const opciones = (lista, id, nombre, elegido) =>
  lista.map((x) => `<option value="${esc(x[id])}" ${String(x[id]) === String(elegido) ? 'selected' : ''}>${esc(x[nombre])}</option>`).join('');
const categorias = () => [...new Set(estado.catalogos.disciplinas.map((d) => d.categoria))].sort();
const pagina = (html) => `<div class="contenedor pagina">${html}</div>`;

async function api(ruta, { metodo = 'GET', cuerpo } = {}) {
  const r = await fetch(`/api${ruta}`, {
    method: metodo,
    headers: cuerpo ? { 'Content-Type': 'application/json' } : undefined,
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  if (r.status === 204) return null;
  const datos = await r.json().catch(() => null);
  if (!r.ok) throw new Error((datos && datos.error) || 'No se pudo completar la operación.');
  return datos;
}

let temporizador;
function aviso(texto) {
  const el = document.getElementById('aviso');
  el.textContent = texto;
  el.hidden = false;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => (el.hidden = true), 3500);
}

function etiquetasDe(o) {
  const [texto, clase] = ESTADOS[o.estado_vigencia];
  return `<div class="etiquetas">
    <span class="etiqueta ${CLASE_TIPO[o.tipo]}">${TIPOS[o.tipo]}</span>
    <span class="etiqueta ${clase}">${texto}</span>
    ${o.destacada ? '<span class="etiqueta alerta">Destacada</span>' : ''}
  </div>`;
}

function resumenHorarios(horarios) {
  const porFranja = {};
  for (const h of horarios) {
    const dias = (porFranja[`${h.hora_inicio}–${h.hora_fin}`] ||= []);
    const d = DIAS[h.dia_semana].slice(0, 3);
    if (!dias.includes(d)) dias.push(d);
  }
  const franjas = Object.entries(porFranja).map(([f, d]) => `${d.join(', ')} ${f}`);
  return franjas.slice(0, 2).join(' · ') + (franjas.length > 2 ? ` · y ${franjas.length - 2} más` : '');
}

function tarjeta(o) {
  return `<a class="tarjeta" data-tipo="${o.tipo}" href="#/oportunidad/${o.id_oportunidad}">
    ${etiquetasDe(o)}
    <h3>${esc(o.titulo)}</h3>
    ${o.organizador ? `<span class="tenue pequeno">${esc(o.organizador)}</span>` : ''}
    ${o.horarios && o.horarios.length ? `<span class="pequeno">${esc(resumenHorarios(o.horarios))}</span>` : ''}
    ${o.disciplinas ? `<div class="etiquetas">
      ${o.disciplinas.map((d) => `<span class="etiqueta neutra">${esc(d.nombre)}</span>`).join('')}
      ${o.unidades.length > 3
        ? '<span class="etiqueta neutra">Todo Zacatenco</span>'
        : o.unidades.map((u) => `<span class="etiqueta neutra">${esc(u.siglas)}</span>`).join('')}
    </div>` : ''}
    ${o.fecha_actualizacion ? `<span class="tenue pequeno pie-tarjeta">${o.ultima_verificacion ? `Verificada el ${fecha(o.ultima_verificacion)}` : `Actualizada el ${fecha(o.fecha_actualizacion)}`}</span>` : ''}
  </a>`;
}

// ---------- Navegación ----------

function pintarNav() {
  const u = estado.usuario;
  const ruta = (location.hash.replace(/^#/, '') || '/').split('?')[0];
  const enlace = (href, texto, activo, extra = '') =>
    `<a href="#${href}" ${activo ? 'aria-current="page"' : ''}>${texto}${extra}</a>`;
  nav.innerHTML = `
    ${enlace('/', 'Inicio', ruta === '/')}
    ${esAdmin() ? '' : enlace('/explorar', 'Explorar', ruta.startsWith('/explorar') || ruta.startsWith('/oportunidad'))}
    ${esAdmin() ? '' : enlace('/sedes', 'Sedes', ruta === '/sedes')}
    ${u ? enlace('/cuenta', 'Mi cuenta', ruta.startsWith('/cuenta'), estado.sinLeer ? `<span class="insignia">${estado.sinLeer}</span>` : '') : ''}
    ${esAdmin() ? enlace('/admin', 'Administración', ruta.startsWith('/admin')) : ''}
    ${u ? '<button type="button" data-accion="salir">Salir</button>' : '<a class="nav-entrar" href="#/entrar">Entrar</a>'}`;
}

async function cargarSesion() {
  estado.usuario = await api('/auth/yo');
  estado.sinLeer = 0;
  if (estado.usuario) {
    const n = await api('/notificaciones');
    estado.sinLeer = n.filter((x) => !x.leida).length;
  }
  pintarNav();
}

const rutas = [
  [/^\/?$/, vistaInicio],
  [/^\/explorar$/, vistaCatalogo],
  [/^\/oportunidad\/(\d+)$/, vistaDetalle],
  [/^\/sedes$/, vistaSedes],
  [/^\/entrar$/, vistaEntrar],
  [/^\/cuenta$/, vistaCuenta],
  [/^\/cuenta\/contrasena$/, vistaContrasena],
  [/^\/admin(?:\/(resumen|oportunidades|reportes|usuarios|sedes|historial))?$/, vistaAdmin],
  [/^\/admin\/nueva$/, () => vistaFormulario(null)],
  [/^\/admin\/editar\/(\d+)$/, vistaFormulario],
];

async function enrutar() {
  const ruta = location.hash.replace(/^#/, '') || '/';
  const [camino, consulta] = ruta.split('?');
  // Una contraseña temporal debe cambiarse antes de usar el sistema.
  if (estado.usuario && estado.usuario.debe_cambiar_contrasena && camino !== '/cuenta/contrasena') {
    return void (location.hash = '#/cuenta/contrasena');
  }
  pintarNav();
  const error = (texto) => pagina(`<div class="vacio"><p>${esc(texto)}</p><a class="boton secundario" href="#/">Volver al inicio</a></div>`);
  for (const [patron, fn] of rutas) {
    const m = camino.match(patron);
    if (m) {
      try {
        await fn(m[1], new URLSearchParams(consulta || ''));
      } catch (e) {
        vista.innerHTML = error(e.message);
      }
      window.scrollTo(0, 0);
      return;
    }
  }
  vista.innerHTML = error('Página no encontrada.');
}

// ---------- Inicio ----------

async function vistaInicio() {
  const [e, destacadas, proximas] = await Promise.all([
    api('/estadisticas'),
    api('/oportunidades?estado=vigente'),
    api('/oportunidades?tipo=convocatoria&estado=proxima'),
  ]);
  const u = estado.usuario;
  vista.innerHTML = `
    <section class="portada">
      <div class="contenedor">
        <p class="sobretitulo">Instituto Politécnico Nacional · Zacatenco</p>
        <h1>Todo el deporte politécnico, <em>en un solo lugar</em></h1>
        <p>Actividades, becas y convocatorias reunidas de los portales oficiales. Filtra por tu escuela, tu disciplina y las horas que tienes libres.</p>
        <form class="buscador" id="buscador" role="search">
          <input type="search" name="q" placeholder="Busca una disciplina, beca o torneo" aria-label="Buscar oportunidades">
          <button class="boton dorado">Buscar</button>
        </form>
        <div class="fila">
          <a class="boton claro" href="#/explorar">Explorar todo</a>
          ${esAdmin() ? '<a class="enlace-claro" href="#/admin">Ir al panel de administración</a>' : u ? `<a class="enlace-claro" href="#/cuenta">Ir a mi cuenta, ${esc(u.nombre.split(' ')[0])}</a>`
              : '<a class="enlace-claro" href="#/entrar">Crear cuenta con mi correo @alumno.ipn.mx</a>'}
        </div>
      </div>
    </section>

    <div class="contenedor" style="padding-bottom:56px">
      <div class="cifras">
        <div class="cifra"><b>${e.actividades}</b><span>actividades deportivas</span></div>
        <div class="cifra"><b>${e.disciplinas}</b><span>disciplinas</span></div>
        <div class="cifra"><b>${e.convocatorias}</b><span>convocatorias 2026</span></div>
        <div class="cifra"><b>${e.becas}</b><span>becas deportivas</span></div>
        <div class="cifra"><b>${e.sedes}</b><span>sedes e instalaciones</span></div>
        <div class="cifra"><b>${e.unidades}</b><span>unidades académicas</span></div>
      </div>

      ${proximas.length ? `
      <div class="seccion-titulo"><h2>Próximos eventos</h2><a href="#/explorar?tipo=convocatoria">Ver todas las convocatorias</a></div>
      <ul class="agenda">${proximas.slice(0, 5).map((o) => `<li>
        <a href="#/oportunidad/${o.id_oportunidad}">${esc(o.titulo)}</a>
        <span class="etiquetas">${o.disciplinas.map((d) => `<span class="etiqueta neutra">${esc(d.nombre)}</span>`).join('')}</span>
        <span class="tenue pequeno" style="grid-column:1/-1">${esc(o.evento || '')}</span>
      </li>`).join('')}</ul>` : ''}

      <div class="seccion-titulo"><h2>Explora por categoría</h2><span class="tenue pequeno">Clasificación de la Dirección de Actividades Deportivas</span></div>
      <div class="categorias">${e.categorias.map((c) => `
        <a class="categoria" href="#/explorar?categoria=${encodeURIComponent(c.categoria)}">
          <span><h3>${esc(c.categoria)}</h3><span class="tenue pequeno">${c.disciplinas} disciplinas</span></span>
          <b>${c.oportunidades}</b>
        </a>`).join('')}</div>

      <div class="seccion-titulo"><h2>Destacadas</h2><a href="#/explorar">Ver todas</a></div>
      <div class="rejilla">${destacadas.filter((o) => o.destacada).slice(0, 6).map(tarjeta).join('')}</div>

      <div class="seccion-titulo"><h2>Cómo funciona</h2></div>
      <div class="pasos">
        <div class="paso"><h3>Busca y filtra</h3><p class="tenue">Por unidad académica, disciplina, día y franja horaria. Sin cuenta puedes consultar todo como invitado.</p></div>
        <div class="paso"><h3>Revisa el detalle</h3><p class="tenue">Horarios, sede, requisitos, contacto y el enlace a la fuente oficial, con la fecha en que se verificó.</p></div>
        <div class="paso"><h3>Guarda y recibe avisos</h3><p class="tenue">Con tu correo institucional guardas oportunidades, eliges tus disciplinas y te avisamos si algo cambia.</p></div>
        <div class="paso"><h3>Ayuda a mantenerla al día</h3><p class="tenue">Si un dato no coincide, repórtalo. Un administrador lo revisa contra la fuente oficial.</p></div>
      </div>
      <p class="tenue pequeno" style="margin-top:28px">Información verificada por última vez el ${fecha(e.ultima_verificacion)}. ${e.usuarios} cuenta${e.usuarios === 1 ? '' : 's'} registrada${e.usuarios === 1 ? '' : 's'}.</p>
    </div>`;

  document.getElementById('buscador').addEventListener('submit', (ev) => {
    ev.preventDefault();
    location.hash = `#/explorar?q=${encodeURIComponent(ev.target.q.value.trim())}`;
  });
}

// ---------- Catálogo ----------

const FILTROS_VACIOS = { q: '', tipo: '', unidad: '', disciplina: '', categoria: '', dia: '', desde: '', hasta: '', estado: '' };
const filtros = { ...FILTROS_VACIOS };

async function vistaCatalogo(_, consulta) {
  // Los filtros llegan en la dirección (#/explorar?tipo=beca) para poder compartirla.
  if (consulta && [...consulta.keys()].length) {
    Object.assign(filtros, FILTROS_VACIOS);
    for (const [k, v] of consulta) if (k in filtros) filtros[k] = v;
  }
  const c = estado.catalogos;
  vista.innerHTML = pagina(`
    <p class="sobretitulo">Catálogo</p>
    <h1>Explorar oportunidades</h1>
    <p class="tenue">Información tomada de los portales oficiales del IPN. Cada ficha indica su fuente y la fecha de verificación.</p>
    <form class="filtros" id="filtros">
      <div class="fichas" role="group" aria-label="Tipo de oportunidad">
        ${[['', 'Todas'], ['actividad', 'Actividades'], ['beca', 'Becas'], ['convocatoria', 'Convocatorias']]
          .map(([v, t]) => `<button type="button" class="ficha" data-tipo="${v}" aria-pressed="${filtros.tipo === v}">${t}</button>`).join('')}
      </div>
      <div class="campos">
        <div><label for="f-q">Buscar</label><input id="f-q" name="q" type="search" placeholder="Ej. voleibol" value="${esc(filtros.q)}"></div>
        <div><label for="f-unidad">Unidad académica</label>
          <select id="f-unidad" name="unidad"><option value="">Todas</option>${opciones(c.unidades, 'id_unidad', 'siglas', filtros.unidad)}</select></div>
        <div><label for="f-categoria">Categoría</label>
          <select id="f-categoria" name="categoria"><option value="">Todas</option>
            ${categorias().map((x) => `<option ${filtros.categoria === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
        <div><label for="f-disciplina">Disciplina</label>
          <select id="f-disciplina" name="disciplina"><option value="">Todas</option>${opciones(c.disciplinas, 'id_disciplina', 'nombre', filtros.disciplina)}</select></div>
        <div><label for="f-dia">Día</label>
          <select id="f-dia" name="dia"><option value="">Cualquiera</option>
            ${DIAS.slice(1).map((d, i) => `<option value="${i + 1}" ${String(filtros.dia) === String(i + 1) ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
        <div><label for="f-desde">Estoy libre desde</label><input id="f-desde" name="desde" type="time" value="${esc(filtros.desde)}"></div>
        <div><label for="f-hasta">Hasta</label><input id="f-hasta" name="hasta" type="time" value="${esc(filtros.hasta)}"></div>
        <div><label for="f-estado">Vigencia</label>
          <select id="f-estado" name="estado"><option value="">Todas</option>
            ${Object.entries(ESTADOS).map(([v, [t]]) => `<option value="${v}" ${filtros.estado === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      </div>
      <div class="fila" style="margin-top:16px"><button type="button" class="boton secundario chico" data-accion="limpiar">Limpiar filtros</button>
        <strong id="conteo" aria-live="polite"></strong></div>
    </form>
    <div id="resultados" class="rejilla"></div>`);

  const form = document.getElementById('filtros');
  let espera;
  form.addEventListener('input', () => {
    Object.assign(filtros, Object.fromEntries(new FormData(form)));
    clearTimeout(espera);
    espera = setTimeout(buscar, 250);
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('click', (e) => {
    const ficha = e.target.closest('[data-tipo]');
    if (ficha) {
      filtros.tipo = ficha.dataset.tipo;
      form.querySelectorAll('[data-tipo]').forEach((b) => b.setAttribute('aria-pressed', b === ficha));
      buscar();
    } else if (e.target.closest('[data-accion=limpiar]')) {
      Object.assign(filtros, FILTROS_VACIOS);
      if (location.hash === '#/explorar') vistaCatalogo();
      else location.hash = '#/explorar';
    }
  });
  await buscar();
}

async function buscar() {
  const caja = document.getElementById('resultados');
  if (!caja) return;
  const params = new URLSearchParams(Object.entries(filtros).filter(([, v]) => v));
  const lista = await api(`/oportunidades?${params}`);
  if (!document.body.contains(caja)) return;
  document.getElementById('conteo').textContent = `${lista.length} resultado${lista.length === 1 ? '' : 's'}`;
  caja.innerHTML = lista.length
    ? lista.map(tarjeta).join('')
    : '<div class="vacio" style="grid-column:1/-1">No hay oportunidades con esos filtros. Prueba quitando alguno.</div>';
}

// ---------- Detalle ----------

function detalleTipo(o) {
  const d = o.detalle;
  const dato = (t, v) => (v === null || v === undefined || v === '' ? '' : `<div><dt>${t}</dt><dd>${v}</dd></div>`);
  const dinero = (n) => (n === null ? null : n === 0 ? 'Gratuito' : `$${n.toLocaleString('es-MX')}`);
  if (o.tipo === 'actividad') {
    return dato('Nivel', esc(d.nivel_deportivo)) + dato('Cupo', d.cupo === null ? null : `${d.cupo} lugares`) + dato('Costo', dinero(d.costo));
  }
  if (o.tipo === 'beca') {
    return dato('Monto', d.monto === null ? null : `Desde ${dinero(d.monto)}`) + dato('Periodo', esc(d.periodo)) +
      (d.beneficios ? `<div style="grid-column:1/-1"><dt>Beneficios</dt><dd style="font-weight:400">${esc(d.beneficios)}</dd></div>` : '');
  }
  const ins = urlSegura(d.url_inscripcion);
  return (d.evento ? `<div style="grid-column:1/-1"><dt>Evento</dt><dd>${esc(d.evento)}</dd></div>` : '') +
    dato('Apertura de registro', d.fecha_apertura && fecha(d.fecha_apertura)) +
    dato('Cierre de registro', d.fecha_cierre && fecha(d.fecha_cierre)) +
    (ins ? dato('Inscripción', `<a href="${ins}" target="_blank" rel="noopener">Ir al registro</a>`) : '');
}

async function vistaDetalle(id) {
  const o = await api(`/oportunidades/${id}`);
  const oficial = urlSegura(o.url_oficial);
  const contacto = (c) => {
    if (c.tipo_contacto === 'correo') return `<a href="mailto:${esc(c.valor)}">${esc(c.valor)}</a>`;
    const u = urlSegura(c.valor);
    return u ? `<a href="${u}" target="_blank" rel="noopener">Sitio oficial</a>` : esc(c.valor);
  };
  vista.innerHTML = `
    <div class="detalle-cabeza"><div class="contenedor">
      <p class="pequeno">${esAdmin() ? '<a href="#/admin/oportunidades">← Volver a administración</a>' : '<a href="#/explorar">← Volver a explorar</a>'}</p>
      ${etiquetasDe(o)}
      <h1 style="margin-top:10px">${esc(o.titulo)}</h1>
      <p class="tenue">${esc(o.organizador)}</p>
      <div class="fila" style="margin-top:14px">
        ${oficial ? `<a class="boton" href="${oficial}" target="_blank" rel="noopener">Ver fuente oficial</a>` : ''}
        ${esAdmin() ? '' : `<button class="boton secundario" data-accion="guardar" data-id="${o.id_oportunidad}" data-guardada="${o.guardada}">${o.guardada ? 'Quitar de guardadas' : 'Guardar'}</button>`}
        ${esAdmin() ? `<a class="boton secundario" href="#/admin/editar/${o.id_oportunidad}">Editar</a>` : ''}
      </div>
    </div></div>
    <div class="contenedor pagina dos-columnas">
      <div class="panel">
        <p>${esc(o.descripcion)}</p>
        <dl class="datos">${detalleTipo(o)}</dl>

        ${o.tipo === 'actividad' ? `<h2>Horarios</h2>${o.horarios.length ? `<div class="tabla-caja"><table>
          <thead><tr><th>Día</th><th>Horario</th><th>Sede</th></tr></thead>
          <tbody>${o.horarios.map((h) => `<tr><td>${DIAS[h.dia_semana]}</td><td>${h.hora_inicio}–${h.hora_fin}</td><td>${esc(h.sede)}</td></tr>`).join('')}</tbody>
        </table></div>` : '<p class="banda">La fuente oficial no publica un horario para esta actividad. Solicítalo con el contacto.</p>'}` : ''}

        ${o.requisitos.length ? `<h2>Requisitos</h2><ul class="lista">
          ${o.requisitos.map((r) => `<li>${esc(r.descripcion)}${r.obligatorio ? '' : ' <span class="tenue">(opcional)</span>'}</li>`).join('')}</ul>` : ''}

        <h2>¿Algo no coincide?</h2>
        ${estado.usuario ? `
          <form id="reporte">
            <div class="campos">
              <div><label for="r-motivo">Motivo</label><select id="r-motivo" name="motivo" required>
                ${Object.entries(MOTIVOS).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div>
              <div class="campo-ancho"><label for="r-desc">Cuéntanos qué viste (opcional)</label><textarea id="r-desc" name="descripcion" maxlength="1000"></textarea></div>
            </div>
            <button class="boton secundario" style="margin-top:12px">Enviar reporte</button>
          </form>` : '<p class="tenue">Estás como invitado. <a href="#/entrar">Inicia sesión</a> con tu correo institucional para guardar esta oportunidad o reportar información incorrecta.</p>'}
      </div>

      <aside class="lateral">
        <div class="panel">
          <h2>Verificación</h2>
          ${o.ultima_verificacion
            ? `<p><span class="etiqueta ok">Verificada</span> el ${fecha(o.ultima_verificacion)} contra la fuente oficial.</p>`
            : '<p><span class="etiqueta neutra">Sin verificar</span></p>'}
          <p class="tenue pequeno">Última actualización: ${fecha(o.fecha_actualizacion)}</p>
        </div>
        <div class="panel">
          <h2>Aplica en</h2>
          <div class="etiquetas">${o.unidades.map((u) => `<span class="etiqueta neutra">${esc(u.siglas)}</span>`).join('')}</div>
        </div>
        ${o.contactos.length ? `<div class="panel"><h2>Contacto</h2><ul class="lista">${o.contactos.map((c) => `<li>${contacto(c)}</li>`).join('')}</ul></div>` : ''}
        ${o.fuentes.length ? `<div class="panel"><h2>Fuentes</h2><ul class="lista">${o.fuentes.map((f) => {
          const u = urlSegura(f.url);
          return `<li>${u ? `<a href="${u}" target="_blank" rel="noopener">${esc(f.nombre)}</a>` : esc(f.nombre)}
            <br><span class="tenue pequeno">Consultada el ${fecha(f.fecha_consulta)}</span></li>`;
        }).join('')}</ul></div>` : ''}
      </aside>
    </div>`;

  const form = document.getElementById('reporte');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api(`/oportunidades/${id}/reportes`, { metodo: 'POST', cuerpo: Object.fromEntries(new FormData(form)) });
        form.reset();
        aviso('Reporte enviado. ¡Gracias!');
      } catch (err) {
        aviso(err.message);
      }
    });
  }
}

// ---------- Sedes ----------

// Carga Leaflet (incluido en /vendor) solo cuando se necesita. Las imágenes del
// mapa vienen de OpenStreetMap y requieren internet.
function cargarLeaflet() {
  if (window.L) return Promise.resolve();
  return new Promise((resolver, rechazar) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = '/vendor/leaflet/leaflet.css';
    document.head.append(css);
    const js = document.createElement('script');
    js.src = '/vendor/leaflet/leaflet.js';
    js.onload = resolver;
    js.onerror = () => rechazar(new Error('sin mapa'));
    document.head.append(js);
  });
}

async function vistaSedes() {
  const sedes = await api('/sedes');
  const maps = (s) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.nombre} IPN Zacatenco`)}`;
  vista.innerHTML = pagina(`
    <p class="sobretitulo">Instalaciones</p>
    <h1>Sedes deportivas en Zacatenco</h1>
    <p class="tenue">Dónde se entrena cada disciplina. Las instalaciones sin marcador aún no tienen coordenadas capturadas; usa «Cómo llegar» para ubicarlas.</p>
    <div id="mapa" role="img" aria-label="Mapa de sedes deportivas"></div>
    <p class="tenue pequeno" style="margin-top:6px">La ubicación de ESCOM proviene de su página oficial; las demás son aproximadas.</p>
    <div class="seccion-titulo"><h2>${sedes.length} sedes</h2></div>
    <div class="rejilla">${sedes.map((s) => `
      <div class="tarjeta sede">
        <div class="etiquetas"><span class="etiqueta">${esc(s.unidad)}</span>
          ${s.oportunidades ? `<span class="etiqueta neutra">${s.oportunidades} actividad${s.oportunidades === 1 ? '' : 'es'}</span>` : ''}</div>
        <h3>${esc(s.nombre)}</h3>
        <span class="tenue pequeno">${esc(s.direccion)}</span>
        ${s.horario_acceso ? `<span class="pequeno">Acceso: ${esc(s.horario_acceso)}</span>` : ''}
        <div class="etiquetas">${s.disciplinas.map((d) => `<span class="etiqueta neutra">${esc(d)}</span>`).join('')}</div>
        <a class="pequeno pie-tarjeta" href="${esc(maps(s))}" target="_blank" rel="noopener">Cómo llegar (Google Maps)</a>
      </div>`).join('')}</div>`);

  const conCoordenadas = sedes.filter((s) => s.latitud !== null);
  const caja = document.getElementById('mapa');
  try {
    await cargarLeaflet();
    if (!document.body.contains(caja)) return;
    const mapa = L.map(caja, { scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(mapa);
    const puntos = conCoordenadas.map((s) => {
      L.marker([s.latitud, s.longitud]).addTo(mapa)
        .bindPopup(`<strong>${esc(s.nombre)}</strong><br>${s.disciplinas.map(esc).join(', ') || 'Sin actividades con horario'}`);
      return [s.latitud, s.longitud];
    });
    if (puntos.length) mapa.fitBounds(puntos, { padding: [50, 50], maxZoom: 16 });
    else mapa.setView([19.5035, -99.14], 15);
  } catch {
    caja.outerHTML = '<p class="banda">No se pudo cargar el mapa (requiere conexión a internet). La lista de sedes sigue disponible.</p>';
  }
}

// ---------- Acciones globales ----------

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-accion]');
  if (!b) return;
  const { accion, id } = b.dataset;
  try {
    if (accion === 'salir') {
      await api('/auth/logout', { metodo: 'POST' });
      await cargarSesion();
      if (location.hash === '#/' || location.hash === '') enrutar();
      else location.hash = '#/';
    } else if (accion === 'guardar') {
      if (!estado.usuario) return void (location.hash = '#/entrar');
      const guardada = b.dataset.guardada === 'true';
      await api(`/guardadas/${id}`, { metodo: guardada ? 'DELETE' : 'PUT' });
      b.dataset.guardada = String(!guardada);
      b.textContent = guardada ? 'Guardar' : 'Quitar de guardadas';
      aviso(guardada ? 'Se quitó de tus guardadas.' : 'Guardada en tu cuenta.');
    } else {
      await accionAdmin(accion, b);
    }
  } catch (err) {
    aviso(err.message);
  }
});

// ---------- Arranque ----------

(async function iniciar() {
  try {
    [estado.catalogos] = await Promise.all([api('/catalogos'), cargarSesion()]);
  } catch (e) {
    vista.innerHTML = pagina(`<div class="vacio">No se pudo conectar con el servidor: ${esc(e.message)}</div>`);
    return;
  }
  window.addEventListener('hashchange', enrutar);
  enrutar();
})();
