// Panel de administración. Usa las utilidades de app.js.
'use strict';

const SECCIONES_ADMIN = {
  resumen: 'Resumen', oportunidades: 'Oportunidades', reportes: 'Reportes',
  usuarios: 'Usuarios y roles', sedes: 'Sedes', historial: 'Historial',
};

async function vistaAdmin(seccion = 'resumen') {
  if (!esAdmin()) return void (location.hash = '#/entrar');
  const cuerpo = await {
    resumen: adminResumen, oportunidades: adminOportunidades, reportes: adminReportes,
    usuarios: adminUsuarios, sedes: adminSedes, historial: adminHistorial,
  }[seccion]();
  vista.innerHTML = pagina(`
    <div class="fila" style="justify-content:space-between">
      <div><p class="sobretitulo">Panel</p><h1>Administración</h1></div>
      <a class="boton" href="#/admin/nueva">Nueva oportunidad</a>
    </div>
    <div class="fichas" style="margin-top:14px">${Object.entries(SECCIONES_ADMIN).map(([k, t]) =>
      `<a class="ficha" href="#/admin/${k}" ${k === seccion ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</div>
    ${cuerpo}`);
}

const tabla = (encabezados, filas) => `<div class="panel tabla-caja"><table>
  <thead><tr>${encabezados.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody></table></div>`;

async function adminResumen() {
  const r = await api('/admin/resumen');
  const maximo = Math.max(1, ...r.por_estado.map((x) => x.n));
  return `
    <div class="indicadores">
      <div class="cifra"><b>${r.oportunidades}</b><span>oportunidades publicadas</span></div>
      <div class="cifra"><b>${r.usuarios}</b><span>usuarios activos</span></div>
      <div class="cifra"><b>${r.guardados}</b><span>veces guardadas</span></div>
      <div class="cifra"><b>${r.reportes_pendientes}</b><span>reportes pendientes</span></div>
      <div class="cifra"><b>${r.sin_verificar}</b><span>sin verificar</span></div>
      <div class="cifra"><b>${r.sin_horario}</b><span>actividades sin horario publicado</span></div>
    </div>
    <div class="dos-columnas" style="margin-top:22px">
      <div class="panel"><h2>Oportunidades por tipo y vigencia</h2><div class="barras">
        ${r.por_estado.map((x) => `<div class="barra"><span>${TIPOS[x.tipo]} · ${ESTADOS[x.estado_vigencia][0].toLowerCase()}</span>
          <i style="width:${(x.n / maximo) * 100}%"></i><b>${x.n}</b></div>`).join('')}</div></div>
      <div class="panel"><h2>Más guardadas</h2>
        ${r.mas_guardadas.length ? `<ul class="lista">${r.mas_guardadas.map((o) =>
          `<li><a href="#/oportunidad/${o.id_oportunidad}">${esc(o.titulo)}</a> <span class="tenue">· ${o.n}</span></li>`).join('')}</ul>`
          : '<p class="tenue">Todavía nadie ha guardado oportunidades.</p>'}</div>
    </div>`;
}

async function adminOportunidades() {
  const ops = await api('/admin/oportunidades');
  return tabla(['Título', 'Tipo', 'Vigencia', 'Última verificación', 'Reportes', ''], ops.map((o) => `<tr>
    <td><a href="#/oportunidad/${o.id_oportunidad}">${esc(o.titulo)}</a></td>
    <td>${TIPOS[o.tipo]}</td><td>${ESTADOS[o.estado_vigencia][0]}</td>
    <td>${fecha(o.ultima_verificacion)}</td>
    <td>${o.reportes_pendientes ? `<span class="etiqueta error">${o.reportes_pendientes} pendiente${o.reportes_pendientes > 1 ? 's' : ''}</span>` : '—'}</td>
    <td><div class="fila">
      <a class="boton secundario chico" href="#/admin/editar/${o.id_oportunidad}">Editar</a>
      <button class="boton secundario chico" data-accion="verificar" data-id="${o.id_oportunidad}">Verificar</button>
      <button class="boton secundario chico" data-accion="eliminar" data-id="${o.id_oportunidad}" data-titulo="${esc(o.titulo)}">Eliminar</button>
    </div></td></tr>`));
}

async function adminReportes() {
  const reportes = await api('/admin/reportes');
  if (!reportes.length) return '<p class="vacio">No hay reportes de estudiantes.</p>';
  return tabla(['Oportunidad', 'Motivo', 'Detalle', 'Fecha', 'Estado', ''], reportes.map((r) => `<tr>
    <td><a href="#/oportunidad/${r.id_oportunidad}">${esc(r.titulo)}</a><br><span class="tenue pequeno">${esc(r.usuario)}</span></td>
    <td>${MOTIVOS[r.motivo]}</td><td>${esc(r.descripcion) || '—'}</td><td>${fecha(r.fecha)}</td>
    <td><span class="etiqueta ${r.estado === 'pendiente' ? 'error' : 'neutra'}">${r.estado}</span></td>
    <td>${r.estado === 'pendiente' ? `<div class="fila">
      <button class="boton secundario chico" data-accion="reporte" data-id="${r.id_reporte}" data-estado="atendido">Atendido</button>
      <button class="boton secundario chico" data-accion="reporte" data-id="${r.id_reporte}" data-estado="descartado">Descartar</button></div>` : ''}</td></tr>`));
}

async function adminUsuarios() {
  const usuarios = await api('/admin/usuarios');
  return `<p class="tenue">Un administrador puede capturar y verificar oportunidades, atender reportes y gestionar usuarios. Los estudiantes solo consultan, guardan y reportan.</p>` +
    tabla(['Nombre', 'Correo', 'Unidad', 'Registro', 'Roles', ''], usuarios.map((u) => {
      const admin = u.roles.includes('administrador');
      const propio = u.id_usuario === estado.usuario.id;
      return `<tr>
        <td>${esc(u.nombre)}${u.activo ? '' : ' <span class="etiqueta neutra">Inactiva</span>'}</td>
        <td>${esc(u.correo)}</td><td>${esc(u.unidad) || '—'}</td><td>${fecha(u.fecha_registro)}</td>
        <td><div class="etiquetas">${u.roles.map((r) => `<span class="etiqueta ${r === 'administrador' ? 'dorada' : 'neutra'}">${esc(r)}</span>`).join('')}</div></td>
        <td>${propio ? '<span class="tenue pequeno">Tu cuenta</span>' : `<div class="fila">
          <button class="boton secundario chico" data-accion="rol" data-id="${u.id_usuario}" data-valor="${!admin}">${admin ? 'Quitar administrador' : 'Hacer administrador'}</button>
          <button class="boton secundario chico" data-accion="activo" data-id="${u.id_usuario}" data-valor="${!u.activo}">${u.activo ? 'Desactivar' : 'Reactivar'}</button>
          <button class="boton secundario chico" data-accion="borrar-usuario" data-id="${u.id_usuario}" data-correo="${esc(u.correo)}">Eliminar</button></div>`}</td></tr>`;
    }));
}

async function adminSedes() {
  const sedes = await api('/sedes');
  return `<p class="tenue">Captura las coordenadas (por ejemplo, copiándolas de Google Maps) para que la sede aparezca en el mapa.</p>
    <div class="rejilla">${sedes.map((s) => `
      <form class="panel" data-sede="${s.id_sede}">
        <p><label>Nombre<input name="nombre" value="${esc(s.nombre)}" maxlength="200" required></label></p>
        <p><label>Dirección<input name="direccion" value="${esc(s.direccion)}" maxlength="300"></label></p>
        <div class="campos" style="grid-template-columns:1fr 1fr">
          <label>Latitud<input name="latitud" type="number" step="any" value="${s.latitud ?? ''}"></label>
          <label>Longitud<input name="longitud" type="number" step="any" value="${s.longitud ?? ''}"></label>
        </div>
        <p style="margin-top:12px"><label>Horario de acceso<input name="horario_acceso" value="${esc(s.horario_acceso)}" maxlength="120"></label></p>
        <button class="boton secundario chico">Guardar sede</button>
      </form>`).join('')}</div>`;
}

async function adminHistorial() {
  const historial = await api('/admin/historial');
  return tabla(['Fecha', 'Usuario', 'Acción', 'Registro', 'Detalle'], historial.map((h) => `<tr>
    <td>${fecha(h.fecha)}</td><td>${esc(h.usuario)}</td><td>${esc(h.accion)}</td>
    <td>${esc(h.tabla_afectada)} #${h.id_registro}</td><td>${esc(h.detalle)}</td></tr>`));
}

// Guardado de sedes (formularios generados en adminSedes).
document.addEventListener('submit', async (e) => {
  const form = e.target.closest('[data-sede]');
  if (!form) return;
  e.preventDefault();
  try {
    await api(`/admin/sedes/${form.dataset.sede}`, { metodo: 'PUT', cuerpo: Object.fromEntries(new FormData(form)) });
    aviso('Sede actualizada.');
  } catch (err) {
    aviso(err.message);
  }
});

// Botones del panel; lo invoca el manejador global de app.js.
async function accionAdmin(accion, b) {
  const { id } = b.dataset;
  if (accion === 'verificar') {
    await api(`/admin/oportunidades/${id}/verificaciones`, { metodo: 'POST', cuerpo: { resultado: 'vigente' } });
    aviso('Verificación registrada.');
    vistaAdmin('oportunidades');
  } else if (accion === 'eliminar') {
    if (!confirm(`¿Eliminar «${b.dataset.titulo}»? Dejará de mostrarse a los estudiantes.`)) return;
    await api(`/admin/oportunidades/${id}`, { metodo: 'DELETE' });
    aviso('Oportunidad eliminada.');
    vistaAdmin('oportunidades');
  } else if (accion === 'reporte') {
    await api(`/admin/reportes/${id}`, { metodo: 'PATCH', cuerpo: { estado: b.dataset.estado } });
    vistaAdmin('reportes');
  } else if (accion === 'borrar-usuario') {
    if (!confirm(`¿Eliminar la cuenta ${b.dataset.correo}? Se borran también sus guardadas, disciplinas y reportes.`)) return;
    await api(`/admin/usuarios/${id}`, { metodo: 'DELETE' });
    aviso('Cuenta eliminada.');
    vistaAdmin('usuarios');
  } else if (accion === 'rol' || accion === 'activo') {
    const campo = accion === 'rol' ? 'administrador' : 'activo';
    await api(`/admin/usuarios/${id}`, { metodo: 'PATCH', cuerpo: { [campo]: b.dataset.valor === 'true' } });
    aviso('Usuario actualizado.');
    vistaAdmin('usuarios');
  }
}

// ---------- Alta y edición de oportunidades ----------

async function vistaFormulario(id) {
  if (!esAdmin()) return void (location.hash = '#/entrar');
  const c = estado.catalogos;
  const o = id ? await api(`/oportunidades/${id}`) : {
    titulo: '', descripcion: '', tipo: 'actividad', estado_vigencia: 'vigente', url_oficial: '', destacada: false,
    id_organizador: '', unidades: [], disciplinas: [], horarios: [], requisitos: [], fuentes: [], detalle: {},
  };
  const d = o.detalle;
  const v = (x) => esc(x ?? '');
  const marcada = (lista, clave, valor) => (lista.some((x) => x[clave] === valor) ? 'checked' : '');

  const renglonHorario = (h = {}) => `<div class="renglon" data-renglon="horario">
    <select aria-label="Sede" data-c="id_sede">${c.sedes.map((s) => `<option value="${s.id_sede}" ${s.id_sede === h.id_sede ? 'selected' : ''}>${esc(s.nombre)}</option>`).join('')}</select>
    <select aria-label="Día" data-c="dia_semana">${DIAS.slice(1).map((n, i) => `<option value="${i + 1}" ${h.dia_semana === i + 1 ? 'selected' : ''}>${n}</option>`).join('')}</select>
    <input aria-label="Hora de inicio" type="time" data-c="hora_inicio" value="${v(h.hora_inicio)}" required>
    <input aria-label="Hora de fin" type="time" data-c="hora_fin" value="${v(h.hora_fin)}" required>
    <button type="button" class="boton secundario chico" data-quitar>Quitar</button></div>`;
  const renglonRequisito = (r = {}) => `<div class="renglon dos" data-renglon="requisito">
    <input aria-label="Requisito" data-c="descripcion" value="${v(r.descripcion)}" maxlength="400" required>
    <label style="margin:0;font-weight:400"><input type="checkbox" data-c="obligatorio" ${r.obligatorio === false ? '' : 'checked'}> Obligatorio</label>
    <button type="button" class="boton secundario chico" data-quitar>Quitar</button></div>`;
  const renglonFuente = (f = {}) => `<div class="renglon tres" data-renglon="fuente">
    <input aria-label="Nombre de la fuente" data-c="nombre" placeholder="Nombre" value="${v(f.nombre)}" maxlength="200" required>
    <input aria-label="Enlace de la fuente" data-c="url" type="url" placeholder="https://…" value="${v(f.url)}">
    <button type="button" class="boton secundario chico" data-quitar>Quitar</button></div>`;
  const plantillas = { horario: renglonHorario, requisito: renglonRequisito, fuente: renglonFuente };
  const porCategoria = categorias().map((cat) => [cat, c.disciplinas.filter((x) => x.categoria === cat)]);

  vista.innerHTML = pagina(`
    <p class="pequeno"><a href="#/admin/oportunidades">← Volver a administración</a></p>
    <h1>${id ? 'Editar oportunidad' : 'Nueva oportunidad'}</h1>
    <form class="panel" id="form-op">
      <div id="form-error"></div>
      <div class="campos">
        <div class="campo-ancho"><label for="o-titulo">Título</label><input id="o-titulo" name="titulo" value="${v(o.titulo)}" maxlength="200" required></div>
        <div class="campo-ancho"><label for="o-desc">Descripción</label><textarea id="o-desc" name="descripcion" required>${v(o.descripcion)}</textarea></div>
        <div><label for="o-tipo">Tipo</label><select id="o-tipo" name="tipo">
          ${Object.entries(TIPOS).map(([k, t]) => `<option value="${k}" ${o.tipo === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div><label for="o-estado">Vigencia</label><select id="o-estado" name="estado_vigencia">
          ${Object.entries(ESTADOS).map(([k, [t]]) => `<option value="${k}" ${o.estado_vigencia === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div><label for="o-org">Organizador</label><select id="o-org" name="id_organizador" required>
          <option value="">Elige…</option>${opciones(c.organizadores, 'id_organizador', 'nombre', o.id_organizador)}</select></div>
        <div class="campo-ancho"><label for="o-url">Enlace oficial</label><input id="o-url" name="url_oficial" type="url" placeholder="https://…" value="${v(o.url_oficial)}"></div>
        <div class="campo-ancho"><label style="font-weight:400"><input type="checkbox" name="destacada" ${o.destacada ? 'checked' : ''}> Mostrar como destacada</label></div>
      </div>

      <h2>Datos según el tipo</h2>
      <div class="campos" data-tipo-campos="actividad">
        <div><label for="d-nivel">Nivel deportivo</label><input id="d-nivel" data-d="nivel_deportivo" value="${v(d.nivel_deportivo)}" maxlength="60"></div>
        <div><label for="d-cupo">Cupo</label><input id="d-cupo" data-d="cupo" type="number" min="0" value="${v(d.cupo)}"></div>
        <div><label for="d-costo">Costo (0 = gratuito)</label><input id="d-costo" data-d="costo" type="number" min="0" step="0.01" value="${v(d.costo)}"></div>
      </div>
      <div class="campos" data-tipo-campos="beca">
        <div><label for="d-monto">Monto</label><input id="d-monto" data-d="monto" type="number" min="0" step="0.01" value="${v(d.monto)}"></div>
        <div><label for="d-periodo">Periodo</label><input id="d-periodo" data-d="periodo" value="${v(d.periodo)}" maxlength="80"></div>
        <div class="campo-ancho"><label for="d-benef">Beneficios</label><textarea id="d-benef" data-d="beneficios">${v(d.beneficios)}</textarea></div>
      </div>
      <div class="campos" data-tipo-campos="convocatoria">
        <div class="campo-ancho"><label for="d-evento">Evento (nombre, fecha y sede)</label><input id="d-evento" data-d="evento" value="${v(d.evento)}" maxlength="500"></div>
        <div><label for="d-ap">Apertura de registro</label><input id="d-ap" data-d="fecha_apertura" type="date" value="${v(d.fecha_apertura)}"></div>
        <div><label for="d-ci">Cierre de registro</label><input id="d-ci" data-d="fecha_cierre" type="date" value="${v(d.fecha_cierre)}"></div>
        <div class="campo-ancho"><label for="d-ins">Enlace de inscripción</label><input id="d-ins" data-d="url_inscripcion" type="url" placeholder="https://…" value="${v(d.url_inscripcion)}"></div>
      </div>

      <h2>Unidades académicas donde aplica</h2>
      <div class="opciones">${c.unidades.map((u) => `<label><input type="checkbox" name="unidades" value="${u.id_unidad}" ${marcada(o.unidades, 'id_unidad', u.id_unidad)}> ${esc(u.siglas)}</label>`).join('')}</div>
      <p style="margin-top:8px"><button type="button" class="boton secundario chico" data-todas>Marcar todas</button></p>

      <h2>Disciplinas</h2>
      ${porCategoria.map(([cat, lista]) => `<div class="grupo-opciones"><b>${esc(cat)}</b><div class="opciones">
        ${lista.map((x) => `<label><input type="checkbox" name="disciplinas" value="${x.id_disciplina}" ${marcada(o.disciplinas, 'id_disciplina', x.id_disciplina)}> ${esc(x.nombre)}</label>`).join('')}</div></div>`).join('')}

      ${['horario', 'requisito', 'fuente'].map((t) => `
        <h2>${{ horario: 'Horarios', requisito: 'Requisitos', fuente: 'Fuentes' }[t]}</h2>
        <div data-lista="${t}">${o[`${t}s`].map(plantillas[t]).join('')}</div>
        <button type="button" class="boton secundario chico" data-agregar="${t}">Agregar ${t}</button>`).join('')}

      <div class="fila" style="margin-top:28px"><button class="boton" id="guardar-op">Guardar</button><a class="boton secundario" href="#/admin/oportunidades">Cancelar</a></div>
    </form>`);

  const form = document.getElementById('form-op');
  const mostrarTipo = () => form.querySelectorAll('[data-tipo-campos]').forEach((el) => (el.hidden = el.dataset.tipoCampos !== form.tipo.value));
  form.tipo.addEventListener('change', mostrarTipo);
  mostrarTipo();

  form.addEventListener('click', (e) => {
    const agregar = e.target.closest('[data-agregar]');
    if (agregar) form.querySelector(`[data-lista=${agregar.dataset.agregar}]`).insertAdjacentHTML('beforeend', plantillas[agregar.dataset.agregar]());
    else if (e.target.closest('[data-quitar]')) e.target.closest('[data-renglon]').remove();
    else if (e.target.closest('[data-todas]')) form.querySelectorAll('[name=unidades]').forEach((x) => (x.checked = true));
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const renglones = (t) => [...form.querySelectorAll(`[data-renglon=${t}]`)].map((r) =>
      Object.fromEntries([...r.querySelectorAll('[data-c]')].map((el) => [
        el.dataset.c,
        el.type === 'checkbox' ? el.checked : ['id_sede', 'dia_semana'].includes(el.dataset.c) ? Number(el.value) : el.value,
      ])));
    const marcados = (n) => [...form.querySelectorAll(`[name=${n}]:checked`)].map((el) => Number(el.value));
    const cuerpo = {
      titulo: form.titulo.value, descripcion: form.descripcion.value, tipo: form.tipo.value,
      estado_vigencia: form.estado_vigencia.value, id_organizador: form.id_organizador.value,
      url_oficial: form.url_oficial.value, destacada: form.destacada.checked,
      unidades: marcados('unidades'), disciplinas: marcados('disciplinas'),
      horarios: renglones('horario'), requisitos: renglones('requisito'), fuentes: renglones('fuente'),
      detalle: Object.fromEntries([...form.querySelectorAll(`[data-tipo-campos=${form.tipo.value}] [data-d]`)].map((el) => [el.dataset.d, el.value])),
    };
    try {
      const r = await api(id ? `/admin/oportunidades/${id}` : '/admin/oportunidades', { metodo: id ? 'PUT' : 'POST', cuerpo });
      aviso('Oportunidad guardada.');
      location.hash = `#/oportunidad/${r.id_oportunidad}`;
    } catch (err) {
      mostrarError('form-error', err.message);
      document.getElementById('form-error').scrollIntoView({ block: 'center' });
    }
  });
}
