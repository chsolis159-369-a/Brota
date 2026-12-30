import { Image, type ImageProps } from 'expo-image';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { LevelName } from '@/game/levelProblems';
import { TAMANO_ICONO, type NombreIcono } from '@/tema/iconos';
import { DIBUJO_JARDIN as d } from '@/tema/jardin';
import { degrade, MEDIDAS, RADIO, TRAZO, useTema } from '@/tema/useTema';

import { APOYO, CENTRO, CERCADO, CUADRO, FONDO_NIVEL, FUTURA, imagenPlanta, ladoPlanta, PIE_IMAGEN, RECIPIENTE, recipienteDe, type Aspecto } from './arteJardin';
import { Icono } from './Icono';

/** Imagen de adorno: lo que muestra siempre se dice además con texto. */
function Foto(props: ImageProps) {
  return <Image contentFit="contain" cachePolicy="memory" transition={0} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" {...props} />;
}

type Props = Partial<Aspecto> & Pick<Aspecto, 'cultivo'> & { nivel?: LevelName; tamano: number };

/**
 * Una parcela por capas: el recipiente con la tierra según el riego y, encima, la planta según su avance y su estado.
 * Decorativa: la describe el botón.
 */
export const DibujoParcela = memo(function DibujoParcela({ cultivo, progreso = 1, lista = true, pasada = false, suelo = 'normal', problema = null, estresada = false, nivel = 'balcon', tamano }: Props) {
  const recipiente = recipienteDe(nivel);
  const { pie } = APOYO[recipiente];
  const u = tamano / CUADRO.alto;
  const lado = cultivo ? ladoPlanta(cultivo, progreso) * u : 0;
  return (
    <View style={{ width: tamano, height: tamano }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Foto source={RECIPIENTE[recipiente][suelo]} style={StyleSheet.absoluteFill} />
      {cultivo ? (
        <Foto
          source={imagenPlanta({ cultivo, progreso, lista, pasada, problema, estresada })}
          style={[estilos.planta, { width: lado, height: lado, left: (tamano - lado) / 2, top: pie * u - lado * PIE_IMAGEN }, estresada && !lista ? estilos.caida : null]}
        />
      ) : (
        <Marca icono="cultivo" centro={pie / CUADRO.alto} />
      )}
    </View>
  );
});

/** Marca sobre la tierra, centrada a esa altura del cuadro: qué se puede hacer ahí. */
function Marca({ icono, centro }: { icono: NombreIcono; centro: number }) {
  return (
    <View style={[estilos.marca, { top: `${centro * 100}%` }]}>
      <Icono nombre={icono} color={d.scrimTexto} tamano={TAMANO_ICONO.chico} relleno />
    </View>
  );
}

/** La parcela que sigue: tierra cercada, con candado. */
export const DibujoCercado = memo(function DibujoCercado({ tamano, abierta }: { tamano: number; abierta: boolean }) {
  return (
    <View style={{ width: tamano, height: tamano }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Foto source={CERCADO} style={StyleSheet.absoluteFill} />
      <Marca icono={abierta ? 'cultivo' : 'bloqueado'} centro={CENTRO.cercado} />
    </View>
  );
});

/** Una parcela más adelante: apenas la tierra marcada con piedras. */
export const DibujoFutura = memo(function DibujoFutura({ alto }: { alto: number }) {
  return (
    <View style={[estilos.futura, { height: alto }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Foto source={FUTURA} style={StyleSheet.absoluteFill} />
      <Marca icono="bloqueado" centro={CENTRO.futura} />
    </View>
  );
});

/**
 * Fondo de la escena según el nivel, de borde a borde, con un velo que oscurece hacia abajo para que se lean los
 * carteles. Si la huerta es más larga que la foto, la foto se agranda desde arriba. Decorativo.
 */
export const FondoEscena = memo(function FondoEscena({ nivel, alto }: { nivel: LevelName; alto: number }) {
  const { modo } = useTema();
  return (
    <View style={[estilos.fondo, { height: alto, backgroundColor: d.piso[nivel] }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Foto source={FONDO_NIVEL[nivel]} contentFit="cover" contentPosition="top" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundImage: degrade(d.veloArriba, d.veloAbajo, 180) }]} />
      {modo === 'oscuro' ? <View style={[StyleSheet.absoluteFill, { backgroundColor: d.noche }]} /> : null}
    </View>
  );
});

/** La parcela de cerca, sobre el fondo de su nivel: encabeza el panel. */
export function RetratoParcela({ nivel, aspecto }: { nivel: LevelName; aspecto: Aspecto }) {
  return (
    <View style={estilos.retrato} testID="retrato-parcela">
      <FondoEscena nivel={nivel} alto={MEDIDAS.retratoJardin} />
      <DibujoParcela {...aspecto} nivel={nivel} tamano={MEDIDAS.retratoJardin} />
    </View>
  );
}

/** Lazo punteado entre dos compañeras, de una planta a la otra. */
export function Lazos({ ancho, alto, lazos }: { ancho: number; alto: number; lazos: readonly { x1: number; y1: number; x2: number; y2: number }[] }) {
  const trazo = lazos.map(({ x1, y1, x2, y2 }) => `M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 6} ${x2} ${y2}`).join('');
  return (
    <Svg width={ancho} height={alto} style={estilos.capa} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d={trazo} stroke={d.trazo} strokeWidth={6} strokeOpacity={0.4} strokeLinecap="round" fill="none" />
      <Path d={trazo} stroke={d.lazo} strokeWidth={3.4} strokeDasharray="2 9" strokeLinecap="round" fill="none" />
    </Svg>
  );
}

const estilos = StyleSheet.create({
  fondo: { position: 'absolute', top: 0, left: 0, right: 0 },
  capa: { position: 'absolute', top: 0, left: 0 },
  planta: { position: 'absolute' },
  caida: { transformOrigin: '50% 95%', transform: [{ skewX: '-6deg' }, { scaleY: 0.9 }] },
  marca: { position: 'absolute', left: '50%', marginLeft: -MEDIDAS.marcaParcela / 2, marginTop: -MEDIDAS.marcaParcela / 2, width: MEDIDAS.marcaParcela, height: MEDIDAS.marcaParcela, borderRadius: MEDIDAS.marcaParcela / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: d.scrim, borderWidth: TRAZO.control, borderColor: d.lazo },
  futura: { width: '100%' },
  retrato: { height: MEDIDAS.retratoJardin, borderRadius: RADIO.interno, overflow: 'hidden', alignItems: 'center' },
});
