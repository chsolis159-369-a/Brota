import { Text, type TextProps } from 'react-native';

import type { Colores } from '@/tema/colores';
import { TEXTO, type VarianteTexto } from '@/tema/tipografia';
import { useEscalaLetra } from '@/store/preferencias';
import { useTema } from '@/tema/useTema';

import { useEnHero } from './Hero';

type Props = TextProps & {
  variante?: VarianteTexto;
  /** Token de color del tema. Por defecto: fg (muted para "secundario" y accent para "antetitulo"). */
  color?: keyof Colores;
};

const TITULOS: VarianteTexto[] = ['marca', 'marcaGrande', 'titulo', 'tituloGrande', 'seccion', 'subtitulo'];

/**
 * Texto con la escala del rediseño. Respeta el tamaño de letra del sistema (allowFontScaling) y suma el
 * tamaño elegido en Configuración (D-35). En Android corta las líneas con la estrategia simple (D-44): con la
 * de alta calidad, que viene por defecto, a veces mide una línea de más y deja un hueco debajo del texto (se
 * veía en Plan con la letra al máximo).
 */
export function Texto({ variante = 'cuerpo', color, style, accessibilityRole, ...resto }: Props) {
  const { c } = useTema();
  const enHero = useEnHero();
  const escala = useEscalaLetra();
  const base = TEXTO[variante];
  const tono = color ?? (variante === 'secundario' ? 'muted' : variante === 'antetitulo' ? 'accent' : 'fg');
  // Sobre el degradé de una tarjeta destacada todo el texto es claro (secundario, un poco más suave).
  const valor = enHero ? (tono === 'muted' ? c.sobreHeroSuave : c.sobreHero) : c[tono];
  return (
    <Text
      textBreakStrategy="simple"
      accessibilityRole={accessibilityRole ?? (TITULOS.includes(variante) ? 'header' : undefined)}
      style={[base, escala !== 1 ? { fontSize: base.fontSize * escala, lineHeight: base.lineHeight * escala } : null, { color: valor }, style]}
      {...resto}
    />
  );
}
