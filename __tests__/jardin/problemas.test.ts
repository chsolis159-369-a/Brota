import { DAY_MS, HOUR_MS } from '@/game/brotivoSimulation';
import { careBlock, compostCostOf, createGarden, gardenReducer, healthStateAt, linkedWithNext, migrateGardenSave, milestoneProgress, nextParcel, type CareAction, type GardenAction, type GardenState } from '@/game/gardenReducer';
import { createGardenTelemetry, gardenEvents, postHogTelemetry } from '@/game/gardenTelemetry';
import { levelAt, LEVELS, MAX_PENALTY_HOURS, planProblem, PROBLEM_IDS, PROBLEMS, resolveAction, type ProblemId } from '@/game/levelProblems';
import textos from '@/i18n/es-AR.json';

import { simular } from '../ayudas/simular-jardin';

const T0 = new Date(2027, 9, 10, 9).getTime(); // primavera
const run = (s: GardenState, ...actions: GardenAction[]) => actions.reduce(gardenReducer, s);
const garden = (extra: Partial<GardenState> = {}): GardenState => ({ ...createGarden(T0), brotes: 5000, ...extra });
const tick = (now: number): GardenAction => ({ type: 'TICK', now });
const plant = (cropId: 'tomate' | 'limonero' | 'albahaca' | 'morron', roll: number, now = T0, plotId = 'p1'): GardenAction => ({ type: 'PLANT_CROP', now, plotId, cropId, roll });
const care = (c: CareAction, now: number): GardenAction => ({ type: 'APPLY_CARE', now, plotId: 'p1', care: c });
const photo = (problemId: ProblemId | null, entryId = 'f1', now = T0): GardenAction => ({ type: 'LINK_PHOTO_PROBLEM', now, entryId, plotId: 'p1', problemId });
const p1 = (s: GardenState) => s.plots[0]!;

describe('niveles y problemas', () => {
  it('cinco niveles, cada uno con su problema, y sigue subiendo después del 5', () => {
    expect(LEVELS.map((l) => l.level)).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(LEVELS.map((l) => l.problem.problemId)).size).toBe(5);
    expect([0, 199, 200, 600, 1200, 2199, 2200, 3699, 3700].map((xp) => levelAt(xp).level)).toEqual([1, 1, 2, 3, 4, 4, 5, 5, 6]);
    expect(levelAt(300)).toMatchObject({ nextXp: 600, progress: 0.5, name: 'patio', nextName: 'cantero' });
  });
  it.each(PROBLEM_IDS)('%s: textos completos, freno con tope y resolverlo devuelve lo que frenó', (id) => {
    const { maxPenaltyHours, recoveryBonus, recommendedActions } = PROBLEMS[id];
    const x = textos.jardin.problemas[id];
    expect([x.nombre, x.que, x.porque, x.como, x.pista].every(Boolean)).toBe(true);
    expect('parcial' in x).toBe(recommendedActions.length > 1);
    expect(maxPenaltyHours).toBeLessThanOrEqual(MAX_PENALTY_HOURS);
    expect(recoveryBonus.growthMinutes).toBeGreaterThanOrEqual(maxPenaltyHours * 60 * (1 - 0.65));
    expect(resolveAction(id, recommendedActions[0])).toBe('solved');
  });
  it('el sorteo respeta nivel, estación y familia', () => {
    const base = { level: 5, family: 'solanaceae', lastFamily: null, season: 'spring', roll: 0 } as const;
    expect(planProblem({ ...base, level: 1 })).toBeNull();
    expect([0, 0.2, 0.3, 0.45, 0.5].map((roll) => planProblem({ ...base, roll }))).toEqual(['waterlogged', 'blossom_rot', 'sunscald', 'humid_fungus', null]);
    expect([0, 0.2, 0.45].map((roll) => planProblem({ ...base, season: 'winter', roll }))).toEqual(['waterlogged', 'blossom_rot', 'humid_fungus']);
    expect([0, 0.2, 0.45].map((roll) => planProblem({ ...base, family: 'rutaceae', season: 'winter', roll }))).toEqual(['waterlogged', 'waterlogged', 'humid_fungus']);
    expect(planProblem({ ...base, lastFamily: 'solanaceae', roll: 0.9 })).toBe('tired_soil');
    expect(planProblem({ ...base, level: 2, lastFamily: 'solanaceae', roll: 0.9 })).toBeNull();
  });
});

describe('aparición en el TICK', () => {
  it('la falta de agua aparece cuando la tierra se seca, y regar a tiempo la evita', () => {
    const s = run(garden(), plant('limonero', 1));
    expect(p1(run(s, tick(T0 + 15 * HOUR_MS))).problem).toBeNull();
    const seca = run(s, tick(T0 + 17 * HOUR_MS));
    expect(p1(seca).problem).toMatchObject({ id: 'dry_pot', since: T0 + 16 * HOUR_MS });
    expect([healthStateAt(p1(seca), T0 + 19 * HOUR_MS), healthStateAt(p1(seca), T0 + 20 * HOUR_MS)]).toEqual(['stressed', 'normal']);
    expect(p1(run(s, care('water', T0 + 15 * HOUR_MS), tick(T0 + 17 * HOUR_MS))).problem).toBeNull();
  });
  it('un TICK largo da lo mismo que muchos cortos, también con problemas', () => {
    for (const roll of [0.1, 1]) {
      const start = run(garden({ xp: 200 }), plant('limonero', roll));
      const long = run(start, tick(T0 + 23 * HOUR_MS));
      let short = start;
      for (let t = T0; t < T0 + 23 * HOUR_MS; t += 11 * 60_000) short = gardenReducer(short, tick(t));
      short = gardenReducer(short, tick(T0 + 23 * HOUR_MS));
      expect(p1(short).growth).toBeCloseTo(p1(long).growth, 4);
      expect(p1(short).problem?.id).toBe(p1(long).problem?.id);
      expect(p1(short).problem!.since).toBeCloseTo(p1(long).problem!.since, 0);
    }
  });
  it('volver a los 10 días: el problema se ve, no se murió nada y el freno ya pasó', () => {
    const s = run(garden(), plant('limonero', 1), care('water', T0), tick(T0 + 10 * DAY_MS));
    expect(p1(s).problem?.id).toBe('dry_pot');
    expect(p1(s).cropId).toBe('limonero');
    expect(healthStateAt(p1(s), T0 + 10 * DAY_MS)).toBe('normal');
  });
});

describe('resolver', () => {
  const con = (id: ProblemId) => run(garden(), plant('limonero', 1), photo(id));

  it('la acción correcta lo resuelve, recupera crecimiento y suma experiencia', () => {
    const s = run(con('waterlogged'), care('drainage', T0));
    expect(p1(s)).toMatchObject({ problem: null, stressedUntil: 0, growth: 130 });
    expect(healthStateAt(p1(s), T0)).toBe('boosted');
    expect([s.xp, s.problemsSolved, s.brotes]).toEqual([8, 1, 4980]);
    expect(s.lastResolution).toMatchObject({ outcome: 'solved', problemId: 'waterlogged' });
  });
  it('a medias, dura la mitad y queda la pista; después todavía se puede resolver', () => {
    const s = run(con('sunscald'), care('water', T0));
    expect(p1(s).problem).toMatchObject({ id: 'sunscald', tried: ['water'] });
    expect(p1(s).stressedUntil).toBe(T0 + 4 * HOUR_MS);
    expect(s.lastResolution).toMatchObject({ outcome: 'partial', xp: 0 });
    expect(p1(run(s, care('shade', T0))).problem).toBeNull();
  });
  it('la equivocada no empeora nada, deja una pista y no se repite', () => {
    const antes = con('waterlogged');
    const s = run(antes, care('shade', T0));
    expect(s.lastResolution).toMatchObject({ outcome: 'wrong', action: 'shade' });
    expect(p1(s)).toMatchObject({ cropId: 'limonero', growth: p1(antes).growth, stressedUntil: p1(antes).stressedUntil });
    expect(careBlock(s, p1(s), 'shade', T0)).toBe('tried');
    expect(gardenReducer(s, care('shade', T0))).toBe(s);
  });
  it('podar sirve aunque ya se haya podado en el ciclo, y sin problema los remedios no hacen nada', () => {
    const s = run(garden(), plant('limonero', 1), care('prune', T0), photo('humid_fungus'));
    expect(p1(run(s, care('prune', T0))).problem).toBeNull();
    const sano = run(garden(), plant('limonero', 1));
    expect(gardenReducer(sano, care('drainage', T0))).toBe(sano);
  });
  it('anotar el riego real resuelve la falta de agua', () => {
    const s = run(con('dry_pot'), { type: 'SYNC_REAL_LOG', now: T0, entryId: 'r1', kind: 'water', localDay: '2027-10-10', linkedPlotId: 'p1' });
    expect(p1(s).problem).toBeNull();
    expect(s.problemsSolved).toBe(1);
  });
  it('la pudrición apical es del fruto: aparece tarde, solo en tomate y morrón, y la resuelve regar', () => {
    let s = run(garden({ xp: 600 }), plant('morron', 0.3));
    for (let h = 6; h < 72; h += 6) {
      s = run(s, tick(T0 + h * HOUR_MS));
      if (p1(s).problem) break;
      s = run(s, care('water', T0 + h * HOUR_MS));
    }
    expect(p1(s).problem?.id).toBe('blossom_rot');
    expect(p1(s).growth).toBeGreaterThanOrEqual(0.6 * 2400);
    const ahora = s.lastTickAt;
    const abonada = run(s, care('prune_compost', ahora));
    expect(abonada.lastResolution).toMatchObject({ outcome: 'partial' });
    expect(p1(run(abonada, care('water', ahora))).problem).toBeNull();
    const limon = run(garden(), plant('limonero', 1));
    expect(gardenReducer(limon, photo('blossom_rot'))).toBe(limon);
  });
  it('«podar y abonar» cobra una vez, cuenta los dos cuidados y resuelve la plaga; con compostera cuesta la mitad', () => {
    const s = run(con('pests'), care('prune_compost', T0));
    expect(p1(s)).toMatchObject({ problem: null, cares: ['prune', 'compost'] });
    expect(s.brotes).toBe(con('pests').brotes - 10);
    expect([compostCostOf(garden({ xp: 199 })), compostCostOf(garden({ xp: 200 }))]).toEqual([10, 5]);
    const pobre = { ...con('pests'), brotes: 3 };
    expect(careBlock(pobre, p1(pobre), 'prune_compost', T0)).toBe('brotes');
    expect(careBlock(pobre, p1(pobre), 'prune', T0)).toBeNull();
  });
  it('ningún problema frena más de 12 h', () => {
    for (const id of PROBLEM_IDS.filter((x) => x !== 'tired_soil')) {
      const s = run(garden(), plant('tomate', 1), photo(id));
      expect(p1(s).problem?.id).toBe(id);
      expect(healthStateAt(p1(s), T0 + 12 * HOUR_MS)).toBe('normal');
    }
  });
  it('una foto también puede dar solo un impulso, una vez', () => {
    const s = run(garden(), plant('limonero', 1), photo(null));
    expect(p1(s)).toMatchObject({ problem: null, boostedUntil: T0 + 12 * HOUR_MS });
    expect(gardenReducer(s, photo(null))).toBe(s);
  });
  it('una foto se lleva una sola vez, y varias plagas en la misma siembra premian una', () => {
    const s = run(con('pests'), care('prune', T0));
    expect(gardenReducer(s, photo('pests'))).toBe(s);
    const otra = run(s, photo('pests', 'f2'), care('prune', T0));
    expect([otra.xp, otra.problemsSolved]).toEqual([12, 1]);
    expect(gardenReducer(garden(), photo('pests')).plots[0]!.problem).toBeNull();
  });
});

describe('hitos desde la última parcela', () => {
  it('lo que sirvió para la 4 no sirve para la 7', () => {
    const log = (n: number): GardenAction => ({ type: 'SYNC_REAL_LOG', now: T0, entryId: `r${n}`, kind: 'note', localDay: '2027-10-10' });
    const unlock: GardenAction = { type: 'UNLOCK_NEXT_PARCEL', now: T0 };
    const seis = run(garden(), unlock, log(1), log(2), unlock, unlock, unlock);
    expect(seis.plots).toHaveLength(6);
    expect(nextParcel(seis)).toMatchObject({ parcelNumber: 7, reason: 'milestone' });
    expect(gardenReducer(seis, unlock)).toBe(seis);
    expect(run(seis, log(3), unlock).plots).toHaveLength(6);
    expect(run(seis, log(3), log(4), unlock).plots).toHaveLength(7);
    // Las familias también cuentan desde la última parcela abierta.
    const viejas = { asteraceae: 9, lamiaceae: 9, solanaceae: 9, rutaceae: 9, fabaceae: 9 };
    const encargo = { ...seis, problemsSolved: 1, familyHarvests: viejas, distinctFamiliesAtLastUnlock: viejas };
    expect(gardenReducer(encargo, unlock)).toBe(encargo);
    expect(run({ ...encargo, distinctFamiliesAtLastUnlock: {} }, unlock).distinctFamiliesAtLastUnlock).toEqual(viejas);
  });
  it('v1 → v2: conserva lo hecho para la 4, y con más parcelas empieza a contar', () => {
    const v1 = (parcels: number) => {
      const { rotationsAtLastUnlock: _a, realLogsAtLastUnlock: _b, resolutionsAtLastUnlock: _c, distinctFamiliesAtLastUnlock: _d, familyHarvests: _e, problemsSolved: _f, lastHarvestDay: _g, ...old } = garden({ completedRotations: 5, realLogEntriesLinked: 3 });
      return JSON.stringify({ ...old, schemaVersion: 1, plots: Array.from({ length: parcels }, (_, i) => ({ id: `p${i + 1}`, cropId: i ? null : 'tomate', growth: 50, wateredAt: T0, stressedUntil: i ? 0 : T0 + HOUR_MS, readyAt: null, cares: ['prune'] })) });
    };
    const tres = migrateGardenSave(v1(3), T0);
    expect(tres.outcome).toBe('migrated');
    expect(milestoneProgress(tres.state)).toEqual({ rotations: 5, realLogs: 3, families: 0, resolutions: 0 });
    expect(p1(tres.state)).toMatchObject({ growth: 50, cares: ['prune'], problem: { id: 'pests' } });
    expect(milestoneProgress(migrateGardenSave(v1(6), T0).state)).toEqual({ rotations: 0, realLogs: 0, families: 0, resolutions: 0 });
  });
});

describe('combo del día', () => {
  it('la primera cosecha de cada día no lleva premio', () => {
    const listas = (at: number) => garden({ lastTickAt: at }).plots.map((p, i) => ({ ...p, cropId: (['tomate', 'albahaca'] as const)[i]!, readyAt: at, growth: 1 }));
    const cosecha = (plotId: string, now: number): GardenAction => ({ type: 'HARVEST_PLOT', now, plotId, roll: 1 });
    const noche = new Date(2027, 9, 10, 23).getTime();
    const s = run(garden({ plots: listas(noche), lastTickAt: noche }), cosecha('p1', noche));
    expect(s.lastHarvest?.combo).toBe(1);
    expect(run(s, cosecha('p2', noche)).lastHarvest?.combo).toBe(2);
    expect(run(s, cosecha('p2', noche + 2 * HOUR_MS)).lastHarvest?.combo).toBe(1);
  });
  it('en la simulación el combo queda entre 35 y 45 %, y nadie queda trabado', () => {
    for (const bitacora of [true, false]) {
      const r = simular({ cadaHoras: 24, bitacora, resuelve: bitacora, partidas: 8 });
      expect(r.combo).toBeGreaterThan(0.35);
      expect(r.combo).toBeLessThan(0.45);
      expect(r.parcelas[4]).toBeLessThanOrEqual(8);
      expect(r.parcelas[10]).toBeLessThanOrEqual(35);
    }
  });
});

describe('escena', () => {
  it('un lazo entre una parcela y la siguiente, si son compañeras', () => {
    const plots = ['tomate', 'albahaca', 'lechuga', 'calendula'].map((cropId, i) => ({ ...p1(garden()), id: `p${i + 1}`, cropId: cropId as 'tomate' }));
    expect(plots.map((_, i) => linkedWithNext(plots, i))).toEqual([true, false, true, false]);
  });
});

describe('métricas', () => {
  it('cada cambio sale una vez, por el adaptador que se elija', () => {
    const capture = jest.fn();
    const enviar = createGardenTelemetry(postHogTelemetry({ capture }));
    const plantada = run(garden({ xp: 198 }), plant('limonero', 1));
    const conFoto = gardenReducer(plantada, photo('waterlogged'));
    enviar(photo('waterlogged'), conFoto, plantada);
    const resuelta = gardenReducer(conFoto, care('drainage', T0));
    enviar(care('drainage', T0), resuelta, conFoto);
    expect(capture.mock.calls).toEqual([
      ['jardin_problema', { problema: 'waterlogged', origen: 'photo' }],
      ['jardin_resolucion', { problema: 'waterlogged', resultado: 'solved', accion: 'drainage' }],
      ['jardin_nivel', { nivel: 2 }],
    ]);
    const luego = gardenReducer(resuelta, tick(T0 + 5 * HOUR_MS));
    expect(gardenEvents(tick(T0 + 5 * HOUR_MS), luego, resuelta)).toEqual([['jardin_regreso', { horas: 5 }]]);
  });
});
