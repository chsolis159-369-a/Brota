import { DAY_MS, HOUR_MS } from '@/game/brotivoSimulation';
import { careBlock, createGarden, findPlotFor, gardenReducer, healthStateAt, isSealActive, migrateGardenSave, minutesLeft, neighborIndexes, waterStateAt, type GardenAction, type GardenState } from '@/game/gardenReducer';

const T0 = new Date(2027, 9, 10, 12).getTime(); // primavera
const run = (s: GardenState, ...actions: GardenAction[]) => actions.reduce(gardenReducer, s);
const plant = (cropId: 'lechuga' | 'tomate' | 'albahaca' | 'calendula' | 'limonero', plotId = 'p1', now = T0): GardenAction => ({ type: 'PLANT_CROP', now, plotId, cropId, roll: 1 });
const tick = (now: number): GardenAction => ({ type: 'TICK', now });
const log = (entryId: string, kind: 'water' | 'pest' | 'note' | 'fertilize', localDay: string, now = T0, linkedPlotId?: string): GardenAction => ({ type: 'SYNC_REAL_LOG', now, entryId, kind, localDay, ...(linkedPlotId ? { linkedPlotId } : {}) });
const rich = (): GardenState => ({ ...createGarden(T0), brotes: 5000 });

describe('tiempo', () => {
  it('muchos TICK cortos dan lo mismo que uno largo', () => {
    const start = run(rich(), plant('limonero'), { type: 'APPLY_CARE', now: T0, plotId: 'p1', care: 'water' }, { type: 'APPLY_CARE', now: T0, plotId: 'p1', care: 'prune' });
    const long = run(start, tick(T0 + 20 * HOUR_MS));
    let short = start;
    for (let t = T0; t <= T0 + 20 * HOUR_MS; t += 7 * 60_000) short = gardenReducer(short, tick(t));
    short = gardenReducer(short, tick(T0 + 20 * HOUR_MS));
    expect(short.plots[0]!.growth).toBeCloseTo(long.plots[0]!.growth, 5);
    // 8 h óptimo y potenciado, 4 h normal y potenciado, 8 h normal, todo en temporada.
    expect(long.plots[0]!.growth).toBeCloseTo((480 * 1.15 * 1.2 + 240 * 1.2 + 480) * 1.25, 5);
  });
  it('volver a los 10 días cuenta 24 h y nada se muere', () => {
    const day = run(rich(), plant('limonero'), tick(T0 + DAY_MS));
    const late = run(rich(), plant('limonero'), tick(T0 + 10 * DAY_MS));
    expect(late.plots[0]!.growth).toBeCloseTo(day.plots[0]!.growth, 5);
    expect(late.plots[0]!.growth).toBeGreaterThan(0);
    expect(late.plots[0]!.cropId).toBe('limonero');
  });
  it('un retroceso del reloj no cambia nada, y la acción siguiente vale', () => {
    const s = run(rich(), plant('tomate'), tick(T0 + HOUR_MS));
    expect(gardenReducer(s, tick(T0))).toBe(s);
    expect(gardenReducer(s, tick(T0 + HOUR_MS))).toBe(s);
    expect(run(s, { type: 'APPLY_CARE', now: T0, plotId: 'p1', care: 'prune' }).plots[0]!.cares).toEqual(['prune']);
  });
  it('si el reloj estaba un año adelantado, al corregirlo el jardín sigue', () => {
    const wrong = run(rich(), plant('limonero'), { type: 'APPLY_CARE', now: T0 + 365 * DAY_MS, plotId: 'p1', care: 'water' });
    const fixed = gardenReducer(wrong, tick(T0 + HOUR_MS));
    expect(fixed.plots[0]!.growth).toBe(wrong.plots[0]!.growth);
    expect(gardenReducer(fixed, tick(T0 + 5 * HOUR_MS)).plots[0]!.growth).toBeGreaterThan(fixed.plots[0]!.growth);
  });
  it('readyAt es la hora en que estuvo lista, no la hora en que se miró', () => {
    const s = run(rich(), plant('lechuga'), tick(T0 + 20 * HOUR_MS));
    expect(s.plots[0]!.readyAt).toBe(T0 + (720 / 1.25) * 60_000);
    expect(minutesLeft(run(rich(), plant('lechuga')).plots[0]!, T0)).toBe(576);
  });
});

describe('plantar y cuidar', () => {
  it('cobra, usa la semilla si hay y no planta en una parcela ocupada', () => {
    const s = run(rich(), plant('tomate'));
    expect(s.brotes).toBe(4990);
    expect(gardenReducer(s, plant('lechuga'))).toBe(s);
    const seeded = run({ ...rich(), seeds: { tomate: 1 } }, plant('tomate'));
    expect([seeded.brotes, seeded.seeds.tomate]).toEqual([5000, 0]);
    const poor = { ...createGarden(T0), brotes: 0 };
    expect(gardenReducer(poor, plant('tomate'))).toBe(poor);
    expect(gardenReducer(poor, plant('lechuga')).plots[0]!.cropId).toBe('lechuga');
  });
  it('no deja regar de más, y poda y compost van una vez por ciclo', () => {
    let s = run(rich(), plant('tomate'), { type: 'APPLY_CARE', now: T0, plotId: 'p1', care: 'water' }, { type: 'APPLY_CARE', now: T0, plotId: 'p1', care: 'compost' });
    expect(s.brotes).toBe(4980);
    expect(careBlock(s, s.plots[0]!, 'water', T0)).toBe('wet');
    expect(careBlock(s, s.plots[0]!, 'compost', T0)).toBe('done');
    expect(gardenReducer(s, { type: 'APPLY_CARE', now: T0, plotId: 'p1', care: 'water' })).toBe(s);
    s = run(s, tick(T0 + 9 * HOUR_MS));
    expect(careBlock(s, s.plots[0]!, 'water', T0 + 9 * HOUR_MS)).toBeNull();
    expect(waterStateAt(s.plots[0]!, T0 + 25 * HOUR_MS)).toBe('dry');
  });
  it('vecinas en la grilla de 3 columnas y sinergia que se recalcula', () => {
    expect(neighborIndexes(2, 6)).toEqual([1, 5]);
    expect(neighborIndexes(3, 6)).toEqual([4, 0]);
    expect(neighborIndexes(1, 2)).toEqual([0]);
    let s = run(rich(), plant('lechuga'), plant('calendula', 'p2'));
    expect(s.plots.map((p) => p.companion)).toEqual([true, true]);
    s = run(s, tick(T0 + DAY_MS), { type: 'HARVEST_PLOT', now: T0 + DAY_MS, plotId: 'p1', roll: 1 });
    expect(s.plots.map((p) => p.companion)).toEqual([false, false]);
  });
});

describe('cosechar', () => {
  const grown = (s: GardenState, crop: 'lechuga' | 'albahaca', now: number) => run(s, plant(crop, 'p1', now), tick(now + DAY_MS), { type: 'HARVEST_PLOT', now: now + DAY_MS, plotId: 'p1', roll: 1 });
  it('no se cosecha antes de tiempo ni dos veces', () => {
    const s = run(rich(), plant('lechuga'));
    expect(gardenReducer(s, { type: 'HARVEST_PLOT', now: T0, plotId: 'p1', roll: 0 })).toBe(s);
    const done = grown(rich(), 'lechuga', T0);
    expect(done.brotes).toBe(5018);
    expect(gardenReducer(done, { type: 'HARVEST_PLOT', now: T0 + DAY_MS, plotId: 'p1', roll: 0 })).toBe(done);
  });
  it('cambiar de familia en la parcela suma una rotación; repetirla, no', () => {
    let s = grown(rich(), 'lechuga', T0);
    expect(s.completedRotations).toBe(0);
    s = grown(s, 'lechuga', T0 + DAY_MS);
    expect(s.completedRotations).toBe(0);
    s = grown(s, 'albahaca', T0 + 2 * DAY_MS);
    expect(s.completedRotations).toBe(1);
  });
  it('pasada deja semilla con más facilidad', () => {
    const late = T0 + 5 * DAY_MS;
    const s = run(rich(), plant('lechuga'), tick(T0 + DAY_MS), { type: 'HARVEST_PLOT', now: late, plotId: 'p1', roll: 0.2 });
    expect(s.lastHarvest).toMatchObject({ overripe: true, seed: true, brotes: 14 });
    expect(s.seeds.lechuga).toBe(1);
  });
});

describe('parcela 4', () => {
  it('bloqueada con Brotes de sobra hasta tener el hito', () => {
    const three = run(rich(), { type: 'UNLOCK_NEXT_PARCEL', now: T0 });
    expect(three.plots).toHaveLength(3);
    expect(three.brotes).toBe(4880);
    expect(gardenReducer(three, { type: 'UNLOCK_NEXT_PARCEL', now: T0 })).toBe(three);
    const four = run(three, log('r1', 'note', '2027-10-10'), { type: 'UNLOCK_NEXT_PARCEL', now: T0 });
    expect(four.plots.map((p) => p.id)).toEqual(['p1', 'p2', 'p3', 'p4']);
  });
});

describe('bitácora real', () => {
  it('la misma entrada cuenta una sola vez', () => {
    const s = run(rich(), log('r1', 'water', '2027-10-10'));
    expect(s.realLogEntriesLinked).toBe(1);
    expect(gardenReducer(s, log('r1', 'water', '2027-10-11', T0 + DAY_MS))).toBe(s);
  });
  it('un Sello por día local, activo 24 h', () => {
    const s = run(rich(), log('r1', 'note', '2027-10-10'), log('r2', 'note', '2027-10-10', T0 + 5 * HOUR_MS));
    expect(s.realLogEntriesLinked).toBe(2);
    expect(s.sealUntil).toBe(T0 + DAY_MS);
    expect([isSealActive(s, T0 + DAY_MS - 1), isSealActive(s, T0 + DAY_MS)]).toEqual([true, false]);
    expect(run(s, log('r3', 'note', '2027-10-11', T0 + 13 * HOUR_MS)).sealUntil).toBe(T0 + 37 * HOUR_MS);
  });
  it('viajar a un huso con la fecha de ayer no da otro Sello', () => {
    const s = run(rich(), log('r1', 'note', '2027-10-10'), log('r2', 'note', '2027-10-09', T0 + HOUR_MS));
    expect([s.sealUntil, s.lastSealDay]).toEqual([T0 + DAY_MS, '2027-10-10']);
  });
  it('ayuda a la parcela vinculada; una plaga anotada es un problema que se puede resolver', () => {
    let s = run(rich(), plant('tomate'));
    const id = findPlotFor(s, 'tomate')!;
    expect([id, findPlotFor(s, 'lechuga'), findPlotFor(s, null)]).toEqual(['p1', undefined, undefined]);
    s = run(s, log('r1', 'water', '2027-10-10', T0, id), log('r2', 'pest', '2027-10-10', T0, id));
    expect([waterStateAt(s.plots[0]!, T0), healthStateAt(s.plots[0]!, T0)]).toEqual(['optimal', 'stressed']);
    s = run(s, { type: 'APPLY_CARE', now: T0, plotId: id, care: 'prune' });
    expect(healthStateAt(s.plots[0]!, T0)).toBe('boosted');
    expect(s.plots[0]!.problem).toBeNull();
    expect(run(rich(), log('r1', 'water', '2027-10-10', T0, 'p99')).realLogEntriesLinked).toBe(1);
  });
});

describe('guardado', () => {
  it('ida y vuelta sin perder nada', () => {
    const s = run(rich(), plant('lechuga'), plant('calendula', 'p2'), log('r1', 'water', '2027-10-10', T0, 'p1'), tick(T0 + 3 * HOUR_MS));
    expect(migrateGardenSave(JSON.stringify(s), T0)).toEqual({ state: s, outcome: 'ok' });
  });
  it('v0 → v2, pasando por la v1', () => {
    const v0 = { coins: 77, xp: 5, lastSavedAt: T0 - HOUR_MS, plots: [{ cropId: 'lechuga', progress: 0.5 }, { cropId: 'calendula', progress: 0 }, { cropId: 'dragón' }] };
    const { state, outcome } = migrateGardenSave(JSON.stringify(v0), T0);
    expect(outcome).toBe('migrated');
    expect(state).toMatchObject({ schemaVersion: 2, brotes: 77, xp: 5, lastTickAt: T0 - HOUR_MS });
    expect(state.plots.map((p) => [p.cropId, p.growth, p.companion])).toEqual([['lechuga', 360, true], ['calendula', 0, true], [null, 0, false]]);
  });
  it.each(['', '{', 'null', '[]', '3', '{"plots":1}', '{"schemaVersion":"x","plots":[]}'])('con %p empieza de nuevo y lo avisa', (text) => {
    expect(migrateGardenSave(text, T0)).toEqual({ state: createGarden(T0), outcome: 'corrupt' });
  });
  it('un campo dañado no arrastra al resto, y una versión futura no se toca', () => {
    const { state } = migrateGardenSave(JSON.stringify({ ...rich(), xp: 'mucho', seeds: null, plots: [null, { cropId: 'tomate', growth: 1e9, readyAt: null }] }), T0);
    expect(state).toMatchObject({ brotes: 5000, xp: 0, seeds: {} });
    expect(state.plots[1]!.growth).toBe(2160);
    expect(gardenReducer(state, tick(T0 + 1000)).plots[1]!.readyAt).not.toBeNull();
    expect(migrateGardenSave(JSON.stringify({ ...rich(), schemaVersion: 3 }), T0).outcome).toBe('newer');
  });
});
