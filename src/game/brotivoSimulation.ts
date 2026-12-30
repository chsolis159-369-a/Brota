/**
 * Motor puro del jardín (D-67): fórmulas de crecimiento, cosecha y parcelas. Sin React, reloj ni azar propios.
 * Regla de base: ausentarse nunca castiga. El crecimiento no llega a 0 y nada se muere.
 */
import type { CropId, SeasonFit } from './crops';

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
/** Multiplicador de Brotes por cosechar 1, 2, 3 o 4 cultivos distintos en 12 h. */
export const COMBO_MULTIPLIER = [1, 1.05, 1.1, 1.2] as const;
export const MAX_COMBO = COMBO_MULTIPLIER.length;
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
/** Alcanza con uno de los tres, contado desde la última parcela abierta. */
export const MILESTONE_ROTATIONS = 2;
export const MILESTONE_LOG_ENTRIES = 1;
/** El encargo: problemas resueltos con la acción correcta. Se cumple jugando, sin usar la bitácora. */
export const MILESTONE_PROBLEMS = 2;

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

/** Las parcelas 4, 7, 10… piden además un hito. */
export const needsMilestone = (parcelNumber: number): boolean => parcelNumber >= 4 && (parcelNumber - 4) % 3 === 0;

export type UnlockCheck = {
  ok: boolean;
  parcelNumber: number;
  cost: number;
  missingBrotes: number;
  needsMilestone: boolean;
  milestoneMet: boolean;
  /** Lo primero que falta, para mostrarlo. */
  reason: 'max' | 'milestone' | 'brotes' | null;
};

/** Lo hecho desde que se abrió la última parcela. */
export type MilestoneProgress = { rotations: number; logEntries: number; problemsSolved: number };

export function canUnlockNextParcel(s: { parcels: number; brotes: number; sinceLastUnlock: MilestoneProgress }): UnlockCheck {
  const parcelNumber = s.parcels + 1;
  const cost = calculateParcelCost(parcelNumber);
  const missingBrotes = Math.max(0, cost - s.brotes);
  const gated = needsMilestone(parcelNumber);
  const milestoneMet = !gated || s.sinceLastUnlock.rotations >= MILESTONE_ROTATIONS || s.sinceLastUnlock.logEntries >= MILESTONE_LOG_ENTRIES || s.sinceLastUnlock.problemsSolved >= MILESTONE_PROBLEMS;
  const reason = parcelNumber > MAX_PARCELS ? 'max' : !milestoneMet ? 'milestone' : missingBrotes > 0 ? 'brotes' : null;
  return { ok: reason === null, parcelNumber, cost, missingBrotes, needsMilestone: gated, milestoneMet, reason };
}

export type HarvestRecord = { cropId: CropId; at: number };

/**
 * Cultivos distintos cosechados en las últimas 12 h, contando el que se cosecha ahora (de 1 a 4). Repetir uno que
 * ya estaba no es diversidad: vale 1. Sin esto, con muchas parcelas casi toda cosecha llevaba premio.
 */
export function computeComboCount(history: readonly HarvestRecord[], cropId: CropId, nowMs: number): number {
  const recent = history.filter((h) => h.at <= nowMs && nowMs - h.at < COMBO_WINDOW_MS).map((h) => h.cropId);
  return recent.includes(cropId) ? 1 : Math.min(MAX_COMBO, new Set(recent).size + 1);
}

/** Sin ningún cuidado, 0,9; con los tres distintos en el ciclo, 1,25. */
export const qualityFromCares = (distinctCares: number): Quality => (distinctCares <= 0 ? 'poor' : distinctCares >= 3 ? 'great' : 'good');

export type HarvestResult = { brotes: number; xp: number; seed: boolean; combo: number; quality: Quality; overripe: boolean; seal: boolean };

/** `rng` devuelve un número en [0, 1): se inyecta para probarlo y para que el reducer sea puro. */
export function harvestPlot(input: { baseBrotes: number; baseXp: number; quality: Quality; overripe: boolean; combo: number; sealActive: boolean }, rng: () => number): HarvestResult {
  const { quality, overripe, combo, sealActive } = input;
  const mult = QUALITY_MULTIPLIER[quality];
  const comboMult = COMBO_MULTIPLIER[Math.min(MAX_COMBO, Math.max(1, combo)) - 1]!;
  return {
    brotes: Math.round(input.baseBrotes * mult * comboMult * (overripe ? OVERRIPE_BROTES_MULTIPLIER : 1)),
    xp: Math.round(input.baseXp * mult * (sealActive ? SEAL_XP_MULTIPLIER : 1)),
    seed: rng() < BASE_SEED_CHANCE + (overripe ? OVERRIPE_SEED_BONUS : 0),
    combo,
    quality,
    overripe,
    seal: sealActive,
  };
}
