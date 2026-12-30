/** El jardín de la app (D-67): un solo almacén, sobre el mismo clave-valor que las preferencias, y sus puentes. */
import type { TipoRegistro } from '@/reglas/dominio';
import { almacen } from '@/servicios/almacen';
import { registrarEvento } from '@/servicios/analytics';

import { HOUR_MS } from './brotivoSimulation';
import { cropFromRealName } from './crops';
import type { RealLogKind } from './gardenReducer';
import { createGardenStore } from './gardenStore';

export const garden = createGardenStore({
  storage: { getItem: almacen.leer, setItem: almacen.guardar, removeItem: almacen.borrar },
  onChange: (action, next, previous) => {
    const hours = Math.floor((action.now - previous.lastTickAt) / HOUR_MS);
    if (action.type === 'TICK' && hours >= 1) registrarEvento('jardin_regreso', { horas: hours });
    if (action.type === 'HARVEST_PLOT' && next.lastHarvest) {
      const { cropId, combo, quality, overripe } = next.lastHarvest;
      registrarEvento('jardin_cosecha', { cultivo: cropId, combo, calidad: quality, pasada: overripe });
    }
    if (action.type === 'UNLOCK_NEXT_PARCEL') registrarEvento('jardin_parcela', { parcela: next.plots.length });
  },
});

const KIND: Record<TipoRegistro, RealLogKind> = { Riego: 'water', Poda: 'prune', Fertilizante: 'fertilize', Plaga: 'pest', Observación: 'note' };

/** Un registro de la bitácora. Los cultivos de ejemplo no cuentan, como en los puntos. */
export function syncJournalEntry(entry: { id: string; tipo: TipoRegistro }, cultivo: { nombre: string; tipo: string; ejemplo: boolean }): void {
  if (cultivo.ejemplo) return;
  void garden.syncRealLog({ entryId: `registro:${entry.id}`, kind: KIND[entry.tipo], cropId: cropFromRealName(cultivo.tipo, cultivo.nombre) }).catch(() => {});
}

/** Una foto que el Agente ya analizó. No se sabe de qué cultivo es: cuenta y da el Sello, sin tocar una parcela. */
export function syncPhotoDiagnosis(id: string): void {
  void garden.syncRealLog({ entryId: `foto:${id}`, kind: 'diagnosis' }).catch(() => {});
}
