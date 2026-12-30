/**
 * Dueño del estado del jardín (D-67): carga, guarda y avisa los cambios. Vive fuera de React porque la bitácora y
 * el Agente registran con la pantalla del jardín cerrada. Todo falla en silencio: el jardín nunca rompe la app.
 */
import { hoyStr } from '@/reglas/fechas';

import { createGarden, gardenReducer, migrateGardenSave, findPlotFor, type CareAction, type GardenAction, type GardenState, type RealLogKind } from './gardenReducer';
import type { CropId } from './crops';
import type { ProblemId } from './levelProblems';

/** Sincrónico o asincrónico: sirve expo-sqlite/kv-store, AsyncStorage o MMKV con un adaptador mínimo. */
export type GardenStorage = {
  getItem: (key: string) => string | null | Promise<string | null>;
  setItem: (key: string, value: string) => void | Promise<void>;
  removeItem?: (key: string) => void | Promise<void>;
};

export const GARDEN_STORAGE_KEY = '@brotivo:garden_save_v1';
/** Copia de un guardado que no se pudo leer. */
export const backupKey = (key: string) => `${key}:backup`;
/** Copia del guardado tal como estaba antes de pasarlo a la versión nueva. */
export const migrationBackupKey = (key: string) => `${key}:before_migration`;

export type GardenOptions = {
  storage: GardenStorage;
  storageKey?: string;
  saveDebounceMs?: number;
  now?: () => number;
  random?: () => number;
  /** Se llama después de cada acción aceptada (métricas). */
  onChange?: (action: GardenAction, next: GardenState, previous: GardenState) => void;
};

export type GardenSnapshot = {
  ready: boolean;
  state: GardenState;
  /** El guardado no se pudo leer: quedó una copia y se empezó de nuevo. */
  recovered: boolean;
};

export const photoEntryId = (photoId: string) => `foto-parcela:${photoId}`;

export type RealLog = { entryId: string; kind: RealLogKind; cropId?: CropId | null };

// Unión distributiva: cada acción sin `now`, que lo pone el almacén.
type WithoutNow<A> = A extends unknown ? Omit<A, 'now'> : never;

export function createGardenStore({ storage, storageKey = GARDEN_STORAGE_KEY, saveDebounceMs = 400, now = () => Date.now(), random = Math.random, onChange }: GardenOptions) {
  let snapshot: GardenSnapshot = { ready: false, state: createGarden(now()), recovered: false };
  let saved: GardenState | null = null;
  // Si no se pudo leer el guardado (o copiarlo), no se escribe encima: puede estar sano.
  let canSave = false;
  let loading: Promise<void> | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let writing: Promise<void> = Promise.resolve();
  const listeners = new Set<() => void>();

  const publish = (next: GardenSnapshot) => {
    snapshot = next;
    listeners.forEach((l) => l());
  };

  const flushSave = (): Promise<void> => {
    if (timer) clearTimeout(timer);
    timer = null;
    const { state, ready } = snapshot;
    if (!ready || !canSave || state === saved) return writing;
    saved = state;
    // Una escritura detrás de otra: con un almacén asincrónico, la última es la que queda.
    writing = writing.then(async () => {
      try {
        await storage.setItem(storageKey, JSON.stringify(state));
      } catch {
        // Se reintenta en el próximo guardado.
        if (saved === state) saved = null;
      }
    });
    return writing;
  };

  const scheduleSave = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void flushSave(), saveDebounceMs);
  };

  const dispatch = (partial: WithoutNow<GardenAction>): boolean => {
    if (!snapshot.ready) return false;
    const action = { ...partial, now: now() } as GardenAction;
    const previous = snapshot.state;
    const next = gardenReducer(previous, action);
    if (next === previous) return false;
    publish({ ...snapshot, state: next });
    // El paso del tiempo no se escribe: al abrir se vuelve a calcular igual. Se guarda al salir de la app.
    if (action.type !== 'TICK') scheduleSave();
    try {
      onChange?.(action, next, previous);
    } catch {
      // Una métrica que falla no debe romper el jardín.
    }
    return true;
  };

  const hydrate = (): Promise<void> => {
    loading ??= (async () => {
      let text: string | null;
      try {
        text = await storage.getItem(storageKey);
      } catch {
        publish({ ...snapshot, ready: true });
        return;
      }
      const { state, outcome } = migrateGardenSave(text, now());
      const damaged = outcome === 'corrupt' || outcome === 'newer';
      canSave = true;
      if (outcome !== 'ok' && text !== null) {
        try {
          await storage.setItem((damaged ? backupKey : migrationBackupKey)(storageKey), text);
        } catch {
          canSave = false;
        }
      }
      if (outcome === 'ok') saved = state;
      publish({ ready: true, state, recovered: damaged });
      dispatch({ type: 'TICK' });
      if (outcome === 'migrated') scheduleSave();
    })();
    return loading;
  };

  return {
    getSnapshot: () => snapshot,
    subscribe: (l: () => void) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    hydrate,
    flushSave,
    now,
    tick: () => dispatch({ type: 'TICK' }),
    plant: (plotId: string, cropId: CropId) => dispatch({ type: 'PLANT_CROP', plotId, cropId, roll: random() }),
    care: (plotId: string, care: CareAction) => dispatch({ type: 'APPLY_CARE', plotId, care }),
    harvest: (plotId: string) => dispatch({ type: 'HARVEST_PLOT', plotId, roll: random() }),
    unlock: () => dispatch({ type: 'UNLOCK_NEXT_PARCEL' }),
    /** Una foto del guía llevada a una parcela, una vez por foto: con un problema, o (null) un impulso. */
    linkPhoto: (photoId: string, plotId: string, problemId: ProblemId | null) => dispatch({ type: 'LINK_PHOTO_PROBLEM', entryId: photoEntryId(photoId), plotId, problemId }),
    /** Desde la bitácora o el Agente. Se guarda enseguida: el jardín puede no estar abierto. */
    syncRealLog: async ({ entryId, kind, cropId = null }: RealLog): Promise<boolean> => {
      await hydrate();
      const linkedPlotId = findPlotFor(snapshot.state, cropId);
      const changed = dispatch({ type: 'SYNC_REAL_LOG', entryId, kind, localDay: hoyStr(new Date(now())), ...(linkedPlotId ? { linkedPlotId } : {}) });
      if (changed) await flushSave();
      return changed;
    },
    /** «Borrar mi cuenta y todos los datos»: también la copia de un guardado dañado. */
    reset: async (): Promise<void> => {
      if (timer) clearTimeout(timer);
      timer = null;
      if (loading) await loading;
      await writing;
      const state = createGarden(now());
      for (const key of [storageKey, backupKey(storageKey), migrationBackupKey(storageKey)]) {
        try {
          if (storage.removeItem) await storage.removeItem(key);
          else await storage.setItem(key, key === storageKey ? JSON.stringify(state) : '');
        } catch {
          // Sin almacén no hay nada que borrar.
        }
      }
      saved = state;
      canSave = true;
      loading = Promise.resolve();
      publish({ ready: true, state, recovered: false });
    },
  };
}

export type GardenStore = ReturnType<typeof createGardenStore>;
