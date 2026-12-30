import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { garden } from './garden';
import { createGardenStore, type GardenOptions } from './gardenStore';

type Options = Partial<GardenOptions> & {
  /** Cada cuánto avanza el jardín con la pantalla abierta. */
  tickIntervalMs?: number;
};

/**
 * El jardín para una pantalla (D-67). Sin opciones usa el de la app; con `storage`, crea uno propio (se lee una sola
 * vez, al montar). El reloj corre solo con la app en primer plano. Las acciones son estables: no hacen falta refs.
 */
export function useBrotivoGarden({ tickIntervalMs = 30_000, storage, ...rest }: Options = {}) {
  const [store] = useState(() => (storage ? createGardenStore({ storage, ...rest }) : garden));
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    const stop = () => {
      if (interval) clearInterval(interval);
      interval = null;
    };
    const start = () => {
      stop();
      store.tick();
      interval = setInterval(store.tick, tickIntervalMs);
    };
    void store.hydrate();
    if (AppState.currentState !== 'background') start();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') return start();
      stop();
      void store.flushSave();
    });
    return () => {
      stop();
      subscription.remove();
      void store.flushSave();
    };
  }, [store, tickIntervalMs]);

  return { ...snapshot, store };
}
