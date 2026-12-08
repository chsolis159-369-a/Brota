/**
 * Código de acceso para la revisión de las tiendas (D-60). Google pide que quien revisa la app pueda ver todo lo
 * que está detrás de la suscripción sin pagar. Con el código (secreto CODIGO_REVISION del servidor), la función
 * `codigo-revision` le da a esa cuenta anónima el entitlement `pro` de RevenueCat por unos días, como una
 * suscripción promocional: la app y el servidor la ven igual que una compra. Lógica pura, sin Deno: la prueban
 * las pruebas de la app.
 */

/** Días de Pro que da el código. */
export const DIAS_PRO_REVISION = 30;

/** Entitlement que se da (el mismo que compran los usuarios, D-47). */
export const ENTITLEMENT_REVISION = 'pro';

/** Intentos fallidos por cuenta y por hora, antes de responder «demasiados intentos». */
export const INTENTOS_FALLIDOS_HORA = 10;

/** Mayúsculas y sin espacios ni guiones: el código se puede escribir como venga. */
export const normalizarCodigo = (codigo: unknown): string => (typeof codigo === 'string' ? codigo.toUpperCase().replace(/[\s-]/g, '') : '');

/** Compara el código recibido con el del servidor sin cortar en la primera diferencia. */
export function codigoCoincide(recibido: unknown, esperado: string): boolean {
  const a = normalizarCodigo(recibido);
  const b = normalizarCodigo(esperado);
  if (a.length < 8 || a.length !== b.length) return false;
  let diferencia = 0;
  for (let i = 0; i < a.length; i++) diferencia |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diferencia === 0;
}

/** Hasta cuándo dura el Pro de revisión (milisegundos desde 1970, como pide RevenueCat). */
export const finRevision = (ahora: number): number => ahora + DIAS_PRO_REVISION * 24 * 60 * 60 * 1000;

/** RevenueCat API v1, «Grant a Promotional Entitlement» (con la clave secreta V1 del servidor). */
export const urlPromocional = (usuario: string): string =>
  `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(usuario)}/entitlements/${ENTITLEMENT_REVISION}/promotional`;
