import type { AndroidSymbol } from 'expo-symbols';
import type { SFSymbol } from 'sf-symbols-typescript';

/**
 * Ícono con su versión de iOS (SF Symbols) y de Android (Material Symbols), vía expo-symbols (D-29), y el
 * nombre de su versión rellena en iOS, si existe (D-41). En Android la versión rellena sale de la fuente
 * Material Symbols rellena, con el mismo nombre.
 */
export type DefIcono = { ios: SFSymbol; android: AndroidSymbol; iosRelleno: SFSymbol | null };

/** Ícono sin versión rellena en iOS. */
const i = (ios: SFSymbol, android: AndroidSymbol): DefIcono => ({ ios, android, iosRelleno: null });
/** Ícono con versión rellena en iOS (`nombre.fill`, SF Symbols 4.2 o anterior: lo verifica la prueba). */
const r = (ios: SFSymbol, android: AndroidSymbol): DefIcono => ({ ios, android, iosRelleno: `${ios}.fill` as SFSymbol });

/**
 * Un solo estilo (D-33): íconos de línea, con el mismo grosor en toda la app y la misma idea en iOS y en
 * Android; la versión rellena, solo para estados activos y logros (D-41). En iOS, solo símbolos de SF
 * Symbols 4 o anteriores (iOS 16.4, el mínimo de la app).
 */
export const ICONOS = {
  tarea: r('checkmark.circle', 'task_alt'),
  check: i('checkmark', 'check'),
  puntos: r('star', 'star'),
  racha: r('flame', 'local_fire_department'),
  nivel: r('medal', 'military_tech'),
  cultivo: r('leaf', 'psychiatry'),
  cosecha: r('basket', 'shopping_basket'),
  alerta: r('exclamationmark.triangle', 'warning'),
  registros: r('list.bullet.clipboard', 'assignment'),
  tiempo: r('clock', 'schedule'),
  logro: r('trophy', 'emoji_events'),
  bloqueado: r('lock', 'lock'),
  consejo: r('lightbulb', 'lightbulb'),
  camara: r('camera', 'photo_camera'),
  galeria: i('photo.on.rectangle', 'photo_library'),
  enviar: r('paperplane', 'send'),
  ia: i('sparkles', 'auto_awesome'),
  pro: i('rosette', 'workspace_premium'),
  examen: i('checklist', 'fact_check'),
  glosario: r('character.book.closed', 'dictionary'),
  volver: i('chevron.left', 'chevron_left'),
  ir: i('chevron.right', 'chevron_right'),
  /** Flecha de un bloque que se abre y se cierra (D-44): abajo cerrado, arriba abierto. */
  desplegar: i('chevron.down', 'expand_more'),
  plegar: i('chevron.up', 'expand_less'),
  /** Flecha del botón principal (D-41). */
  flecha: i('arrow.right', 'arrow_forward'),
  ubicacion: i('mappin.and.ellipse', 'location_on'),
  duda: r('questionmark.circle', 'help'),
  info: r('info.circle', 'info'),
  privacidad: r('lock.shield', 'shield_lock'),
  ajustes: r('gearshape', 'settings'),
  terminos: r('doc.text', 'description'),
  anuncio: r('play.rectangle', 'smart_display'),
  /** Reportar una respuesta del guía con IA (D-46). */
  reportar: r('flag', 'flag'),
  // Dónde está el cultivo (plantillas)
  interior: r('house', 'home'),
  exterior: r('sun.max', 'sunny'),
  // Clima (descripcionClima)
  soleado: r('sun.max', 'sunny'),
  parcial: r('cloud.sun', 'partly_cloudy_day'),
  nublado: r('cloud', 'cloud'),
  niebla: r('cloud.fog', 'foggy'),
  lluvia: r('cloud.rain', 'rainy'),
  nieve: r('cloud.snow', 'weather_snowy'),
  tormenta: r('cloud.bolt.rain', 'thunderstorm'),
  // Tipos de registro
  Riego: r('drop', 'water_drop'),
  Fertilizante: i('testtube.2', 'science'),
  Poda: i('scissors', 'content_cut'),
  Plaga: r('ant', 'pest_control'),
  Observación: r('eye', 'visibility'),
  // Categorías de módulos
  huerta: r('carrot', 'nutrition'),
  nutricion: i('testtube.2', 'science'),
  hidro: i('water.waves', 'water'),
  inerte: i('square.3.layers.3d', 'layers'),
  luz: r('sun.max', 'light_mode'),
  plagas: r('ant', 'pest_control'),
  cannabis: r('leaf', 'eco'),
} satisfies Record<string, DefIcono>;

export type NombreIcono = keyof typeof ICONOS;

/** Chico y normal en toda la app; `emblema` solo en el emblema de un resultado (D-40). */
export const TAMANO_ICONO = { chico: 18, normal: 22, emblema: 36 } as const;
