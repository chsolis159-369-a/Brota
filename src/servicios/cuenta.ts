import type { SupabaseClient } from '@supabase/supabase-js';

import { almacen } from './almacen';
import { supabase } from './supabase';

/**
 * Borrar la cuenta también en el servidor (D-46): la Edge Function `borrar-cuenta` borra el uso del guía, los
 * reportes, los exámenes y la cuenta anónima. Si no hay conexión, queda pendiente y se reintenta al abrir la
 * app (la sesión local se conserva hasta que el servidor confirme, para poder pedirlo).
 */
const CLAVE_PENDIENTE = 'brota.borradoPendiente';

export type ResultadoBorrado = 'ok' | 'sin_servidor' | 'sin_cuenta' | 'pendiente';

type ContextoError = { status?: number };

/** Hay un borrado de la cuenta en el servidor esperando conexión. */
export const borradoPendiente = (): boolean => almacen.leer(CLAVE_PENDIENTE) === '1';

/**
 * Pide al servidor que borre la cuenta y sus datos. 'sin_servidor': la app no tiene servidor configurado;
 * 'sin_cuenta': nunca se creó la cuenta (no hay nada que borrar); 'pendiente': no se pudo (se reintenta).
 */
export async function borrarCuentaServidor(cliente: SupabaseClient | null = supabase): Promise<ResultadoBorrado> {
  if (!cliente) return 'sin_servidor';
  almacen.guardar(CLAVE_PENDIENTE, '1');
  try {
    const { data } = await cliente.auth.getSession();
    if (!data.session) {
      almacen.borrar(CLAVE_PENDIENTE);
      return 'sin_cuenta';
    }
    const { error } = await cliente.functions.invoke('borrar-cuenta', { body: {} });
    // 401: la cuenta ya no existe (se borró en un intento anterior que no llegó a confirmarse).
    const yaBorrada = (error as { context?: ContextoError } | null)?.context?.status === 401;
    if (error && !yaBorrada) return 'pendiente';
    await cliente.auth.signOut({ scope: 'local' }).catch(() => {});
    almacen.borrar(CLAVE_PENDIENTE);
    return 'ok';
  } catch {
    return 'pendiente';
  }
}

/** Al abrir la app: si quedó un borrado pendiente (sin conexión), lo reintenta. */
export async function reintentarBorradoPendiente(cliente: SupabaseClient | null = supabase): Promise<ResultadoBorrado | null> {
  if (!borradoPendiente()) return null;
  return borrarCuentaServidor(cliente);
}
