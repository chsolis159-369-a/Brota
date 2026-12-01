/**
 * Foto de cada módulo visible (D-44): se ve como portada de la lección y como miniatura en la lista de
 * Aprender. Son fotos generadas con Stitch, sin personas ni texto, recortadas a 16:9 (1024 × 576, JPEG) en
 * `assets/modulos`. `modulos.json` no cambia: la relación entre el módulo y su foto vive acá. Los módulos de
 * cannabis no tienen foto. Cada `require` da el número con el que Metro empaqueta la imagen.
 */
const IMAGENES: Record<string, number> = {
  suelo: require('../../assets/modulos/suelo.jpg'),
  germinacion: require('../../assets/modulos/germinacion.jpg'),
  rotacion: require('../../assets/modulos/rotacion.jpg'),
  compost: require('../../assets/modulos/compost.jpg'),
  calendario: require('../../assets/modulos/calendario.jpg'),
  nutrientes: require('../../assets/modulos/nutrientes.jpg'),
  'hidro-intro': require('../../assets/modulos/hidro-intro.jpg'),
  'hidro-sistemas': require('../../assets/modulos/hidro-sistemas.jpg'),
  solucion: require('../../assets/modulos/solucion.jpg'),
  inertes: require('../../assets/modulos/inertes.jpg'),
  'riego-inerte': require('../../assets/modulos/riego-inerte.jpg'),
  luz: require('../../assets/modulos/luz.jpg'),
  dli: require('../../assets/modulos/dli.jpg'),
  vpd: require('../../assets/modulos/vpd.jpg'),
  plagas: require('../../assets/modulos/plagas.jpg'),
  mip: require('../../assets/modulos/mip.jpg'),
  diagnostico: require('../../assets/modulos/diagnostico.jpg'),
};

/** Ids de los módulos que tienen foto. */
export const MODULOS_CON_IMAGEN: readonly string[] = Object.keys(IMAGENES);

/** Foto de un módulo, o null si no tiene (los de cannabis). */
export function imagenModulo(id: string): number | null {
  return IMAGENES[id] ?? null;
}
