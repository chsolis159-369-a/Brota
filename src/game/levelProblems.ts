/**
 * Niveles del jardín y sus problemas (D-68). Lógica pura: qué pasa, por qué, cómo se resuelve y cuánto frena.
 * Los textos son claves de `jardin.problemas.*` (cinco idiomas).
 *
 * El contenido sale de content/modulos.json: encharcamiento y raíces sin oxígeno (sustratos y drenaje), repetir la
 * familia (`rotacion`), bordes quemados por exceso de luz, oídio con humedad y poca ventilación, revisar el envés
 * (plagas), podredumbre apical por falta de calcio y riego irregular (banco de diagnóstico), y acolchado para que la
 * tierra se seque menos. Las duraciones y los premios son del juego.
 */
import type { CropFamily, Season } from './crops';

export const RECOMMENDED_ACTIONS = ['water_schedule', 'drainage', 'prune', 'compost', 'shade', 'rotate'] as const;
export type RecommendedAction = (typeof RECOMMENDED_ACTIONS)[number];
export const PROBLEM_IDS = ['dry_pot', 'waterlogged', 'tired_soil', 'sunscald', 'humid_fungus', 'blossom_rot', 'pests'] as const;
export type ProblemId = (typeof PROBLEM_IDS)[number];

export type Problem = {
  problemId: ProblemId;
  symptomLabel: `jardin.problemas.${ProblemId}.que`;
  whyExplanation: `jardin.problemas.${ProblemId}.porque`;
  /** La primera lo resuelve; las demás alivian a medias. */
  recommendedActions: readonly [RecommendedAction, ...RecommendedAction[]];
  /** Horas que frena como máximo, se resuelva o no. */
  maxPenaltyHours: number;
  /** Aparece cuando la planta llega a esta parte de su crecimiento. */
  onset: number;
  /** Al resolverlo: los minutos de crecimiento devuelven por lo menos lo que frenó. */
  recoveryBonus: { xp: number; growthMinutes: number };
};

/** Tope de cualquier freno. */
export const MAX_PENALTY_HOURS = 12;

const problem = (problemId: ProblemId, recommendedActions: Problem['recommendedActions'], maxPenaltyHours: number, xp: number, growthMinutes: number, onset = 0.35): Problem => ({
  problemId,
  symptomLabel: `jardin.problemas.${problemId}.que`,
  whyExplanation: `jardin.problemas.${problemId}.porque`,
  recommendedActions,
  maxPenaltyHours,
  onset,
  recoveryBonus: { xp, growthMinutes },
});

export const PROBLEMS: Record<ProblemId, Problem> = {
  dry_pot: problem('dry_pot', ['water_schedule', 'shade'], 4, 6, 90),
  waterlogged: problem('waterlogged', ['drainage'], 6, 8, 130),
  tired_soil: problem('tired_soil', ['compost', 'rotate'], 8, 10, 170),
  sunscald: problem('sunscald', ['shade', 'water_schedule'], 8, 10, 170),
  humid_fungus: problem('humid_fungus', ['prune', 'drainage'], 10, 12, 215),
  // En el fruto: aparece más tarde.
  blossom_rot: problem('blossom_rot', ['water_schedule', 'compost'], 12, 12, 260, 0.6),
  pests: problem('pests', ['prune', 'rotate'], 12, 12, 260),
};

export type LevelName = 'balcon' | 'patio' | 'cantero' | 'tunel' | 'invernadero';
export type GardenLevel = { level: number; name: LevelName; minXp: number; problem: Problem };

/** Cada nivel suma su problema a los de antes. */
export const LEVELS: readonly GardenLevel[] = [
  { level: 1, name: 'balcon', minXp: 0, problem: PROBLEMS.dry_pot },
  { level: 2, name: 'patio', minXp: 200, problem: PROBLEMS.waterlogged },
  { level: 3, name: 'cantero', minXp: 600, problem: PROBLEMS.tired_soil },
  { level: 4, name: 'tunel', minXp: 1200, problem: PROBLEMS.sunscald },
  { level: 5, name: 'invernadero', minXp: 2200, problem: PROBLEMS.humid_fungus },
];
/** Después del 5, un nivel más cada tanta experiencia, siempre en el invernadero. */
export const XP_PER_EXTRA_LEVEL = 1500;

/** `progress`: experiencia sobre la que pide el nivel que sigue, como se muestra («340 / 600»). */
export type LevelStatus = { level: number; name: LevelName; nextXp: number; progress: number; nextName: LevelName };

export function levelAt(xp: number): LevelStatus {
  const last = LEVELS[LEVELS.length - 1]!;
  if (xp >= last.minXp) {
    const extra = Math.floor((xp - last.minXp) / XP_PER_EXTRA_LEVEL);
    const from = last.minXp + extra * XP_PER_EXTRA_LEVEL;
    return { level: last.level + extra, name: last.name, nextXp: from + XP_PER_EXTRA_LEVEL, progress: xp / (from + XP_PER_EXTRA_LEVEL), nextName: last.name };
  }
  const i = LEVELS.findIndex((l, n) => xp < LEVELS[n + 1]!.minXp);
  const here = LEVELS[i]!;
  const next = LEVELS[i + 1]!;
  return { level: here.level, name: here.name, nextXp: next.minXp, progress: xp / next.minXp, nextName: next.name };
}

/** Probabilidad de que una siembra traiga un problema de su nivel (a partir del 2). */
export const PROBLEM_CHANCE = 0.5;

/**
 * El problema que traerá una siembra, o null. Repetir la familia lo causa siempre; el resto depende de `roll`
 * (en [0, 1)). La tierra seca no se sortea: aparece sola cuando falta riego.
 */
export function planProblem(input: { level: number; family: CropFamily; lastFamily: CropFamily | null; season: Season; roll: number }): ProblemId | null {
  const { level, family, lastFamily, season, roll } = input;
  if (level >= 3 && lastFamily === family) return 'tired_soil';
  const pool: ProblemId[] = [];
  if (level >= 2) pool.push('waterlogged');
  if (level >= 3 && family === 'solanaceae') pool.push('blossom_rot');
  if (level >= 4 && (season === 'spring' || season === 'summer')) pool.push('sunscald');
  if (level >= 5) pool.push('humid_fungus');
  if (!pool.length || !(roll < PROBLEM_CHANCE)) return null;
  return pool[Math.min(pool.length - 1, Math.floor((Math.max(0, roll) / PROBLEM_CHANCE) * pool.length))]!;
}

export type Resolution = 'solved' | 'partial' | 'wrong';

export function resolveAction(id: ProblemId, action: RecommendedAction): Resolution {
  const [best, ...others] = PROBLEMS[id].recommendedActions;
  if (action === best) return 'solved';
  return others.includes(action) ? 'partial' : 'wrong';
}

/** Lo que se puede elegir al traer una foto del guía. «Tierra cansada» no: depende de lo plantado en el jardín. */
export const PHOTO_PROBLEM_IDS: readonly ProblemId[] = PROBLEM_IDS.filter((id) => id !== 'tired_soil');
/** La pudrición apical es del fruto: solo en tomate y morrón. */
export const problemFits = (id: ProblemId, family: CropFamily): boolean => id !== 'blossom_rot' || family === 'solanaceae';
