/**
 * Medidas de Brotivo (D-41, sobre D-32): espaciado, radios, trazos y alturas. Las pantallas no escriben
 * números de margen, relleno, radio ni tamaño: los toman de acá.
 */

/** Pasos de espaciado: 4, 8, 14, 16 y 20, con dos extremos para separaciones mínimas y grandes. */
export const ESPACIO = { xxs: 2, xs: 4, sm: 8, md: 14, lg: 16, xl: 20, xxl: 32 } as const;

/**
 * Radios: píldora para chips; 12 para botones y tarjetas; 16 para el bloque destacado y las burbujas del chat;
 * 8 para lo interno; 4 para la punta de una burbuja.
 */
export const RADIO = { punta: 4, interno: 8, control: 12, tarjeta: 12, grande: 16, pildora: 999 } as const;

/** Grosor de los trazos: separadores, bordes de campos y el anillo de la opción elegida. */
export const TRAZO = { fino: 1, control: 1.5, anillo: 2 } as const;

/** Medidas compartidas de diseño (márgenes, columnas y alturas). */
export const MEDIDAS = {
  /** Margen de pantalla. */
  margen: 20,
  /** Separación entre columnas y entre tarjetas. */
  gutter: 16,
  separacion: 16,
  /** Relleno interno de las tarjetas. */
  rellenoTarjeta: 16,
  radioTarjeta: RADIO.tarjeta,
  radioControl: RADIO.control,
  /** Columna centrada: en tablets no se estira más. */
  anchoMaximo: 640,
  /** Objetivo táctil mínimo (accesibilidad). */
  toque: 48,
  /** Alto del botón principal. */
  botonPrincipal: 52,
  /** Alto de la cabecera fija. */
  cabecera: 64,
  /** Cuadro de ícono de las tarjetas (y el chico de las estadísticas). */
  cuadroIcono: 40,
  cuadroIconoChico: 36,
  /** Alto mínimo de un campo de varias líneas. */
  campoMultilinea: 88,
  /** Alto de las barras de progreso (y de cada segmento). */
  barra: 8,
  /** Aire al final de una pantalla con scroll. */
  finDeScroll: 40,
  /** Emblema del resultado de un examen y, más chico, del de un test de módulo. */
  emblema: 128,
  emblemaChico: 112,
  /** Logo del guía junto a sus mensajes y foto dentro de un mensaje del chat. */
  avatar: 28,
  fotoChat: 220,
  /** Logo de la cabecera y el grande del onboarding (el logo no cambia, D-37). */
  logo: 36,
  logoGrande: 104,
  /** Casilla de una tarea del día. */
  casilla: 28,
  /** Sello de la constancia. */
  sello: 56,
  /** Anillo de tareas del día. */
  anillo: 84,
  /** Foto de un módulo (D-44): portada de la lección (alto) y miniatura cuadrada de la lista de Aprender. */
  portadaModulo: 190,
  miniaturaModulo: 72,
  /** Ancho mínimo de cada etapa en la fila de etapas del cultivo, con la letra normal (D-44). */
  etapaMinima: 80,
  /** Ancho mínimo de un botón rápido con el ícono arriba del texto, en una fila deslizable (D-44). */
  botonApilado: 88,
  /** Imagen o video de una tarjeta de anuncio nativo (D-50). */
  mediaAnuncio: 160,
  /** Jardín (D-69): dibujo de un cultivo en la lista para plantar, y escena de la tarjeta de Hoy. */
  dibujoCultivo: 56,
  escenaJardin: 132,
  parcelaMini: 92,
  /** Escena del jardín: pared del fondo, cuadro de una parcela, alto del cartel y de una parcela por abrir. */
  muroJardin: 118,
  parcelaJardin: 156,
  cartelJardin: 70,
  cartelJardinDoble: 112,
  /** Desde este ancho de pantalla (con letra normal) los carteles entran en una línea. */
  anchoCartelUnaLinea: 340,
  parcelaFutura: 112,
  /** Círculo con un ícono sobre la tierra de una parcela vacía o cerrada. */
  marcaParcela: 34,
  /** La parcela de cerca, arriba del panel. */
  retratoJardin: 168,
  /** Punta del cartel. */
  puntaCartel: 10,
} as const;
