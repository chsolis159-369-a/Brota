import { iniciarCompras } from '@/servicios/compras';

import { useApp } from './app';
import { useDatos } from './datos';

/**
 * Conecta la suscripción con el plan de la app (D-47). Con la clave de RevenueCat, el plan sale del entitlement
 * `pro` (y se guarda como caché para abrir sin conexión). Sin la clave, nadie es Pro, salvo en desarrollo, donde
 * el plan se sigue eligiendo a mano para probar.
 */
export function iniciarPlan(): void {
  const conTienda = iniciarCompras((e) => {
    useApp.getState().setGestion(e.pro ? e.gestion : null);
    void useDatos.getState().aplicarPlanDeTienda(e.pro ? 'pro' : 'gratis');
  });
  if (!conTienda && !__DEV__) void useDatos.getState().aplicarPlanDeTienda('gratis');
}
