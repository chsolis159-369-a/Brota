/**
 * Catálogo inicial del jardín (D-67). Los tiempos, costos y Brotes son del juego, no agronómicos.
 *
 * Qué tiene respaldo y qué no:
 * - Familias y sensibilidad al frío (tomate, albahaca, lechuga): content/modulos.json, módulos `rotacion` y `calendario`.
 * - Compañeras (tomate con albahaca, lechuga con caléndula), limonero en primavera y estaciones de la caléndula: SIN
 *   VERIFICAR. Una búsqueda las atribuye en parte al INTA, pero no se leyó el documento original: a confirmar con un
 *   profesional (docs/jardin.md). El módulo `rotacion` aclara que muchas asociaciones son tradición con poca
 *   evidencia: el +10 % es una regla del juego, no una promesa sobre la huerta real.
 */
export const CROP_IDS = ['lechuga', 'albahaca', 'calendula', 'tomate', 'limonero'] as const;
export type CropId = (typeof CROP_IDS)[number];
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type SeasonFit = 'in_season' | 'neutral' | 'out_of_season';
export type CropFamily = 'asteraceae' | 'lamiaceae' | 'solanaceae' | 'rutaceae';

export type Crop = {
  id: CropId;
  family: CropFamily;
  companionIds: readonly CropId[];
  /** Minutos efectivos hasta la cosecha. */
  growthMinutes: number;
  /** Brotes que cuesta plantarlo sin semilla. La lechuga es gratis: nunca quedás sin nada para plantar. */
  plantCost: number;
  baseBrotes: number;
  baseXp: number;
  inSeason: readonly Season[];
  outOfSeason: readonly Season[];
  /** Palabras (sin tildes) que lo reconocen en el nombre o el tipo de un cultivo real. */
  keywords: readonly string[];
};

export const CROPS: Record<CropId, Crop> = {
  lechuga: { id: 'lechuga', family: 'asteraceae', companionIds: ['calendula'], growthMinutes: 720, plantCost: 0, baseBrotes: 20, baseXp: 10, inSeason: ['autumn', 'spring'], outOfSeason: [], keywords: ['lechuga', 'lettuce'] },
  albahaca: { id: 'albahaca', family: 'lamiaceae', companionIds: ['tomate'], growthMinutes: 960, plantCost: 4, baseBrotes: 30, baseXp: 14, inSeason: ['spring', 'summer'], outOfSeason: ['winter'], keywords: ['albahaca', 'basil'] },
  calendula: { id: 'calendula', family: 'asteraceae', companionIds: ['lechuga'], growthMinutes: 1440, plantCost: 6, baseBrotes: 44, baseXp: 20, inSeason: ['autumn', 'spring'], outOfSeason: [], keywords: ['calendula'] },
  tomate: { id: 'tomate', family: 'solanaceae', companionIds: ['albahaca'], growthMinutes: 2160, plantCost: 10, baseBrotes: 68, baseXp: 30, inSeason: ['spring', 'summer'], outOfSeason: ['winter'], keywords: ['tomate', 'tomato', 'cherry'] },
  limonero: { id: 'limonero', family: 'rutaceae', companionIds: [], growthMinutes: 4320, plantCost: 20, baseBrotes: 136, baseXp: 60, inSeason: ['spring'], outOfSeason: ['winter'], keywords: ['limonero', 'limon', 'lemon'] },
};

export const isCropId = (x: unknown): x is CropId => typeof x === 'string' && (CROP_IDS as readonly string[]).includes(x);

/** Estación por mes, hemisferio sur (como el resto de la app: Argentina). */
export function seasonAt(nowMs: number): Season {
  const month = new Date(nowMs).getMonth();
  if (month === 11 || month <= 1) return 'summer';
  if (month <= 4) return 'autumn';
  return month <= 7 ? 'winter' : 'spring';
}

export function seasonFit(crop: Crop, season: Season): SeasonFit {
  if (crop.inSeason.includes(season)) return 'in_season';
  return crop.outOfSeason.includes(season) ? 'out_of_season' : 'neutral';
}

export const areCompanions = (a: CropId, b: CropId): boolean => CROPS[a].companionIds.includes(b) || CROPS[b].companionIds.includes(a);

/** El cultivo del juego que corresponde a un cultivo real, por lo que la persona escribió en nombre y tipo. */
export function cropFromRealName(...texts: string[]): CropId | null {
  const words = texts.join(' ').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z]+/);
  return CROP_IDS.find((id) => CROPS[id].keywords.some((k) => words.some((w) => w === k || w === `${k}s` || w === `${k}es`))) ?? null;
}
