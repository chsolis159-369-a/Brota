/**
 * Colores de la escena del jardín (D-70). Van sobre fotos, así que son fijos: iguales en claro y en oscuro. El estado
 * siempre se dice además con texto.
 */
export const DIBUJO_JARDIN = {
  /** Lo que se ve un instante mientras carga la foto del nivel. */
  piso: { balcon: '#B9B0A4', patio: '#BC7150', cantero: '#8F6148', tunel: '#9C8264', invernadero: '#5C635A' },
  /** Velo sobre la foto: transparente arriba y oscuro abajo. */
  veloArriba: 'rgba(14, 18, 12, 0)',
  veloAbajo: 'rgba(14, 18, 12, 0.42)',
  /** Se suma en modo oscuro, para que la foto no encandile. */
  noche: 'rgba(6, 14, 10, 0.3)',
  /** Fondo de un texto blanco sobre la foto. */
  scrim: 'rgba(16, 20, 14, 0.62)',
  scrimTexto: '#FFFFFF',
  /** Cartel de una parcela: casi opaco, para que el contraste no dependa de la foto. */
  cartel: 'rgba(255, 253, 248, 0.95)',
  cartelTexto: '#1E2F26',
  cartelSuave: '#4F6157',
  cartelListo: 'rgba(221, 243, 230, 0.96)',
  cartelListoTexto: '#17603E',
  cartelAlerta: 'rgba(255, 240, 220, 0.96)',
  cartelAlertaTexto: '#8C3A14',
  lazo: '#FFFFFF',
  trazo: '#20170F',
  sombra: 'rgba(20, 14, 8, 0.32)',
  /** Oscurece la pantalla detrás de la ficha de un problema. */
  velo: 'rgba(8, 20, 14, 0.55)',
} as const;
