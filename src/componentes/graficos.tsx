import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { ETAPAS, type Etapa } from '@/reglas/dominio';
import { ZONA_VPD } from '@/reglas/mediciones';
import { TAMANO_ICONO, type NombreIcono } from '@/tema/iconos';
import { DURACION_TRANSICION, useMovimientoReducido } from '@/tema/movimiento';
import { ESPACIO, MEDIDAS, RADIO, TRAZO, useTema } from '@/tema/useTema';

import { useEnHero } from './Hero';
import { Icono } from './Icono';

/**
 * Anillo de progreso de tareas del día. Decorativo: el texto "X de N" lo acompaña. Sobre el degradé de
 * una tarjeta destacada usa un riel translúcido y el progreso en lima.
 */
export function Anillo({ progreso, tamano = MEDIDAS.anillo }: { progreso: number; tamano?: number }) {
  const { c } = useTema();
  const enHero = useEnHero();
  const r = 26;
  const C = 2 * Math.PI * r;
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 64 64" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx={32} cy={32} r={r} stroke={enHero ? c.heroRiel : c.border} strokeWidth={7} fill="none" />
      <Circle
        cx={32}
        cy={32}
        r={r}
        stroke={enHero ? c.lima : c.accent}
        strokeWidth={7}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${(C * progreso).toFixed(1)} ${C.toFixed(1)}`}
        transform="rotate(-90 32 32)"
      />
    </Svg>
  );
}

/** Segmentos de etapas (.seg): marcados hasta la etapa actual. */
export function SegmentosEtapa({ etapa }: { etapa: Etapa }) {
  const { c } = useTema();
  const idx = ETAPAS.indexOf(etapa);
  return (
    <View style={estilos.seg} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {ETAPAS.map((e, i) => (
        <View key={e} style={[estilos.segItem, { backgroundColor: i <= idx ? c.accent : c.border }]} />
      ))}
    </View>
  );
}

/** Punto de estado (.dot ok / aviso / alerta). */
export function Punto({ nivel }: { nivel: 'ok' | 'aviso' | 'alerta' }) {
  const { c } = useTema();
  const color = nivel === 'ok' ? c.ok : nivel === 'alerta' ? c.alert : c.gold;
  return <View style={[estilos.punto, { backgroundColor: color }]} />;
}

/** Barra de progreso (.bar), de 0 a 1. */
export function Barra({ valor }: { valor: number }) {
  const { c } = useTema();
  const enHero = useEnHero();
  return (
    <View style={[estilos.barra, { backgroundColor: enHero ? c.heroRiel : c.border }]}>
      <View
        style={[
          estilos.barraLlena,
          { backgroundColor: enHero ? c.lima : c.accent, width: `${Math.max(0, Math.min(1, valor)) * 100}%` },
        ]}
      />
    </View>
  );
}

/** Hasta cuántos segmentos entra un tilde debajo de cada uno. */
const MAX_TILDES = 12;

/**
 * Progreso de un test, un examen o las lecciones de un módulo en segmentos de 8 px (D-41): los resueltos en el
 * primario (lima sobre el bloque destacado), con un tilde debajo si entran. Para los lectores de pantalla es
 * una barra de progreso con su valor.
 */
export function BarraSegmentada({ total, hechos }: { total: number; hechos: number }) {
  const { c } = useTema();
  const enHero = useEnHero();
  const lleno = enHero ? c.lima : c.accent;
  const riel = enHero ? c.heroRiel : c.border;
  const conTilde = total <= MAX_TILDES;
  return (
    <View style={estilos.segmentada} accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: hechos }}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={estilos.segmento}>
          <View style={[estilos.segmentoBarra, { backgroundColor: i < hechos ? lleno : riel }]} />
          {conTilde ? i < hechos ? <Icono nombre="check" color={lleno} tamano={TAMANO_ICONO.chico} /> : <View style={estilos.tildeVacio} /> : null}
        </View>
      ))}
    </View>
  );
}

/** Medidor de VPD (.gauge) con la zona orientativa marcada. Escala de 0 a 2 kPa. */
export function MedidorVPD({ valor }: { valor: number }) {
  const { c } = useTema();
  const pos = Math.min(valor / 2, 1) * 100;
  const a = (ZONA_VPD[0] / 2) * 100;
  const b = (ZONA_VPD[1] / 2) * 100;
  return (
    <View style={[estilos.gauge, { backgroundColor: c.border }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[estilos.banda, { backgroundColor: c.accentSoft, left: `${a}%`, width: `${b - a}%` }]} />
      <View style={[estilos.marca, { backgroundColor: c.fg, left: `${pos}%` }]} />
    </View>
  );
}

/** Evolución del PPFD (del más viejo al más nuevo), escala de 0 a 1000. */
export function SparkPPFD({ valores, etiqueta }: { valores: number[]; etiqueta: string }) {
  const { c } = useTema();
  if (valores.length < 2) return null;
  const W = 300;
  const H = 70;
  const max = 1000;
  const pts = valores.map((v, i) => [i * (W / (valores.length - 1)), H - (Math.min(v, max) / max) * H] as const);
  return (
    <Svg viewBox={`-4 -4 ${W + 8} ${H + 8}`} width="100%" height={H + 8} accessibilityRole="image" accessibilityLabel={etiqueta} style={estilos.spark}>
      <Polyline
        points={pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}
        fill="none"
        stroke={c.accent}
        strokeWidth={3}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {pts.map((p, i) => (
        <Circle key={i} cx={p[0]} cy={p[1]} r={4} fill={c.accent} />
      ))}
    </Svg>
  );
}

const estilos = StyleSheet.create({
  emblema: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginBottom: ESPACIO.sm },
  centroEmblema: { alignItems: 'center', justifyContent: 'center' },
  seg: { flexDirection: 'row', gap: ESPACIO.xs, marginVertical: ESPACIO.sm },
  segItem: { flex: 1, height: MEDIDAS.barra, borderRadius: RADIO.pildora },
  punto: { width: MEDIDAS.barra, height: MEDIDAS.barra, borderRadius: RADIO.pildora, marginRight: ESPACIO.xs },
  barra: { height: MEDIDAS.barra, borderRadius: RADIO.pildora, overflow: 'hidden', marginVertical: ESPACIO.sm },
  barraLlena: { height: '100%', borderRadius: RADIO.pildora },
  segmentada: { flexDirection: 'row', gap: ESPACIO.xs, marginVertical: ESPACIO.sm },
  segmento: { flex: 1, alignItems: 'center', gap: ESPACIO.xxs },
  segmentoBarra: { alignSelf: 'stretch', height: MEDIDAS.barra, borderRadius: RADIO.pildora },
  tildeVacio: { height: TAMANO_ICONO.chico },
  gauge: { height: MEDIDAS.barra, borderRadius: RADIO.pildora, marginTop: ESPACIO.md, marginBottom: ESPACIO.xs },
  banda: { position: 'absolute', top: 0, bottom: 0, borderRadius: RADIO.pildora },
  marca: { position: 'absolute', top: -ESPACIO.xs, width: ESPACIO.xs, height: MEDIDAS.barra + ESPACIO.sm, borderRadius: ESPACIO.xxs, marginLeft: -ESPACIO.xxs },
  spark: { marginTop: ESPACIO.sm },
});

/**
 * Emblema de un resultado (D-40): anillo punteado y destellos dorados si se aprobó, con el ícono sobre el
 * verde del bloque destacado; gris y sin destellos si no. Aparece con una escala suave, salvo con
 * "reducir movimiento". Decorativo: el resultado lo dice el texto que lo acompaña.
 */
export function Emblema({ aprobado, icono, tamano = MEDIDAS.emblema }: { aprobado: boolean; icono: NombreIcono; tamano?: number }) {
  const { c } = useTema();
  const reducido = useMovimientoReducido();
  const [aparicion] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reducido) {
      aparicion.setValue(1);
      return;
    }
    Animated.timing(aparicion, { toValue: 1, duration: DURACION_TRANSICION * 2, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [aparicion, reducido]);
  const centro = Math.round(tamano * 0.56);
  const escala = aparicion.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] });
  return (
    <Animated.View
      style={[estilos.emblema, { width: tamano, height: tamano, opacity: aparicion, transform: [{ scale: escala }] }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Svg width={tamano} height={tamano} viewBox="0 0 144 144" style={StyleSheet.absoluteFill}>
        <Circle cx={72} cy={72} r={64} stroke={aprobado ? c.gold : c.bordeCampo} strokeWidth={2.5} strokeDasharray="4 6" fill="none" />
        <Circle cx={72} cy={72} r={55} fill={aprobado ? c.goldSoft : c.surfaceAlt} />
        {aprobado ? (
          <>
            <Circle cx={72} cy={6} r={3.5} fill={c.gold} />
            <Circle cx={138} cy={72} r={3} fill={c.accent} />
            <Circle cx={6} cy={72} r={3} fill={c.accent} />
          </>
        ) : null}
      </Svg>
      <View
        style={[
          estilos.centroEmblema,
          { width: centro, height: centro, borderRadius: centro / 2 },
          aprobado ? { backgroundColor: c.heroDesde } : { backgroundColor: c.surface, borderWidth: TRAZO.control, borderColor: c.bordeCampo },
        ]}>
        <Icono nombre={icono} color={aprobado ? c.sobreHero : c.muted} tamano={TAMANO_ICONO.emblema} relleno={aprobado} />
      </View>
    </Animated.View>
  );
}
