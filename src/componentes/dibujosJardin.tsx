import { memo } from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import type { CropId } from '@/game/crops';
import { DIBUJO_JARDIN as d } from '@/tema/jardin';

type Props = { cultivo: CropId | null; progreso?: number; lista?: boolean; pasada?: boolean; seca?: boolean; tamano: number };

const HOJA = 'M0 0C4 -9 16 -11 25 -2C17 7 6 8 0 0Z';
type Rama = [x: number, y: number, giro: number, escala: number];

function Hojas({ ramas, color }: { ramas: Rama[]; color: string }) {
  return ramas.map(([x, y, g, e], i) => <Path key={i} d={HOJA} fill={i % 2 ? d.hojaClara : color} transform={`translate(${x} ${y}) rotate(${g}) scale(${e})`} />);
}
const puntos = (lista: [number, number][], r: number, color: string) => lista.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={r} fill={color} />);

/** La planta adulta, con el pie en (0, 0). */
function Planta({ cultivo, lista, hoja }: { cultivo: CropId; lista: boolean; hoja: string }) {
  switch (cultivo) {
    case 'lechuga':
      return (
        <>
          <Path d="M0 0C-34 2 -40 -20 -28 -30C-22 -40 -8 -38 0 -44C8 -38 22 -40 28 -30C40 -20 34 2 0 0Z" fill={hoja} />
          <Path d="M0 0C-20 -4 -24 -22 -12 -30C-6 -36 6 -36 12 -30C24 -22 20 -4 0 0Z" fill={d.hojaClara} />
          <Path d="M0 -3V-28M0 -8L-10 -20M0 -8L10 -20" stroke={hoja} strokeWidth={1.8} fill="none" strokeLinecap="round" />
        </>
      );
    case 'albahaca':
      return (
        <>
          <Path d="M0 0V-46M0 -12L-12 -24M0 -12L12 -24" stroke={d.tallo} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Hojas color={hoja} ramas={[[0, -10, 170, 0.9], [0, -10, 10, 0.9], [-10, -22, 200, 0.9], [10, -22, -20, 0.9], [0, -32, 195, 1], [0, -32, -15, 1], [0, -44, 230, 0.8], [0, -44, -50, 0.8]]} />
          {lista ? puntos([[0, -52], [-3, -47], [3, -47]], 2.4, d.flor) : null}
        </>
      );
    case 'calendula':
      return (
        <>
          <Path d="M0 0V-38M0 -8C-10 -14 -16 -20 -18 -30M0 -8C10 -14 16 -18 18 -26" stroke={d.tallo} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Hojas color={hoja} ramas={[[0, -6, 175, 0.9], [0, -6, 5, 0.9], [0, -20, 205, 0.7], [0, -20, -25, 0.7]]} />
          {([[0, -42, 1], [-18, -32, 0.75], [18, -28, 0.75]] as const).map(([x, y, e]) => (
            <G key={x} transform={`translate(${x} ${y}) scale(${e})`}>
              {lista ? (
                <>
                  {[0, 30, 60, 90, 120, 150].map((g) => <Ellipse key={g} rx={11} ry={3.2} fill={d.calendula} transform={`rotate(${g})`} />)}
                  <Circle r={4} fill={d.calendulaCentro} />
                </>
              ) : (
                <Circle r={4.5} fill={d.hojaClara} />
              )}
            </G>
          ))}
        </>
      );
    case 'tomate':
      return (
        <>
          <Path d="M0 0C-3 -18 3 -34 0 -56" stroke={d.tallo} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          <Hojas color={hoja} ramas={[[0, -12, 190, 1], [0, -12, -10, 1], [0, -26, 200, 1.05], [0, -26, -20, 1.05], [0, -40, 210, 0.9], [0, -40, -30, 0.9], [0, -53, 245, 0.7], [0, -53, -60, 0.7]]} />
          {puntos([[-13, -14], [14, -20], [-11, -32]], lista ? 6 : 3.5, lista ? d.tomate : d.hojaClara)}
        </>
      );
    case 'limonero':
      return (
        <>
          <Path d="M0 0V-28" stroke={d.macetaSombra} strokeWidth={5} strokeLinecap="round" />
          <Path d="M-26 -36C-30 -54 -12 -66 0 -62C14 -66 30 -52 25 -36C20 -22 -20 -22 -26 -36Z" fill={hoja} />
          <Hojas color={d.hojaClara} ramas={[[-20, -40, -30, 0.6], [0, -50, 10, 0.6], [6, -34, -20, 0.6]]} />
          {([[-12, -34], [10, -42], [14, -28]] as const).map(([x, y]) => (lista ? <Ellipse key={x} cx={x} cy={y} rx={5} ry={6.5} fill={d.limon} /> : <Circle key={x} cx={x} cy={y} r={2.4} fill={d.flor} />))}
        </>
      );
  }
}

/** Una parcela dibujada: maceta, tierra según el riego y la planta según su avance. Decorativa: la describe el botón. */
export const DibujoParcela = memo(function DibujoParcela({ cultivo, progreso = 1, lista = true, pasada = false, seca = false, tamano }: Props) {
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 100 100" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M24 72H76L70 96H30Z" fill={d.maceta} />
      <Path d="M60 72H76L70 96H63Z" fill={d.macetaSombra} />
      <Ellipse cx={50} cy={71} rx={29} ry={5} fill={seca ? d.tierraSeca : d.tierra} />
      {cultivo ? (
        <G transform={`translate(50 71) scale(${0.3 + 0.7 * progreso})`}>
          <Planta cultivo={cultivo} lista={lista} hoja={pasada ? d.pasada : d.hoja} />
        </G>
      ) : null}
    </Svg>
  );
});
