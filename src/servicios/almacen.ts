/**
 * Almacén clave-valor del dispositivo (expo-sqlite/kv-store), de lectura sincrónica: preferencias (D-35) y
 * la copia local del estado de los exámenes (H4). Si el módulo nativo no está (pruebas), uno en memoria.
 */
export type Almacen = {
  leer: (clave: string) => string | null;
  guardar: (clave: string, valor: string) => void;
  borrar: (clave: string) => void;
};

function crearAlmacen(): Almacen {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Storage } = require('expo-sqlite/kv-store') as typeof import('expo-sqlite/kv-store');
    Storage.getItemSync('brota.prueba');
    return {
      leer: (k) => Storage.getItemSync(k),
      guardar: (k, v) => Storage.setItemSync(k, v),
      borrar: (k) => void Storage.removeItemSync(k),
    };
  } catch {
    const memoria = new Map<string, string>();
    return { leer: (k) => memoria.get(k) ?? null, guardar: (k, v) => void memoria.set(k, v), borrar: (k) => void memoria.delete(k) };
  }
}

export const almacen = crearAlmacen();
