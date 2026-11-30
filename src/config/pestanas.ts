/**
 * Pestañas del prototipo, en orden. Íconos: SF Symbols (iOS) y Material Symbols (Android); el prototipo no
 * tiene íconos (D-16). De línea, con la misma idea en las dos plataformas y un peso visual parejo (D-33). La
 * activa usa en iOS el símbolo relleno, si existe (`sfActivo`, D-41); en Android la barra nativa los dibuja
 * siempre de línea y marca la activa con su píldora.
 */
export const PESTANAS = [
  { ruta: 'index', clave: 'hoy', sf: 'calendar', sfActivo: 'calendar', md: 'today' },
  { ruta: 'cultivos', clave: 'cultivos', sf: 'leaf', sfActivo: 'leaf.fill', md: 'psychiatry' },
  { ruta: 'agente', clave: 'agente', sf: 'ellipsis.bubble', sfActivo: 'ellipsis.bubble.fill', md: 'sms' },
  { ruta: 'aprender', clave: 'aprender', sf: 'graduationcap', sfActivo: 'graduationcap.fill', md: 'school' },
  { ruta: 'plan', clave: 'plan', sf: 'rosette', sfActivo: 'rosette', md: 'workspace_premium' },
] as const;

/** Con un examen en curso, solo Aprender queda habilitada (como en el prototipo). */
export const PESTANA_EXAMEN = 'aprender';

export function pestanaDeshabilitada(ruta: string, examenEnCurso: boolean): boolean {
  return examenEnCurso && ruta !== PESTANA_EXAMEN;
}
