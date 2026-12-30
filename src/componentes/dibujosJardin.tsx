import { memo } from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import type { CropId } from '@/game/crops';
import type { LevelName, ProblemId } from '@/game/levelProblems';
import { DIBUJO_JARDIN as d } from '@/tema/jardin';

export type Suelo = 'dry' | 'normal' | 'optimal' | 'soaked';
type Props = {
  cultivo: CropId | null;
  progreso?: number;
  lista?: boolean;
  pasada?: boolean;
  suelo?: Suelo;
  /** Problema a la vista: dibuja su síntoma. */
  problema?: ProblemId | null;
  /** Hoja amarilla y caída, mientras el problema la frena. */
  estresada?: boolean;
  nivel?: LevelName;
  tamano: number;
};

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

const COLOR_SUELO: Record<Suelo, string> = { dry: d.tierraSeca, normal: d.tierra, optimal: d.tierraHumeda, soaked: d.tierraHumeda };

/** Lo que se ve de cada problema, arriba de la planta. */
function Sintoma({ id }: { id: ProblemId }) {
  switch (id) {
    case 'dry_pot':
      return <Path d="M30 70L36 72L33 75M48 69L52 73L50 75M64 70L69 72L66 75" stroke={d.macetaSombra} strokeWidth={1.6} fill="none" strokeLinecap="round" />;
    case 'waterlogged':
      return (
        <>
          <Ellipse cx={50} cy={71} rx={22} ry={3.4} fill={d.agua} />
          <Path d="M20 80c-3 4-3 7 0 7s3-3 0-7ZM80 78c-3 4-3 7 0 7s3-3 0-7Z" fill={d.agua} />
        </>
      );
    case 'sunscald':
      return (
        <>
          <Circle cx={18} cy={18} r={8} fill={d.limon} />
          <Path d="M18 3V7M18 29V33M3 18H7M29 18H33M8 8L10 10M26 26L28 28M8 28L10 26M26 10L28 8" stroke={d.limon} strokeWidth={2.4} strokeLinecap="round" />
        </>
      );
    case 'humid_fungus':
      return puntos([[42, 52], [56, 48], [48, 40], [60, 58], [38, 60], [52, 60]], 2.6, d.hongo);
    case 'pests':
      return puntos([[43, 54], [57, 50], [49, 44], [60, 59], [40, 61], [53, 62]], 2, d.plaga);
    case 'tired_soil':
      return null;
  }
}

/** Techo o reparo del nivel, detrás de la planta. */
function Reparo({ nivel }: { nivel: LevelName }) {
  if (nivel === 'tunel') return <Path d="M12 94V44C12 2 88 2 88 44V94" stroke={d.tela} strokeWidth={3} strokeDasharray="5 3" fill="none" />;
  if (nivel === 'invernadero') return <Path d="M10 94V34L50 6L90 34V94M10 34H90M50 6V34" stroke={d.agua} strokeWidth={2} strokeOpacity={0.6} fill="none" />;
  return null;
}

/**
 * Una parcela dibujada por capas: reparo del nivel, recipiente, tierra según el riego, planta según su avance y
 * síntoma del problema. Decorativa: la describe el botón.
 */
export const DibujoParcela = memo(function DibujoParcela({ cultivo, progreso = 1, lista = true, pasada = false, suelo = 'normal', problema = null, estresada = false, nivel = 'balcon', tamano }: Props) {
  const enMaceta = nivel === 'balcon' || nivel === 'patio';
  const hoja = pasada ? d.pasada : estresada || problema === 'tired_soil' ? d.hojaEstresada : d.hoja;
  const escala = 0.3 + 0.7 * progreso;
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 100 100" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Reparo nivel={nivel} />
      {enMaceta ? (
        <>
          <Path d="M24 72H76L70 96H30Z" fill={d.maceta} />
          <Path d="M60 72H76L70 96H63Z" fill={d.macetaSombra} />
        </>
      ) : (
        <>
          <Path d="M16 72H84V95H16Z" fill={d.madera} />
          <Path d="M16 83H84M30 72V95M70 72V95" stroke={d.maderaSombra} strokeWidth={1.6} />
        </>
      )}
      <Ellipse cx={50} cy={71} rx={enMaceta ? 29 : 35} ry={5} fill={COLOR_SUELO[suelo]} />
      {cultivo ? (
        <G transform={`translate(50 71) scale(${escala} ${estresada ? escala * 0.86 : escala})${estresada ? ' skewX(-9)' : ''}`}>
          <Planta cultivo={cultivo} lista={lista} hoja={hoja} />
        </G>
      ) : null}
      {problema ? <Sintoma id={problema} /> : null}
    </Svg>
  );
});

/** El lugar donde está la huerta en cada nivel, arriba de la grilla. Decorativa: el nivel se lee al lado. */
export const EscenaNivel = memo(function EscenaNivel({ nivel, alto }: { nivel: LevelName; alto: number }) {
  return (
    <Svg width="100%" height={alto} viewBox="0 0 320 104" preserveAspectRatio="xMidYMid slice" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M-200 0H520V104H-200Z" fill={d.cielo} />
      <Circle cx={272} cy={26} r={13} fill={d.limon} />
      {nivel === 'balcon' ? (
        <>
          <Path d="M-200 0H86V104H-200Z" fill={d.pared} />
          <Path d="M22 16H64V104H22Z" fill={d.vidrio} stroke={d.maderaSombra} strokeWidth={3} />
          <Path d="M86 54H520M-200 100H520" stroke={d.plaga} strokeWidth={4} />
          <Path d={Array.from({ length: 26 }, (_, i) => `M${100 + i * 16} 54V100`).join('')} stroke={d.plaga} strokeWidth={2} />
        </>
      ) : (
        <>
          <Path d="M-200 74H520V104H-200Z" fill={nivel === 'patio' ? d.pared : d.pasto} />
          {nivel === 'patio' ? (
            <>
              <Path d="M-200 34H520V76H-200Z" fill={d.maceta} />
              <Path d="M-200 48H520M-200 62H520M20 34V48M80 34V48M140 34V48M200 34V48M260 34V48M50 48V62M110 48V62M170 48V62M230 48V62M290 48V62M20 62V76M80 62V76M140 62V76M200 62V76M260 62V76" stroke={d.macetaSombra} strokeWidth={1.6} />
            </>
          ) : null}
          {nivel === 'cantero' || nivel === 'patio' ? null : (
            <Path
              d={nivel === 'tunel' ? 'M70 86V56C70 8 250 8 250 56V86Z' : 'M56 86V44L160 10L264 44V86Z'}
              fill={nivel === 'tunel' ? d.tela : d.vidrio}
              fillOpacity={nivel === 'tunel' ? 0.45 : 0.8}
              stroke={nivel === 'tunel' ? d.tela : d.agua}
              strokeWidth={3}
            />
          )}
          {nivel === 'invernadero' ? <Path d="M56 44H264M108 27V86M160 10V86M212 27V86" stroke={d.agua} strokeWidth={2} /> : null}
          {nivel === 'patio' ? null : <Path d="M90 74H230V92H90Z" fill={d.madera} stroke={d.maderaSombra} strokeWidth={2} />}
        </>
      )}
      {(['lechuga', 'tomate', 'calendula'] as const).map((id, i) => (
        <G key={id} transform={`translate(${116 + i * 44} ${nivel === 'balcon' || nivel === 'patio' ? 82 : 75}) scale(0.6)`}>
          {nivel === 'balcon' || nivel === 'patio' ? <Path d="M-22 0H22L17 24H-17Z" fill={d.maceta} stroke={d.macetaSombra} strokeWidth={2} /> : null}
          <Planta cultivo={id} lista hoja={d.hoja} />
        </G>
      ))}
    </Svg>
  );
});
