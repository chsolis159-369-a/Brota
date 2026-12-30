/** Robot que juega al jardín, para mirar el balance (docs/jardin.md). No son datos de personas. */
import { HOUR_MS } from '@/game/brotivoSimulation';
import { CROP_IDS } from '@/game/crops';
import { careBlock, CARES, createGarden, fromRecommended, gardenReducer, nextParcel, plantCostOf, type GardenAction } from '@/game/gardenReducer';
import { levelAt, PROBLEMS } from '@/game/levelProblems';
import { hoyStr } from '@/reglas/fechas';

export type Robot = { cadaHoras: number; bitacora: boolean; resuelve: boolean; partidas?: number; dias?: number };

const mediana = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] ?? null;

export function simular({ cadaHoras, bitacora, resuelve, partidas = 20, dias = 60 }: Robot) {
  const parcelas: Record<number, number[]> = {};
  const niveles: Record<number, number[]> = {};
  let cosechas = 0;
  let conCombo = 0;
  const hitos: Record<string, number> = {};
  let siembras = 0;
  let problemas = 0;
  for (let n = 1; n <= partidas; n++) {
    let semilla = n * 7919;
    const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
    const inicio = new Date(2027, 8, 21, 9).getTime();
    let s = createGarden(inicio);
    let nivel = 1;
    for (let i = 0; i * cadaHoras < dias * 24; i++) {
      const now = inicio + i * cadaHoras * HOUR_MS;
      const dia = (i * cadaHoras) / 24;
      const hacer = (a: GardenAction) => {
        const antes = s;
        s = gardenReducer(s, a);
        return s !== antes;
      };
      hacer({ type: 'TICK', now });
      if (bitacora) hacer({ type: 'SYNC_REAL_LOG', now, entryId: `e${i}`, kind: 'note', localDay: hoyStr(new Date(now)) });
      for (const p of s.plots) {
        if (hacer({ type: 'HARVEST_PLOT', now, plotId: p.id, roll: azar() })) {
          cosechas++;
          if (s.lastHarvest!.combo > 1) conCombo++;
        }
      }
      const que = nextParcel(s);
      if (que.reason === 'milestone' && !que.missingBrotes) hitos[que.parcelNumber] = (hitos[que.parcelNumber] ?? 0) + 1 / partidas;
      while (hacer({ type: 'UNLOCK_NEXT_PARCEL', now })) (parcelas[s.plots.length] ??= []).push(dia);
      for (const { id, cropId } of s.plots) {
        if (cropId) continue;
        const posibles = CROP_IDS.filter((c) => plantCostOf(s, c) <= s.brotes);
        hacer({ type: 'PLANT_CROP', now, plotId: id, cropId: posibles[Math.floor(azar() * posibles.length)]!, roll: azar() });
        siembras++;
      }
      for (const { id } of s.plots) {
        const actual = () => s.plots.find((p) => p.id === id)!;
        const { problem } = actual();
        if (problem) {
          problemas++;
          if (!resuelve) continue;
          hacer({ type: 'APPLY_CARE', now, plotId: id, care: fromRecommended(PROBLEMS[problem.id].recommendedActions[0]) });
        }
        for (const care of CARES) if (care !== 'compost' && !careBlock(s, actual(), care, now)) hacer({ type: 'APPLY_CARE', now, plotId: id, care });
      }
      while (levelAt(s.xp).level > nivel) (niveles[++nivel] ??= []).push(dia);
    }
  }
  const resumen = (x: Record<number, number[]>) => Object.fromEntries(Object.entries(x).filter(([, d]) => d.length > partidas / 2).map(([k, d]) => [k, mediana(d)]));
  return { parcelas: resumen(parcelas), niveles: resumen(niveles), combo: conCombo / cosechas, cosechas: cosechas / partidas, problemasPorSiembra: problemas / siembras, visitasFrenadas: hitos };
}
