# proyecto-deportivo

Prototipo de plataforma web para consultar oportunidades deportivas del IPN
(actividades, becas y convocatorias), enfocado inicialmente en las unidades
académicas de Zacatenco.

> Proyecto estudiantil de ESCOM (Desarrollo de Aplicaciones Web). No es un
> sitio oficial del IPN.

## Qué incluye

- **Inicio** con cifras generales, próximos eventos, categorías y destacadas.
- **Catálogo** con filtros por tipo, unidad académica, categoría, disciplina,
  día, franja horaria, vigencia y texto.
- **Detalle** de cada oportunidad: horarios y sedes, requisitos, contacto,
  fuentes con fecha de consulta y fecha de última verificación.
- **Sedes** con mapa (Leaflet + OpenStreetMap) y enlace para llegar.
- **Acceso**: registro solo con correo `@alumno.ipn.mx`, inicio de sesión o
  consulta como invitado (solo lectura).
- **Mi cuenta**: oportunidades guardadas, disciplinas preferidas con
  recomendaciones, notificaciones, datos personales y cambio de contraseña.
- **Administración**: resumen con indicadores, alta/edición/baja y verificación
  de oportunidades, reportes, usuarios y roles, sedes e historial de cambios.

## Información cargada

`db/datos.js` contiene información real tomada de los portales oficiales el
1 de diciembre de 2026: disciplinas, horarios, sedes, enlaces institucionales y
requisitos de la Dirección de Actividades Deportivas; actividades de ESCOM;
Beca Deportiva y Beca Deportiva Jacinto Licea; y convocatorias 2026. Solo se
capturó lo publicado: lo que la fuente no indica (cupos, costos, algunos
horarios) queda vacío. Las coordenadas del estadio y la alberca son
aproximadas; la de ESCOM proviene de su página oficial.

## Tecnología

Node.js + Express, PostgreSQL y una interfaz en HTML/CSS/JavaScript sin
frameworks. El esquema (`db/schema.sql`) implementa las 18 entidades del
diagrama E-R; la especialización de OPORTUNIDAD en ACTIVIDAD, BECA y
CONVOCATORIA usa una tabla por subtipo que comparte la llave primaria.

```
db/schema.sql        Tablas, llaves y restricciones
db/datos.js          Información real de las fuentes oficiales
scripts/db-reset.js  Crea el esquema, carga los datos y el administrador
src/server.js        Servidor Express
src/routes/          API: publico.js, cuenta.js, admin.js
public/              Interfaz (index.html, css/, js/, fuentes y Leaflet)
```

## Instalación en AlmaLinux (también dentro de WSL)

### 1. Node.js, PostgreSQL y Git

En AlmaLinux 9 hay que elegir versiones recientes (en AlmaLinux 10 omite las
dos líneas de `dnf module`):

```bash
sudo dnf module enable -y nodejs:22
```

```bash
sudo dnf module enable -y postgresql:16
```

```bash
sudo dnf install -y nodejs postgresql-server git
```

### 2. Iniciar PostgreSQL

```bash
sudo postgresql-setup --initdb
```

Permite el acceso con contraseña desde la propia máquina (por defecto
AlmaLinux usa `ident`, que rechaza la conexión de la aplicación):

```bash
sudo sed -i 's/\(^host.*\)ident$/\1md5/' /var/lib/pgsql/data/pg_hba.conf
```

```bash
sudo systemctl enable --now postgresql
```

Si `systemctl` responde que systemd no está activo (pasa en algunas
instalaciones de WSL), inicia el servidor así cada vez que abras la terminal:

```bash
sudo -u postgres pg_ctl -D /var/lib/pgsql/data -l /tmp/postgres.log start
```

### 3. Crear el usuario y la base de datos

```bash
sudo -u postgres psql -c "CREATE USER deportes WITH PASSWORD 'deportes'" -c "CREATE DATABASE deportes_ipn OWNER deportes"
```

### 4. Configurar y arrancar el proyecto

Dentro de la carpeta del proyecto:

```bash
npm install
```

```bash
cp .env.example .env
```

Edita `.env` (al menos `JWT_SECRET`) y después crea las tablas con la
información real. **Este comando borra las tablas existentes:**

```bash
npm run db:reset
```

```bash
npm start
```

Abre <http://localhost:3000> en el navegador de Windows. `npm run db:reset`
crea dos cuentas e imprime sus correos y la contraseña temporal: una de
administrador y una de estudiante. Al entrar por primera vez el sistema pide
cambiarla. El registro público solo acepta correos `@alumno.ipn.mx`; el rol de
administrador se otorga desde el panel.

Durante el desarrollo, `npm run dev` reinicia el servidor al guardar cambios.

## API

| Método | Ruta | Acceso |
| --- | --- | --- |
| GET | `/api/catalogos`, `/api/estadisticas`, `/api/sedes` | Público |
| GET | `/api/oportunidades?tipo&unidad&categoria&disciplina&dia&desde&hasta&estado&q` | Público |
| GET | `/api/oportunidades/:id` | Público |
| POST | `/api/auth/registro`, `/api/auth/login`, `/api/auth/logout` | Público |
| GET | `/api/auth/yo` | Público |
| POST | `/api/auth/contrasena` | Sesión |
| PUT | `/api/perfil` | Sesión |
| GET, PUT | `/api/preferencias` | Sesión |
| GET | `/api/recomendadas` | Sesión |
| GET, PUT, DELETE | `/api/guardadas`, `/api/guardadas/:id` | Sesión |
| POST | `/api/oportunidades/:id/reportes` | Sesión |
| GET, POST | `/api/notificaciones`, `/api/notificaciones/leidas` | Sesión |
| GET | `/api/admin/resumen`, `/api/admin/historial` | Administrador |
| GET, POST, PUT, DELETE | `/api/admin/oportunidades[/:id]` | Administrador |
| POST | `/api/admin/oportunidades/:id/verificaciones` | Administrador |
| GET, PATCH | `/api/admin/reportes[/:id]`, `/api/admin/usuarios[/:id]` | Administrador |
| PUT | `/api/admin/sedes/:id` | Administrador |

## Pendiente

- Completar horarios de los clubes de ESCOM y coordenadas de las sedes.
- Antes de publicar en internet: HTTPS, verificación del correo institucional,
  límite de intentos de inicio de sesión y recuperación de contraseña.
