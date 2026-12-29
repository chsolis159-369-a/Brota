import { Platform, type TextStyle } from 'react-native';

/** Familias cargadas con useFonts en el layout raíz (Literata para títulos, Nunito Sans para texto). */
export const FUENTES = {
  titulo: 'Literata_600SemiBold',
  texto: 'NunitoSans_400Regular',
  textoSemi: 'NunitoSans_600SemiBold',
  textoBold: 'NunitoSans_700Bold',
  /** Monoespaciada del sistema: textos para copiar (opinión de la prueba). */
  mono: Platform.select({ ios: 'Menlo', default: 'monospace' }),
} as const;

/**
 * Escala tipográfica (D-41): títulos en Literata 600 (grande 30/38, medio 24/31, chico 21/28) y todo lo demás
 * en Nunito Sans: cuerpo 15/22, lectura 17/26 (lecciones), subtítulo 18/25, botón 17/24, etiqueta 13/18 y
 * antetítulo 11/16 en mayúsculas (D-42). El tamaño de letra del sistema y el de Configuración (D-35) los agrandan.
 */
export const TEXTO = {
  marca: { fontFamily: FUENTES.titulo, fontSize: 21, lineHeight: 28, letterSpacing: 1.2 },
  /** "BROTIVO" grande, debajo del logo del onboarding. */
  marcaGrande: { fontFamily: FUENTES.titulo, fontSize: 26, lineHeight: 32, letterSpacing: 3 },
  tituloGrande: { fontFamily: FUENTES.titulo, fontSize: 30, lineHeight: 38 },
  titulo: { fontFamily: FUENTES.titulo, fontSize: 24, lineHeight: 31 },
  /** Títulos de sección (h3). */
  seccion: { fontFamily: FUENTES.titulo, fontSize: 21, lineHeight: 28 },
  subtitulo: { fontFamily: FUENTES.textoBold, fontSize: 18, lineHeight: 25 },
  /** Valores de las estadísticas. */
  numero: { fontFamily: FUENTES.titulo, fontSize: 24, lineHeight: 31 },
  /** Valor principal de un bloque destacado o de un resultado. */
  numeroGrande: { fontFamily: FUENTES.titulo, fontSize: 30, lineHeight: 38 },
  cuerpo: { fontFamily: FUENTES.texto, fontSize: 15, lineHeight: 22 },
  cuerpoFuerte: { fontFamily: FUENTES.textoBold, fontSize: 15, lineHeight: 22 },
  /** Texto de lectura larga (lecciones). */
  lectura: { fontFamily: FUENTES.texto, fontSize: 17, lineHeight: 26 },
  boton: { fontFamily: FUENTES.textoBold, fontSize: 17, lineHeight: 24 },
  secundario: { fontFamily: FUENTES.texto, fontSize: 15, lineHeight: 22 },
  etiqueta: { fontFamily: FUENTES.textoBold, fontSize: 13, lineHeight: 18 },
  /** Antetítulo: chico, en mayúsculas, con aire entre letras (en color primario). */
  antetitulo: { fontFamily: FUENTES.textoBold, fontSize: 11, lineHeight: 16, letterSpacing: 0.88, textTransform: 'uppercase' },
  pestana: { fontFamily: FUENTES.texto, fontSize: 13, lineHeight: 18 },
  /** Texto para copiar, en letra monoespaciada. */
  codigo: { fontFamily: FUENTES.mono, fontSize: 13, lineHeight: 18 },
} satisfies Record<string, TextStyle>;

export type VarianteTexto = keyof typeof TEXTO;
