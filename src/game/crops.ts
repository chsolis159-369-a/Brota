/**
 * Catálogo inicial del jardín (D-67). Los tiempos, costos y Brotes son del juego, no agronómicos.
 *
 * Qué tiene respaldo y qué no:
 * - Familias (salvo asterácea, lamiácea y rutácea) y época de tomate, albahaca, lechuga, pepino y arveja:
 *   content/modulos.json, módulos `rotacion` y `calendario`. Las épocas de rabanito y morrón, SIN VERIFICAR.
 * - Compañeras (tomate con albahaca, lechuga con caléndula), limonero en primavera y estaciones de la caléndula: SIN
 *   VERIFICAR. Una búsqueda las atribuye en parte al INTA, pero no se leyó el documento original: a confirmar con un
 *   profesional (docs/jardin.md). El módulo `rotacion` aclara que muchas asociaciones son tradición con poca
 *   evidencia: el +10 % es una regla del juego, no una promesa sobre la huerta real.
 */
export const CROP_IDS = ['lechuga', 'rabanito', 'albahaca', 'arveja', 'calendula', 'pepino', 'tomate', 'morron', 'limonero'] as const;
export type CropId = (typeof CROP_IDS)[number];
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type SeasonFit = 'in_season' | 'neutral' | 'out_of_season';
/** Siete familias: las que pide el hito de la parcela 10. */
export const CROP_FAMILIES = ['asteraceae', 'brassicaceae', 'lamiaceae', 'fabaceae', 'cucurbitaceae', 'solanaceae', 'rutaceae'] as const;
export type CropFamily = (typeof CROP_FAMILIES)[number];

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
  rabanito: { id: 'rabanito', family: 'brassicaceae', companionIds: [], growthMinutes: 600, plantCost: 2, baseBrotes: 18, baseXp: 8, inSeason: ['autumn', 'spring'], outOfSeason: [], keywords: ['rabanito', 'rabano', 'radish'] },
  albahaca: { id: 'albahaca', family: 'lamiaceae', companionIds: ['tomate'], growthMinutes: 960, plantCost: 4, baseBrotes: 30, baseXp: 14, inSeason: ['spring', 'summer'], outOfSeason: ['winter'], keywords: ['albahaca', 'basil'] },
  arveja: { id: 'arveja', family: 'fabaceae', companionIds: [], growthMinutes: 1200, plantCost: 5, baseBrotes: 38, baseXp: 17, inSeason: ['autumn', 'winter'], outOfSeason: ['summer'], keywords: ['arveja', 'guisante', 'pea'] },
  calendula: { id: 'calendula', family: 'asteraceae', companionIds: ['lechuga'], growthMinutes: 1440, plantCost: 6, baseBrotes: 44, baseXp: 20, inSeason: ['autumn', 'spring'], outOfSeason: [], keywords: ['calendula'] },
  pepino: { id: 'pepino', family: 'cucurbitaceae', companionIds: [], growthMinutes: 1800, plantCost: 8, baseBrotes: 57, baseXp: 25, inSeason: ['spring', 'summer'], outOfSeason: ['winter'], keywords: ['pepino', 'cucumber'] },
  tomate: { id: 'tomate', family: 'solanaceae', companionIds: ['albahaca'], growthMinutes: 2160, plantCost: 10, baseBrotes: 68, baseXp: 30, inSeason: ['spring', 'summer'], outOfSeason: ['winter'], keywords: ['tomate', 'tomato', 'cherry'] },
  morron: { id: 'morron', family: 'solanaceae', companionIds: [], growthMinutes: 2400, plantCost: 12, baseBrotes: 77, baseXp: 33, inSeason: ['spring', 'summer'], outOfSeason: ['winter'], keywords: ['morron', 'pimiento', 'pepper'] },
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
