import {
  calculateParcelCost, canUnlockNextParcel, computeComboCount, computeEffectiveMinutes, DAY_MS, growthRate, HEALTH_MULTIPLIER, harvestPlot,
  HOUR_MS, needsMilestone, OVERRIPE_AFTER_MS, plotStage, qualityFromCares, SEASON_MULTIPLIER, WATER_MULTIPLIER, type HealthState, type WaterState,
} from '@/game/brotivoSimulation';
import { areCompanions, CROP_IDS, cropFromRealName, CROPS, seasonAt, type SeasonFit } from '@/game/crops';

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
  it('las parcelas 4, 7 y 10 piden un hito', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(needsMilestone)).toEqual([4, 7, 10]);
  });
  it('la 4 se abre con 2 rotaciones, un registro real o 2 problemas resueltos, no solo con Brotes', () => {
    const with_ = (x: object, brotes = 9999) => canUnlockNextParcel({ parcels: 3, brotes, sinceLastUnlock: { rotations: 1, logEntries: 0, problemsSolved: 1, ...x } });
    expect(with_({})).toMatchObject({ ok: false, reason: 'milestone', parcelNumber: 4 });
    expect(with_({ rotations: 2 }).ok).toBe(true);
    expect(with_({ logEntries: 1 }).ok).toBe(true);
    expect(with_({ problemsSolved: 2 }).ok).toBe(true);
    expect(with_({ logEntries: 1 }, 100)).toMatchObject({ ok: false, reason: 'brotes', missingBrotes: 80 });
  });
  it('la 3 no pide hito y hay un máximo', () => {
    expect(canUnlockNextParcel({ parcels: 2, brotes: 120, sinceLastUnlock: { rotations: 0, logEntries: 0, problemsSolved: 0 } }).ok).toBe(true);
    expect(canUnlockNextParcel({ parcels: 12, brotes: 1e9, sinceLastUnlock: { rotations: 9, logEntries: 9, problemsSolved: 9 } }).reason).toBe('max');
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
    expect(harvestPlot({ ...crop, quality: 'great', combo: 4 }, () => 1).brotes).toBe(150);
    expect(harvestPlot({ ...crop, sealActive: true }, () => 1)).toMatchObject({ brotes: 100, xp: 120 });
  });
  it('el combo cuenta cultivos distintos de las últimas 12 h, hasta 4, y repetir no suma', () => {
    const now = 100 * DAY_MS;
    const h = (cropId: 'lechuga' | 'tomate' | 'albahaca' | 'limonero', hours: number) => ({ cropId, at: now - hours * HOUR_MS });
    expect(computeComboCount([], 'lechuga', now)).toBe(1);
    expect(computeComboCount([h('lechuga', 1), h('lechuga', 2)], 'lechuga', now)).toBe(1);
    expect(computeComboCount([h('tomate', 11.9), h('albahaca', 12)], 'lechuga', now)).toBe(2);
    expect(computeComboCount([h('tomate', 1), h('albahaca', 1), h('lechuga', 1), h('limonero', 1)], 'calendula', now)).toBe(4);
    expect(computeComboCount([h('tomate', 1), h('lechuga', 2)], 'lechuga', now)).toBe(1);
    expect(computeComboCount([h('tomate', -1)], 'lechuga', now)).toBe(1);
  });
});

describe('catálogo', () => {
  it('está completo y siempre hay algo gratis para plantar', () => {
    expect(CROP_IDS.every((id) => CROPS[id].id === id && CROPS[id].growthMinutes > 0)).toBe(true);
    expect(CROP_IDS.some((id) => CROPS[id].plantCost === 0)).toBe(true);
  });
  it('ningún cultivo rinde mucho más por hora que otro', () => {
    const perHour = CROP_IDS.map((id) => ((CROPS[id].baseBrotes - CROPS[id].plantCost) / CROPS[id].growthMinutes) * 60);
    expect(Math.max(...perHour) / Math.min(...perHour)).toBeLessThan(1.1);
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
    expect(cropFromRealName('Limonada', 'Pepino')).toBeNull();
  });
});
