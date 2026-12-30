import {
  calculateParcelCost, canUnlockNextParcel, comboMultiplier, computeComboCount, computeEffectiveMinutes, DAY_MS, growthRate, HEALTH_MULTIPLIER, harvestPlot,
  HOUR_MS, OVERRIPE_AFTER_MS, plotStage, qualityFromCares, SEASON_MULTIPLIER, WATER_MULTIPLIER, type HealthState, type WaterState,
} from '@/game/brotivoSimulation';
import { areCompanions, CROP_FAMILIES, CROP_IDS, cropFromRealName, CROPS, seasonAt, type CropId, type SeasonFit } from '@/game/crops';

const base = { water: 'normal', season: 'neutral', health: 'normal' } as const;

describe('minutos efectivos', () => {
  it('fuera de la app cuenta 24 h como máximo, y el tope se puede cambiar', () => {
    expect(computeEffectiveMinutes({ ...base, elapsedMinutes: 600 })).toBe(600);
    expect(computeEffectiveMinutes({ ...base, elapsedMinutes: 99999 })).toBe(1440);
    expect(computeEffectiveMinutes({ ...base, elapsedMinutes: 99999, baseOfflineCapMinutes: 60 })).toBe(60);
  });
  it('en ninguna combinación el crecimiento llega a 0', () => {
    const rates = (Object.keys(WATER_MULTIPLIER) as WaterState[]).flatMap((water) =>
      (Object.keys(SEASON_MULTIPLIER) as SeasonFit[]).flatMap((season) => (Object.keys(HEALTH_MULTIPLIER) as HealthState[]).map((health) => growthRate({ water, season, health }))));
    expect(rates).toHaveLength(27);
    expect(Math.min(...rates)).toBeCloseTo(0.55 * 0.75 * 0.65, 6);
    expect(Math.max(...rates)).toBeCloseTo(1.15 * 1.25 * 1.2, 6);
  });
  it('una compañera al lado suma 10 %', () => {
    expect(computeEffectiveMinutes({ ...base, elapsedMinutes: 100, hasCompanion: true })).toBeCloseTo(110);
  });
  it.each([0, -5, NaN])('con %p minutos no crece', (elapsedMinutes) => expect(computeEffectiveMinutes({ ...base, elapsedMinutes })).toBe(0));
});

describe('parcelas', () => {
  it('el costo sube de a poco, en múltiplos de 10', () => {
    const costs = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(calculateParcelCost);
    expect(costs).toEqual([120, 180, 270, 390, 570, 840, 1230, 1780, 2590, 3750]);
  });
  const nada = { rotations: 0, realLogs: 0, families: 0, resolutions: 0 };
  const abrir = (numero: number, hecho: object, brotes = 99999) => canUnlockNextParcel({ parcels: numero - 1, brotes, sinceLastUnlock: { ...nada, ...hecho } });
  it('solo las parcelas 4, 7 y 10 piden un hito', () => {
    expect([3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((n) => !abrir(n, {}).ok)).toEqual([4, 7, 10]);
  });
  it.each([
    [4, { rotations: 2 }, { realLogs: 1 }, { families: 3 }, { rotations: 1, families: 2, resolutions: 9 }],
    [7, { rotations: 4 }, { realLogs: 2 }, { families: 5, resolutions: 1 }, { rotations: 3, realLogs: 1, families: 5 }],
    [10, { rotations: 6 }, { realLogs: 3 }, { families: 7, resolutions: 2 }, { rotations: 5, realLogs: 2, families: 7, resolutions: 1 }],
  ])('la %i se abre con cualquiera de las tres opciones, y casi no alcanza', (numero, a, b, c, casi) => {
    expect([a, b, c].map((hecho) => abrir(numero, hecho).ok)).toEqual([true, true, true]);
    expect(abrir(numero, casi)).toMatchObject({ ok: false, reason: 'milestone', parcelNumber: numero });
  });
  it('con el hito y sin Brotes dice cuántos faltan, y hay un máximo de 12', () => {
    expect(abrir(4, { realLogs: 1 }, 100)).toMatchObject({ ok: false, reason: 'brotes', missingBrotes: 80 });
    expect(abrir(13, {}).reason).toBe('max');
  });
});

describe('cosecha', () => {
  const crop = { baseBrotes: 100, baseXp: 100, quality: 'good', overripe: false, combo: 1, sealActive: false } as const;
  it('volver a las 48 h llega a tiempo; después se pasa, sin perderse', () => {
    const plot = { cropId: 'tomate', readyAt: 0 } as const;
    expect(plotStage(plot, OVERRIPE_AFTER_MS - 1)).toBe('ready');
    expect(plotStage(plot, OVERRIPE_AFTER_MS)).toBe('overripe');
    expect(plotStage(plot, 365 * DAY_MS)).toBe('overripe');
  });
  it('pasada da 0,8 de Brotes y 15 puntos más de semilla', () => {
    expect(harvestPlot(crop, () => 0.2)).toMatchObject({ brotes: 100, seed: false });
    expect(harvestPlot({ ...crop, overripe: true }, () => 0.2)).toMatchObject({ brotes: 80, seed: true });
    expect(harvestPlot({ ...crop, overripe: true }, () => 0.3).seed).toBe(false);
  });
  it('calidad, combo y Sello', () => {
    expect([0, 1, 2, 3].map(qualityFromCares)).toEqual(['poor', 'good', 'good', 'great']);
    expect(harvestPlot({ ...crop, quality: 'poor' }, () => 1).brotes).toBe(90);
    expect(harvestPlot({ ...crop, quality: 'great', combo: 4 }, () => 1).brotes).toBe(155);
    expect(harvestPlot({ ...crop, sealActive: true }, () => 1)).toMatchObject({ brotes: 100, xp: 120 });
  });
  it('el premio: nada con una familia, 8 % por cada otra y 24 % de tope', () => {
    expect([0, 1, 2, 3, 4, 9].map((n) => +comboMultiplier(n).toFixed(2))).toEqual([1, 1, 1.08, 1.16, 1.24, 1.24]);
  });
  it('el combo cuenta familias distintas de las últimas 12 h; repetir no suma y con cuatro se completa', () => {
    const now = 100 * DAY_MS;
    const h = (cropId: CropId, hours: number) => ({ cropId, at: now - hours * HOUR_MS });
    expect(computeComboCount([], 'lechuga', now)).toBe(1);
    expect(computeComboCount([h('tomate', 11.9), h('albahaca', 12)], 'lechuga', now)).toBe(2);
    expect(computeComboCount([h('tomate', 1)], 'morron', now)).toBe(1);
    expect(computeComboCount([h('tomate', 1), h('morron', 1), h('albahaca', 1), h('limonero', 1)], 'calendula', now)).toBe(4);
    expect(computeComboCount([h('tomate', 1), h('albahaca', 1), h('limonero', 1), h('arveja', 1)], 'calendula', now)).toBe(1);
    expect(computeComboCount([h('tomate', 1), h('lechuga', 2)], 'lechuga', now)).toBe(1);
    expect(computeComboCount([h('tomate', -1)], 'lechuga', now)).toBe(1);
  });
});

describe('catálogo', () => {
  it('está completo y siempre hay algo gratis para plantar', () => {
    expect(CROP_IDS.every((id) => CROPS[id].id === id && CROPS[id].growthMinutes > 0)).toBe(true);
    expect(CROPS.lechuga.plantCost).toBe(0);
  });
  it('ningún cultivo rinde mucho más por hora que otro', () => {
    const perHour = CROP_IDS.map((id) => ((CROPS[id].baseBrotes - CROPS[id].plantCost) / CROPS[id].growthMinutes) * 60);
    expect(Math.max(...perHour) / Math.min(...perHour)).toBeLessThan(1.1);
  });
  it('hay siete familias, las que pide el hito de la parcela 10', () => {
    expect(new Set(CROP_IDS.map((id) => CROPS[id].family))).toEqual(new Set(CROP_FAMILIES));
    expect(CROP_FAMILIES).toHaveLength(7);
  });
  it('las compañeras valen en los dos sentidos', () => {
    expect([areCompanions('tomate', 'albahaca'), areCompanions('albahaca', 'tomate'), areCompanions('lechuga', 'calendula'), areCompanions('tomate', 'lechuga')]).toEqual([true, true, true, false]);
  });
  it('estaciones del hemisferio sur', () => {
    expect([0, 3, 6, 9, 11].map((m) => seasonAt(new Date(2027, m, 15).getTime()))).toEqual(['summer', 'autumn', 'winter', 'spring', 'summer']);
  });
  it('reconoce el cultivo real por su nombre, sin confundir palabras', () => {
    expect(cropFromRealName('Tomate cherry', 'Los del patio')).toBe('tomate');
    expect(cropFromRealName('Caléndulas')).toBe('calendula');
    expect(cropFromRealName('Limón', 'Pepe')).toBe('limonero');
    expect(cropFromRealName('Limones')).toBe('limonero');
    expect(cropFromRealName('Pimiento rojo')).toBe('morron');
    expect(cropFromRealName('Limonada', 'Pera')).toBeNull();
  });
});
