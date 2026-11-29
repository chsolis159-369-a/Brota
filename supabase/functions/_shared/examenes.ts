/**
 * Exámenes (H4): definiciones, sorteo estratificado y puntaje, portados del prototipo v9 (sortearExamen y
 * puntuarExamen). TypeScript puro, sin APIs de Deno: lo usan la Edge Function `examenes` (que es la que
 * sortea y corrige, para que el teléfono nunca tenga las respuestas antes de mandar las suyas) y las
 * pruebas de Jest de la app. src/reglas/aprendizaje.ts toma de acá las definiciones.
 */

export type Dificultad = 1 | 2 | 3;

/** Pregunta tal como está en content/modulos.json. */
export type PreguntaBanco = { d: Dificultad; p: string; ok: string; no: string[]; e: string };

/** Lo que el servidor necesita de cada módulo (tools/generar-banco.js lo copia de content/modulos.json). */
export type ModuloBanco = { id: string; cat: string; t: string; pro?: boolean; quiz: PreguntaBanco[]; banco: PreguntaBanco[] };

export type IdExamen = 'suelo' | 'siembra' | 'hidro' | 'inerte' | 'luz' | 'plagas' | 'final';

export type Examen = {
  id: IdExamen;
  /** Categorías del bloque; null = todo el temario (sin cannabis). */
  cats: readonly string[] | null;
  /** Si está, el bloque son estos módulos (para partir una categoría grande en dos exámenes). */
  mods?: readonly string[];
  /** Cantidad de preguntas (y minutos). */
  n: number;
  /** Puntos la primera vez que se aprueba. */
  pts: number;
  pro?: boolean;
  /** Exámenes que hay que aprobar antes. */
  pre?: readonly IdExamen[];
};

/**
 * Seis exámenes en el plan Gratis (D-34, pedido del usuario; el prototipo tenía tres) y el final Pro.
 * Cada bloque tiene al menos 14 preguntas en el banco para sortear 10 o 12 sin repetir.
 */
export const EXAMENES: readonly Examen[] = [
  { id: 'suelo', cats: ['huerta'], mods: ['suelo', 'compost', 'rotacion'], n: 12, pts: 40 },
  { id: 'siembra', cats: ['huerta'], mods: ['germinacion', 'calendario'], n: 10, pts: 40 },
  { id: 'hidro', cats: ['hidro', 'nutricion'], n: 12, pts: 40 },
  { id: 'inerte', cats: ['inerte'], n: 10, pts: 40 },
  { id: 'luz', cats: ['luz'], n: 12, pts: 40 },
  { id: 'plagas', cats: ['plagas'], n: 10, pts: 40 },
  { id: 'final', cats: null, n: 30, pts: 0, pro: true, pre: ['suelo', 'siembra', 'hidro', 'inerte', 'luz', 'plagas'] },
];

/** Una prueba verifica que coincidan con las de la app (src/reglas/dominio.ts). */
export const INTENTOS_DIA = 3;
export const APROBAR_EXAMEN = 0.8;
/** Módulo flojo en el resultado: menos del 70 % de aciertos en sus preguntas. */
export const UMBRAL_FLOJO = 0.7;

export const examenPorId = (id: unknown): Examen | undefined => EXAMENES.find((x) => x.id === id);

/** Módulos de un examen según el plan (sin cannabis; los Pro, solo en Pro). */
export const modulosDelExamen = (ex: Examen, modulos: readonly ModuloBanco[], pro: boolean): ModuloBanco[] =>
  modulos.filter(
    (m) => m.cat !== 'cannabis' && (!m.pro || pro) && (ex.mods ? ex.mods.includes(m.id) : !ex.cats || ex.cats.includes(m.cat)),
  );

export type PreguntaPool = PreguntaBanco & { mod: string };

export const poolDelExamen = (ex: Examen, modulos: readonly ModuloBanco[], pro: boolean): PreguntaPool[] =>
  modulosDelExamen(ex, modulos, pro).flatMap((m) => [...m.quiz, ...m.banco].map((q) => ({ ...q, mod: m.id })));

/** Pregunta de un examen ya armada: opciones mezcladas y `r`, el índice de la correcta (nunca sale del servidor antes de corregir). */
export type PreguntaExamen = { mod: string; p: string; o: string[]; r: number; d: Dificultad; e: string };

export type Azar = () => number;

export function barajar<T>(arr: readonly T[], azar: Azar = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Mezcla las 4 opciones en cada aparición: la posición de la correcta no se puede memorizar. */
export function armarPreguntaExamen(q: PreguntaPool, azar: Azar = Math.random): PreguntaExamen {
  const o = barajar([q.ok, ...q.no], azar);
  return { mod: q.mod, p: q.p, o, r: o.indexOf(q.ok), d: q.d, e: q.e };
}

/**
 * Sorteo estratificado (como el prototipo): 20 % básicas, 40 % intermedias y 40 % trampa, reparto parejo
 * entre módulos y primero las preguntas que no salieron en el intento anterior (`vistas`, por texto).
 */
export function sortearExamen(pool: readonly PreguntaPool[], n: number, vistas: ReadonlySet<string> = new Set(), azar: Azar = Math.random): PreguntaExamen[] {
  const ordenado = barajar(pool, azar).sort((a, b) => (vistas.has(a.p) ? 1 : 0) - (vistas.has(b.p) ? 1 : 0));
  const total = Math.min(n, ordenado.length);
  const objetivo: Record<Dificultad, number> = { 1: Math.max(1, Math.round(total * 0.2)), 2: 0, 3: Math.round(total * 0.4) };
  objetivo[2] = total - objetivo[1] - objetivo[3];
  const elegidas: PreguntaPool[] = [];
  const cuenta: Record<string, number> = {};
  for (const d of [3, 2, 1] as const) {
    const cand = ordenado.filter((q) => q.d === d);
    for (let k = 0; k < objetivo[d] && cand.length; k++) {
      let mejor = 0;
      for (let j = 1; j < cand.length; j++) if ((cuenta[cand[j]!.mod] ?? 0) < (cuenta[cand[mejor]!.mod] ?? 0)) mejor = j;
      const q = cand.splice(mejor, 1)[0]!;
      cuenta[q.mod] = (cuenta[q.mod] ?? 0) + 1;
      elegidas.push(q);
    }
  }
  while (elegidas.length < total) {
    const q = ordenado.find((x) => !elegidas.includes(x));
    if (!q) break;
    elegidas.push(q);
  }
  return barajar(elegidas, azar).map((q) => armarPreguntaExamen(q, azar));
}

export type ResultadoExamen = {
  /** 0 a 1. */
  pct: number;
  ac: number;
  er: number;
  /** "No lo sé" o sin responder. */
  nc: number;
  /** Aciertos y preguntas por módulo. */
  mods: Record<string, { ac: number; n: number }>;
  aprobado: boolean;
};

/** Puntaje con penalización: acierto +dificultad, error −dificultad/3, "No lo sé" (−1) o sin responder 0. */
export function puntuarExamen(preguntas: readonly Pick<PreguntaExamen, 'd' | 'r' | 'mod'>[], resp: readonly (number | null | undefined)[]): ResultadoExamen {
  let max = 0;
  let neto = 0;
  let ac = 0;
  let er = 0;
  let nc = 0;
  const mods: ResultadoExamen['mods'] = {};
  preguntas.forEach((q, i) => {
    max += q.d;
    const m = (mods[q.mod] ??= { ac: 0, n: 0 });
    m.n++;
    const r = resp[i];
    if (r == null || r < 0) nc++;
    else if (r === q.r) {
      neto += q.d;
      ac++;
      m.ac++;
    } else {
      neto -= q.d / 3;
      er++;
    }
  });
  const pct = max ? Math.max(0, neto) / max : 0;
  return { pct, ac, er, nc, mods, aprobado: pct >= APROBAR_EXAMEN - 1e-9 };
}

/** Módulos con menos del 70 % de aciertos, para repasar. */
export const modulosFlojos = (mods: ResultadoExamen['mods']): string[] =>
  Object.entries(mods)
    .filter(([, x]) => x.ac / x.n < UMBRAL_FLOJO)
    .map(([id]) => id);

/** Minutos del examen: uno por pregunta. */
export const minutosExamen = (preguntas: number): number => preguntas;

/* ---------- Lo que hace el servidor con un intento (puro, para poder probarlo) ---------- */

/** Pregunta como la ve el teléfono durante el examen: sin la correcta ni la explicación. */
export type PreguntaPublica = Pick<PreguntaExamen, 'mod' | 'p' | 'o' | 'd'>;

export const preguntasPublicas = (preguntas: readonly PreguntaExamen[]): PreguntaPublica[] =>
  preguntas.map(({ mod, p, o, d }) => ({ mod, p, o, d }));

/** Respuesta aceptada: el índice de una opción (0 a 3) o −1 ("No lo sé"). */
export const respuestaValida = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= -1 && (v as number) <= 3;

/** Margen para la demora de la red al responder justo antes del vencimiento. */
export const GRACIA_MS = 10_000;

export const vencido = (vence: string | Date, ahora: Date = new Date(), gracia = GRACIA_MS): boolean =>
  ahora.getTime() > new Date(vence).getTime() + gracia;

export type EstadoGuardado = {
  mejor: number;
  aprobado: boolean;
  fecha: string | null;
  puntos: number;
  hist: { f: string; pct: number; ok: boolean }[];
};

export type Cierre = ResultadoExamen & {
  /** Puntos ganados con este intento (solo la primera aprobación). */
  pts: number;
  /** Módulos para repasar. */
  flojos: string[];
};

/**
 * Corrige un intento y calcula el estado nuevo, como terminarExamen del prototipo: historial de los últimos
 * 10 resultados, mejor marca y, la primera vez que se aprueba, la fecha y los puntos del examen.
 */
export function cerrarIntento(
  ex: Examen,
  preguntas: readonly PreguntaExamen[],
  resp: readonly (number | null | undefined)[],
  previo: EstadoGuardado,
  ahora: Date,
  diaHoy: string,
): { cierre: Cierre; estado: EstadoGuardado } {
  const r = puntuarExamen(preguntas, resp);
  const pct = +r.pct.toFixed(3);
  const primera = r.aprobado && !previo.aprobado;
  const estado: EstadoGuardado = {
    mejor: Math.max(previo.mejor, pct),
    aprobado: previo.aprobado || r.aprobado,
    fecha: primera ? diaHoy : previo.fecha,
    puntos: primera ? ex.pts : previo.puntos,
    hist: [{ f: ahora.toISOString(), pct, ok: r.aprobado }, ...previo.hist].slice(0, 10),
  };
  return { cierre: { ...r, pts: primera ? ex.pts : 0, flojos: modulosFlojos(r.mods) }, estado };
}

/** Día en Argentina (AAAA-MM-DD), el mismo que usan los límites del servidor. */
export const diaArgentina = (d: Date = new Date()): string => d.toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });
