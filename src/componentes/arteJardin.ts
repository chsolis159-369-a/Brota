import { plotStage } from '@/game/brotivoSimulation';
import type { CropId } from '@/game/crops';
import { healthStateAt, progressOf, waterStateAt, type Plot } from '@/game/gardenReducer';
import type { LevelName, ProblemId } from '@/game/levelProblems';

/**
 * Las imágenes del jardín (D-70), por nivel y por estado. Generadas con IA y preparadas con
 * `tools/jardin/preparar-arte.py`, que las alinea a un mismo cuadro. Metro solo guarda la referencia: cada una se lee
 * y se decodifica recién cuando se dibuja, así que en memoria está el fondo del nivel activo y nada más.
 */
type Fuente = number;
export type Suelo = 'dry' | 'normal' | 'optimal' | 'soaked';

export const FONDO_NIVEL: Record<LevelName, Fuente> = {
  balcon: require('../../assets/jardin/niveles/balcon.webp'),
  patio: require('../../assets/jardin/niveles/patio.webp'),
  cantero: require('../../assets/jardin/niveles/cantero.webp'),
  tunel: require('../../assets/jardin/niveles/tunel.webp'),
  invernadero: require('../../assets/jardin/niveles/invernadero.webp'),
};

const recipiente = (normal: Fuente, seca: Fuente, empapada: Fuente): Record<Suelo, Fuente> => ({ normal, optimal: normal, dry: seca, soaked: empapada });
/** Maceta de barro en los dos primeros niveles; cajón de madera en el resto. La tierra muestra el riego. */
export const RECIPIENTE: Record<'maceta' | 'cajon', Record<Suelo, Fuente>> = {
  maceta: recipiente(require('../../assets/jardin/recipientes/maceta-normal.webp'), require('../../assets/jardin/recipientes/maceta-seca.webp'), require('../../assets/jardin/recipientes/maceta-empapada.webp')),
  cajon: recipiente(require('../../assets/jardin/recipientes/cajon-normal.webp'), require('../../assets/jardin/recipientes/cajon-seca.webp'), require('../../assets/jardin/recipientes/cajon-empapada.webp')),
};
export const CERCADO: Fuente = require('../../assets/jardin/recipientes/cercado.webp');
export const FUTURA: Fuente = require('../../assets/jardin/recipientes/futura.webp');

const BROTE: Fuente = require('../../assets/jardin/cultivos/brote.webp');
type EstadoPlanta = 'joven' | 'lista' | 'pasada' | 'amarilla' | 'hongo' | 'quemada' | 'plaga';
/** `apical`: la pudrición del fruto, solo en tomate y morrón. */
export const PLANTAS: Record<CropId, Record<EstadoPlanta, Fuente> & { apical?: Fuente }> = {
  lechuga: {
    joven: require('../../assets/jardin/cultivos/lechuga-joven.webp'),
    lista: require('../../assets/jardin/cultivos/lechuga-lista.webp'),
    pasada: require('../../assets/jardin/cultivos/lechuga-pasada.webp'),
    amarilla: require('../../assets/jardin/cultivos/lechuga-amarilla.webp'),
    hongo: require('../../assets/jardin/cultivos/lechuga-hongo.webp'),
    quemada: require('../../assets/jardin/cultivos/lechuga-quemada.webp'),
    plaga: require('../../assets/jardin/cultivos/lechuga-plaga.webp'),
  },
  rabanito: {
    joven: require('../../assets/jardin/cultivos/rabanito-joven.webp'),
    lista: require('../../assets/jardin/cultivos/rabanito-lista.webp'),
    pasada: require('../../assets/jardin/cultivos/rabanito-pasada.webp'),
    amarilla: require('../../assets/jardin/cultivos/rabanito-amarilla.webp'),
    hongo: require('../../assets/jardin/cultivos/rabanito-hongo.webp'),
    quemada: require('../../assets/jardin/cultivos/rabanito-quemada.webp'),
    plaga: require('../../assets/jardin/cultivos/rabanito-plaga.webp'),
  },
  albahaca: {
    joven: require('../../assets/jardin/cultivos/albahaca-joven.webp'),
    lista: require('../../assets/jardin/cultivos/albahaca-lista.webp'),
    pasada: require('../../assets/jardin/cultivos/albahaca-pasada.webp'),
    amarilla: require('../../assets/jardin/cultivos/albahaca-amarilla.webp'),
    hongo: require('../../assets/jardin/cultivos/albahaca-hongo.webp'),
    quemada: require('../../assets/jardin/cultivos/albahaca-quemada.webp'),
    plaga: require('../../assets/jardin/cultivos/albahaca-plaga.webp'),
  },
  arveja: {
    joven: require('../../assets/jardin/cultivos/arveja-joven.webp'),
    lista: require('../../assets/jardin/cultivos/arveja-lista.webp'),
    pasada: require('../../assets/jardin/cultivos/arveja-pasada.webp'),
    amarilla: require('../../assets/jardin/cultivos/arveja-amarilla.webp'),
    hongo: require('../../assets/jardin/cultivos/arveja-hongo.webp'),
    quemada: require('../../assets/jardin/cultivos/arveja-quemada.webp'),
    plaga: require('../../assets/jardin/cultivos/arveja-plaga.webp'),
  },
  calendula: {
    joven: require('../../assets/jardin/cultivos/calendula-joven.webp'),
    lista: require('../../assets/jardin/cultivos/calendula-lista.webp'),
    pasada: require('../../assets/jardin/cultivos/calendula-pasada.webp'),
    amarilla: require('../../assets/jardin/cultivos/calendula-amarilla.webp'),
    hongo: require('../../assets/jardin/cultivos/calendula-hongo.webp'),
    quemada: require('../../assets/jardin/cultivos/calendula-quemada.webp'),
    plaga: require('../../assets/jardin/cultivos/calendula-plaga.webp'),
  },
  pepino: {
    joven: require('../../assets/jardin/cultivos/pepino-joven.webp'),
    lista: require('../../assets/jardin/cultivos/pepino-lista.webp'),
    pasada: require('../../assets/jardin/cultivos/pepino-pasada.webp'),
    amarilla: require('../../assets/jardin/cultivos/pepino-amarilla.webp'),
    hongo: require('../../assets/jardin/cultivos/pepino-hongo.webp'),
    quemada: require('../../assets/jardin/cultivos/pepino-quemada.webp'),
    plaga: require('../../assets/jardin/cultivos/pepino-plaga.webp'),
  },
  tomate: {
    joven: require('../../assets/jardin/cultivos/tomate-joven.webp'),
    lista: require('../../assets/jardin/cultivos/tomate-lista.webp'),
    pasada: require('../../assets/jardin/cultivos/tomate-pasada.webp'),
    amarilla: require('../../assets/jardin/cultivos/tomate-amarilla.webp'),
    hongo: require('../../assets/jardin/cultivos/tomate-hongo.webp'),
    quemada: require('../../assets/jardin/cultivos/tomate-quemada.webp'),
    plaga: require('../../assets/jardin/cultivos/tomate-plaga.webp'),
    apical: require('../../assets/jardin/cultivos/tomate-apical.webp'),
  },
  morron: {
    joven: require('../../assets/jardin/cultivos/morron-joven.webp'),
    lista: require('../../assets/jardin/cultivos/morron-lista.webp'),
    pasada: require('../../assets/jardin/cultivos/morron-pasada.webp'),
    amarilla: require('../../assets/jardin/cultivos/morron-amarilla.webp'),
    hongo: require('../../assets/jardin/cultivos/morron-hongo.webp'),
    quemada: require('../../assets/jardin/cultivos/morron-quemada.webp'),
    plaga: require('../../assets/jardin/cultivos/morron-plaga.webp'),
    apical: require('../../assets/jardin/cultivos/morron-apical.webp'),
  },
  limonero: {
    joven: require('../../assets/jardin/cultivos/limonero-joven.webp'),
    lista: require('../../assets/jardin/cultivos/limonero-lista.webp'),
    pasada: require('../../assets/jardin/cultivos/limonero-pasada.webp'),
    amarilla: require('../../assets/jardin/cultivos/limonero-amarilla.webp'),
    hongo: require('../../assets/jardin/cultivos/limonero-hongo.webp'),
    quemada: require('../../assets/jardin/cultivos/limonero-quemada.webp'),
    plaga: require('../../assets/jardin/cultivos/limonero-plaga.webp'),
  },
};

/** Cuadro de una parcela, en unidades: todas las imágenes de recipientes tienen esta proporción. */
export const CUADRO = { ancho: 140, alto: 150 } as const;
/** El pie de la planta, en la imagen de la planta (parte del alto). */
export const PIE_IMAGEN = 0.95;
/** Dónde apoya la planta y dónde empieza el recipiente, en unidades del cuadro. */
export const APOYO = { maceta: { pie: 84, borde: 61 }, cajon: { pie: 84, borde: 42 } } as const;

/** Altura del centro de la tierra en la parcela cercada y en las que vienen después (de 0 a 1). */
export const CENTRO = { cercado: 0.58, futura: 0.48 } as const;

export const recipienteDe = (nivel: LevelName): 'maceta' | 'cajon' => (nivel === 'balcon' || nivel === 'patio' ? 'maceta' : 'cajon');

/** Lado de la imagen de cada cultivo ya crecido, en unidades del cuadro, y qué parte del alto ocupa la planta. */
const TAMANO: Record<CropId, [lado: number, alto: number]> = {
  lechuga: [78, 0.79],
  rabanito: [80, 0.76],
  albahaca: [84, 0.95],
  arveja: [90, 0.95],
  calendula: [84, 0.93],
  pepino: [90, 0.95],
  tomate: [92, 0.95],
  morron: [90, 0.95],
  limonero: [92, 0.95],
};
/** Hasta acá se ve el brote; después, la planta joven. */
const HASTA_BROTE = 0.12;
const LADO_BROTE = 30;

/** Lado de la imagen de la planta según cuánto creció, en unidades del cuadro. */
export function ladoPlanta(cultivo: CropId, progreso: number): number {
  const p = Math.min(1, Math.max(0, progreso));
  return p < HASTA_BROTE ? LADO_BROTE * (0.7 + 0.3 * (p / HASTA_BROTE)) : TAMANO[cultivo][0] * (0.42 + 0.58 * p);
}

/** Qué parte de arriba del cuadro queda vacía (de 0 a 1): el cartel baja hasta la planta. */
export function aireArriba(cultivo: CropId | null, progreso: number, nivel: LevelName): number {
  const { pie, borde } = APOYO[recipienteDe(nivel)];
  const planta = cultivo ? pie - ladoPlanta(cultivo, progreso) * TAMANO[cultivo][1] : borde;
  return Math.max(0, Math.min(planta, borde) - 2) / CUADRO.alto;
}
/** Lo mismo, para la parcela cercada. */
export const AIRE_CERCADO = 0.22;

const SINTOMA: Partial<Record<ProblemId, EstadoPlanta>> = { humid_fungus: 'hongo', sunscald: 'quemada', pests: 'plaga', tired_soil: 'amarilla' };

export type Aspecto = {
  cultivo: CropId | null;
  progreso: number;
  lista: boolean;
  pasada: boolean;
  suelo: Suelo;
  problema: ProblemId | null;
  /** Hoja amarilla y caída, mientras el problema la frena. */
  estresada: boolean;
};

export function imagenPlanta({ cultivo, progreso, lista, pasada, problema, estresada }: Omit<Aspecto, 'suelo'> & { cultivo: CropId }): Fuente {
  const plantas = PLANTAS[cultivo];
  if (pasada) return plantas.pasada;
  if (lista) return plantas.lista;
  if (problema === 'blossom_rot' && plantas.apical) return plantas.apical;
  if (progreso < HASTA_BROTE) return BROTE;
  return plantas[(problema && SINTOMA[problema]) || (estresada ? 'amarilla' : 'joven')];
}

/** Cómo se ve una parcela en este momento. */
export function aspectoDe(p: Plot, ahora: number): Aspecto {
  const creciendo = !!p.cropId && p.readyAt === null;
  return {
    cultivo: p.cropId,
    progreso: progressOf(p),
    lista: p.readyAt !== null,
    pasada: plotStage(p, ahora) === 'overripe',
    suelo: !creciendo ? 'normal' : p.problem?.id === 'waterlogged' ? 'soaked' : waterStateAt(p, ahora),
    problema: p.problem?.id ?? null,
    estresada: creciendo && healthStateAt(p, ahora) === 'stressed',
  };
}
