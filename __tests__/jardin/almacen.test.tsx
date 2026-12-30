import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { inicializarDatos, migrar } from '@/db';
import { createGarden } from '@/game/gardenReducer';
import { backupKey, createGardenStore, GARDEN_STORAGE_KEY as KEY, migrationBackupKey } from '@/game/gardenStore';
import { garden } from '@/game/garden';
import { appTelemetry, createGardenTelemetry } from '@/game/gardenTelemetry';
import { useBrotivoGarden } from '@/game/useBrotivoGarden';
import { escucharEventos } from '@/servicios/analytics';
import { useDatos } from '@/store/datos';

import { abrirBaseDePrueba } from '../ayudas/sqlite-node';

function memory(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return { data, getItem: jest.fn((k: string) => data.get(k) ?? null), setItem: jest.fn((k: string, v: string) => void data.set(k, v)), removeItem: jest.fn((k: string) => void data.delete(k)) };
}

describe('almacén del jardín', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('junta varios cambios en un solo guardado y no escribe por el paso del tiempo', async () => {
    const storage = memory();
    const s = createGardenStore({ storage });
    await s.hydrate();
    s.plant('p1', 'lechuga');
    s.care('p1', 'water');
    s.care('p1', 'prune');
    expect(storage.setItem).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(400);
    expect(storage.setItem).toHaveBeenCalledTimes(1);
    jest.setSystemTime(Date.now() + 60_000);
    expect(s.tick()).toBe(true);
    await jest.advanceTimersByTimeAsync(5000);
    expect(storage.setItem).toHaveBeenCalledTimes(1);
  });
  it('un guardado dañado queda copiado antes de empezar de nuevo', async () => {
    const storage = memory({ [KEY]: '{roto' });
    const s = createGardenStore({ storage });
    await s.hydrate();
    expect(s.getSnapshot()).toMatchObject({ ready: true, recovered: true });
    expect(storage.data.get(backupKey(KEY))).toBe('{roto');
  });
  it('antes de pasar a la versión nueva copia el guardado; si no puede, no lo pisa', async () => {
    const viejo = JSON.stringify({ ...createGarden(Date.now()), schemaVersion: 1, brotes: 77 });
    const storage = memory({ [KEY]: viejo });
    const s = createGardenStore({ storage });
    await s.hydrate();
    await s.flushSave();
    expect(s.getSnapshot()).toMatchObject({ recovered: false, state: { brotes: 77 } });
    expect(storage.data.get(migrationBackupKey(KEY))).toBe(viejo);
    expect(JSON.parse(storage.data.get(KEY)!).schemaVersion).toBe(2);
    const lleno = memory({ [KEY]: viejo });
    lleno.setItem.mockImplementation(() => { throw new Error('lleno'); });
    const b = createGardenStore({ storage: lleno });
    await b.hydrate();
    b.plant('p1', 'lechuga');
    await b.flushSave();
    expect(lleno.data.get(KEY)).toBe(viejo);
  });
  it('si no se pudo leer o copiar, no pisa lo que había', async () => {
    const unreadable = memory({ [KEY]: 'sano' });
    unreadable.getItem.mockImplementation(() => { throw new Error('disco'); });
    const a = createGardenStore({ storage: unreadable });
    await a.hydrate();
    expect(a.plant('p1', 'lechuga')).toBe(true);
    await a.flushSave();
    expect(unreadable.data.get(KEY)).toBe('sano');
    const full = memory({ [KEY]: '{roto' });
    full.setItem.mockImplementation(() => { throw new Error('lleno'); });
    const b = createGardenStore({ storage: full });
    await b.hydrate();
    b.plant('p1', 'lechuga');
    await b.flushSave();
    expect(full.data.get(KEY)).toBe('{roto');
  });
  it('un guardado que falla se reintenta', async () => {
    const storage = memory();
    const s = createGardenStore({ storage });
    await s.hydrate();
    storage.setItem.mockImplementationOnce(() => { throw new Error('ocupado'); });
    s.plant('p1', 'lechuga');
    await s.flushSave();
    expect(storage.data.has(KEY)).toBe(false);
    await s.flushSave();
    expect(JSON.parse(storage.data.get(KEY)!).plots[0].cropId).toBe('lechuga');
  });
  it('una entrada real con el jardín cerrado carga, aplica y guarda', async () => {
    const storage = memory({ [KEY]: JSON.stringify({ ...createGarden(Date.now()), brotes: 500 }) });
    const s = createGardenStore({ storage });
    expect(await s.syncRealLog({ entryId: 'a', kind: 'water' })).toBe(true);
    expect(await s.syncRealLog({ entryId: 'a', kind: 'water' })).toBe(false);
    expect(JSON.parse(storage.data.get(KEY)!)).toMatchObject({ brotes: 500, realLogEntriesLinked: 1 });
  });
});

describe('useBrotivoGarden', () => {
  it('avanza en primer plano, frena y guarda al salir, y se pone al día al volver', async () => {
    jest.useFakeTimers();
    let change: (s: AppStateStatus) => void = () => {};
    const remove = jest.fn();
    const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_e, l) => { change = l as typeof change; return { remove } as never; });
    let now = new Date(2027, 9, 10).getTime();
    const storage = memory();
    const { result, unmount } = await renderHook(() => useBrotivoGarden({ storage, now: () => now, tickIntervalMs: 1000 }));
    await act(async () => {});
    await act(async () => void result.current.store.plant('p1', 'tomate'));
    const growth = () => result.current.state.plots[0]!.growth;
    now += 60_000;
    await act(async () => { await jest.advanceTimersByTimeAsync(1000); });
    const active = growth();
    expect(active).toBeCloseTo(1.25);
    await act(async () => { change('background'); });
    expect(JSON.parse(storage.data.get(KEY)!).plots[0].growth).toBeCloseTo(active);
    now += 60 * 60_000;
    await act(async () => { await jest.advanceTimersByTimeAsync(10_000); });
    expect(growth()).toBe(active);
    await act(async () => { change('active'); });
    expect(growth()).toBeCloseTo(76.25);
    await unmount();
    expect(remove).toHaveBeenCalled();
    spy.mockRestore();
    jest.useRealTimers();
  });
});

describe('métricas y primer plano', () => {
  it('volver a la app avisa una sola vez', async () => {
    let change: (s: AppStateStatus) => void = () => {};
    const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_e, l) => { change = l as typeof change; return { remove: jest.fn() } as never; });
    const eventos: string[] = [];
    const quitar = escucharEventos((e) => eventos.push(e));
    let now = Date.now();
    const { unmount } = await renderHook(() => useBrotivoGarden({ storage: memory(), now: () => now, onChange: createGardenTelemetry(appTelemetry) }));
    await act(async () => {});
    await act(async () => { change('background'); });
    now += 3 * 3_600_000;
    await act(async () => { change('inactive'); change('active'); change('active'); });
    expect(eventos).toEqual(['jardin_regreso']);
    quitar();
    await unmount();
    spy.mockRestore();
  });
});

describe('puente con la bitácora', () => {
  it('un registro propio cuenta, uno de ejemplo no, y borrar todo borra el jardín', async () => {
    const db = abrirBaseDePrueba();
    await migrar(db);
    await inicializarDatos(db);
    const S = () => useDatos.getState();
    await S().cargar(db);
    await garden.hydrate();
    garden.plant('p1', 'tomate');
    await S().registrar(S().cultivos.find((c) => c.ejemplo)!.id, 'Riego', '');
    await new Promise((r) => setTimeout(r, 0));
    expect(garden.getSnapshot().state.realLogEntriesLinked).toBe(0);
    const r = await S().crearCultivo({ nombre: 'Balcón', tipo: 'Tomate perita', ubicacion: 'exterior', etapa: 'Siembra', fecha: '2027-10-10' });
    await S().registrar((r as { id: string }).id, 'Poda', '');
    await new Promise((x) => setTimeout(x, 0));
    const s = garden.getSnapshot().state;
    expect(s.realLogEntriesLinked).toBe(1);
    expect(s.plots[0]!.cares).toEqual(['prune']);
    await S().borrarTodo();
    expect(garden.getSnapshot().state).toMatchObject({ realLogEntriesLinked: 0, brotes: 30 });
  });
});
