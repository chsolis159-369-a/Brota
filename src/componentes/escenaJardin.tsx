import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { MAX_PARCELS, plotStage, type PlotStage } from '@/game/brotivoSimulation';
import { linkedWithNext, nextParcel, progressOf, type GardenState, type Plot } from '@/game/gardenReducer';
import { levelAt, type LevelName } from '@/game/levelProblems';
import { useEscalaLetra } from '@/store/preferencias';
import { TAMANO_ICONO, type NombreIcono } from '@/tema/iconos';
import { DIBUJO_JARDIN as d } from '@/tema/jardin';
import { ESPACIO, MEDIDAS, RADIO } from '@/tema/useTema';

import { AIRE_CERCADO, aireArriba, aspectoDe, type Suelo } from './arteJardin';
import { DibujoCercado, DibujoFutura, DibujoParcela, FondoEscena, Lazos } from './dibujosJardin';
import { Icono } from './Icono';
import { Presionable } from './Presionable';
import { Texto } from './Texto';

type TonoCartel = 'normal' | 'listo' | 'alerta';
const CARTEL: Record<TonoCartel, { fondo: string; texto: string }> = {
  normal: { fondo: d.cartel, texto: d.cartelSuave },
  listo: { fondo: d.cartelListo, texto: d.cartelListoTexto },
  alerta: { fondo: d.cartelAlerta, texto: d.cartelAlertaTexto },
};

/** `alto`: lo reservado, así el dibujo queda siempre en el mismo lugar. `baja`: cuánto se corre hasta la planta. */
function Cartel({ alto, baja, arriba, titulo, estado, tono, icono }: { alto: number; baja: number; arriba?: string; titulo: string; estado: string; tono: TonoCartel; icono?: NombreIcono }) {
  const { fondo, texto } = CARTEL[tono];
  return (
    <View style={[estilos.cartelCaja, { height: alto, transform: [{ translateY: baja }] }]}>
      <View style={[estilos.cartel, { backgroundColor: fondo }]}>
        {arriba ? (
          <Texto variante="pestana" style={{ color: d.cartelSuave }} numberOfLines={1}>
            {arriba}
          </Texto>
        ) : null}
        <Texto variante="cuerpoFuerte" style={[estilos.centro, { color: d.cartelTexto }]} numberOfLines={2}>
          {titulo}
        </Texto>
        <View style={estilos.estado}>
          {icono ? <Icono nombre={icono} color={texto} tamano={TAMANO_ICONO.chico} relleno /> : null}
          <Texto variante="etiqueta" style={[estilos.centro, estilos.estadoTexto, { color: texto }]} numberOfLines={2}>
            {estado}
          </Texto>
        </View>
      </View>
      <View style={[estilos.punta, { backgroundColor: fondo }]} />
    </View>
  );
}

const bajaDe = (p: Plot, nivel: LevelName) => aireArriba(p.cropId, progressOf(p), nivel) * MEDIDAS.parcelaJardin;

type ParcelaProps = {
  plot: Plot;
  numero: number;
  etapa: PlotStage;
  suelo: Suelo;
  estresada: boolean;
  nivel: LevelName;
  altoCartel: number;
  /** Brotes de la cosecha que se acaba de hacer acá. */
  ganados: number | null;
  top: number;
  derecha: boolean;
  onTocar: (id: string) => void;
};

/** Una parcela de la escena. Memorizada: con el paso del tiempo solo se redibujan las que cambian. */
const Parcela = memo(function Parcela({ plot, numero, etapa, suelo, estresada, nivel, altoCartel, ganados, top, derecha, onTocar }: ParcelaProps) {
  const { t } = useTranslation();
  const problema = plot.problem?.id ?? null;
  const lista = etapa === 'ready' || etapa === 'overripe';
  const progreso = progressOf(plot);
  const lugar = t('jardin.parcela', { n: numero });
  const titulo = plot.cropId ? t(`jardin.cultivos.${plot.cropId}`) : ganados ? t('jardin.cartel.ganados', { n: ganados }) : t('jardin.cartel.vacia');
  const estado = problema
    ? t(`jardin.problemas.${problema}.nombre`)
    : etapa === 'growing'
      ? t('jardin.cartel.creciendo', { n: Math.floor(progreso * 100) })
      : t(`jardin.cartel.${etapa === 'empty' ? 'plantar' : etapa === 'ready' ? 'cosechar' : 'cosecharPasada'}`);
  return (
    <Presionable
      onPress={() => onTocar(plot.id)}
      testID={`parcela-${plot.id}`}
      escala="tarjeta"
      accessibilityRole="button"
      accessibilityLabel={[lugar, titulo, estado, etapa === 'growing' ? t(`jardin.riego.${suelo}`) : '', plot.companion ? t('jardin.companera') : ''].filter(Boolean).join('. ')}
      style={[estilos.celda, derecha ? estilos.derecha : estilos.izquierda, { top }]}>
      <Cartel alto={altoCartel} baja={bajaDe(plot, nivel)} arriba={lugar} titulo={titulo} estado={estado} tono={problema ? 'alerta' : lista ? 'listo' : 'normal'} icono={problema ? 'alerta' : lista ? 'cosecha' : etapa === 'growing' ? 'Riego' : undefined} />
      <DibujoParcela cultivo={plot.cropId} progreso={progreso} lista={lista} pasada={etapa === 'overripe'} suelo={suelo} problema={problema} estresada={estresada} nivel={nivel} tamano={MEDIDAS.parcelaJardin} />
    </Presionable>
  );
});

type EscenaProps = { state: GardenState; ahora: number; onParcela: (id: string) => void; onSiguiente: () => void };

/** Cuántas parcelas todavía cerradas se ven después de la que sigue. */
const FUTURAS = 2;

/**
 * La huerta en perspectiva (D-69): las parcelas van en zigzag sobre el piso, así cada una queda al lado de la
 * anterior y la siguiente, que son sus vecinas para las compañeras. El alto crece con la letra: los carteles no se
 * pisan.
 */
export function EscenaJardin({ state, ahora, onParcela, onSiguiente }: EscenaProps) {
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();
  const letra = Math.max(1, (fontScale || 1) * useEscalaLetra());
  const [ancho, setAncho] = useState(Math.min(width, MEDIDAS.anchoMaximo + MEDIDAS.margen * 2));
  const nivel = levelAt(state.xp).name;
  const siguiente = nextParcel(state);

  // Con letra grande o en un teléfono angosto, el nombre y el estado pueden ocupar dos líneas.
  const dosLineas = ancho / letra < MEDIDAS.anchoCartelUnaLinea;
  const cartel = (dosLineas ? MEDIDAS.cartelJardinDoble : MEDIDAS.cartelJardin) * letra;
  // El cartel que sigue en la misma columna queda por debajo de «Compañeras».
  const paso = Math.max((cartel + MEDIDAS.parcelaJardin + ESPACIO.sm) / 2, cartel + ESPACIO.xxl * letra + ESPACIO.sm);
  const topDe = (i: number) => MEDIDAS.muroJardin - ESPACIO.xxl + i * paso;
  const xDe = (i: number) => ancho * (i % 2 ? 0.75 : 0.25);
  const yDe = (i: number) => topDe(i) + cartel + MEDIDAS.parcelaJardin * 0.55;

  const n = state.plots.length;
  const futuras = Math.max(0, Math.min(FUTURAS, MAX_PARCELS - n - 1));
  const ultima = siguiente.reason === 'max' ? n - 1 : n;
  const alto = Math.max(topDe(ultima) + cartel + MEDIDAS.parcelaJardin, futuras ? topDe(n + futuras) + MEDIDAS.parcelaFutura * letra : 0) + ESPACIO.lg;
  const lazos = state.plots.flatMap((_, i) => (linkedWithNext(state.plots, i) ? [{ i, x1: xDe(i), y1: yDe(i), x2: xDe(i + 1), y2: yDe(i + 1) }] : []));

  // «Compañeras» va al pie de la primera de las dos, corrido hacia su lado: ahí no tapa plantas ni carteles.
  // Con dos líneas ocupa solo su columna.
  const pieLazo = (i: number) => alto - topDe(i) - cartel - MEDIDAS.parcelaJardin - ESPACIO.sm;
  const ladoLazo = (i: number) => (dosLineas ? (i % 2 ? estilos.derecha : estilos.izquierda) : { left: 0, right: 0, transform: [{ translateX: ancho * (i % 2 ? 0.14 : -0.14) }] });

  return (
    <View style={[estilos.escena, { height: alto }]} onLayout={(e) => setAncho(e.nativeEvent.layout.width)} testID="escena-jardin">
      <FondoEscena nivel={nivel} alto={alto} />
      <Lazos ancho={ancho} alto={alto} lazos={lazos} />
      {state.plots.map((p, i) => {
        const { suelo, estresada } = aspectoDe(p, ahora);
        return (
          <Parcela
            key={p.id}
            plot={p}
            numero={i + 1}
            etapa={plotStage(p, ahora)}
            suelo={suelo}
            estresada={estresada}
            nivel={nivel}
            altoCartel={cartel}
            ganados={!p.cropId && state.lastHarvest?.plotId === p.id ? state.lastHarvest.brotes : null}
            top={topDe(i)}
            derecha={i % 2 === 1}
            onTocar={onParcela}
          />
        );
      })}
      {siguiente.reason === 'max' ? null : (
        <Presionable
          onPress={onSiguiente}
          testID="parcela-siguiente"
          escala="tarjeta"
          accessibilityRole="button"
          accessibilityLabel={`${t('jardin.parcela', { n: siguiente.parcelNumber })}. ${t(siguiente.ok ? 'jardin.cartel.abrir' : 'jardin.cartel.cerrada')}. ${t('jardin.costo', { n: siguiente.cost })}`}
          style={[estilos.celda, n % 2 ? estilos.derecha : estilos.izquierda, { top: topDe(n) }]}>
          <Cartel
            alto={cartel}
            baja={AIRE_CERCADO * MEDIDAS.parcelaJardin}
            titulo={t('jardin.parcela', { n: siguiente.parcelNumber })}
            arriba={t(siguiente.ok ? 'jardin.cartel.abrir' : 'jardin.cartel.cerrada')}
            estado={t(siguiente.milestoneMet ? 'jardin.costo' : 'jardin.cartel.costoHito', { n: siguiente.cost })}
            tono={siguiente.ok ? 'listo' : 'normal'}
            icono={siguiente.ok ? 'cultivo' : 'bloqueado'}
          />
          <DibujoCercado tamano={MEDIDAS.parcelaJardin} abierta={siguiente.ok} />
        </Presionable>
      )}
      {Array.from({ length: futuras }, (_, k) => n + 1 + k).map((i) => (
        <View key={i} style={[estilos.celda, i % 2 ? estilos.derecha : estilos.izquierda, { top: topDe(i) }]} pointerEvents="none" accessible accessibilityLabel={`${t('jardin.parcela', { n: i + 1 })}. ${t('jardin.cartel.cerrada')}`}>
          <DibujoFutura alto={MEDIDAS.parcelaFutura - ESPACIO.xl} />
          <View style={estilos.rotulo}>
            <Texto variante="etiqueta" style={{ color: d.scrimTexto }}>
              {t('jardin.parcela', { n: i + 1 })}
            </Texto>
          </View>
        </View>
      ))}
      {lazos.map(({ i }) => (
        <View key={i} style={[estilos.lazo, dosLineas ? estilos.lazoColumna : null, ladoLazo(i), { bottom: pieLazo(i) }]} pointerEvents="none" testID={`lazo-${i + 1}`}>
          <Texto variante="etiqueta" style={[estilos.lazoTexto, { color: d.cartelListoTexto }]}>
            {t('jardin.cartel.companeras')}
          </Texto>
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  // De borde a borde: compensa el margen de la pantalla.
  escena: { marginHorizontal: -MEDIDAS.margen, marginBottom: ESPACIO.lg, overflow: 'hidden' },
  celda: { position: 'absolute', width: '49%', alignItems: 'center' },
  izquierda: { left: '0.5%' },
  derecha: { right: '0.5%' },
  cartelCaja: { alignItems: 'center', justifyContent: 'flex-end', maxWidth: '100%' },
  cartel: { alignItems: 'center', borderRadius: RADIO.interno, paddingHorizontal: ESPACIO.sm, paddingVertical: ESPACIO.xxs, boxShadow: `0 2px 6px ${d.sombra}`, maxWidth: '100%' },
  estado: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.xs, maxWidth: '100%' },
  estadoTexto: { flexShrink: 1 },
  punta: { width: MEDIDAS.puntaCartel, height: MEDIDAS.puntaCartel, marginTop: -MEDIDAS.puntaCartel / 2, transform: [{ rotate: '45deg' }] },
  lazo: { position: 'absolute', alignItems: 'center' },
  lazoColumna: { width: '49%' },
  lazoTexto: { textAlign: 'center', backgroundColor: d.cartelListo, borderRadius: RADIO.interno, overflow: 'hidden', paddingHorizontal: ESPACIO.sm, paddingVertical: ESPACIO.xxs },
  rotulo: { backgroundColor: d.scrim, borderRadius: RADIO.interno, paddingHorizontal: ESPACIO.sm, paddingVertical: ESPACIO.xxs },
  centro: { textAlign: 'center' },
});
