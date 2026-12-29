/**
 * Paleta de Brotivo: seguridad y confort (D-41, sobre D-32 y D-29).
 * - Oscuro: "verde noche" de la referencia de diseño. La profundidad sale del contraste de tonos entre
 *   superficies (fondo, tarjeta, tarjeta elevada y chip suave) más una sombra suave, no de bordes duros.
 *   Alerta e información van como chips claros sobre el fondo oscuro.
 * - Claro: papel cálido con la misma estructura de tokens, verde salvia profundo para la acción.
 * El color siempre significa algo y nunca va solo: lo acompaña un ícono o un texto.
 *
 * Todo texto cumple contraste AA (≥ 4,5) sobre los fondos donde se usa, y el borde de campos (`bordeCampo`)
 * llega a 3:1 (WCAG 1.4.11); lo verifica __tests__/tema.test.ts. Los tokens con transparencia van en
 * hexadecimal de 8 dígitos (#RRGGBBAA) y solo se usan como fondo.
 */
export type Colores = {
  /** Fondo de pantalla. */
  bg: string;
  /** Tarjeta (elevada): la superficie por defecto. */
  surface: string;
  /** Tarjeta base y zonas internas de una tarjeta. */
  surfaceAlt: string;
  fg: string;
  muted: string;
  /** Primario: acción, estado activo y antetítulos. */
  accent: string;
  /** Chip suave y tarjeta alta: píldora para volver, cuadros de ícono, botón secundario. */
  accentSoft: string;
  /** Primario al 10 %: fondo de la opción elegida. */
  accentVelo: string;
  /** Borde sutil: separadores y el borde de las barras fijas (decorativo). */
  border: string;
  /** Borde de campos de texto: contraste de 3:1 o más (D-32). */
  bordeCampo: string;
  /** Alerta como texto, ícono o anillo sobre las superficies. */
  alert: string;
  /** Fondo de los chips y avisos de alerta. */
  alertSoft: string;
  /** Texto e ícono sobre `alertSoft`. */
  sobreAlertSoft: string;
  ok: string;
  /** Logros, puntos e insignias. */
  gold: string;
  goldSoft: string;
  /** Información (clima) como texto o ícono sobre las superficies. */
  info: string;
  infoSoft: string;
  /** Texto e ícono sobre `infoSoft`. */
  sobreInfoSoft: string;
  /** Texto sobre el primario (botón principal, chip activo). */
  sobreAccent: string;
  /** Bloque destacado: degradé diagonal de tres paradas. */
  heroDesde: string;
  heroMedio: string;
  heroHasta: string;
  sobreHero: string;
  sobreHeroSuave: string;
  /** Acento del bloque destacado: íconos y gráficos (no texto chico: 3:1). */
  heroAcento: string;
  /** Fondo translúcido de píldoras y avisos dentro del bloque destacado. */
  heroVelo: string;
  /** Riel translúcido de anillos y barras dentro del bloque destacado. */
  heroRiel: string;
  /** Botón lleno dentro del bloque destacado (texto `heroHasta`). */
  botonHero: string;
  /** Gráficos sobre el bloque destacado (no texto). */
  lima: string;
  /** Cabecera y barra inferior fijas (opacas: no queda contenido debajo). */
  cabecera: string;
  /** Tarjeta del certificado: degradé oscuro (texto `sobreHero`). */
  certificadoDesde: string;
  certificadoHasta: string;
  /** Sombra suave de las tarjetas. */
  sombra: string;
  /** Sombra media del botón principal. */
  sombraBoton: string;
  /** Sombra grande, solo del bloque destacado. */
  sombraHero: string;
};

export const claro: Colores = {
  bg: '#F7F5EF',
  surface: '#FFFFFF',
  surfaceAlt: '#F2EFE7',
  fg: '#1C2620',
  muted: '#56615A',
  accent: '#2D6A4C',
  accentSoft: '#E5EFE8',
  accentVelo: '#2D6A4C1A',
  border: '#E3DED3',
  bordeCampo: '#7F8781',
  alert: '#A8452C',
  alertSoft: '#FAE9E3',
  sobreAlertSoft: '#A8452C',
  ok: '#2D6A4C',
  gold: '#87580F',
  goldSoft: '#F7EEDC',
  info: '#2E5E83',
  infoSoft: '#E4EDF5',
  sobreInfoSoft: '#2E5E83',
  sobreAccent: '#FFFFFF',
  heroDesde: '#2D6A4C',
  heroMedio: '#1B4332',
  heroHasta: '#25573F',
  sobreHero: '#E7EDE9',
  sobreHeroSuave: '#D2E6DA',
  heroAcento: '#8CCBA6',
  heroVelo: '#10201A47',
  heroRiel: '#10201A66',
  botonHero: '#FFFFFF',
  lima: '#C7E6A3',
  cabecera: '#FFFFFF',
  certificadoDesde: '#1C3227',
  certificadoHasta: '#122019',
  sombra: '0 1px 2px rgba(28, 38, 32, 0.06), 0 4px 12px rgba(28, 38, 32, 0.06)',
  sombraBoton: '0 4px 12px rgba(45, 106, 76, 0.24)',
  sombraHero: '0 12px 28px rgba(28, 38, 32, 0.2)',
};

export const oscuro: Colores = {
  bg: '#121A16',
  surface: '#1A2420',
  surfaceAlt: '#16201B',
  fg: '#E7EDE9',
  muted: '#A6B2AA',
  accent: '#8CCBA6',
  accentSoft: '#1F3329',
  accentVelo: '#8CCBA61A',
  border: '#2C3B33',
  bordeCampo: '#6C7B72',
  alert: '#F0957D',
  alertSoft: '#FAE9E3',
  sobreAlertSoft: '#A8452C',
  ok: '#8CCBA6',
  gold: '#E3BA68',
  goldSoft: '#352B18',
  info: '#96C0E0',
  infoSoft: '#E4EDF5',
  sobreInfoSoft: '#2E5E83',
  sobreAccent: '#10201A',
  heroDesde: '#2D6A4C',
  heroMedio: '#1B4332',
  heroHasta: '#25573F',
  sobreHero: '#E7EDE9',
  sobreHeroSuave: '#D2E6DA',
  heroAcento: '#8CCBA6',
  heroVelo: '#10201A47',
  heroRiel: '#10201A66',
  botonHero: '#E7EDE9',
  lima: '#C7E6A3',
  cabecera: '#10201A',
  certificadoDesde: '#1C3227',
  certificadoHasta: '#122019',
  sombra: '0 2px 8px rgba(0, 0, 0, 0.28)',
  sombraBoton: '0 4px 12px rgba(0, 0, 0, 0.34)',
  sombraHero: '0 12px 32px rgba(0, 0, 0, 0.42)',
};
