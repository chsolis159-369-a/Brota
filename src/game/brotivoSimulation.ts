/**
 * Motor puro del jardín (D-67): fórmulas de crecimiento, cosecha y parcelas. Sin React, reloj ni azar propios.
 * Regla de base: ausentarse nunca castiga. El crecimiento no llega a 0 y nada se muere.
 */
import { CROPS, type CropId, type SeasonFit } from './crops';

export type WaterState = 'dry' | 'normal' | 'optimal';
export type HealthState = 'stressed' | 'normal' | 'boosted';
export type PlotStage = 'empty' | 'growing' | 'ready' | 'overripe';
export type Quality = 'poor' | 'good' | 'great';

export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

/** Minutos sin abrir el jardín que cuentan como máximo (24 h). */
export const BASE_OFFLINE_CAP_MINUTES = 1440;
export const WATER_MULTIPLIER: Record<WaterState, number> = { dry: 0.55, normal: 1, optimal: 1.15 };
export const SEASON_MULTIPLIER: Record<SeasonFit, number> = { out_of_season: 0.75, neutral: 1, in_season: 1.25 };
export const HEALTH_MULTIPLIER: Record<HealthState, number> = { stressed: 0.65, normal: 1, boosted: 1.2 };
export const COMPANION_MULTIPLIER = 1.1;

export const QUALITY_MULTIPLIER: Record<Quality, number> = { poor: 0.9, good: 1, great: 1.25 };
/** Premio en Brotes por cosechar familias distintas en 12 h: nada en la primera, 8 % por cada otra y 24 % de tope. */
export const COMBO_STEP = 0.08;
export const COMBO_CAP = 0.24;
/** Con cuatro familias se llega al tope y el combo queda completo hasta que pasen las 12 h. */
export const COMBO_FULL = 1 + Math.round(COMBO_CAP / COMBO_STEP);
export const comboMultiplier = (families: number): number => 1 + Math.min(COMBO_CAP, COMBO_STEP * Math.max(0, families - 1));
export const COMBO_WINDOW_MS = 12 * HOUR_MS;
export const SEAL_XP_MULTIPLIER = 1.2;
export const OVERRIPE_BROTES_MULTIPLIER = 0.8;
/** Horas reales desde que está lista hasta que se pasa: volver a las 48 h todavía llega a tiempo. */
export const OVERRIPE_AFTER_MS = 2 * DAY_MS;
export const BASE_SEED_CHANCE = 0.15;
export const OVERRIPE_SEED_BONUS = 0.15;

export const STARTING_PARCELS = 2;
export const MAX_PARCELS = 12;
export const PARCEL_BASE_COST = 120;
export const PARCEL_COST_FACTOR = 1.38;
/** Desde la parcela 4, cada una suma además un 8 %. */
export const PARCEL_PENALTY_FROM = 4;
export const PARCEL_PENALTY_STEP = 0.08;
/** Lo hecho desde que se abrió la última parcela, o lo que pide un hito. */
export type Milestone = { rotations: number; realLogs: number; families: number; resolutions: number };
/**
 * Hitos por parcela. Alcanza con uno: rotaciones, registros reales, o familias distintas cosechadas (con problemas
 * resueltos en la 7 y la 10). Lo tercero se cumple jugando, sin usar la bitácora.
 */
export const MILESTONES: Partial<Record<number, Milestone>> = {
  4: { rotations: 2, realLogs: 1, families: 3, resolutions: 0 },
  7: { rotations: 4, realLogs: 2, families: 5, resolutions: 1 },
  10: { rotations: 6, realLogs: 3, families: 7, resolutions: 2 },
};

export type GrowthInput = {
  elapsedMinutes: number;
  water: WaterState;
  season: SeasonFit;
  health: HealthState;
  hasCompanion?: boolean;
  baseOfflineCapMinutes?: number;
};

/** Crecimiento por minuto real, con todos los multiplicadores. Nunca es 0. */
export function growthRate({ water, season, health, hasCompanion = false }: Omit<GrowthInput, 'elapsedMinutes' | 'baseOfflineCapMinutes'>): number {
  return WATER_MULTIPLIER[water] * SEASON_MULTIPLIER[season] * HEALTH_MULTIPLIER[health] * (hasCompanion ? COMPANION_MULTIPLIER : 1);
}

/** min(transcurrido, tope) × riego × estación × salud (con la sinergia de las compañeras). */
export function computeEffectiveMinutes({ elapsedMinutes, baseOfflineCapMinutes = BASE_OFFLINE_CAP_MINUTES, ...state }: GrowthInput): number {
  if (!(elapsedMinutes > 0)) return 0;
  return Math.min(elapsedMinutes, baseOfflineCapMinutes) * growthRate(state);
}

export function plotStage(plot: { cropId: CropId | null; readyAt: number | null }, nowMs: number): PlotStage {
  if (!plot.cropId) return 'empty';
  if (plot.readyAt === null) return 'growing';
  return nowMs - plot.readyAt >= OVERRIPE_AFTER_MS ? 'overripe' : 'ready';
}

/** Costo de la parcela número `parcelNumber` (la 3 es la primera que se compra), redondeado a 10. */
export function calculateParcelCost(parcelNumber: number): number {
  const penalty = 1 + PARCEL_PENALTY_STEP * Math.max(0, parcelNumber - PARCEL_PENALTY_FROM + 1);
  const raw = PARCEL_BASE_COST * PARCEL_COST_FACTOR ** Math.max(0, parcelNumber - STARTING_PARCELS - 1) * penalty;
  return Math.round(raw / 10) * 10;
}

export const milestoneMet = (done: Milestone, goal: Milestone): boolean =>
  done.rotations >= goal.rotations || done.realLogs >= goal.realLogs || (done.families >= goal.families && done.resolutions >= goal.resolutions);

export type UnlockCheck = {
  ok: boolean;
  parcelNumber: number;
  cost: number;
  missingBrotes: number;
  /** El hito que pide, o null si alcanza con Brotes. */
  milestone: Milestone | null;
  milestoneMet: boolean;
  /** Lo primero que falta, para mostrarlo. */
  reason: 'max' | 'milestone' | 'brotes' | null;
};

export function canUnlockNextParcel(s: { parcels: number; brotes: number; sinceLastUnlock: Milestone }): UnlockCheck {
  const parcelNumber = s.parcels + 1;
  const cost = calculateParcelCost(parcelNumber);
  const missingBrotes = Math.max(0, cost - s.brotes);
  const milestone = MILESTONES[parcelNumber] ?? null;
  const met = !milestone || milestoneMet(s.sinceLastUnlock, milestone);
  const reason = parcelNumber > MAX_PARCELS ? 'max' : !met ? 'milestone' : missingBrotes > 0 ? 'brotes' : null;
  return { ok: reason === null, parcelNumber, cost, missingBrotes, milestone, milestoneMet: met, reason };
}

export type HarvestRecord = { cropId: CropId; at: number };

/**
 * Familias distintas cosechadas en las últimas 12 h, contando la que se cosecha ahora. Repetir una que ya estaba no
 * es diversidad, y con el combo completo tampoco hay más: vale 1. Sin eso, con muchas parcelas casi toda cosecha
 * llevaba premio (docs/jardin.md).
 */
export function computeComboCount(history: readonly HarvestRecord[], cropId: CropId, nowMs: number): number {
  const recent = new Set(history.filter((h) => h.at <= nowMs && nowMs - h.at < COMBO_WINDOW_MS).map((h) => CROPS[h.cropId].family));
  return recent.has(CROPS[cropId].family) || recent.size >= COMBO_FULL ? 1 : recent.size + 1;
}

/** Sin ningún cuidado, 0,9; con los tres distintos en el ciclo, 1,25. */
export const qualityFromCares = (distinctCares: number): Quality => (distinctCares <= 0 ? 'poor' : distinctCares >= 3 ? 'great' : 'good');

export type HarvestResult = { brotes: number; xp: number; seed: boolean; combo: number; quality: Quality; overripe: boolean; seal: boolean };

/** `rng` devuelve un número en [0, 1): se inyecta para probarlo y para que el reducer sea puro. */
export function harvestPlot(input: { baseBrotes: number; baseXp: number; quality: Quality; overripe: boolean; combo: number; sealActive: boolean }, rng: () => number): HarvestResult {
  const { quality, overripe, combo, sealActive } = input;
  const mult = QUALITY_MULTIPLIER[quality];
  return {
    brotes: Math.round(input.baseBrotes * mult * comboMultiplier(combo) * (overripe ? OVERRIPE_BROTES_MULTIPLIER : 1)),
    xp: Math.round(input.baseXp * mult * (sealActive ? SEAL_XP_MULTIPLIER : 1)),
    seed: rng() < BASE_SEED_CHANCE + (overripe ? OVERRIPE_SEED_BONUS : 0),
    combo,
    quality,
    overripe,
    seal: sealActive,
  };
}
