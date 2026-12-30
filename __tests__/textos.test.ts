import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { PESTANAS, pestanaDeshabilitada } from '@/config/pestanas';
import i18n from '@/i18n';
import esAR from '@/i18n/es-AR.json';

const HTML = readFileSync(join(__dirname, '..', 'reference', 'brota-v9-prototipo.html'), 'utf8');

/**
 * Textos que no están en el prototipo porque reemplazan limitaciones del prototipo web o cubren
 * casos que el prototipo no tenía (DECISIONS D-12 y D-19). Todo texto nuevo tiene que figurar acá.
 */
/** Claves completas de una sección de es-AR.json. */
function hojasDe(seccion: string): Record<string, true> {
  return Object.fromEntries(hojas((esAR as Record<string, unknown>)[seccion], seccion).map(([k]) => [k, true]));
}

const NUEVOS = new Set([
  'clima.sinPronostico',
  'clima.desc.niebla',
  'clima.desc.nieve',
  'clima.desc.tormenta',
  'clima.diasSemana.1',
  'clima.diasSemana.2',
  'clima.diasSemana.3',
  'cultivo.fotos.ayuda',
  'cultivo.fotos.agregar',
  // Fundamento de los consejos del día, pedido por el usuario (D-24).
  'clima.porQue',
  ...[0, 1, 2, 3, 4, 5, 6].map((i) => `tipsPorque.${i}`),
  // Versión interina de Aprender, Agente y Plan sin servidor (D-25).
  // Agente con IA (D-27).
  'agente.modoIA',
  'agente.pensando',
  'agente.limite',
  'agente.sinConexion',
  // Análisis de fotos en el Agente, pedido del usuario (D-30). "Analizar una foto" y el texto alternativo salen del prototipo.
  ...['ayuda', 'pista', 'sacar', 'elegir', 'analizando', 'sinPermiso', 'error', 'sinConexion', 'limite'].map((k) => `agente.foto.${k}`),
  // Reconocimiento con fotos y preguntas, pedido del usuario (D-31).
  ...['titulo', 'certeza.alta', 'certeza.media', 'certeza.baja', 'confianza', 'a11y', 'pedirFoto', 'derivar', 'noSe', 'mandarFoto'].map((k) => `agente.reco.${k}`),
  // Plan Gratis con 6 exámenes y el Agente con límite y memoria limitada, pedido del usuario (D-34).
  'planes.itemsGratis.examenes',
  'planes.itemsGratis.agente',
  'examenes.hidro.d',
  ...['suelo', 'siembra', 'inerte', 'luz', 'plagas'].flatMap((k) => [`examenes.${k}.t`, `examenes.${k}.d`]),
  // Configuración y términos genéricos, pedido del usuario (D-35). El borrado se mudó a Configuración > Perfil.
  ...Object.keys(hojasDe('configuracion')),
  ...Object.keys(hojasDe('terminos')),
  // Jardín interactivo, pedido del usuario (D-67).
  ...Object.keys(hojasDe('jardin')),
  // Anuncios con recompensa en el Agente, pedido del usuario (D-38).
  ...['boton', 'cargando', 'listo', 'tope', 'error'].map((k) => `agente.anuncio.${k}`),
  // Exámenes en el servidor (D-39): reloj para lectores de pantalla y avisos sin conexión o sin requisitos.
  'examenes.curso.tiempo',
  'examenes.errores.sinConexion',
  'examenes.errores.requisitos',
  // Rediseño D-41: etiqueta de la opción elegida en un examen (el estado no depende solo del color).
  'examenes.curso.seleccionada',
  // Publicación en Google Play (D-45, D-46): reportar respuestas del guía, borrado también en el servidor y
  // privacidad real, con las leyendas de la Ley 25.326.
  ...['boton', 'a11y', 'titulo', 'motivos.ofensiva', 'motivos.peligrosa', 'motivos.incorrecta', 'motivos.otra', 'comentario', 'enviar', 'gracias', 'error', 'tope'].map(
    (k) => `agente.reporte.${k}`,
  ),
  'privacidad.version',
  'privacidad.verWeb',
  'privacidad.confirmarTexto',
  ...(esAR.privacidad.items as string[]).map((_, i) => `privacidad.items.${i}`),
  // Cobro con RevenueCat (D-47): precios y prueba gratis de la tienda, renovación, restaurar, gestionar y resultados.
  ...['porMes', 'porAnio', 'precioTienda', 'comprarMensual', 'comprarAnual', 'pruebaMensual', 'pruebaAnual', 'renovacion', 'tiendaAndroid', 'tiendaIos', 'restaurar', 'gestionar', 'sinPrecios', 'reintentar', 'sinCobro', 'borrarConPro'].map(
    (k) => `planes.${k}`,
  ),
  ...Object.keys(esAR.planes.compra).map((k) => `planes.compra.${k}`),
  ...Object.keys(esAR.planes.restaurado).map((k) => `planes.restaurado.${k}`),
  // La línea de una medición al exportar: el prototipo la arma con partes sueltas (textoExport).
  'cultivo.exportar.medicion',
  // Un anuncio por foto en Gratis (D-48).
  ...['anuncioGratis', 'pendiente', 'verAnuncio', 'pasarPro', 'descartar', 'sinAnuncio'].map((k) => `agente.foto.${k}`),
  // Intersticial y anuncios nativos en Gratis (D-50): la etiqueta «Anuncio» y «Sin anuncios» entre lo que suma Pro.
  'anuncios.etiqueta',
  'planes.itemsPro.5',
  // Crédito de los datos del clima, que pide su licencia CC BY 4.0 (D-51).
  'clima.fuente',
  // Código de acceso para la revisión de las tiendas (D-60).
  ...Object.keys(esAR.planes.codigo).map((k) => `planes.codigo.${k}`),
]);

/** Hojas de un objeto de textos, con su clave completa. */
function hojas(obj: unknown, prefijo = ''): [string, string][] {
  if (typeof obj === 'string') return [[prefijo, obj]];
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) => hojas(v, prefijo ? `${prefijo}.${k}` : k));
}

describe('textos', () => {
  it('es-AR es el idioma por defecto', () => {
    expect(i18n.language).toBe('es-AR');
    expect(i18n.t('titulos.cultivos')).toBe('Mis cultivos');
  });

  it('los textos nuevos existen', () => {
    const claves = new Set(hojas(esAR).map(([k]) => k));
    NUEVOS.forEach((k) => expect(claves.has(k)).toBe(true));
  });

  it.each(hojas(esAR).filter(([k]) => !NUEVOS.has(k)))('"%s" sale del prototipo', (_clave, texto) => {
    // Los fragmentos fijos (sin {{variables}}) tienen que aparecer tal cual en el prototipo.
    texto
      .split(/\{\{[^}]+\}\}/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .forEach((fragmento) => expect(HTML).toContain(fragmento));
  });

  it('pestañas en el orden del prototipo', () => {
    const proto = "const tabs = [['hoy', 'Hoy'], ['cultivos', 'Cultivos'], ['agente', 'Agente'], ['aprender', 'Aprender'], ['plan', 'Plan']];";
    expect(HTML).toContain(proto);
    expect(PESTANAS.map((p) => i18n.t(`pestanas.${p.clave}`))).toEqual(['Hoy', 'Cultivos', 'Agente', 'Aprender', 'Plan']);
  });

  it('con un examen en curso solo queda habilitada Aprender', () => {
    expect(PESTANAS.filter((p) => pestanaDeshabilitada(p.ruta, true)).map((p) => p.clave)).toEqual(['hoy', 'cultivos', 'agente', 'plan']);
    expect(PESTANAS.some((p) => pestanaDeshabilitada(p.ruta, false))).toBe(false);
  });
});
