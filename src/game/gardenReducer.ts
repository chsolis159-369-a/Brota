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
  STARTING_PARCELS,
  type HarvestRecord,
  type HarvestResult,
  type HealthState,
  type WaterState,
} from './brotivoSimulation';
import { areCompanions, CROP_IDS, CROPS, isCropId, seasonAt, seasonFit, type CropFamily, type CropId } from './crops';

export const CURRENT_SCHEMA_VERSION = 1;
export const GRID_COLUMNS = 3;
export const STARTING_BROTES = 30;
export const COMPOST_COST = 10;
export const WATER_OPTIMAL_MS = 8 * HOUR_MS;
export const WATER_DRY_MS = DAY_MS;
export const BOOST_MS = 12 * HOUR_MS;
export const STRESS_MS = 12 * HOUR_MS;
export const SEAL_MS = DAY_MS;
/** Entradas de la bitácora recordadas para no contarlas dos veces. */
const MAX_ENTRY_IDS = 500;

export const CARES = ['water', 'prune', 'compost'] as const;
export type Care = (typeof CARES)[number];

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
};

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
  /** Último día local (AAAA-MM-DD) que dio un Sello de Huerta. */
  lastSealDay: string | null;
  sealUntil: number;
  lastTickAt: number;
  lastHarvest: (HarvestResult & { cropId: CropId; at: number }) | null;
};

export const REAL_LOG_KINDS = ['water', 'prune', 'fertilize', 'pest', 'diagnosis', 'note'] as const;
export type RealLogKind = (typeof REAL_LOG_KINDS)[number];

export type GardenAction =
  | { type: 'TICK'; now: number }
  | { type: 'PLANT_CROP'; now: number; plotId: string; cropId: CropId }
  | { type: 'APPLY_CARE'; now: number; plotId: string; care: Care }
  /** `roll`: número en [0, 1) para la semilla. */
  | { type: 'HARVEST_PLOT'; now: number; plotId: string; roll: number }
  | { type: 'UNLOCK_NEXT_PARCEL'; now: number }
  | { type: 'SYNC_REAL_LOG'; now: number; entryId: string; kind: RealLogKind; localDay: string; linkedPlotId?: string };

const emptyPlot = (index: number): Plot => ({ id: `p${index + 1}`, cropId: null, growth: 0, wateredAt: 0, boostedUntil: 0, stressedUntil: 0, cares: [], readyAt: null, lastFamily: null, companion: false });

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
  lastSealDay: null,
  sealUntil: 0,
  lastTickAt: now,
  lastHarvest: null,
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

export type CareBlock = 'not_growing' | 'wet' | 'done' | 'brotes';
/** Por qué no se puede aplicar un cuidado, o null si se puede. */
export function careBlock(s: GardenState, p: Plot, care: Care, now: number): CareBlock | null {
  if (!p.cropId || p.readyAt !== null) return 'not_growing';
  if (care === 'water') return waterStateAt(p, now) === 'optimal' ? 'wet' : null;
  if (p.cares.includes(care)) return 'done';
  return care === 'compost' && s.brotes < COMPOST_COST ? 'brotes' : null;
}

export const nextParcel = (s: GardenState) =>
  canUnlockNextParcel({ parcels: s.plots.length, brotes: s.brotes, completedRotations: s.completedRotations, realLogEntriesLinked: s.realLogEntriesLinked });

/** Parcela en crecimiento con ese cultivo, para vincularla con la bitácora. */
export const findPlotFor = (s: GardenState, cropId: CropId | null): string | undefined => (cropId ? s.plots.find((p) => p.cropId === cropId && p.readyAt === null)?.id : undefined);

/* ---------- Avance del tiempo ---------- */

/** Vecinas de una parcela en la grilla de 3 columnas (arriba, abajo y a los costados). */
export function neighborIndexes(i: number, total: number): number[] {
  const col = i % GRID_COLUMNS;
  return [col > 0 ? i - 1 : -1, col < GRID_COLUMNS - 1 ? i + 1 : -1, i - GRID_COLUMNS, i + GRID_COLUMNS].filter((n) => n >= 0 && n < total);
}

function withCompanions(plots: Plot[]): Plot[] {
  return plots.map((p, i) => {
    const companion = !!p.cropId && neighborIndexes(i, plots.length).some((n) => !!plots[n]!.cropId && areCompanions(p.cropId!, plots[n]!.cropId!));
    return companion === p.companion ? p : { ...p, companion };
  });
}

/**
 * Suma el crecimiento de `from` a `to` por tramos: corta donde cambia el riego o la salud. Así da lo mismo un
 * solo TICK largo que muchos cortos, y abrir la app a cada rato no rinde más.
 */
function growPlot(p: Plot, from: number, to: number, seasonMs: number): Plot {
  if (!p.cropId || p.readyAt !== null) return p;
  const target = CROPS[p.cropId].growthMinutes;
  const cuts = [p.wateredAt + WATER_OPTIMAL_MS, p.wateredAt + WATER_DRY_MS, p.boostedUntil, p.stressedUntil].filter((t) => t > from && t < to).sort((a, b) => a - b);
  let growth = p.growth;
  let start = from;
  for (const end of [...cuts, to]) {
    const conditions = rateAt(p, p.cropId, start, seasonMs);
    const gained = computeEffectiveMinutes({ ...conditions, elapsedMinutes: (end - start) / MINUTE_MS });
    if (growth + gained >= target) return { ...p, growth: target, readyAt: Math.round(start + ((target - growth) / growthRate(conditions)) * MINUTE_MS) };
    growth += gained;
    start = end;
  }
  return { ...p, growth };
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
      harvests: s.harvests.map((h) => ({ ...h, at: cap(h.at) })),
      plots: s.plots.map((p) => ({
        ...p,
        wateredAt: cap(p.wateredAt),
        readyAt: p.readyAt === null ? null : cap(p.readyAt),
        boostedUntil: Math.min(p.boostedUntil, now + BOOST_MS),
        stressedUntil: Math.min(p.stressedUntil, now + STRESS_MS),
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
  ...(care === 'water' ? { wateredAt: now } : { stressedUntil: 0, boostedUntil: now + BOOST_MS }),
});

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
      const planted = setPlot(s, plot.id, (p) => ({ ...emptyPlot(0), id: p.id, lastFamily: p.lastFamily, cropId: action.cropId, wateredAt: now - WATER_OPTIMAL_MS }));
      return { ...planted, plots: withCompanions(planted.plots), brotes: s.brotes - cost, seeds: seeds > 0 ? { ...s.seeds, [action.cropId]: seeds - 1 } : s.seeds };
    }

    case 'APPLY_CARE': {
      const plot = s.plots.find((p) => p.id === action.plotId);
      if (!plot || careBlock(s, plot, action.care, now)) return previous;
      return { ...setPlot(s, plot.id, (p) => applyCare(p, action.care, now)), brotes: s.brotes - (action.care === 'compost' ? COMPOST_COST : 0) };
    }

    case 'HARVEST_PLOT': {
      const plot = s.plots.find((p) => p.id === action.plotId);
      if (!plot?.cropId || plot.readyAt === null) return previous;
      const crop = CROPS[plot.cropId];
      const result = harvestPlot(
        {
          baseBrotes: crop.baseBrotes,
          baseXp: crop.baseXp,
          quality: qualityFromCares(plot.cares.length),
          overripe: plotStage(plot, now) === 'overripe',
          combo: computeComboCount(s.harvests, crop.id, now),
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
        lastHarvest: { ...result, cropId: crop.id, at: now },
      };
    }

    case 'UNLOCK_NEXT_PARCEL': {
      const check = nextParcel(s);
      if (!check.ok) return previous;
      return { ...s, brotes: s.brotes - check.cost, plots: [...s.plots, emptyPlot(s.plots.length)] };
    }

    case 'SYNC_REAL_LOG': {
      if (!action.entryId || s.entryIds.includes(action.entryId)) return previous;
      const linked = action.linkedPlotId
        ? setPlot(s, action.linkedPlotId, (p) => {
            if (!p.cropId || p.readyAt !== null) return p;
            if (action.kind === 'water') return applyCare(p, 'water', now);
            if (action.kind === 'prune') return applyCare(p, 'prune', now);
            if (action.kind === 'fertilize') return applyCare(p, 'compost', now);
            // Una plaga real pide un cuidado: podar o abonar la recupera enseguida, y si no, se pasa sola.
            if (action.kind === 'pest') return { ...p, stressedUntil: now + STRESS_MS };
            return p;
          })
        : s;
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
const FAMILIES = new Set<unknown>(CROP_IDS.map((id) => CROPS[id].family));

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
  };
}

/** Lee cada campo por separado: uno dañado vuelve a su valor inicial sin perder el resto. */
function readV1(x: Raw, now: number): GardenState {
  const base = createGarden(now);
  const plots = list(x.plots).slice(0, MAX_PARCELS).map(readPlot);
  while (plots.length < STARTING_PARCELS) plots.push(emptyPlot(plots.length));
  const rawSeeds = isRecord(x.seeds) ? x.seeds : {};
  return {
    ...base,
    brotes: int(x.brotes, base.brotes),
    xp: int(x.xp),
    plots: withCompanions(plots),
    seeds: Object.fromEntries(CROP_IDS.filter((id) => int(rawSeeds[id]) > 0).map((id) => [id, int(rawSeeds[id])])),
    harvests: list(x.harvests).filter((h): h is HarvestRecord => isRecord(h) && isCropId(h.cropId) && num(h.at, -1) >= 0).map(({ cropId, at }) => ({ cropId, at })),
    completedRotations: int(x.completedRotations),
    realLogEntriesLinked: int(x.realLogEntriesLinked),
    entryIds: list(x.entryIds).filter((e): e is string => typeof e === 'string').slice(-MAX_ENTRY_IDS),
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
  if (typeof version !== 'number') return { state: createGarden(now), outcome: 'corrupt' };
  if (version > CURRENT_SCHEMA_VERSION) return { state: createGarden(now), outcome: 'newer' };
  return version === CURRENT_SCHEMA_VERSION ? { state: readV1(data, now), outcome: 'ok' } : { state: readV1(v0ToV1(data), now), outcome: 'migrated' };
}
