/**
 * Estado del jardín y sus acciones (D-67). Reducer puro: el reloj y el azar llegan en la acción. Una acción que no
 * corresponde devuelve el mismo estado (misma referencia), así no guarda ni vuelve a dibujar nada.
 */
import {
  BASE_OFFLINE_CAP_MINUTES,
  canUnlockNextParcel,
  COMBO_WINDOW_MS,
  computeComboCount,
  computeEffectiveMinutes,
  DAY_MS,
  growthRate,
  harvestPlot,
  HOUR_MS,
  MAX_PARCELS,
  MINUTE_MS,
  plotStage,
  qualityFromCares,
  SEAL_XP_MULTIPLIER,
  STARTING_PARCELS,
  type HarvestRecord,
  type HarvestResult,
  type HealthState,
  type Milestone,
  type WaterState,
} from './brotivoSimulation';
import { areCompanions, CROP_FAMILIES, CROP_IDS, CROPS, isCropId, seasonAt, seasonFit, type CropFamily, type CropId } from './crops';
import { levelAt, MAX_PENALTY_HOURS, PHOTO_PROBLEM_IDS, planProblem, PROBLEM_IDS, problemFits, PROBLEMS, resolveAction, type ProblemId, type RecommendedAction, type Resolution } from './levelProblems';
import { hoyStr } from '@/reglas/fechas';

export const CURRENT_SCHEMA_VERSION = 2;
export const STARTING_BROTES = 30;
export const COMPOST_COST = 10;
/** Desde el nivel 2 hay compostera: el compost cuesta la mitad. */
export const COMPOSTER_LEVEL = 2;
export const WATER_OPTIMAL_MS = 8 * HOUR_MS;
export const WATER_DRY_MS = DAY_MS;
export const BOOST_MS = 12 * HOUR_MS;
export const SEAL_MS = DAY_MS;
/** Entradas de la bitácora recordadas para no contarlas dos veces. */
const MAX_ENTRY_IDS = 500;

export const CARES = ['water', 'prune', 'compost'] as const;
export type Care = (typeof CARES)[number];
/** Todo lo que se puede aplicar. Lo que no es un cuidado básico solo sirve con un problema a la vista. */
export const CARE_ACTIONS = [...CARES, 'prune_compost', 'drainage', 'shade', 'rotate'] as const;
export type CareAction = (typeof CARE_ACTIONS)[number];
type SingleCare = Exclude<CareAction, 'prune_compost'>;
const partsOf = (care: CareAction): SingleCare[] => (care === 'prune_compost' ? ['prune', 'compost'] : [care]);
export const fromRecommended = (action: RecommendedAction): CareAction => (action === 'water_schedule' ? 'water' : action);

/** Si lo aplicado resuelve el problema. «Podar y abonar» vale lo que la mejor de las dos. */
export function resolveCare(id: ProblemId, care: CareAction): Resolution {
  const results = partsOf(care).map((part) => resolveAction(id, part === 'water' ? 'water_schedule' : part));
  return results.includes('solved') ? 'solved' : results.includes('partial') ? 'partial' : 'wrong';
}
const isBasicCare = (care: CareAction): care is Care => (CARES as readonly string[]).includes(care);

const PROBLEM_SOURCES = ['level', 'journal', 'photo'] as const;
export type ActiveProblem = {
  id: ProblemId;
  since: number;
  source: (typeof PROBLEM_SOURCES)[number];
  /** Lo que ya se probó sin resolverlo: la última es la pista que se muestra. */
  tried: CareAction[];
};

export type Plot = {
  id: string;
  cropId: CropId | null;
  /** Minutos efectivos acumulados. */
  growth: number;
  wateredAt: number;
  boostedUntil: number;
  stressedUntil: number;
  /** Cuidados distintos de este ciclo: definen la calidad. */
  cares: Care[];
  readyAt: number | null;
  lastFamily: CropFamily | null;
  /** Hay una compañera en una parcela vecina. Se recalcula al plantar, cosechar y migrar. */
  companion: boolean;
  problem: ActiveProblem | null;
  /** El problema sorteado al plantar, que aparece más adelante. */
  planned: ProblemId | null;
  /** Uno por siembra, para que cuidar no sea una seguidilla de alarmas. */
  hadProblem: boolean;
  /** Ya dio premio en esta siembra: anotar muchas plagas no suma experiencia sin fin. */
  rewarded: boolean;
};

export type FamilyCounts = Partial<Record<CropFamily, number>>;

export type GardenState = {
  schemaVersion: typeof CURRENT_SCHEMA_VERSION;
  brotes: number;
  xp: number;
  plots: Plot[];
  seeds: Partial<Record<CropId, number>>;
  harvests: HarvestRecord[];
  completedRotations: number;
  realLogEntriesLinked: number;
  entryIds: string[];
  problemsSolved: number;
  /** Cosechas de cada familia. */
  familyHarvests: FamilyCounts;
  /** Los contadores cuando se abrió la última parcela: el hito siguiente cuenta desde acá. */
  rotationsAtLastUnlock: number;
  realLogsAtLastUnlock: number;
  resolutionsAtLastUnlock: number;
  distinctFamiliesAtLastUnlock: FamilyCounts;
  /** Último día local con una cosecha: la primera de cada día no lleva combo. */
  lastHarvestDay: string | null;
  /** Último día local (AAAA-MM-DD) que dio un Sello de Huerta. */
  lastSealDay: string | null;
  sealUntil: number;
  lastTickAt: number;
  lastHarvest: (HarvestResult & { plotId: string; cropId: CropId; at: number }) | null;
  /** Cómo salió el último intento con un problema, para contarlo en la ficha. No se guarda. */
  lastResolution: { plotId: string; problemId: ProblemId; outcome: Resolution; action: CareAction; xp: number; growthMinutes: number } | null;
};

export const REAL_LOG_KINDS = ['water', 'prune', 'fertilize', 'pest', 'diagnosis', 'note'] as const;
export type RealLogKind = (typeof REAL_LOG_KINDS)[number];

export type GardenAction =
  | { type: 'TICK'; now: number }
  /** `roll`: número en [0, 1) para el problema que traerá. */
  | { type: 'PLANT_CROP'; now: number; plotId: string; cropId: CropId; roll: number }
  | { type: 'APPLY_CARE'; now: number; plotId: string; care: CareAction }
  /** `roll`: número en [0, 1) para la semilla. */
  | { type: 'HARVEST_PLOT'; now: number; plotId: string; roll: number }
  | { type: 'UNLOCK_NEXT_PARCEL'; now: number }
  | { type: 'SYNC_REAL_LOG'; now: number; entryId: string; kind: RealLogKind; localDay: string; linkedPlotId?: string }
  /** Una foto del guía llevada a una parcela, una vez por foto: con un problema para practicar, o (null) un impulso. */
  | { type: 'LINK_PHOTO_PROBLEM'; now: number; entryId: string; plotId: string; problemId: ProblemId | null };

const emptyPlot = (index: number): Plot => ({ id: `p${index + 1}`, cropId: null, growth: 0, wateredAt: 0, boostedUntil: 0, stressedUntil: 0, cares: [], readyAt: null, lastFamily: null, companion: false, problem: null, planned: null, hadProblem: false, rewarded: false });

export const createGarden = (now: number): GardenState => ({
  schemaVersion: CURRENT_SCHEMA_VERSION,
  brotes: STARTING_BROTES,
  xp: 0,
  plots: Array.from({ length: STARTING_PARCELS }, (_, i) => emptyPlot(i)),
  seeds: {},
  harvests: [],
  completedRotations: 0,
  realLogEntriesLinked: 0,
  entryIds: [],
  problemsSolved: 0,
  familyHarvests: {},
  rotationsAtLastUnlock: 0,
  realLogsAtLastUnlock: 0,
  resolutionsAtLastUnlock: 0,
  distinctFamiliesAtLastUnlock: {},
  lastHarvestDay: null,
  lastSealDay: null,
  sealUntil: 0,
  lastTickAt: now,
  lastHarvest: null,
  lastResolution: null,
});

/* ---------- Consultas ---------- */

export const waterStateAt = (p: Plot, t: number): WaterState => (t < p.wateredAt + WATER_OPTIMAL_MS ? 'optimal' : t < p.wateredAt + WATER_DRY_MS ? 'normal' : 'dry');
export const healthStateAt = (p: Plot, t: number): HealthState => (t < p.stressedUntil ? 'stressed' : t < p.boostedUntil ? 'boosted' : 'normal');
export const isSealActive = (s: GardenState, now: number): boolean => now < s.sealUntil;
export const progressOf = (p: Plot): number => (p.cropId ? Math.min(1, p.growth / CROPS[p.cropId].growthMinutes) : 0);
export const plantCostOf = (s: GardenState, id: CropId): number => ((s.seeds[id] ?? 0) > 0 ? 0 : CROPS[id].plantCost);

const rateAt = (p: Plot, cropId: CropId, t: number, seasonMs: number) => ({
  water: waterStateAt(p, t),
  health: healthStateAt(p, t),
  season: seasonFit(CROPS[cropId], seasonAt(seasonMs)),
  hasCompanion: p.companion,
});

/** Minutos reales que faltan al ritmo de ahora (null si no está creciendo). */
export function minutesLeft(p: Plot, now: number): number | null {
  if (!p.cropId || p.readyAt !== null) return null;
  return Math.ceil((CROPS[p.cropId].growthMinutes - p.growth) / growthRate(rateAt(p, p.cropId, now, now)));
}

export const hasComposter = (s: GardenState): boolean => levelAt(s.xp).level >= COMPOSTER_LEVEL;
export const compostCostOf = (s: GardenState): number => (hasComposter(s) ? COMPOST_COST / 2 : COMPOST_COST);

export type CareBlock = 'not_growing' | 'wet' | 'done' | 'brotes' | 'tried' | 'not_needed';

function basicBlock(s: GardenState, p: Plot, care: Care, now: number): CareBlock | null {
  if (care === 'water') return waterStateAt(p, now) === 'optimal' ? 'wet' : null;
  if (p.cares.includes(care)) return 'done';
  return care === 'compost' && s.brotes < compostCostOf(s) ? 'brotes' : null;
}

/** Por qué no se puede aplicar algo, o null si se puede. Con un problema a la vista se puede probar todo una vez. */
export function careBlock(s: GardenState, p: Plot, care: CareAction, now: number): CareBlock | null {
  if (!p.cropId || p.readyAt !== null) return 'not_growing';
  if (!p.problem) return isBasicCare(care) ? basicBlock(s, p, care, now) : 'not_needed';
  if (p.problem.tried.includes(care)) return 'tried';
  const paysCompost = (care === 'compost' && resolveCare(p.problem.id, care) === 'solved') || (care === 'prune_compost' && !p.cares.includes('compost'));
  return paysCompost && s.brotes < compostCostOf(s) ? 'brotes' : null;
}

/** Lo hecho desde que se abrió la última parcela. */
export const milestoneProgress = (s: GardenState): Milestone => ({
  rotations: s.completedRotations - s.rotationsAtLastUnlock,
  realLogs: s.realLogEntriesLinked - s.realLogsAtLastUnlock,
  families: CROP_FAMILIES.filter((f) => (s.familyHarvests[f] ?? 0) > (s.distinctFamiliesAtLastUnlock[f] ?? 0)).length,
  resolutions: s.problemsSolved - s.resolutionsAtLastUnlock,
});

export const nextParcel = (s: GardenState) => canUnlockNextParcel({ parcels: s.plots.length, brotes: s.brotes, sinceLastUnlock: milestoneProgress(s) });

/** Parcela en crecimiento con ese cultivo, para vincularla con la bitácora. */
export const findPlotFor = (s: GardenState, cropId: CropId | null): string | undefined => (cropId ? s.plots.find((p) => p.cropId === cropId && p.readyAt === null)?.id : undefined);

/* ---------- Avance del tiempo ---------- */

/** Vecinas de una parcela: la anterior y la siguiente, que en la escena quedan en zigzag, una al lado de la otra. */
export function neighborIndexes(i: number, total: number): number[] {
  return [i - 1, i + 1].filter((n) => n >= 0 && n < total);
}

function withCompanions(plots: Plot[]): Plot[] {
  return plots.map((p, i) => {
    const companion = !!p.cropId && neighborIndexes(i, plots.length).some((n) => !!plots[n]!.cropId && areCompanions(p.cropId!, plots[n]!.cropId!));
    return companion === p.companion ? p : { ...p, companion };
  });
}

/** Si hay que dibujar el lazo entre una parcela y la siguiente. */
export function linkedWithNext(plots: readonly Plot[], i: number): boolean {
  const [a, b] = [plots[i]?.cropId, plots[i + 1]?.cropId];
  return !!a && !!b && areCompanions(a, b);
}

function startProblem(p: Plot, id: ProblemId, since: number, source: ActiveProblem['source']): Plot {
  return {
    ...p,
    problem: { id, since, source, tried: [] },
    planned: null,
    hadProblem: true,
    stressedUntil: since + PROBLEMS[id].maxPenaltyHours * HOUR_MS,
    // La tierra acompaña lo que dice la ficha.
    wateredAt: id === 'waterlogged' ? Math.max(p.wateredAt, since) : id === 'dry_pot' ? Math.min(p.wateredAt, since - WATER_DRY_MS) : p.wateredAt,
  };
}

/** El problema que ya corresponde a esta hora, si todavía no hubo uno en la siembra. */
function dueProblem(p: Plot, t: number): Plot {
  if (!p.cropId || p.readyAt !== null || p.hadProblem) return p;
  if (p.planned && p.growth >= PROBLEMS[p.planned].onset * CROPS[p.cropId].growthMinutes) return startProblem(p, p.planned, t, 'level');
  const dryAt = p.wateredAt + WATER_DRY_MS;
  return t >= dryAt ? startProblem(p, 'dry_pot', dryAt, 'level') : p;
}

/**
 * Suma el crecimiento de `from` a `to` por tramos: corta donde cambia el riego o la salud y donde aparece un
 * problema. Así da lo mismo un solo TICK largo que muchos cortos, y abrir la app a cada rato no rinde más.
 */
function growPlot(p: Plot, from: number, to: number, now: number): Plot {
  if (!p.cropId || p.readyAt !== null) return p;
  const target = CROPS[p.cropId].growthMinutes;
  let cur = dueProblem(p, from);
  let t = from;
  while (t < to) {
    const start = t;
    const conditions = rateAt(cur, p.cropId, start, now);
    const end = Math.min(to, ...[cur.wateredAt + WATER_OPTIMAL_MS, cur.wateredAt + WATER_DRY_MS, cur.boostedUntil, cur.stressedUntil].filter((x) => x > start));
    const goal = cur.planned ? PROBLEMS[cur.planned].onset * target : target;
    const reachedAt = start + ((goal - cur.growth) / growthRate(conditions)) * MINUTE_MS;
    if (reachedAt <= end) {
      if (!cur.planned) return { ...cur, growth: target, readyAt: Math.round(reachedAt), problem: null };
      cur = dueProblem({ ...cur, growth: goal }, reachedAt);
      t = Math.max(start, reachedAt);
      continue;
    }
    cur = dueProblem({ ...cur, growth: cur.growth + computeEffectiveMinutes({ ...conditions, elapsedMinutes: (end - start) / MINUTE_MS }) }, end);
    t = end;
  }
  // Lo que pasó más allá del tope sin conexión: el problema se ve, pero su freno ya corrió.
  return dueProblem(cur, now);
}

function tick(s: GardenState, now: number): GardenState {
  const rawDeltaMs = now - s.lastTickAt;
  if (!Number.isFinite(rawDeltaMs)) return s;
  if (rawDeltaMs <= 0) {
    // Un retroceso no hace crecer ni descuenta. Si es de más de un día (reloj mal puesto que se corrigió), se
    // vuelve a anclar: si no, el jardín quedaría congelado hasta alcanzar la fecha equivocada.
    if (rawDeltaMs >= -DAY_MS) return s;
    const cap = (t: number) => Math.min(t, now);
    return {
      ...s,
      lastTickAt: now,
      sealUntil: Math.min(s.sealUntil, now + SEAL_MS),
      lastSealDay: null,
      lastHarvestDay: null,
      harvests: s.harvests.map((h) => ({ ...h, at: cap(h.at) })),
      plots: s.plots.map((p) => ({
        ...p,
        wateredAt: cap(p.wateredAt),
        readyAt: p.readyAt === null ? null : cap(p.readyAt),
        boostedUntil: Math.min(p.boostedUntil, now + BOOST_MS),
        stressedUntil: Math.min(p.stressedUntil, now + MAX_PENALTY_HOURS * HOUR_MS),
        problem: p.problem && { ...p.problem, since: cap(p.problem.since) },
      })),
    };
  }
  const to = Math.min(now, s.lastTickAt + BASE_OFFLINE_CAP_MINUTES * MINUTE_MS);
  return { ...s, lastTickAt: now, plots: s.plots.map((p) => growPlot(p, s.lastTickAt, to, now)) };
}

/* ---------- Acciones ---------- */

const setPlot = (s: GardenState, id: string, change: (p: Plot) => Plot): GardenState => ({ ...s, plots: s.plots.map((p) => (p.id === id ? change(p) : p)) });

const applyCare = (p: Plot, care: Care, now: number): Plot => ({
  ...p,
  cares: p.cares.includes(care) ? p.cares : [...p.cares, care],
  ...(care === 'water' ? { wateredAt: now } : { boostedUntil: now + BOOST_MS }),
});

/**
 * Aplica un cuidado y, si hay un problema, ve si era lo que hacía falta. Nada empeora: lo que no sirve deja una
 * pista. `fromLog`: viene de la bitácora; no cuesta Brotes, no se bloquea y no deja pistas.
 */
function treat(s: GardenState, plot: Plot, care: CareAction, now: number, fromLog: boolean): GardenState {
  if (!plot.cropId || plot.readyAt !== null) return s;
  const basics = partsOf(care).filter(isBasicCare).filter((part) => fromLog || basicBlock(s, plot, part, now) === null);
  const outcome = plot.problem ? resolveCare(plot.problem.id, care) : null;
  const cared = basics.reduce((p, part) => applyCare(p, part, now), plot);
  const pays = !fromLog && (basics.includes('compost') || (care === 'compost' && outcome === 'solved'));
  const base = { ...s, brotes: s.brotes - (pays ? compostCostOf(s) : 0) };
  if (!plot.problem || outcome === null) return basics.length ? setPlot(base, plot.id, () => cared) : s;

  const problemId = plot.problem.id;
  if (outcome === 'solved') {
    const { recoveryBonus } = PROBLEMS[problemId];
    const target = CROPS[plot.cropId].growthMinutes;
    const growth = Math.min(target, cared.growth + recoveryBonus.growthMinutes);
    const xp = plot.rewarded ? 0 : Math.round(recoveryBonus.xp * (isSealActive(s, now) ? SEAL_XP_MULTIPLIER : 1));
    return {
      ...setPlot(base, plot.id, () => ({ ...cared, growth, readyAt: growth >= target ? now : null, problem: null, stressedUntil: 0, boostedUntil: now + BOOST_MS, rewarded: true })),
      xp: s.xp + xp,
      problemsSolved: s.problemsSolved + (plot.rewarded ? 0 : 1),
      lastResolution: { plotId: plot.id, problemId, outcome, action: care, xp, growthMinutes: Math.round(growth - cared.growth) },
    };
  }
  if (fromLog) return basics.length ? setPlot(base, plot.id, () => cared) : s;
  // A medias, el freno que queda dura la mitad.
  const stressedUntil = outcome === 'partial' && plot.stressedUntil > now ? now + (plot.stressedUntil - now) / 2 : plot.stressedUntil;
  return {
    ...setPlot(base, plot.id, () => ({ ...cared, stressedUntil, problem: { ...plot.problem!, tried: [...plot.problem!.tried, care] } })),
    lastResolution: { plotId: plot.id, problemId, outcome, action: care, xp: 0, growthMinutes: 0 },
  };
}

const LOG_CARE: Partial<Record<RealLogKind, Care>> = { water: 'water', prune: 'prune', fertilize: 'compost' };

/** Un problema que contó la persona. No pisa otro que ya esté a la vista. */
const reportProblem = (p: Plot, id: ProblemId, now: number, source: ActiveProblem['source']): Plot => (!p.cropId || p.readyAt !== null || p.problem ? p : startProblem(p, id, now, source));

export function gardenReducer(previous: GardenState, action: GardenAction): GardenState {
  // Primero se pone al día el tiempo, con las condiciones de antes; después, la acción.
  const s = tick(previous, action.now);
  // Con el reloj apenas atrasado, la acción vale igual y usa la última hora conocida.
  const now = Math.max(action.now, s.lastTickAt);
  switch (action.type) {
    case 'TICK':
      return s;

    case 'PLANT_CROP': {
      const plot = s.plots.find((p) => p.id === action.plotId);
      const cost = plantCostOf(s, action.cropId);
      if (!plot || plot.cropId || s.brotes < cost) return previous;
      const seeds = s.seeds[action.cropId] ?? 0;
      const planned = planProblem({ level: levelAt(s.xp).level, family: CROPS[action.cropId].family, lastFamily: plot.lastFamily, season: seasonAt(now), roll: action.roll });
      const planted = setPlot(s, plot.id, (p) => ({ ...emptyPlot(0), id: p.id, lastFamily: p.lastFamily, cropId: action.cropId, wateredAt: now - WATER_OPTIMAL_MS, planned }));
      return { ...planted, plots: withCompanions(planted.plots), brotes: s.brotes - cost, seeds: seeds > 0 ? { ...s.seeds, [action.cropId]: seeds - 1 } : s.seeds };
    }

    case 'APPLY_CARE': {
      const plot = s.plots.find((p) => p.id === action.plotId);
      if (!plot || careBlock(s, plot, action.care, now)) return previous;
      return treat(s, plot, action.care, now, false);
    }

    case 'HARVEST_PLOT': {
      const plot = s.plots.find((p) => p.id === action.plotId);
      if (!plot?.cropId || plot.readyAt === null) return previous;
      const crop = CROPS[plot.cropId];
      const today = hoyStr(new Date(now));
      const result = harvestPlot(
        {
          baseBrotes: crop.baseBrotes,
          baseXp: crop.baseXp,
          quality: qualityFromCares(plot.cares.length),
          overripe: plotStage(plot, now) === 'overripe',
          combo: s.lastHarvestDay === today ? computeComboCount(s.harvests, crop.id, now) : 1,
          sealActive: isSealActive(s, now),
        },
        () => action.roll,
      );
      const freed = setPlot(s, plot.id, (p) => ({ ...emptyPlot(0), id: p.id, lastFamily: crop.family }));
      return {
        ...freed,
        plots: withCompanions(freed.plots),
        brotes: s.brotes + result.brotes,
        xp: s.xp + result.xp,
        seeds: result.seed ? { ...s.seeds, [crop.id]: (s.seeds[crop.id] ?? 0) + 1 } : s.seeds,
        // Con la última de cada cultivo alcanza para el combo: la lista nunca pasa del largo del catálogo.
        harvests: [...s.harvests.filter((h) => h.cropId !== crop.id && now - h.at < COMBO_WINDOW_MS), { cropId: crop.id, at: now }],
        // Una rotación: en la misma parcela se cosecha una familia distinta de la anterior.
        completedRotations: s.completedRotations + (plot.lastFamily && plot.lastFamily !== crop.family ? 1 : 0),
        lastHarvestDay: today,
        familyHarvests: { ...s.familyHarvests, [crop.family]: (s.familyHarvests[crop.family] ?? 0) + 1 },
        lastHarvest: { ...result, plotId: plot.id, cropId: crop.id, at: now },
      };
    }

    case 'UNLOCK_NEXT_PARCEL': {
      const check = nextParcel(s);
      if (!check.ok) return previous;
      return { ...s, brotes: s.brotes - check.cost, rotationsAtLastUnlock: s.completedRotations, realLogsAtLastUnlock: s.realLogEntriesLinked, resolutionsAtLastUnlock: s.problemsSolved, distinctFamiliesAtLastUnlock: s.familyHarvests, plots: [...s.plots, emptyPlot(s.plots.length)] };
    }

    case 'SYNC_REAL_LOG': {
      if (!action.entryId || s.entryIds.includes(action.entryId)) return previous;
      const plot = s.plots.find((p) => p.id === action.linkedPlotId);
      const care = LOG_CARE[action.kind];
      const linked = !plot ? s : care ? treat(s, plot, care, now, true) : action.kind === 'pest' ? setPlot(s, plot.id, (p) => reportProblem(p, 'pests', now, 'journal')) : s;
      // Solo un día posterior: cruzar un huso horario hacia atrás no da otro Sello.
      const newSeal = s.lastSealDay === null || action.localDay > s.lastSealDay;
      return {
        ...linked,
        entryIds: [...s.entryIds, action.entryId].slice(-MAX_ENTRY_IDS),
        realLogEntriesLinked: s.realLogEntriesLinked + 1,
        lastSealDay: newSeal ? action.localDay : s.lastSealDay,
        sealUntil: newSeal ? now + SEAL_MS : s.sealUntil,
      };
    }

    case 'LINK_PHOTO_PROBLEM': {
      if (!action.entryId || s.entryIds.includes(action.entryId)) return previous;
      const plot = s.plots.find((p) => p.id === action.plotId);
      const id = action.problemId;
      if (!plot?.cropId || plot.readyAt !== null || (id && (!PHOTO_PROBLEM_IDS.includes(id) || !problemFits(id, CROPS[plot.cropId].family) || plot.problem))) return previous;
      const changed = id ? reportProblem(plot, id, now, 'photo') : { ...plot, boostedUntil: now + BOOST_MS };
      return { ...setPlot(s, plot.id, () => changed), entryIds: [...s.entryIds, action.entryId].slice(-MAX_ENTRY_IDS) };
    }
  }
}

/* ---------- Guardado ---------- */

/** `corrupt` y `newer` no se pueden usar: quien carga guarda una copia del texto original antes de seguir. */
export type LoadOutcome = 'new' | 'ok' | 'migrated' | 'corrupt' | 'newer';
type Raw = Record<string, unknown>;

const isRecord = (x: unknown): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x);
const num = (x: unknown, fallback = 0): number => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : fallback);
const int = (x: unknown, fallback = 0): number => Math.floor(num(x, fallback));
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const isProblemId = (x: unknown): x is ProblemId => (PROBLEM_IDS as readonly unknown[]).includes(x);
const FAMILIES = new Set<unknown>(CROP_FAMILIES);
const readCounts = (x: unknown): FamilyCounts => (isRecord(x) ? Object.fromEntries(CROP_FAMILIES.filter((f) => int(x[f]) > 0).map((f) => [f, int(x[f])])) : {});

function readProblem(x: unknown): ActiveProblem | null {
  if (!isRecord(x) || !isProblemId(x.id)) return null;
  const source = PROBLEM_SOURCES.find((o) => o === x.source) ?? 'level';
  return { id: x.id, since: num(x.since), source, tried: CARE_ACTIONS.filter((c) => list(x.tried).includes(c)) };
}

function readPlot(x: unknown, i: number): Plot {
  const plot = emptyPlot(i);
  if (!isRecord(x)) return plot;
  const lastFamily = FAMILIES.has(x.lastFamily) ? (x.lastFamily as CropFamily) : null;
  if (!isCropId(x.cropId)) return { ...plot, lastFamily };
  const target = CROPS[x.cropId].growthMinutes;
  const ready = typeof x.readyAt === 'number' && Number.isFinite(x.readyAt) && x.readyAt >= 0;
  return {
    ...plot,
    lastFamily,
    cropId: x.cropId,
    growth: ready ? target : Math.min(num(x.growth), target),
    wateredAt: num(x.wateredAt),
    boostedUntil: num(x.boostedUntil),
    stressedUntil: num(x.stressedUntil),
    cares: CARES.filter((c) => list(x.cares).includes(c)),
    readyAt: ready ? (x.readyAt as number) : null,
    problem: ready ? null : readProblem(x.problem),
    planned: isProblemId(x.planned) ? x.planned : null,
    hadProblem: x.hadProblem === true || isRecord(x.problem),
    rewarded: x.rewarded === true,
  };
}

/** Lee cada campo por separado: uno dañado vuelve a su valor inicial sin perder el resto. */
function readCurrent(x: Raw, now: number): GardenState {
  const base = createGarden(now);
  const plots = list(x.plots).slice(0, MAX_PARCELS).map(readPlot);
  while (plots.length < STARTING_PARCELS) plots.push(emptyPlot(plots.length));
  const completedRotations = int(x.completedRotations);
  const realLogEntriesLinked = int(x.realLogEntriesLinked);
  const problemsSolved = int(x.problemsSolved);
  const rawSeeds = isRecord(x.seeds) ? x.seeds : {};
  return {
    ...base,
    brotes: int(x.brotes, base.brotes),
    xp: int(x.xp),
    plots: withCompanions(plots),
    seeds: Object.fromEntries(CROP_IDS.filter((id) => int(rawSeeds[id]) > 0).map((id) => [id, int(rawSeeds[id])])),
    harvests: list(x.harvests).filter((h): h is HarvestRecord => isRecord(h) && isCropId(h.cropId) && num(h.at, -1) >= 0).map(({ cropId, at }) => ({ cropId, at })),
    completedRotations,
    realLogEntriesLinked,
    entryIds: list(x.entryIds).filter((e): e is string => typeof e === 'string').slice(-MAX_ENTRY_IDS),
    problemsSolved,
    familyHarvests: readCounts(x.familyHarvests),
    // Nunca por encima del contador: si no, el hito pediría de más.
    rotationsAtLastUnlock: Math.min(int(x.rotationsAtLastUnlock), completedRotations),
    realLogsAtLastUnlock: Math.min(int(x.realLogsAtLastUnlock), realLogEntriesLinked),
    resolutionsAtLastUnlock: Math.min(int(x.resolutionsAtLastUnlock), problemsSolved),
    distinctFamiliesAtLastUnlock: readCounts(x.distinctFamiliesAtLastUnlock),
    lastHarvestDay: typeof x.lastHarvestDay === 'string' ? x.lastHarvestDay : null,
    lastSealDay: typeof x.lastSealDay === 'string' ? x.lastSealDay : null,
    sealUntil: num(x.sealUntil),
    lastTickAt: num(x.lastTickAt, now),
  };
}

/**
 * v0 → v1. Ninguna versión publicada guardó un v0: es el formato sin `schemaVersion` de los prototipos, con
 * `coins`, `lastSavedAt` y `progress` (0 a 1) en cada parcela.
 */
function v0ToV1(x: Raw): Raw {
  return {
    ...x,
    brotes: x.brotes ?? x.coins,
    lastTickAt: x.lastTickAt ?? x.lastSavedAt,
    plots: list(x.plots).map((p) => (isRecord(p) && isCropId(p.cropId) ? { ...p, growth: p.growth ?? num(p.progress) * CROPS[p.cropId].growthMinutes } : p)),
  };
}

/**
 * v1 → v2 (D-68): el hito pasa a contar desde la última parcela. Con 3 parcelas o menos se conserva lo hecho; con
 * más, se empieza a contar ahora. El estrés que dejó una plaga anotada pasa a ser un problema que se puede resolver.
 */
function v1ToV2(x: Raw): Raw {
  const plots = list(x.plots);
  const counting = plots.length > STARTING_PARCELS + 1;
  return {
    ...x,
    ...(counting ? { rotationsAtLastUnlock: x.completedRotations, realLogsAtLastUnlock: x.realLogEntriesLinked } : {}),
    plots: plots.map((p) => {
      if (!isRecord(p) || !(num(p.stressedUntil) > num(x.lastTickAt))) return p;
      return { ...p, problem: { id: 'pests', since: num(p.stressedUntil) - PROBLEMS.pests.maxPenaltyHours * HOUR_MS, source: 'journal' } };
    }),
  };
}

/** MIGRATIONS[n] lleva de la versión n a la n + 1. */
const MIGRATIONS = [v0ToV1, v1ToV2];

export function migrateGardenSave(text: string | null, now: number): { state: GardenState; outcome: LoadOutcome } {
  if (text === null) return { state: createGarden(now), outcome: 'new' };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }
  if (!isRecord(data) || !Array.isArray(data.plots)) return { state: createGarden(now), outcome: 'corrupt' };
  const version = data.schemaVersion ?? 0;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 0) return { state: createGarden(now), outcome: 'corrupt' };
  if (version > CURRENT_SCHEMA_VERSION) return { state: createGarden(now), outcome: 'newer' };
  const current = MIGRATIONS.slice(version).reduce((x, migrate) => migrate(x), data);
  return { state: readCurrent(current, now), outcome: version === CURRENT_SCHEMA_VERSION ? 'ok' : 'migrated' };
}
