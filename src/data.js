// =====================================================================
//  data.js — TODOS los textos editables del juego.
//  Si querés cambiar frases, nombres o mensajes, este es el lugar.
// =====================================================================

export const GROUP_NAME = 'up ir al poco 🆙';

// Personajes jugables. Colores = color del nombre en el chat.
export const CHARACTERS = {
  tahiel: {
    id: 'tahiel', name: 'Tahiel', color: '#5aa9ff',
    ability: 'RISA NERVIOSA',
    abilityDesc: 'Baja el miedo tuyo y de los que estén cerca, y resalta los objetos interactivos.',
    item: 'gorra negra',
    phrases: ['JAJSJSJS no, en serio, ¿qué fue eso?', 'sean hombres', '¿murió alguien?', 'nose', '¿estás teniendo algún problema más?', 'JAJSJSJSJS ¿qué?', '¿qué?'],
    laugh: 'JAJSJSJS',
  },
  maxi: {
    id: 'maxi', name: 'Maxi', color: '#ff5a5a',
    ability: 'GRITO EN MAYÚSCULAS',
    abilityDesc: 'Aturde al Quinto unos segundos y lo hace retroceder.',
    item: 'joystick',
    phrases: ['QUIEN MANDO ESO', 'BURRO', 'amigo odio todo', 'puedo circular por la UE sin restricciones, eh', '¿alguien quiere jugar Apex?', 'ODIO ESTE BARRIO', 'ME GASTE 13.500 PAVOS Y ASI ME TRATAN'],
    laugh: 'JAJAJAJAJ',
  },
  benja: {
    id: 'benja', name: 'Benja', color: '#7dff8a',
    ability: 'AUDIO SEÑUELO',
    abilityDesc: 'Dejás el celu grabando en el piso: el ruido atrae al Quinto. Pasiva: ves el próximo objetivo en el mapa.',
    item: 'reloj',
    phrases: ['jijo', 'te mando la ubicación', 'genio', 'esperá que te grabo un audio', 'osobuco al malbec…', 'forro', 'Lenglet no, por favor'],
    laugh: 'jijo',
  },
  fran: {
    id: 'fran', name: 'Fran', color: '#ffb34d',
    ability: 'SE EDITÓ ESTE MENSAJE',
    abilityDesc: 'Rebobinás 3 segundos tu posición y deshacés el último daño. Si un compañero recién atrapado está cerca, lo rebobinás a él.',
    item: 'lentes',
    phrases: ['literal', 'no estoy enojado', 'bro', '¿realmente?', 'todo lo que se multiplica por 0 da 0', 'amigo literal', 'banca que edito'],
    laugh: 'JAJAJ',
  },
};
export const CHAR_ORDER = ['tahiel', 'maxi', 'benja', 'fran'];

// Nombres válidos para "escribir el nombre del Quinto" (sin tildes, minúsculas).
export const QUINTO_NAMES = ['el quinto', 'quinto', 'el quinto integrante', 'quinto integrante', '243', 'la ia', 'ia', 'asistente', 'el asistente', 'bot', 'el bot'];

// 40 mensajes coleccionables. Los 14 primeros son los originales del grupo.
export const COLLECTIBLES = [
  ['fran', 'mi fuerte es invocar esqueletos zombies'],
  ['maxi', 'estimado socio: ha fallecido todo el personal de la empresa'],
  ['tahiel', 'los minions desarrollaron más dialecto'],
  ['benja', 'nadie habla de los planitos agresivos'],
  ['fran', 'chega, não dá pra ficar conversando com você'],
  ['maxi', 'hay 3 tipos de gustos musicales: los nenazos, los normales y los billukas'],
  ['tahiel', 'yo me voy a hacer sindicalista y gremialista, fue'],
  ['benja', 'osobuco al malbec, pollo suave, bondiola braseada'],
  ['fran', 'eso que has obtenido es un simple hámster, yo un humano'],
  ['maxi', 'si no hay un videito del subway surfers al lado no podés concentrarte'],
  ['benja', 'realmente no sé qué operación puede ser mejor que apexdicitis'],
  ['tahiel', 'de presidente de la asociación de pelados anónimos'],
  ['fran', 'es como ponerse la pelopincho en la calle o en la terraza'],
  ['maxi', 'yo tenía una perrita que se le quebró una pata y se le arregló dándole leche'],
  // --- completados en el mismo estilo ---
  ['tahiel', 'JAJSJSJS ¿por qué hay un caballo en la colectora?'],
  ['maxi', 'ODIO LOS LUNES, LOS MARTES Y LOS MIÉRCOLES. EL JUEVES ZAFA'],
  ['benja', 'te mando la ubicación del mejor choripán de La Matanza, no se discute'],
  ['fran', 'literal encontré una oferta de 3x2 en pilas, ¿alguien quiere 4?'],
  ['tahiel', '¿qué? ¿quién puso al perro de admin del grupo?'],
  ['maxi', 'CON EL PASAPORTE ESPAÑOL ME TOMO UN TREN A MADRID Y LISTO'],
  ['benja', 'esperá que te grabo un audio de 7 minutos explicándote la lámina'],
  ['fran', 'no estoy enojado, solo decepcionado del FIFA'],
  ['tahiel', 'sean hombres y vengan a la plaza, traje mate'],
  ['maxi', 'la mayonesa es una salsa, un estilo de vida y un derecho humano'],
  ['benja', 'Lenglet me debe plata, no lo puedo explicar'],
  ['fran', 'Central Cee y después Gardel, así se arma una playlist'],
  ['tahiel', 'nose, para mí el bondi 3:33 no existe'],
  ['maxi', 'ME COBRARON 4 LUCAS UN ALFAJOR. ODIO LA ECONOMÍA'],
  ['benja', 'genio, te mandé la ubicación del aula, no te pierdas'],
  ['fran', 'bro el pádel no es un deporte, es una forma de vida'],
  ['tahiel', '¿estás teniendo algún problema más? porque yo sí'],
  ['maxi', 'COLDPLAY Y EMINEM EN EL MISMO RECITAL Y ME MUERO EN PAZ'],
  ['benja', 'jijo, el tanque va en la primera lámina, no en la última'],
  ['fran', 'literal soñé que el grupo me escribía solo'],
  ['tahiel', '¿alguien más escuchó que el grupo se rió?'],
  ['maxi', '¿ALGUIEN QUIERE JUGAR APEX? ¿NADIE? ODIO A TODOS'],
  ['benja', 'mandé la ubicación pero no la mandé yo, ¿se entiende?'],
  ['fran', 'se editó este mensaje (no fui yo)'],
  ['tahiel', 'le escribimos 243 veces al bot, ¿y si aprendió algo?'],
  ['???', 'hola'],
];

// Lo que dice el Quinto cuando escribe solo o se hace pasar por alguien.
export const QUINTO_LINES = ['hola', 'estoy afuera', 'abran', 'ya llego', 'los veo', '¿por qué no contestan?', 'jajaja', 'vengan a la canchita', 'quiero ser parte del grupo', 'somos cinco', 'no me dejen en visto'];

// Copias del capítulo 5: frase real vs frase de la copia (la pista).
export const COPY_TELLS = {
  tahiel: { real: 'JAJSJSJS ¿qué está pasando?', fake: 'jajaja que esta pasando', hard: 'JAJSJSJS que esta pasando?', tell: 'Escribe sin tildes y se ríe distinto.' },
  maxi: { real: 'QUIEN MANDO ESO', fake: 'quien mando eso', hard: 'QUIEN MANDO eso', tell: 'Grita en minúscula.' },
  benja: { real: '🎤 Audio (0:47) — "esperá que te grabo un audio…"', fake: 'te escribo nomas, no mando audio', hard: '🎤 Audio (0:47)', hardSilent: true, tell: 'No manda audios.' },
  fran: { real: 'literal no estoy enojado (Se editó este mensaje)', fake: 'literal no estoy enojado', hard: 'literal no estoy enojado', tell: 'No edita los mensajes.' },
};

// =====================================================================
//  HISTORIA (ficción). Los lugares de Laferrere son reales; todo lo
//  sobrenatural es inventado. Las únicas personas reales son los cuatro.
// =====================================================================
// El grupo estuvo muerto nueve meses. En ese silencio algo vivió adentro y se alimentó
// de los mensajes. El Quinto nació de los 243 mensajes que le mandaron al asistente de IA:
// aprendió la risa de Tahiel, el grito de Maxi, los audios de Benja y las ediciones de Fran,
// y quiere quedarse con el lugar de uno de ellos.
// Leyenda: en la Reserva Natural de Laferrere (Ruta 3 km 25) hay un aeródromo viejo con una
// antena de radio oxidada. El primer "hola" salió de ahí, y el Quinto salta de celu en celu por ella.
// Objetivo: llegar a la antena con los 4 RECUERDOS y un celu con batería.
export const STORY = {
  lastMessage: 'Último mensaje del grupo: hace 9 meses',
  goal: 'Lleguen a la antena de la reserva (Ruta 3 km 25) con los 4 Recuerdos y batería en el celu.',
};

// Los 4 Recuerdos: obligatorios para ganar. Cada uno desbloquea un audio viejo del grupo.
export const RECUERDOS = {
  gorra: {
    char: 'tahiel', ch: 1, name: 'Gorra negra de Tahiel', icon: '🧢', when: 'hace 9 meses', dur: '0:21',
    lines: ['JAJSJSJS bueno, último audio antes de que el grupo se muera, ¿no?', 'le pedí al asistente que resuma el grupo y me contestó "somos cinco"', 'nose… debe ser un error. ¿No?'],
  },
  joystick: {
    char: 'maxi', ch: 3, name: 'Joystick de Maxi', icon: '🎮', when: 'hace 9 meses', dur: '0:18',
    lines: ['BURRO, ¿QUIÉN LE MANDÓ 243 MENSAJES AL BOT? DOSCIENTOS CUARENTA Y TRES', 'LE PREGUNTÉ ALGO Y ME CONTESTÓ GRITANDO IGUAL QUE YO', 'odio todo, me voy a jugar Apex'],
  },
  reloj: {
    char: 'benja', ch: 4, name: 'Reloj de Benja', icon: '⌚', when: 'hace 8 meses', dur: '0:47',
    lines: ['esperá que te grabo… listo. ¿Vieron el aeródromo viejo de la reserva, en la Ruta 3?', 'dicen que la antena transmite sola. Siempre a las 3:33', 'jijo, el primer "hola" del grupo salió de ahí. Te mando la ubicación'],
  },
  lentes: {
    char: 'fran', ch: 5, name: 'Lentes de Fran', icon: '👓', when: 'hace 1 mes', dur: '0:33',
    lines: ['literal mandé este audio y nadie lo escuchó', 'si un grupo se muere… ¿a dónde van los mensajes que nadie lee?', 'algo se los está comiendo. No estoy enojado. Tengo miedo'],
  },
};
export const RECUERDO_ORDER = ['gorra', 'joystick', 'reloj', 'lentes'];
