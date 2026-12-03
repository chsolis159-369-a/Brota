/** Banderas de alcance de la versión de prueba pública. Ver CLAUDE.md > Alcance. */

/** Cannabis queda fuera de esta versión: sin contenido ni pantallas accesibles. */
export const CANNABIS_HABILITADO = false;

/** Análisis de fotos por IA en el Agente (D-30, pedido del usuario): requiere el servidor del Agente con IA. */
export const FOTO_AGENTE = true;

/** Anuncios con recompensa en el Agente para sumar preguntas en Gratis (D-38, pedido del usuario). */
export const ANUNCIOS_AGENTE = true;

/**
 * En Gratis, cada foto al guía se analiza después de un anuncio con recompensa que la persona elige ver (D-48,
 * pedido del usuario). Si no hay anuncio disponible, la foto se analiza igual. En Pro no hay anuncios.
 */
export const ANUNCIO_POR_FOTO = true;

/**
 * Más anuncios en Gratis, fuera del Agente (D-50, pedido del usuario): un intersticial al terminar algunos tests de
 * módulo (con tope) y tarjetas de anuncio nativo en Hoy, Aprender, las lecciones y el glosario. Apaga los dos de
 * golpe. Con Pro, ningún anuncio en ningún lado.
 */
export const ANUNCIOS_GRATIS = true;

/**
 * Intersticiales y nativos activos: la bandera de arriba y, además, apagados en el APK de GitHub Actions
 * (EXPO_PUBLIC_ANUNCIOS_APAGADOS=1), para que los flujos de Maestro no dependan de anuncios.
 */
export const anunciosGratisActivos = (): boolean => ANUNCIOS_GRATIS && process.env.EXPO_PUBLIC_ANUNCIOS_APAGADOS !== '1';

/** Versión pública de prueba: muestra la etiqueta "Prueba" y oculta Business. */
export const VERSION_PRUEBA = true;

/**
 * Identificador de la app en las tiendas: paquete de Android y bundle identifier de iOS (D-54). Una prueba verifica
 * que sea el de app.json y el de los flujos de Maestro.
 */
export const ID_APP = 'com.ceibolabs.brota';

/** Versión visible (Configuración y opinión de la prueba). Una prueba verifica que sea la de app.json y package.json. */
export const VERSION_APP = '1.0.0';
