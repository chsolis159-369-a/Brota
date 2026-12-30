import { memo } from 'react';
import { StyleSheet } from 'react-native';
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

/** Contorno fino, para el aire de ilustración de la escena. */
const BORDE = { stroke: d.contorno, strokeWidth: 0.9, strokeLinejoin: 'round' } as const;

const HOJA = 'M0 0C4 -9 16 -11 25 -2C17 7 6 8 0 0Z';
type Rama = [x: number, y: number, giro: number, escala: number];

function Hojas({ ramas, color }: { ramas: Rama[]; color: string }) {
  return ramas.map(([x, y, g, e], i) => <Path key={i} d={HOJA} {...BORDE} fill={i % 2 ? d.hojaClara : color} transform={`translate(${x} ${y}) rotate(${g}) scale(${e})`} />);
}
const puntos = (lista: [number, number][], r: number, color: string) => lista.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={r} fill={color} />);

/** La planta adulta, con el pie en (0, 0). */
function Planta({ cultivo, lista, hoja }: { cultivo: CropId; lista: boolean; hoja: string }) {
  switch (cultivo) {
    case 'lechuga':
      return (
        <>
          <Path d="M0 0C-34 2 -40 -20 -28 -30C-22 -40 -8 -38 0 -44C8 -38 22 -40 28 -30C40 -20 34 2 0 0Z" fill={hoja} {...BORDE} />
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
    case 'morron':
      return (
        <>
          <Path d="M0 0C-2 -14 2 -28 0 -44M0 -22L-13 -32M0 -22L13 -32" stroke={d.tallo} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          <Hojas color={hoja} ramas={[[0, -10, 185, 0.9], [0, -10, -5, 0.9], [-12, -31, 205, 1], [12, -31, -25, 1], [0, -36, 220, 1], [0, -36, -40, 1], [0, -44, 255, 0.8], [0, -44, -75, 0.8]]} />
          {([[-12, -22], [13, -18], [2, -30]] as const).map(([x, y]) => (
            <G key={x} transform={`translate(${x} ${y}) scale(${lista ? 1 : 0.6})`}>
              <Path d="M-5 -2C-8 6 -4 14 0 14C4 14 8 6 5 -2C2 -4 -2 -4 -5 -2Z" fill={lista ? d.morron : d.hojaClara} {...BORDE} />
              <Path d="M0 -3V-7" stroke={d.tallo} strokeWidth={2} />
            </G>
          ))}
        </>
      );
    case 'rabanito':
      return (
        <>
          <Hojas color={hoja} ramas={[[0, -6, 215, 1.25], [0, -6, -35, 1.25], [0, -6, 245, 1.3], [0, -6, -65, 1.3], [0, -6, 270, 1.35]]} />
          {([[-16, 0], [0, 2], [16, 0]] as const).map(([x, y]) => <Ellipse key={x} cx={x} cy={y - 4} rx={lista ? 7 : 4} ry={lista ? 6.5 : 4} fill={d.rabanito} {...BORDE} />)}
        </>
      );
    case 'arveja':
      return (
        <>
          <Path d="M-16 0V-54M0 0V-60M16 0V-54M-20 -20H20M-20 -40H20" stroke={d.madera} strokeWidth={2} />
          <Path d="M-14 0C-2 -12 -18 -24 -8 -38C-4 -46 -12 -50 -8 -56M12 0C2 -14 18 -26 8 -40C4 -48 10 -52 8 -56" stroke={d.tallo} strokeWidth={2.4} fill="none" strokeLinecap="round" />
          <Hojas color={hoja} ramas={[[-10, -12, 190, 0.6], [-10, -12, -10, 0.6], [10, -16, 190, 0.6], [10, -16, -10, 0.6], [-10, -30, 200, 0.65], [-10, -30, -20, 0.65], [10, -34, 200, 0.65], [10, -34, -20, 0.65], [-8, -48, 210, 0.6], [8, -50, -30, 0.6]]} />
          {([[-16, -22], [16, -26], [-2, -40]] as const).map(([x, y]) =>
            lista ? <Path key={x} d="M0 0C5 4 5 14 0 18C-5 14 -5 4 0 0Z" fill={d.arveja} {...BORDE} transform={`translate(${x} ${y}) rotate(12)`} /> : <Circle key={x} cx={x} cy={y} r={3} fill={d.flor} {...BORDE} />,
          )}
        </>
      );
    case 'pepino':
      return (
        <>
          <Path d="M0 0C-10 -16 10 -30 0 -50" stroke={d.tallo} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Hojas color={hoja} ramas={[[0, -8, 185, 1.2], [0, -8, -5, 1.2], [0, -26, 200, 1.2], [0, -26, -20, 1.2], [0, -44, 220, 1], [0, -44, -40, 1]]} />
          {([[-14, -16], [14, -20], [-4, -36]] as const).map(([x, y]) =>
            lista ? <Path key={x} d="M-3.5 0C-5 8 -4 17 0 19C4 17 5 8 3.5 0C2 -3 -2 -3 -3.5 0Z" fill={d.pepino} {...BORDE} transform={`translate(${x} ${y}) rotate(-8)`} /> : <Circle key={x} cx={x} cy={y} r={3.4} fill={d.florAmarilla} {...BORDE} />,
          )}
        </>
      );
    case 'limonero':
      return (
        <>
          <Path d="M0 0V-28" stroke={d.macetaSombra} strokeWidth={5} strokeLinecap="round" />
          <Path d="M-26 -36C-30 -54 -12 -66 0 -62C14 -66 30 -52 25 -36C20 -22 -20 -22 -26 -36Z" fill={hoja} {...BORDE} />
          <Hojas color={d.hojaClara} ramas={[[-20, -40, -30, 0.6], [0, -50, 10, 0.6], [6, -34, -20, 0.6]]} />
          {([[-12, -34], [10, -42], [14, -28]] as const).map(([x, y]) => (lista ? <Ellipse key={x} cx={x} cy={y} rx={5} ry={6.5} fill={d.limon} /> : <Circle key={x} cx={x} cy={y} r={2.4} fill={d.flor} />))}
        </>
      );
  }
}

const COLOR_SUELO: Record<Suelo, string> = { dry: d.tierraSeca, normal: d.tierra, optimal: d.tierraHumeda, soaked: d.tierraHumeda };

/** Lo que se ve de cada problema. El pie de la planta está en (70, 92), como en `DibujoParcela`. */
function Sintoma({ id }: { id: ProblemId }) {
  switch (id) {
    case 'waterlogged':
      return (
        <>
          <Ellipse cx={70} cy={93} rx={30} ry={7} fill={d.agua} fillOpacity={0.85} />
          <Path d="M24 104c-4 6-4 10 0 10s4-4 0-10ZM116 102c-4 6-4 10 0 10s4-4 0-10Z" fill={d.agua} />
        </>
      );
    case 'sunscald':
      return (
        <>
          <Circle cx={22} cy={20} r={10} fill={d.limon} />
          <Path d="M22 2V6M22 34V38M4 20H8M36 20H40M9 7L12 10M32 30L35 33M9 33L12 30M32 10L35 7" stroke={d.limon} strokeWidth={2.8} strokeLinecap="round" />
        </>
      );
    case 'humid_fungus':
      return puntos([[58, 66], [80, 60], [68, 50], [84, 74], [54, 76], [72, 78]], 3.6, d.hongo);
    case 'pests':
      return puntos([[60, 68], [80, 62], [69, 54], [84, 74], [56, 77], [74, 78]], 2.6, d.plaga);
    case 'blossom_rot':
      return puntos([[54, 78], [88, 74], [58, 56]], 4, d.plaga);
    case 'dry_pot':
    case 'tired_soil':
      return null;
  }
}

/** Reparo del nivel, detrás de la planta. */
function Reparo({ nivel }: { nivel: LevelName }) {
  if (nivel === 'tunel') return <Path d="M14 96V44C14 -10 126 -10 126 44V96" stroke={d.tela} strokeWidth={3.4} strokeDasharray="6 4" fill="none" />;
  if (nivel === 'invernadero') return <Path d="M12 96V40L70 6L128 40V96M12 40H128M70 6V40" stroke={d.agua} strokeWidth={2.4} strokeOpacity={0.75} fill={d.vidrio} fillOpacity={0.35} />;
  return null;
}

const GRIETAS = 'M48 90L58 93L54 98M66 86L72 92L68 99M84 88L92 92L87 97M58 93L66 92';
const COLOR_GRIETA = d.maderaSombra;

/** Maceta de barro, en perspectiva. */
function Maceta({ suelo }: { suelo: Suelo }) {
  return (
    <>
      <Ellipse cx={76} cy={137} rx={40} ry={9} fill={d.sombra} />
      <Path d="M32 96L42 134C54 143 86 143 98 134L108 96Z" fill={d.maceta} stroke={d.macetaSombra} strokeWidth={1.4} />
      <Path d="M84 108L80 141C88 140 94 138 98 134L108 96Z" fill={d.macetaSombra} fillOpacity={0.55} />
      <Path d="M27 90C27 74 113 74 113 90V99C113 115 27 115 27 99Z" fill={d.macetaLuz} stroke={d.macetaSombra} strokeWidth={1.4} />
      <Ellipse cx={70} cy={90} rx={43} ry={12} fill={d.maceta} stroke={d.macetaSombra} strokeWidth={1} />
      <Ellipse cx={70} cy={92} rx={36} ry={9} fill={COLOR_SUELO[suelo]} />
      {suelo === 'dry' ? <Path d={GRIETAS} stroke={COLOR_GRIETA} strokeWidth={1.3} fill="none" /> : null}
    </>
  );
}

/** Cantero de madera, en perspectiva isométrica. */
function Cantero({ suelo }: { suelo: Suelo }) {
  return (
    <>
      <Path d="M6 122L70 150L134 122L70 98Z" fill={d.sombra} />
      <Path d="M8 94L70 122V144L8 116Z" fill={d.madera} stroke={d.maderaSombra} strokeWidth={1.4} />
      <Path d="M132 94L70 122V144L132 116Z" fill={d.maderaSombra} stroke={d.maderaSombra} strokeWidth={1.4} />
      <Path d="M8 105L70 133L132 105" stroke={d.contorno} strokeOpacity={0.35} strokeWidth={1.2} fill="none" />
      <Path d="M8 94L70 66L132 94L70 122Z" fill={d.maderaLuz} stroke={d.maderaSombra} strokeWidth={1.4} />
      <Path d="M20 94L70 72L120 94L70 116Z" fill={COLOR_SUELO[suelo]} />
      {suelo === 'dry' ? <Path d={GRIETAS} stroke={COLOR_GRIETA} strokeWidth={1.3} fill="none" /> : null}
    </>
  );
}

const escalaPlanta = (progreso: number) => (0.35 + 0.65 * progreso) * 1.32;
const ALTO_PLANTA: Partial<Record<CropId, number>> = { lechuga: 46, rabanito: 46 };

/** Qué parte de arriba del dibujo queda vacía (de 0 a 1): el cartel baja hasta la planta. */
export function aireArriba(cultivo: CropId | null, progreso: number, nivel: LevelName): number {
  // El túnel y el invernadero ocupan todo el alto.
  if (nivel === 'tunel' || nivel === 'invernadero') return 0;
  return Math.max(0, (cultivo ? 82 - (ALTO_PLANTA[cultivo] ?? 64) * escalaPlanta(progreso) : 56) / 150);
}
/** Lo mismo, para la parcela cercada. */
export const AIRE_CERCADO = 0.22;

const enMaceta = (nivel: LevelName) => nivel === 'balcon' || nivel === 'patio';

/**
 * Una parcela dibujada por capas: reparo del nivel, recipiente, tierra según el riego, planta según su avance y
 * síntoma del problema. Decorativa: la describe el botón.
 */
export const DibujoParcela = memo(function DibujoParcela({ cultivo, progreso = 1, lista = true, pasada = false, suelo = 'normal', problema = null, estresada = false, nivel = 'balcon', tamano }: Props) {
  const hoja = pasada ? d.pasada : estresada || problema === 'tired_soil' ? d.hojaEstresada : d.hoja;
  const escala = escalaPlanta(progreso);
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 140 150" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Reparo nivel={nivel} />
      {enMaceta(nivel) ? <Maceta suelo={suelo} /> : <Cantero suelo={suelo} />}
      {cultivo ? (
        <G transform={`translate(70 92) scale(${escala} ${estresada ? escala * 0.84 : escala})${estresada ? ' skewX(-10)' : ''}`}>
          <Planta cultivo={cultivo} lista={lista} hoja={hoja} />
        </G>
      ) : (
        <>
          <Circle cx={70} cy={92} r={13} fill={d.cartel} fillOpacity={0.25} stroke={d.cartel} strokeWidth={2} />
          <Path d="M70 85V99M63 92H77" stroke={d.cartel} strokeWidth={2.6} strokeLinecap="round" />
        </>
      )}
      {problema ? <Sintoma id={problema} /> : null}
    </Svg>
  );
});

/** Estacas de una valla entre dos puntos. */
const estacas = (x1: number, y1: number, x2: number, y2: number, n: number) =>
  Array.from({ length: n }, (_, i) => {
    const x = x1 + ((x2 - x1) * i) / (n - 1);
    const y = y1 + ((y2 - y1) * i) / (n - 1);
    return `M${x - 4} ${y}V${y - 24}L${x} ${y - 30}L${x + 4} ${y - 24}V${y}Z`;
  }).join('');

const CANDADO = 'M62 90V84C62 73 78 73 78 84V90M58 90H82V108H58Z';

/** La parcela que sigue: tierra cercada, con candado. */
export const DibujoCercado = memo(function DibujoCercado({ tamano, abierta }: { tamano: number; abierta: boolean }) {
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 140 150" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M8 100L70 72L132 100L70 128Z" fill={d.tierra} />
      <Path d={estacas(10, 98, 66, 74, 6) + estacas(74, 74, 130, 98, 6)} fill={d.madera} stroke={d.maderaSombra} strokeWidth={1.2} />
      <Path d={CANDADO} fill={abierta ? d.limon : d.cartel} fillOpacity={0.95} stroke={d.tierraHumeda} strokeWidth={2} strokeLinejoin="round" />
      <Path d={estacas(10, 116, 66, 141, 6) + estacas(74, 141, 130, 116, 6)} fill={d.maderaLuz} stroke={d.maderaSombra} strokeWidth={1.2} />
      <Path d="M8 106L70 132L132 106" stroke={d.maderaSombra} strokeWidth={2.4} fill="none" />
    </Svg>
  );
});

/** Una parcela más adelante: apenas la tierra. */
export const DibujoFutura = memo(function DibujoFutura({ alto }: { alto: number }) {
  return (
    <Svg width="100%" height={alto} viewBox="0 0 140 90" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M8 46L70 16L132 46L70 76Z" fill={d.tierra} fillOpacity={0.45} stroke={d.tierra} strokeOpacity={0.25} strokeWidth={8} strokeLinejoin="round" />
      <Path d={CANDADO} transform="translate(0 -52)" fill={d.cartel} fillOpacity={0.8} />
    </Svg>
  );
});

/** Juntas del piso en perspectiva isométrica. */
function juntas(ancho: number, desde: number, alto: number, paso: number): string {
  let p = '';
  for (let k = -ancho / 2; k < alto + ancho / 2; k += paso) p += `M0 ${desde + k}L${ancho} ${desde + k + ancho / 2}M0 ${desde + k + ancho / 2}L${ancho} ${desde + k}`;
  return p;
}

const repetir = (desde: number, hasta: number, paso: number, trazo: (x: number) => string) => {
  let p = '';
  for (let x = desde; x < hasta; x += paso) p += trazo(x);
  return p;
};

/** Fondo de la escena, según el nivel: piso isométrico y, arriba, el lugar donde está la huerta. Decorativo. */
export const FondoEscena = memo(function FondoEscena({ nivel, ancho, alto, muro, compostera }: { nivel: LevelName; ancho: number; alto: number; muro: number; compostera: boolean }) {
  const w = ancho;
  const medio = w * 0.52;
  return (
    <Svg width={w} height={alto} viewBox={`0 0 ${w} ${alto}`} style={estilos.fondo} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d={`M0 0H${w}V${alto}H0Z`} fill={d.piso[nivel]} />
      <Path d={juntas(w, muro, alto - muro, 46)} stroke={d.junta[nivel]} strokeWidth={1.4} />
      <Path d={`M0 0H${w}V${muro}H0Z`} fill={d.cielo} />
      <Path d={`M${medio} ${muro}C${medio + 10} ${muro - 60} ${medio + 60} ${muro - 74} ${medio + 80} ${muro - 48}C${medio + 110} ${muro - 84} ${w - 20} ${muro - 70} ${w} ${muro - 40}V${muro}Z`} fill={d.arbol} />
      {nivel === 'balcon' || nivel === 'patio' ? (
        <>
          <Path d={`M0 0H${medio}V${muro}H0Z`} fill={nivel === 'balcon' ? d.pared : d.ladrillo} />
          {nivel === 'patio' ? <Path d={repetir(0, muro, 14, (y) => `M0 ${y}H${medio}${repetir((y / 14) % 2 ? 0 : 14, medio, 28, (x) => `M${x} ${y}V${Math.min(muro, y + 14)}`)}`)} stroke={d.ladrilloJunta} strokeWidth={1.4} /> : null}
          <Path d={`M18 10H${medio * 0.55}V${muro - 26}H18Z`} fill={d.vidrio} stroke={d.cartel} strokeWidth={6} />
          <Path d={`M${(18 + medio * 0.55) / 2} 10V${muro - 26}`} stroke={d.cartel} strokeWidth={4} />
          <Path d={`M12 ${muro - 23}H${medio * 0.55 + 6}`} stroke={d.maderaSombra} strokeWidth={5} />
          <Path d={repetir(medio + 6, w, 15, (x) => `M${x} ${muro - 58}V${muro}`)} stroke={d.plaga} strokeWidth={2.6} />
          <Path d={`M${medio} ${muro - 58}H${w}M${medio} ${muro - 2}H${w}`} stroke={d.plaga} strokeWidth={5} />
        </>
      ) : null}
      {nivel === 'cantero' ? (
        <>
          <Path d={repetir(0, w, 26, (x) => `M${x} ${muro - 12}V34L${x + 13} 22L${x + 26} 34V${muro - 12}Z`)} fill={d.madera} stroke={d.maderaSombra} strokeWidth={1.6} />
          <Path d={`M0 ${muro - 14}H${w}V${muro + 6}H0Z`} fill={d.pasto} />
        </>
      ) : null}
      {nivel === 'tunel' ? (
        <>
          <Path d={`M0 ${muro - 20}H${w}V${muro}H0Z`} fill={d.pasto} />
          <Path d={`M14 ${muro}V60C14 -14 ${w - 14} -14 ${w - 14} 60V${muro}Z`} fill={d.tela} fillOpacity={0.5} stroke={d.tela} strokeWidth={4} />
          <Path d={repetir(50, w - 30, 40, (x) => `M${x} ${muro}V22`)} stroke={d.tela} strokeWidth={1.6} strokeOpacity={0.7} />
        </>
      ) : null}
      {nivel === 'invernadero' ? (
        <>
          <Path d={`M0 ${muro}V44L${w / 2} 4L${w} 44V${muro}Z`} fill={d.vidrio} fillOpacity={0.75} stroke={d.agua} strokeWidth={4} />
          <Path d={`${repetir(w / 8, w, w / 8, (x) => `M${x} ${muro}V44`)}M0 44H${w}M0 78H${w}`} stroke={d.agua} strokeWidth={2} />
        </>
      ) : null}
      <Path d={`M0 ${muro}H${w}`} stroke={d.sombra} strokeWidth={6} />
      {compostera ? (
        <G transform={`translate(${w - 78} ${muro - 38})`}>
          <Path d="M2 14L32 4L62 14L32 26Z" fill={d.tierraHumeda} stroke={d.maderaSombra} strokeWidth={2} />
          {puntos([[24, 13], [36, 16], [42, 11]], 3, d.calendula)}
          <Path d="M2 14L32 26V58L2 46Z" fill={d.madera} stroke={d.maderaSombra} strokeWidth={1.6} />
          <Path d="M62 14L32 26V58L62 46Z" fill={d.maderaSombra} stroke={d.maderaSombra} strokeWidth={1.6} />
          <Path d="M2 25L32 37L62 25M2 36L32 48L62 36" stroke={d.tierraHumeda} strokeWidth={2} fill="none" />
        </G>
      ) : null}
    </Svg>
  );
});

/** Lazo punteado entre dos compañeras, de una planta a la otra. */
export function Lazos({ ancho, alto, lazos }: { ancho: number; alto: number; lazos: readonly { x1: number; y1: number; x2: number; y2: number }[] }) {
  const trazo = lazos.map(({ x1, y1, x2, y2 }) => `M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 6} ${x2} ${y2}`).join('');
  return (
    <Svg width={ancho} height={alto} style={estilos.fondo} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d={trazo} stroke={d.cartelListoTexto} strokeWidth={5} strokeOpacity={0.35} strokeLinecap="round" fill="none" />
      <Path d={trazo} stroke={d.lazo} strokeWidth={3} strokeDasharray="2 8" strokeLinecap="round" fill="none" />
    </Svg>
  );
}

const estilos = StyleSheet.create({ fondo: { position: 'absolute', top: 0, left: 0 } });
