// Información real recopilada de los portales oficiales del IPN.
// Fecha de consulta de todas las fuentes: 1 de diciembre de 2026.
// Solo se capturó lo publicado; lo que la fuente no indica (cupos, costos,
// algunos horarios) queda vacío para que un administrador lo complete.

const CONSULTA = '2026-12-01';
const URL_DAD = 'https://www.ipn.mx/deportes/';
const URL_DISC = (pagina) => `https://www.ipn.mx/deportes/disciplinas/${pagina}.html`;
const URL_ESCOM = 'https://www.escom.ipn.mx/SSEIS/serviciosestudiantiles/servicios/actsDeportivas.php';
const URL_BECAS = 'https://www.ipn.mx/daes/servicios/becas/';
const URL_CONV = 'https://www.ipn.mx/deportes/convocatorias/convocatorias-2026.html';
const PDF_CONV = (archivo) =>
  `https://www.dev.desarrolloweb.ipn.mx/assets/files/deportes/docs/2026/Convotarorias/${archivo}.pdf`;

const DIRECCION_UPALM = 'Unidad Profesional Adolfo López Mateos, Zacatenco, Alcaldía Gustavo A. Madero, C.P. 07738, Ciudad de México';

// [siglas, nombre, nivel]
const unidades = [
  ['ESCOM', 'Escuela Superior de Cómputo', 'Superior'],
  ['ESIME Zacatenco', 'Escuela Superior de Ingeniería Mecánica y Eléctrica, Unidad Zacatenco', 'Superior'],
  ['ESIA Zacatenco', 'Escuela Superior de Ingeniería y Arquitectura, Unidad Zacatenco', 'Superior'],
  ['ESFM', 'Escuela Superior de Física y Matemáticas', 'Superior'],
  ['ESIQIE', 'Escuela Superior de Ingeniería Química e Industrias Extractivas', 'Superior'],
  ['ESIT', 'Escuela Superior de Ingeniería Textil', 'Superior'],
  ['UPIITA', 'Unidad Profesional Interdisciplinaria en Ingeniería y Tecnologías Avanzadas', 'Superior'],
  ['DAD', 'Dirección de Actividades Deportivas (instalaciones centrales)', 'Área central'],
];
const TODAS = unidades.filter((u) => u[2] === 'Superior').map((u) => u[0]);

// clave: [unidad, nombre, dirección, latitud, longitud, horario de acceso]
// Coordenadas: la de ESCOM proviene del mapa de su página oficial; las del
// estadio y la alberca son aproximadas. El resto no tiene coordenadas.
const sedes = {
  ESCOM: ['ESCOM', 'Escuela Superior de Cómputo (ESCOM)', 'Av. Juan de Dios Bátiz s/n esq. Av. Miguel Othón de Mendizábal, Col. Lindavista, Alcaldía Gustavo A. Madero, C.P. 07738, Ciudad de México', 19.505616, -99.146868, null],
  GEN: ['DAD', 'Instalaciones deportivas de Zacatenco (DAD)', DIRECCION_UPALM, null, null, null],
  ESTADIO: ['DAD', 'Estadio Wilfrido Massieu', DIRECCION_UPALM, 19.4994, -99.1368, null],
  ALBERCA: ['DAD', 'Alberca Olímpica de Zacatenco', DIRECCION_UPALM, 19.4985, -99.1352, null],
  GIMNASIO: ['DAD', 'Gimnasio Central de Zacatenco', DIRECCION_UPALM, null, null, null],
  GIM_DAD: ['DAD', 'Gimnasio del estacionamiento de la DAD', DIRECCION_UPALM, null, null, 'Lunes a viernes de 9:00 a 19:00 h'],
  CAMPO1: ['DAD', 'Campo 1 de béisbol, Zacatenco', DIRECCION_UPALM, null, null, null],
  CANCHA1: ['DAD', 'Cancha 1 de fútbol rápido y siete, Zacatenco', DIRECCION_UPALM, null, null, null],
  CAMPO6: ['DAD', 'Campo 6 de fútbol, Zacatenco', DIRECCION_UPALM, null, null, null],
  DOJO_KARATE: ['DAD', 'Dojo de Karate Do, Zacatenco', DIRECCION_UPALM, null, null, null],
  DOJO_JUDO: ['DAD', 'Dojo de Judo, Zacatenco', DIRECCION_UPALM, null, null, null],
  FRONTON: ['DAD', 'Frontón Zacatenco', DIRECCION_UPALM, null, null, null],
  TENIS: ['DAD', 'Canchas de tenis, Zacatenco', DIRECCION_UPALM, null, null, null],
  RING: ['DAD', 'Ring de boxeo, Zacatenco', DIRECCION_UPALM, null, null, null],
  CASILLERO: ['DAD', 'Casillero de Burros Blancos, Zacatenco', DIRECCION_UPALM, null, null, null],
  LUCHAS: ['DAD', 'Área de luchas (bajo las gradas de la alberca)', DIRECCION_UPALM, null, null, null],
};

// categoría: [disciplinas]
const disciplinas = {
  'De conjunto': ['Baloncesto', 'Béisbol', 'Softbol', 'Fútbol', 'Fútbol americano', 'Handball', 'Lacrosse', 'Rugby', 'Tocho bandera', 'Voleibol'],
  'De tiempo y marca': ['Atletismo', 'Ciclismo', 'Levantamiento de pesas', 'Natación', 'Patinaje sobre ruedas', 'Pentatlón moderno', 'Remo', 'Triatlón'],
  'De combate': ['Boxeo', 'Judo', 'Karate do', 'Kendo', 'Lima lama', 'Luchas asociadas', 'Taekwondo'],
  'De arte competitivo': ['Ajedrez', 'Excursionismo y montañismo', 'Fisicoconstructivismo', 'Gimnasia', 'Tiro con arco'],
  'De raqueta': ['Frontón', 'Tenis', 'Tenis de mesa'],
  'Cultura física': ['Crossfit', 'Barras'],
};

const SALA = 'Sala de profesores de las oficinas de la alberca en Zacatenco';
const COSTADO = 'A un costado de las oficinas de la alberca en Zacatenco';
const TEL = '55 5729 6000 ext. 54676';
const TEL_CF = '55 5729 6000 ext. 54684';

const REQ_DAD = [
  'Acta de nacimiento',
  'CURP',
  'Credencial que te acredite como alumno del IPN',
  '3 fotografías tamaño infantil (color o blanco y negro)',
  'Hoja de vigencia del IMSS o ISSSTE',
  'Formato universal, aviso de privacidad y lineamientos firmados (se descargan en la página de la disciplina)',
];

const LV = '12345';

// Actividades de la Dirección de Actividades Deportivas en Zacatenco.
// horarios: [días (1 = lunes), inicio, fin, sede]
const actividadesDAD = [
  // ----- De conjunto -----
  { d: 'Baloncesto', pag: 'conjunto', enlace: 'José de Jesús Reveles Aguilar', correo: 'baloncesto@ipn.mx', ubic: SALA,
    grupos: 'Varonil mayor y sub-21: lunes a viernes 18–20 h. Femenil mayor y sub-21: lunes a miércoles 15–17 h. Juvenil varonil: martes, jueves y viernes 16–18 h. Juvenil femenil: martes y jueves 16–18 h. También sábado y domingo 9–12 h. Cuenta con Escuela de Desarrollo Deportivo.',
    horarios: [[LV, '18:00', '20:00', 'GEN'], ['123', '15:00', '17:00', 'GEN'], ['245', '16:00', '18:00', 'GEN'], ['67', '09:00', '12:00', 'GEN']], destacada: true },
  { d: 'Béisbol', pag: 'conjunto', enlace: 'Christian Espinosa', correo: 'beisbol@ipn.mx', ubic: SALA,
    grupos: 'Campo 1: martes y jueves 13–15 h; martes a viernes 9–12 h. Cuenta con Escuela de Desarrollo Deportivo.',
    horarios: [['24', '13:00', '15:00', 'CAMPO1'], ['2345', '09:00', '12:00', 'CAMPO1']] },
  { d: 'Softbol', pag: 'conjunto', enlace: 'Christian Espinosa', correo: 'sofbol@ipn.mx', ubic: SALA,
    grupos: 'Campo 1 de béisbol. Principiantes: miércoles y jueves 15:30–17:30 h. Avanzados: martes y jueves 15:30–17:30 h.',
    horarios: [['34', '15:30', '17:30', 'CAMPO1'], ['24', '15:30', '17:30', 'CAMPO1']] },
  { d: 'Fútbol', titulo: 'Fútbol siete', pag: 'conjunto', enlace: 'José Antonio Hernández Martínez', correo: 'futbol@ipn.mx', ubic: SALA,
    grupos: 'Cancha 1 de fútbol rápido y siete. Femenil: lunes a viernes 12–14 h. Varonil: lunes a viernes 14–16 h.',
    horarios: [[LV, '12:00', '14:00', 'CANCHA1'], [LV, '14:00', '16:00', 'CANCHA1']] },
  { d: 'Fútbol', titulo: 'Fútbol asociación (soccer)', pag: 'conjunto', enlace: 'Andrés Soria Lara', correo: null, ubic: SALA,
    grupos: 'Campo 6. Femenil: lunes a jueves 16–18 h. Varonil: martes, miércoles y jueves 9–11 h.',
    horarios: [['1234', '16:00', '18:00', 'CAMPO6'], ['234', '09:00', '11:00', 'CAMPO6']], destacada: true },
  { d: 'Fútbol', titulo: 'Fútbol rápido', pag: 'conjunto', enlace: 'José Antonio Hernández Martínez', correo: 'futbol@ipn.mx', ubic: SALA,
    grupos: 'Cancha 1 de fútbol rápido. Femenil: lunes a viernes 12–16 h. Varonil: lunes a jueves 14–16 h.',
    horarios: [[LV, '12:00', '16:00', 'CANCHA1'], ['1234', '14:00', '16:00', 'CANCHA1']] },
  { d: 'Fútbol americano', titulo: 'Fútbol americano · Burros Blancos', pag: 'conjunto', enlace: 'H. C. Fernando Rojas', correo: 'burrosblancos@ipn.mx', ubic: 'Casillero de Burros Blancos en Zacatenco', tel: '55 5729 6000 ext. 54732',
    grupos: 'Equipo institucional con sede en Zacatenco. La fuente no publica horarios de entrenamiento: solicítalos al equipo. Los equipos Águilas Blancas y Búhos Guinda y Blanco entrenan en el Casco de Santo Tomás.',
    horarios: [] },
  { d: 'Handball', pag: 'conjunto', enlace: 'Elsa Alejandra Félix Zapata', correo: 'handball@ipn.mx', ubic: SALA,
    grupos: 'Lunes, miércoles y viernes 17–19 h.', horarios: [['135', '17:00', '19:00', 'GEN']] },
  { d: 'Lacrosse', pag: 'conjunto', enlace: 'Alfonso Didier Morales Pérez', correo: 'lacrosse@ipn.mx', ubic: SALA,
    grupos: 'Varonil: lunes a viernes 15:30–17:30 h. Femenil: lunes a viernes 17:30–19:30 h.',
    horarios: [[LV, '15:30', '17:30', 'GEN'], [LV, '17:30', '19:30', 'GEN']] },
  { d: 'Rugby', pag: 'conjunto', enlace: 'Orlando Maya', correo: 'rugby@ipn.mx', ubic: SALA,
    grupos: 'Femenil y varonil, en el casillero de Burros Blancos (rugby): lunes y miércoles 14–17 h; martes y jueves 19–21 h; sábados 10–12 h.',
    horarios: [['13', '14:00', '17:00', 'CASILLERO'], ['24', '19:00', '21:00', 'CASILLERO'], ['6', '10:00', '12:00', 'CASILLERO']] },
  { d: 'Tocho bandera', pag: 'conjunto', enlace: 'Raúl Ríos Martínez', correo: 'tochoflag@ipn.mx', ubic: SALA,
    grupos: 'Lunes a viernes 13–16 h.', horarios: [[LV, '13:00', '16:00', 'GEN']] },
  { d: 'Voleibol', pag: 'conjunto', enlace: null, correo: 'voleibol@ipn.mx', ubic: SALA,
    grupos: 'Canchas de Zacatenco y de Homeopatía: lunes a viernes 11–13 h y 15–18 h.',
    horarios: [[LV, '11:00', '13:00', 'GEN'], [LV, '15:00', '18:00', 'GEN']], destacada: true },

  // ----- De tiempo y marca -----
  { d: 'Atletismo', pag: 'tiempoymarca', enlace: 'Ignacio Rentería Jiménez', correo: 'atletismo@ipn.mx', ubic: 'Oficinas de Atletismo, Estadio Wilfrido Massieu',
    grupos: 'Entrenadores en Zacatenco: Enrique Sánchez Martínez (lunes a viernes 8–15 h), Luz Eugenia Santiesteban Coronel (lunes a viernes 10–17 h), Ignacio Rentería Jiménez (lunes a viernes 11–18 h), Martín Pitayo Martínez (lunes a viernes 13–18 h) y Horacio Ferros López (lunes a jueves 14–18 h, viernes 14–17 h).',
    horarios: [[LV, '08:00', '15:00', 'ESTADIO'], [LV, '10:00', '17:00', 'ESTADIO'], [LV, '11:00', '18:00', 'ESTADIO'], [LV, '13:00', '18:00', 'ESTADIO'], ['1234', '14:00', '18:00', 'ESTADIO'], ['5', '14:00', '17:00', 'ESTADIO']], destacada: true },
  { d: 'Ciclismo', pag: 'tiempoymarca', enlace: null, correo: 'ciclismo@ipn.mx', ubic: SALA,
    grupos: 'Sedes y horarios «por definir» según la fuente oficial.', horarios: [] },
  { d: 'Levantamiento de pesas', pag: 'tiempoymarca', enlace: 'Felipe Reyes Ortega', correo: 'pesas@ipn.mx', ubic: SALA,
    grupos: 'Lunes a viernes 13–17 h.', horarios: [[LV, '13:00', '17:00', 'GEN']] },
  { d: 'Natación', pag: 'tiempoymarca', enlace: 'José Morales González', correo: 'natacion@ipn.mx', ubic: COSTADO,
    grupos: 'Sedes y horarios «por definir» según la fuente oficial. Solicita informes al enlace institucional.', horarios: [] },
  { d: 'Patinaje sobre ruedas', pag: 'tiempoymarca', enlace: 'Araceli Cardoso López', correo: 'patines_ruedas@ipn.mx', ubic: COSTADO,
    grupos: 'Sede Carillón: miércoles y sábados a las 9:30 h (la fuente no indica hora de término).', horarios: [] },
  { d: 'Pentatlón moderno', pag: 'tiempoymarca', enlace: 'Elena Nogueda Adame', correo: 'pentatlon@ipn.mx', ubic: COSTADO,
    grupos: 'Sede Plan Sexenal (fuera de Zacatenco): martes y jueves 19–21 h; miércoles y viernes 16–21 h.', horarios: [] },
  { d: 'Remo', pag: 'tiempoymarca', enlace: null, correo: 'remo@ipn.mx', ubic: SALA,
    grupos: 'Sedes y horarios «por definir» según la fuente oficial.', horarios: [] },
  { d: 'Triatlón', pag: 'tiempoymarca', enlace: 'Hugo Edwin Sánchez Osnaya', correo: 'triatlon@ipn.mx', ubic: SALA,
    grupos: 'Alberca de Zacatenco: lunes, miércoles y viernes 14–18 h; martes y jueves 16–20 h.',
    horarios: [['135', '14:00', '18:00', 'ALBERCA'], ['24', '16:00', '20:00', 'ALBERCA']] },

  // ----- De combate -----
  { d: 'Boxeo', pag: 'de-combate', enlace: 'Juan Manuel Martínez Lorenzo', correo: 'box@ipn.mx', ubic: SALA,
    grupos: 'Ring de boxeo en Zacatenco: lunes a viernes 12–16 h.', horarios: [[LV, '12:00', '16:00', 'RING']] },
  { d: 'Judo', pag: 'de-combate', enlace: 'María de la Luz Rivera Urdapilleta (presidenta de la asociación)', correo: 'judo@ipn.mx', ubic: COSTADO,
    grupos: 'Lunes, miércoles y viernes 10:30–12:30 h (Prof. Sergio Oliva Maheda) y 17:30–20:30 h (Prof. Omar Martínez Cruz). Martes y jueves 16:30–20:30 h (Prof. Guillermo Uribe Reyes). Sábado y domingo 9–12 h.',
    horarios: [['135', '10:30', '12:30', 'GEN'], ['135', '17:30', '20:30', 'GEN'], ['24', '16:30', '20:30', 'GEN'], ['67', '09:00', '12:00', 'GEN']] },
  { d: 'Karate do', pag: 'de-combate', enlace: 'Luis Enrique Aceves Vega', correo: 'karatedo@ipn.mx', ubic: COSTADO,
    grupos: 'Dojo de Karate Do: lunes y viernes 15–17 h; martes 9–11 h; lunes a viernes 18–20 h.',
    horarios: [['15', '15:00', '17:00', 'DOJO_KARATE'], ['2', '09:00', '11:00', 'DOJO_KARATE'], [LV, '18:00', '20:00', 'DOJO_KARATE']] },
  { d: 'Kendo', titulo: 'Kendo e iaido', pag: 'de-combate', enlace: 'Pino Durán Medina', correo: 'kendo@ipn.mx', ubic: COSTADO,
    grupos: 'Dojo de Judo. Kendo: martes, miércoles y jueves 14–16 h. Iaido: lunes 14–16 h y martes 16–17:30 h.',
    horarios: [['234', '14:00', '16:00', 'DOJO_JUDO'], ['1', '14:00', '16:00', 'DOJO_JUDO'], ['2', '16:00', '17:30', 'DOJO_JUDO']] },
  { d: 'Lima lama', pag: 'de-combate', enlace: 'Yessica Esther Rodríguez Rojas', correo: 'limalama@ipn.mx', ubic: SALA,
    grupos: 'Dojo de Karate Do: lunes a jueves 11–13 h; lunes y miércoles 13–15 h y 19–21 h.',
    horarios: [['1234', '11:00', '13:00', 'DOJO_KARATE'], ['13', '13:00', '15:00', 'DOJO_KARATE'], ['13', '19:00', '21:00', 'DOJO_KARATE']] },
  { d: 'Luchas asociadas', pag: 'de-combate', enlace: 'Marco Francisco Franco Ayala', correo: 'luchasasociadas@ipn.mx', ubic: COSTADO,
    grupos: 'Debajo de las gradas de la alberca. Lunes a viernes en cuatro turnos: 11–13 h, 13–15 h, 15–19 h y 18–20 h.',
    horarios: [[LV, '11:00', '13:00', 'LUCHAS'], [LV, '13:00', '15:00', 'LUCHAS'], [LV, '15:00', '19:00', 'LUCHAS'], [LV, '18:00', '20:00', 'LUCHAS']] },
  { d: 'Taekwondo', pag: 'de-combate', enlace: 'José Antonio González Juárez', correo: 'taekwondo@ipn.mx', ubic: SALA,
    grupos: 'Prof. Noel González: lunes, miércoles y viernes 10:30–12 h y 14–20 h. Prof. Sandybell Vargas: martes y jueves 13–17 h. Prof. Sandra Castellanos (ENBA y Zacatenco): lunes 12–15:30 h, miércoles 12–15 h y viernes 12–14 h.',
    horarios: [['135', '10:30', '12:00', 'GEN'], ['135', '14:00', '20:00', 'GEN'], ['24', '13:00', '17:00', 'GEN'], ['1', '12:00', '15:30', 'GEN'], ['3', '12:00', '15:00', 'GEN'], ['5', '12:00', '14:00', 'GEN']] },

  // ----- De arte competitivo -----
  { d: 'Ajedrez', pag: 'arte-competitivo', enlace: 'Armando Martínez Martínez', correo: 'ajedrez@ipn.mx', ubic: COSTADO, tel: TEL_CF,
    grupos: 'Lunes a viernes 14–20 h.', horarios: [[LV, '14:00', '20:00', 'GEN']] },
  { d: 'Excursionismo y montañismo', pag: 'arte-competitivo', enlace: 'Tlatoani de Jesús Reyes Bermejo', correo: 'excursionismo@ipn.mx', ubic: SALA,
    grupos: 'Lunes a viernes 12:30–15 h.', horarios: [[LV, '12:30', '15:00', 'GEN']] },
  { d: 'Fisicoconstructivismo', pag: 'arte-competitivo', enlace: 'Francisco Murillo Saldaña', correo: 'fisicoconstructivismo@ipn.mx', ubic: COSTADO,
    grupos: 'Gimnasio instalado en el estacionamiento de la DAD: lunes a viernes de 9 a 19 h.', horarios: [[LV, '09:00', '19:00', 'GIM_DAD']] },
  { d: 'Gimnasia', titulo: 'Gimnasia aeróbica y artística', pag: 'arte-competitivo', enlace: 'Javier Gasca Rodríguez', correo: 'gimnasia@ipn.mx', ubic: COSTADO,
    grupos: 'Gimnasio Central. Grupo 1 (Prof. Ma. Elena Munguía Martínez): lunes, miércoles y viernes 9:30–12 h. Grupo 2 (Prof. Javier Gasca Rodríguez): lunes a viernes 9–10:30 h varonil y 10:30–12 h femenil. Consulta otros grupos en la fuente oficial.',
    horarios: [['135', '09:30', '12:00', 'GIMNASIO'], [LV, '09:00', '10:30', 'GIMNASIO'], [LV, '10:30', '12:00', 'GIMNASIO']] },
  { d: 'Tiro con arco', pag: 'arte-competitivo', enlace: 'Mario Castro Usla', correo: 'tiroconarco@ipn.mx', ubic: SALA,
    grupos: 'Lunes a viernes 10–18 h; sábados 8–11 h.', horarios: [[LV, '10:00', '18:00', 'GEN'], ['6', '08:00', '11:00', 'GEN']] },

  // ----- De raqueta -----
  { d: 'Frontón', pag: 'raqueta', enlace: 'Jorge René Marín Zárraga', correo: 'fronton@ipn.mx', ubic: COSTADO,
    grupos: 'Frontón Zacatenco: lunes a viernes 8–15 h.', horarios: [[LV, '08:00', '15:00', 'FRONTON']] },
  { d: 'Tenis', pag: 'raqueta', enlace: 'Adrián Flores Hernández', correo: 'tenis@ipn.mx', ubic: SALA,
    grupos: 'Canchas de tenis: lunes a viernes 8–16 h.', horarios: [[LV, '08:00', '16:00', 'TENIS']] },
  { d: 'Tenis de mesa', pag: 'raqueta', enlace: null, correo: 'tenis_mesa@ipn.mx', ubic: SALA,
    grupos: 'Sedes y horarios «por definir» según la fuente oficial.', horarios: [] },

  // ----- Cultura física -----
  { d: 'Crossfit', pag: 'cultura-fisica', enlace: 'Alejandra Villegas Palacios', correo: 'crossfit@ipn.mx', ubic: COSTADO, tel: TEL_CF,
    grupos: 'Estadio Wilfrido Massieu: lunes a viernes 8–15 h; lunes, miércoles y viernes 15:15–16:15 h. Actividad gratuita para la comunidad.',
    horarios: [[LV, '08:00', '15:00', 'ESTADIO'], ['135', '15:15', '16:15', 'ESTADIO']], costo: 0,
    requisitos: ['Credencial del IPN', 'Certificado médico', 'Formato universal, aviso de privacidad y lineamientos firmados'], destacada: true },
];

const INFORMES_ESCOM = 'Informes: Lic. Martha Angélica Gasca Cervantes, tel. 55 5729 6000 ext. 52063, cultura_y_deportes_escom@ipn.mx.';

// Actividades publicadas por ESCOM (Servicios Estudiantiles).
const actividadesESCOM = [
  { d: 'Fútbol', titulo: 'Fútbol soccer, siete y rápido · ESCOM',
    desc: 'Selección y equipos representativos de ESCOM, varonil y femenil, a cargo del Prof. Diego Espinosa Gómez. Participan en torneos internos y en los Juegos Deportivos Interpolitécnicos.',
    horarios: [['2', '16:00', '19:00', 'ESCOM'], ['3', '10:00', '18:00', 'ESCOM'], ['5', '12:00', '20:00', 'ESCOM']], destacada: true },
  { d: 'Voleibol', titulo: 'Voleibol · ESCOM',
    desc: 'Equipos varonil y femenil de ESCOM a cargo del Prof. Hugo Hernández Vera.',
    horarios: [['24', '12:00', '19:00', 'ESCOM']], destacada: true },
  ...[['Taekwondo', 'Taekwondo'], ['Ajedrez', 'Ajedrez'], ['Barras', 'Barras'], ['Baloncesto', 'Basquetbol'], ['Tenis de mesa', 'Ping pong'], ['Tocho bandera', 'Tochito bandera']].map(
    ([d, nombre]) => ({ d, titulo: `Club de ${nombre.toLowerCase()} · ESCOM`, club: true,
      desc: `Club deportivo estudiantil de ESCOM (varonil y femenil). La página oficial lo lista sin publicar horario: solicita informes en Actividades Culturales y Deportivas. ${INFORMES_ESCOM}`,
      horarios: [] })),
];

const becas = [
  { titulo: 'Beca Deportiva', url: `${URL_BECAS}beca-deportiva.html`, monto: 7000, periodo: 'Periodo escolar 27/1 (agosto–diciembre 2026)',
    desc: 'Beca institucional para estudiantes de nivel medio superior y superior en situación escolar regular que participan en disciplinas deportivas avaladas por la Dirección de Actividades Deportivas. Su fin es incentivar la permanencia, el egreso y el desarrollo de actividades deportivas. El registro del periodo 27/1 ya concluyó; las fechas de cada convocatoria cambian cada semestre.',
    beneficios: 'Nivel superior: $7,000. Nivel medio superior: $6,000. Se entrega en una sola exhibición por transferencia a la cuenta registrada en el SIBec. Compatible únicamente con BEIFI.',
    requisitos: [
      'Estar inscrito en un programa académico de nivel medio superior o superior del IPN (modalidad escolarizada, no escolarizada o mixta)',
      'Promedio general mínimo de 6.0',
      'Ser estudiante en situación escolar regular o con adeudo de hasta una unidad de aprendizaje',
      'Participar en una disciplina deportiva avalada por la DAD y dada de alta en el SAES (la DAD emite la constancia)',
      'Si eres de nuevo ingreso o cambiaste de programa: certificado de estudios del nivel anterior',
    ] },
  { titulo: 'Beca Deportiva Jacinto Licea', url: `${URL_BECAS}beca-deportiva-jacinto-licea.html`, monto: 15000, periodo: 'Periodo escolar 27/1 (agosto–diciembre 2026)',
    desc: 'Beca para estudiantes deportistas que representan al IPN en competencias nacionales e internacionales. El registro del periodo 27/1 ya concluyó; las fechas de cada convocatoria cambian cada semestre.',
    beneficios: '$15,000 para quienes representan al IPN en Campeonatos Nacionales Universitarios (CONADEMS, FEMEDEES, ANUIES, CONDDE). $20,000 para quienes lo representan en la Olimpiada Nacional de la CONADE (ranking 1 a 10), eventos nacionales federados (hasta 5.º lugar) o campeonatos internacionales. Compatible únicamente con BEIFI.',
    requisitos: [
      'Estar inscrito en un programa académico de nivel medio superior o superior del IPN',
      'Promedio mínimo de 7.0',
      'Ser estudiante en situación escolar regular',
      'Constancia de la DAD de participación en eventos CONDDE, CONADE, federados, FISU u ONEFA representando al IPN (actividad dada de alta en el SAES)',
      'Si eres de nuevo ingreso o cambiaste de programa: certificado de estudios del nivel anterior',
    ], destacada: true },
];

// Convocatorias 2026 listadas por la DAD. La fecha y sede del evento provienen
// de «Eventos del mes» en la portada del portal; las fechas de inscripción
// solo están en el PDF de cada convocatoria.
const convocatorias = [
  { titulo: 'Torneo de Fin de Año de frontón a mano y frontón preolímpico («Torneo Pavo» 2026)', d: ['Frontón'], pdf: 'fronton-pavo26', estado: 'proxima',
    evento: '4 de diciembre de 2026, 10:00 h, Frontones de Zacatenco', destacada: true },
  { titulo: '2.º Circuito Politécnico de Natación y Copa «90 Aniversario del IPN»', d: ['Natación'], pdf: 'conv-2docirc90aniv-natacion26', estado: 'proxima',
    evento: '5 y 6 de diciembre de 2026, 7:00 h, Alberca Olímpica de Zacatenco', destacada: true },
  { titulo: 'Selectivo de Atletismo IPN 2026', d: ['Atletismo'], pdf: 'conv-atletismo2026', estado: 'proxima',
    evento: '5 y 6 de diciembre de 2026, 8:00 h, Estadio Wilfrido Massieu', destacada: true },
  { titulo: '1er. Torneo Politécnico de Lucha 2026', d: ['Luchas asociadas'], pdf: 'c-1torneo-lucha26', estado: 'proxima',
    evento: '5 de diciembre de 2026, 7:00 h, Gimnasio de Exhibición en Zacatenco' },
  { titulo: 'Control Técnico de Kata y Kumite por Equipos 2026', d: ['Karate do'], pdf: 'conv-control-karate26', estado: 'proxima',
    evento: '5 de diciembre de 2026, 15:00 h, Sala Deportiva «Dr. Joaquín Segura y Pesado» de la ENMyH' },
  { titulo: 'Tryout de fútbol americano juvenil e intermedia · Burros Blancos y Cheyennes', d: ['Fútbol americano'], estado: 'proxima',
    evento: 'Domingo 6 de diciembre de 2026, registro 8:00 h e inicio 9:00 h, Casillero de Burros Blancos, frente al Estadio Wilfrido Massieu',
    desc: 'Burros Blancos IPN y Cheyennes ESIME Zacatenco convocan a su tryout. Categoría juvenil: nacidos en 2010 y 2011. Categoría intermedia: nacidos en 2008 y 2009. Informes: juvenil 56 3729 0577; intermedia 55 6300 4141.',
    url: URL_DAD, requisitos: ['Haber nacido entre 2008 y 2011, según la categoría'],
    fuentes: [['IPN Deportes (Facebook). Publicación del 1 de diciembre de 2026', null, 'red_social'], ['IPN. Dirección de Actividades Deportivas. Eventos del mes', URL_DAD]] },
  { titulo: 'Juegos Interpolitécnicos 2026 (convocatoria general)', d: [], pdf: 'Interpolitecnicos/conv-gral-lviii-inter-2026', estado: 'vigente',
    evento: 'Juegos Deportivos Interpolitécnicos 2026. La DAD publica además un anexo técnico por disciplina (ajedrez, atletismo, baloncesto, boxeo, fútbol, judo, karate, natación, taekwondo, tocho bandera, voleibol y más).' },
  { titulo: 'Liga Politécnica de Fútbol Rápido 2026', d: ['Fútbol'], pdf: 'Interpolitecnicos/conv-ligafutrapido26', estado: 'vigente', evento: 'Liga Politécnica de Fútbol Rápido 2026' },
  { titulo: 'Torneo Tocho Flag Guinda y Blanco 2026', d: ['Tocho bandera'], pdf: 'c-tocho-flag-guinda-blanco26', estado: 'vigente', evento: 'Torneo IPN Flag Guinda y Blanco 2026' },
  { titulo: 'Torneo Campeón de Campeones de calistenia 2026', d: ['Barras'], pdf: 'torneo-calistecnia26', estado: 'vigente', evento: 'Torneo Campeón de Campeones (calistenia) 2026' },
  { titulo: 'Campeonato Estatal Clasificatorio de Gimnasia 2026', d: ['Gimnasia'], pdf: 'conv-camp-estatal-gimnasia26', estado: 'vigente', evento: 'Campeonato Estatal Clasificatorio de Gimnasia 2026' },
];

module.exports = {
  CONSULTA, URL_DAD, URL_DISC, URL_ESCOM, URL_BECAS, URL_CONV, PDF_CONV, TODAS, SALA, TEL, REQ_DAD,
  unidades, sedes, disciplinas, actividadesDAD, actividadesESCOM, becas, convocatorias,
};
