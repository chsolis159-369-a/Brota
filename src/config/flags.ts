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

/** Versión pública de prueba: muestra la etiqueta "Prueba" y oculta Business. */
export const VERSION_PRUEBA = true;

/** Versión visible (Configuración y opinión de la prueba). Una prueba verifica que sea la de app.json y package.json. */
export const VERSION_APP = '1.0.0';
