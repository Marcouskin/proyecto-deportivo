// Vistas de acceso y de la cuenta del estudiante. Usa las utilidades de app.js.
'use strict';

function mostrarError(idCaja, mensaje) {
  document.getElementById(idCaja).innerHTML = `<div class="mensaje-error" role="alert">${esc(mensaje)}</div>`;
}

// ---------- Entrar, registrarse o seguir como invitado ----------

function vistaEntrar() {
  if (estado.usuario) return void (location.hash = '#/cuenta');
  const c = estado.catalogos;
  vista.innerHTML = pagina(`
    <div class="dos-columnas" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
      <form class="panel" id="login">
        <p class="sobretitulo">Ya tengo cuenta</p>
        <h1>Iniciar sesión</h1>
        <div id="login-error"></div>
        <p><label for="l-correo">Correo institucional</label><input id="l-correo" name="correo" type="email" autocomplete="email" placeholder="usuario@alumno.ipn.mx" required></p>
        <p><label for="l-clave">Contraseña</label><input id="l-clave" name="contrasena" type="password" autocomplete="current-password" required></p>
        <button class="boton">Entrar</button>
        <hr style="border:0;border-top:1px solid var(--borde);margin:22px 0">
        <h2 style="margin-top:0;font-size:1.05rem">¿Solo quieres consultar?</h2>
        <p class="tenue">Como invitado puedes ver todas las oportunidades, filtros y sedes. Para guardar, recibir avisos o reportar necesitas una cuenta.</p>
        <a class="boton secundario" href="#/explorar">Continuar como invitado</a>
      </form>

      <form class="panel" id="registro">
        <p class="sobretitulo">Soy estudiante del IPN</p>
        <h1>Crear cuenta</h1>
        <div id="registro-error"></div>
        <p><label for="g-nombre">Nombre completo</label><input id="g-nombre" name="nombre" autocomplete="name" required maxlength="150"></p>
        <p><label for="g-correo">Correo institucional</label>
          <input id="g-correo" name="correo" type="email" autocomplete="email" placeholder="usuario@alumno.ipn.mx" pattern="[A-Za-z0-9._\\-]+@alumno\\.ipn\\.mx" title="Usa tu correo @alumno.ipn.mx" required>
          <span class="tenue pequeno">Solo se aceptan correos @alumno.ipn.mx.</span></p>
        <p><label for="g-unidad">Unidad académica</label>
          <select id="g-unidad" name="id_unidad"><option value="">Prefiero no decir</option>${opciones(c.unidades, 'id_unidad', 'siglas')}</select></p>
        <p><label for="g-clave">Contraseña (mínimo 8 caracteres)</label><input id="g-clave" name="contrasena" type="password" autocomplete="new-password" minlength="8" maxlength="72" required></p>
        <button class="boton">Crear cuenta</button>
      </form>
    </div>`);
  for (const [idForm, ruta] of [['login', '/auth/login'], ['registro', '/auth/registro']]) {
    const form = document.getElementById(idForm);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api(ruta, { metodo: 'POST', cuerpo: Object.fromEntries(new FormData(form)) });
        await cargarSesion();
        location.hash = idForm === 'registro' ? '#/cuenta' : '#/';
      } catch (err) {
        mostrarError(`${idForm}-error`, err.message);
      }
    });
  }
}

// ---------- Cambio de contraseña ----------

function vistaContrasena() {
  if (!estado.usuario) return void (location.hash = '#/entrar');
  const obligatorio = estado.usuario.debe_cambiar_contrasena;
  vista.innerHTML = pagina(`
    <form class="panel estrecho" id="clave">
      <h1>Cambiar contraseña</h1>
      ${obligatorio ? '<p class="banda">Entraste con una contraseña temporal. Define una propia para continuar.</p>' : ''}
      <div id="clave-error"></div>
      <p><label for="c-actual">Contraseña actual</label><input id="c-actual" name="actual" type="password" autocomplete="current-password" required></p>
      <p><label for="c-nueva">Contraseña nueva (mínimo 8 caracteres)</label><input id="c-nueva" name="nueva" type="password" autocomplete="new-password" minlength="8" maxlength="72" required></p>
      <p><label for="c-repite">Repite la contraseña nueva</label><input id="c-repite" type="password" autocomplete="new-password" required></p>
      <div class="fila"><button class="boton">Guardar contraseña</button>${obligatorio ? '' : '<a class="boton secundario" href="#/cuenta">Cancelar</a>'}</div>
    </form>`);
  const form = document.getElementById('clave');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.nueva.value !== document.getElementById('c-repite').value) {
      return mostrarError('clave-error', 'Las contraseñas nuevas no coinciden.');
    }
    try {
      await api('/auth/contrasena', { metodo: 'POST', cuerpo: { actual: form.actual.value, nueva: form.nueva.value } });
      await cargarSesion();
      aviso('Contraseña actualizada.');
      location.hash = '#/cuenta';
    } catch (err) {
      mostrarError('clave-error', err.message);
    }
  });
}

// ---------- Mi cuenta ----------

async function vistaCuenta() {
  const u = estado.usuario;
  if (!u) return void (location.hash = '#/entrar');
  const c = estado.catalogos;
  const datos = `
    <div class="seccion-titulo"><h2>Mis datos</h2></div>
    <form class="panel" id="perfil">
      <div id="perfil-error"></div>
      <div class="campos">
        <div><label for="p-nombre">Nombre completo</label><input id="p-nombre" name="nombre" value="${esc(u.nombre)}" maxlength="150" required></div>
        <div><label for="p-unidad">Unidad académica</label>
          <select id="p-unidad" name="id_unidad"><option value="">Sin especificar</option>${opciones(c.unidades, 'id_unidad', 'siglas', u.id_unidad)}</select></div>
      </div>
      <div class="fila" style="margin-top:14px"><button class="boton">Guardar datos</button><a class="boton secundario" href="#/cuenta/contrasena">Cambiar contraseña</a></div>
    </form>`;
  const encabezado = `
    <p class="sobretitulo">${esAdmin() ? 'Administrador' : 'Estudiante'}</p>
    <h1>Hola, ${esc(u.nombre.split(' ')[0])}</h1>
    <p class="tenue">${esc(u.correo)}</p>`;
  const alGuardarDatos = () => document.getElementById('perfil').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/perfil', { metodo: 'PUT', cuerpo: Object.fromEntries(new FormData(e.target)) });
      await cargarSesion();
      aviso('Datos actualizados.');
      vistaCuenta();
    } catch (err) {
      mostrarError('perfil-error', err.message);
    }
  });

  // El administrador gestiona el sistema: su cuenta no guarda oportunidades ni elige disciplinas.
  if (esAdmin()) {
    vista.innerHTML = pagina(`${encabezado}
      <p class="banda info" style="margin-top:16px">Esta cuenta administra la plataforma. <a href="#/admin">Ir al panel de administración</a></p>
      ${datos}`);
    return alGuardarDatos();
  }

  const [guardadas, notificaciones, preferidas, recomendadas] = await Promise.all([
    api('/guardadas'), api('/notificaciones'), api('/preferencias'), api('/recomendadas'),
  ]);
  const porCategoria = categorias().map((cat) => [cat, c.disciplinas.filter((d) => d.categoria === cat)]);
  const mini = (o, extra = '') => `<a class="tarjeta" data-tipo="${o.tipo}" href="#/oportunidad/${o.id_oportunidad}">${etiquetasDe(o)}<h3>${esc(o.titulo)}</h3>${extra}</a>`;

  vista.innerHTML = pagina(`
    ${encabezado}

    <div class="seccion-titulo"><h2>Para ti</h2><span class="tenue pequeno">Según tus disciplinas y tu unidad académica</span></div>
    ${recomendadas.length ? `<div class="rejilla">${recomendadas.map((o) => mini(o)).join('')}</div>`
      : `<p class="tenue">${preferidas.length ? 'No hay oportunidades nuevas de tus disciplinas por ahora.' : 'Elige tus disciplinas más abajo y aquí aparecerán recomendaciones.'}</p>`}

    <div class="seccion-titulo"><h2>Guardadas</h2></div>
    ${guardadas.length ? `<div class="rejilla">${guardadas.map((o) => mini(o, `<span class="tenue pequeno">Guardada el ${fecha(o.fecha_guardado)}</span>`)).join('')}</div>`
      : '<p class="tenue">Aún no guardas ninguna. Usa el botón «Guardar» en cualquier oportunidad.</p>'}

    <div class="seccion-titulo"><h2>Notificaciones</h2></div>
    ${notificaciones.length ? `<div class="panel"><ul class="lista">${notificaciones.map((n) => `
      <li><a href="#/oportunidad/${n.id_oportunidad}">${esc(n.mensaje)}</a> <span class="tenue">· ${fecha(n.fecha_envio)}</span>
        ${n.leida ? '' : '<span class="etiqueta alerta">Nueva</span>'}</li>`).join('')}</ul></div>`
      : '<p class="tenue">Te avisaremos cuando cambie una oportunidad que tengas guardada.</p>'}

    <div class="seccion-titulo"><h2>Mis disciplinas</h2></div>
    <form class="panel" id="preferencias">
      ${porCategoria.map(([cat, lista]) => `<div class="grupo-opciones"><b>${esc(cat)}</b><div class="opciones">
        ${lista.map((d) => `<label><input type="checkbox" name="disciplinas" value="${d.id_disciplina}" ${preferidas.includes(d.id_disciplina) ? 'checked' : ''}> ${esc(d.nombre)}</label>`).join('')}
      </div></div>`).join('')}
      <button class="boton">Guardar disciplinas</button>
    </form>

    ${datos}`);

  document.getElementById('preferencias').addEventListener('submit', async (e) => {
    e.preventDefault();
    const disciplinas = [...e.target.querySelectorAll('[name=disciplinas]:checked')].map((x) => Number(x.value));
    try {
      await api('/preferencias', { metodo: 'PUT', cuerpo: { disciplinas } });
      aviso('Disciplinas guardadas.');
      vistaCuenta();
    } catch (err) {
      aviso(err.message);
    }
  });
  alGuardarDatos();

  if (estado.sinLeer) {
    await api('/notificaciones/leidas', { metodo: 'POST' });
    estado.sinLeer = 0;
    pintarNav();
  }
}
