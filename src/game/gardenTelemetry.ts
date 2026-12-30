/**
 * Métricas del jardín (D-68), separadas de quién las recibe. Salen solo de las acciones que cambiaron el estado:
 * ni la pantalla ni AppState mandan eventos, así que volver a primer plano no los duplica.
 */
import { registrarEvento, type Evento, type Propiedades } from '@/servicios/analytics';

import { HOUR_MS } from './brotivoSimulation';
import type { GardenAction, GardenState } from './gardenReducer';
import { levelAt } from './levelProblems';

export type GardenEvent = Extract<Evento, `jardin_${string}`>;
export type TelemetryAdapter = { track: (event: GardenEvent, props: Propiedades) => void };

/** El de la app: el registro común de eventos. */
export const appTelemetry: TelemetryAdapter = { track: registrarEvento };

/** Para mandar directo a PostHog cuando esté: `postHogTelemetry(posthog)`. Usar este o el de la app, no los dos. */
export const postHogTelemetry = (client: { capture: (event: string, props?: Propiedades) => unknown }): TelemetryAdapter => ({
  track: (event, props) => void client.capture(event, props),
});

/** Los eventos de un cambio. Pura. */
export function gardenEvents(action: GardenAction, next: GardenState, previous: GardenState): [GardenEvent, Propiedades][] {
  const events: [GardenEvent, Propiedades][] = [];
  const hours = Math.floor((action.now - previous.lastTickAt) / HOUR_MS);
  if (action.type === 'TICK' && hours >= 1) events.push(['jardin_regreso', { horas: hours }]);
  next.plots.forEach((p, i) => {
    if (p.problem && p.problem.since !== previous.plots[i]?.problem?.since) events.push(['jardin_problema', { problema: p.problem.id, origen: p.problem.source }]);
  });
  if (next.lastResolution && next.lastResolution !== previous.lastResolution) {
    const { problemId, outcome, action: care } = next.lastResolution;
    events.push(['jardin_resolucion', { problema: problemId, resultado: outcome, accion: care }]);
  }
  if (action.type === 'HARVEST_PLOT' && next.lastHarvest) {
    const { cropId, combo, quality, overripe } = next.lastHarvest;
    events.push(['jardin_cosecha', { cultivo: cropId, combo, calidad: quality, pasada: overripe }]);
  }
  if (action.type === 'UNLOCK_NEXT_PARCEL') events.push(['jardin_parcela', { parcela: next.plots.length }]);
  const level = levelAt(next.xp).level;
  if (level > levelAt(previous.xp).level) events.push(['jardin_nivel', { nivel: level }]);
  return events;
}

export const createGardenTelemetry =
  (adapter: TelemetryAdapter) =>
  (action: GardenAction, next: GardenState, previous: GardenState): void =>
    gardenEvents(action, next, previous).forEach(([event, props]) => adapter.track(event, props));
