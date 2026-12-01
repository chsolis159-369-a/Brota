import { ESTADO_ANUNCIOS_INICIAL, conOtroAnuncio, type EstadoAnuncios } from '@/reglas/anuncios';
import { hoyStr } from '@/reglas/fechas';

import { almacen } from './almacen';

/**
 * Memoria de los anuncios en el teléfono (D-50): el estado de los topes del intersticial y el primer día de uso
 * (ese día no hay intersticiales ni nativos). Las reglas están en src/reglas/anuncios.ts.
 */
const CLAVE_ESTADO = 'brota.anuncios';
const CLAVE_PRIMER_USO = 'brota.primerUso';

export function leerEstadoAnuncios(): EstadoAnuncios {
  try {
    const texto = almacen.leer(CLAVE_ESTADO);
    return texto ? { ...ESTADO_ANUNCIOS_INICIAL, ...(JSON.parse(texto) as Partial<EstadoAnuncios>) } : ESTADO_ANUNCIOS_INICIAL;
  } catch {
    return ESTADO_ANUNCIOS_INICIAL;
  }
}

export function guardarEstadoAnuncios(e: EstadoAnuncios): void {
  almacen.guardar(CLAVE_ESTADO, JSON.stringify(e));
}

/** Anota que se mostró un anuncio con recompensa (para no poner un intersticial justo después). */
export function anotarOtroAnuncio(ahora: number = Date.now()): void {
  guardarEstadoAnuncios(conOtroAnuncio(leerEstadoAnuncios(), ahora));
}

/** Guarda el primer día de uso la primera vez que se abre la app. */
export function anotarPrimerUso(hoy: string = hoyStr()): void {
  if (!almacen.leer(CLAVE_PRIMER_USO)) almacen.guardar(CLAVE_PRIMER_USO, hoy);
}

/** «Borrar mi cuenta y todos los datos» también borra esta memoria: se vuelve a empezar como el primer día. */
export function borrarMemoriaDeAnuncios(): void {
  almacen.borrar(CLAVE_ESTADO);
  almacen.borrar(CLAVE_PRIMER_USO);
}

/** Es el primer día de uso (o todavía no se anotó): ese día no hay intersticiales ni nativos. */
export function esPrimerDiaDeUso(hoy: string = hoyStr()): boolean {
  const primero = almacen.leer(CLAVE_PRIMER_USO);
  return !primero || primero === hoy;
}
