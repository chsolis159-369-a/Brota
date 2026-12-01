/** Borrar la cuenta también en el servidor (D-46): Edge Function `borrar-cuenta`, con reintento sin conexión. */
import type { SupabaseClient } from '@supabase/supabase-js';

import { almacen } from '@/servicios/almacen';
import { borradoPendiente, borrarCuentaServidor, reintentarBorradoPendiente } from '@/servicios/cuenta';

type Respuesta = { data: unknown; error: { context?: { status?: number } } | null };

function cliente(o: { sesion?: boolean; respuesta?: Respuesta; falla?: boolean } = {}) {
  const invoke = jest.fn(async (): Promise<Respuesta> => {
    if (o.falla) throw new Error('red');
    return o.respuesta ?? { data: { ok: true }, error: null };
  });
  const signOut = jest.fn(async () => ({ error: null }));
  const c = {
    auth: { getSession: jest.fn(async () => ({ data: { session: o.sesion === false ? null : { access_token: 't' } } })), signOut },
    functions: { invoke },
  };
  return { c: c as unknown as SupabaseClient, invoke, signOut };
}

beforeEach(() => almacen.borrar('brota.borradoPendiente'));

describe('borrar la cuenta en el servidor', () => {
  it('sin servidor configurado no hace nada', async () => {
    expect(await borrarCuentaServidor(null)).toBe('sin_servidor');
    expect(borradoPendiente()).toBe(false);
  });

  it('si nunca se creó la cuenta, no hay nada que borrar', async () => {
    const { c, invoke } = cliente({ sesion: false });
    expect(await borrarCuentaServidor(c)).toBe('sin_cuenta');
    expect(invoke).not.toHaveBeenCalled();
    expect(borradoPendiente()).toBe(false);
  });

  it('pide el borrado, cierra la sesión local y no deja nada pendiente', async () => {
    const { c, invoke, signOut } = cliente();
    expect(await borrarCuentaServidor(c)).toBe('ok');
    expect(invoke).toHaveBeenCalledWith('borrar-cuenta', { body: {} });
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(borradoPendiente()).toBe(false);
  });

  it('sin conexión queda pendiente y se reintenta al abrir la app', async () => {
    const sin = cliente({ falla: true });
    expect(await borrarCuentaServidor(sin.c)).toBe('pendiente');
    expect(borradoPendiente()).toBe(true);
    expect(sin.signOut).not.toHaveBeenCalled();
    const con = cliente();
    expect(await reintentarBorradoPendiente(con.c)).toBe('ok');
    expect(borradoPendiente()).toBe(false);
    expect(await reintentarBorradoPendiente(con.c)).toBeNull();
  });

  it('si el servidor responde con error queda pendiente; si la cuenta ya no existe (401), se da por borrada', async () => {
    const error = cliente({ respuesta: { data: null, error: { context: { status: 500 } } } });
    expect(await borrarCuentaServidor(error.c)).toBe('pendiente');
    const yaBorrada = cliente({ respuesta: { data: null, error: { context: { status: 401 } } } });
    expect(await borrarCuentaServidor(yaBorrada.c)).toBe('ok');
    expect(borradoPendiente()).toBe(false);
  });
});
