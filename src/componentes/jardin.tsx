import type { TFunction } from 'i18next';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { MINUTE_MS } from '@/game/brotivoSimulation';
import { CROP_IDS, CROPS, seasonAt, seasonFit, type CropId } from '@/game/crops';
import { careBlock, CARES, compostCostOf, hasComposter, healthStateAt, isSealActive, milestoneProgress, minutesLeft, nextParcel, plantCostOf, progressOf, waterStateAt, type Care, type GardenState, type Plot } from '@/game/gardenReducer';
import { levelAt } from '@/game/levelProblems';
import { useBrotivoGarden } from '@/game/useBrotivoGarden';
import type { NombreIcono } from '@/tema/iconos';
import { ESPACIO, MEDIDAS, RADIO, superficie, TRAZO, useTema } from '@/tema/useTema';

import { Boton, Fila, Mensaje } from './controles';
import { DibujoParcela, FondoEscena } from './dibujosJardin';
import { Etiqueta } from './Etiqueta';
import { Barra } from './graficos';
import { Icono } from './Icono';
import { Tarjeta, TarjetaToque } from './Tarjeta';
import { Texto } from './Texto';

export const textoTiempo = (t: TFunction, minutos: number) =>
  minutos >= 60 ? t('jardin.tiempo.horas', { n: Math.ceil(minutos / 60) }) : t('jardin.tiempo.minutos', { n: Math.max(1, Math.ceil(minutos)) });

const ICONO_CUIDADO: Record<Care, NombreIcono> = { water: 'Riego', prune: 'Poda', compost: 'Fertilizante' };

/** Nivel, experiencia, Brotes, semillas y Sello de Huerta. */
export function ResumenJardin({ state, ahora }: { state: GardenState; ahora: number }) {
  const { t } = useTranslation();
  const { c } = useTema();
  const n = levelAt(state.xp);
  const semillas = Object.values(state.seeds).reduce((suma, x) => suma + x, 0);
  return (
    <View style={estilos.resumen}>
      <View style={[estilos.nivel, superficie(c)]} accessible testID="nivel-jardin">
        <Texto variante="subtitulo">{t('jardin.nivel.titulo', { n: n.level, nombre: t(`jardin.nivel.nombres.${n.name}`) })}</Texto>
        <Barra valor={n.progress} />
        <Texto variante="secundario">
          {t('jardin.nivel.xp', { xp: state.xp, total: n.nextXp })}
          {hasComposter(state) ? ` · ${t('jardin.nivel.compostera')}` : ''}
        </Texto>
      </View>
      <Fila>
        <Etiqueta icono="cultivo">{t('jardin.brotes', { n: state.brotes })}</Etiqueta>
        <Etiqueta icono="cosecha">{t('jardin.semillasTotal', { n: semillas })}</Etiqueta>
      </Fila>
      {isSealActive(state, ahora) ? (
        <View style={[estilos.sello, { backgroundColor: c.goldSoft, borderColor: c.gold }]} accessible testID="sello-activo">
          <Icono nombre="soleado" color={c.gold} relleno />
          <View style={estilos.flex}>
            <Texto variante="cuerpoFuerte">{t('jardin.sello.titulo')}</Texto>
            <Texto variante="secundario">{t('jardin.sello.activo', { tiempo: textoTiempo(t, (state.sealUntil - ahora) / MINUTE_MS) })}</Texto>
          </View>
        </View>
      ) : (
        <Texto variante="secundario">{t('jardin.sello.inactivo')}</Texto>
      )}
    </View>
  );
}

/** Entrada al jardín desde Hoy: cómo está la huerta de un vistazo. Tiene su propio reloj, así Hoy no se redibuja. */
export function TarjetaJardin({ onAbrir }: { onAbrir: () => void }) {
  const { t } = useTranslation();
  const { state, ready } = useBrotivoGarden();
  const [ancho, setAncho] = useState(0);
  const n = levelAt(state.xp);
  const ahora = state.lastTickAt;
  const listas = state.plots.filter((p) => p.readyAt !== null).length;
  const problemas = state.plots.filter((p) => p.problem).length;
  return (
    <Tarjeta>
      <View style={estilos.mini} onLayout={(e) => setAncho(e.nativeEvent.layout.width)}>
        {ancho && ready ? (
          <>
            <FondoEscena nivel={n.name} ancho={ancho} alto={MEDIDAS.escenaJardin} muro={MEDIDAS.muroMini} compostera={false} />
            <View style={estilos.miniParcelas}>
              {state.plots.slice(0, 3).map((p) => (
              <DibujoParcela key={p.id} cultivo={p.cropId} progreso={progressOf(p)} lista={p.readyAt !== null} suelo={p.cropId && p.readyAt === null ? waterStateAt(p, ahora) : 'normal'} problema={p.problem?.id ?? null} nivel={n.name === 'balcon' || n.name === 'patio' ? n.name : 'cantero'} tamano={MEDIDAS.parcelaMini} />
              ))}
            </View>
          </>
        ) : null}
      </View>
      {ready ? (
        <Fila style={estilos.etiquetas}>
          <Etiqueta icono="nivel">{t('jardin.nivel.titulo', { n: n.level, nombre: t(`jardin.nivel.nombres.${n.name}`) })}</Etiqueta>
          {listas ? <Etiqueta icono="cosecha">{t('jardin.hoy.listas', { n: listas })}</Etiqueta> : null}
          {problemas ? <Etiqueta icono="alerta">{t('jardin.hoy.problemas', { n: problemas })}</Etiqueta> : null}
        </Fila>
      ) : null}
      <Texto variante="secundario">{t('jardin.entrada')}</Texto>
      <Boton texto={t('jardin.abrir')} variante="secundario" icono="cosecha" onPress={onAbrir} testID="abrir-jardin" style={estilos.abrir} />
    </Tarjeta>
  );
}

type DetalleProps = { state: GardenState; plot: Plot; numero: number; ahora: number; onPlantar: (id: CropId) => void; onCuidar: (care: Care) => void };

/** Lo que se puede hacer en una parcela sin problemas: plantar o cuidar. Va adentro del panel. */
export function DetalleParcela({ state, plot, numero, ahora, onPlantar, onCuidar }: DetalleProps) {
  const { t } = useTranslation();
  const estacion = seasonAt(ahora);
  if (!plot.cropId) {
    return (
      <View>
        <Texto variante="subtitulo" style={estilos.titulo}>
          {t('jardin.elegir', { n: numero })}
        </Texto>
        {CROP_IDS.map((id) => {
          const costo = plantCostOf(state, id);
          const semillas = state.seeds[id] ?? 0;
          return (
            <TarjetaToque key={id} onPress={() => onPlantar(id)} disabled={state.brotes < costo} testID={`plantar-${id}`} style={estilos.opcion}>
              <DibujoParcela cultivo={id} tamano={MEDIDAS.dibujoCultivo} />
              <View style={estilos.flex}>
                <Texto variante="cuerpoFuerte">{t(`jardin.cultivos.${id}`)}</Texto>
                <Texto variante="secundario">{t(`jardin.estacion.${seasonFit(CROPS[id], estacion)}`)}</Texto>
                {semillas ? <Texto variante="secundario">{t('jardin.semillas', { n: semillas })}</Texto> : null}
              </View>
              <Texto variante="cuerpoFuerte" color="accent">
                {costo ? t('jardin.costo', { n: costo }) : t('jardin.gratis')}
              </Texto>
            </TarjetaToque>
          );
        })}
      </View>
    );
  }

  const salud = healthStateAt(plot, ahora);
  const bloqueos = CARES.map((care) => [care, careBlock(state, plot, care, ahora)] as const);
  return (
    <View testID="detalle-parcela">
      <Texto variante="subtitulo">{`${t('jardin.parcela', { n: numero })}: ${t(`jardin.cultivos.${plot.cropId}`)}`}</Texto>
      <Texto variante="secundario">{t('jardin.falta', { tiempo: textoTiempo(t, minutesLeft(plot, ahora) ?? 0) })}</Texto>
      <Fila style={estilos.etiquetas}>
        <Etiqueta icono="Riego">{t(`jardin.riego.${waterStateAt(plot, ahora)}`)}</Etiqueta>
        <Etiqueta>{t(`jardin.estacion.${seasonFit(CROPS[plot.cropId], estacion)}`)}</Etiqueta>
        {salud === 'normal' ? null : <Etiqueta icono={salud === 'stressed' ? 'alerta' : 'puntos'}>{t(`jardin.salud.${salud}`)}</Etiqueta>}
        {plot.companion ? <Etiqueta icono="cultivo">{t('jardin.companera')}</Etiqueta> : null}
      </Fila>
      {bloqueos.map(([care, bloqueo]) => (
        <Boton
          key={care}
          texto={care === 'compost' ? t('jardin.acciones.compost', { n: compostCostOf(state) }) : t(`jardin.acciones.${care}`)}
          icono={ICONO_CUIDADO[care]}
          variante="secundario"
          disabled={bloqueo !== null}
          onPress={() => onCuidar(care)}
          testID={`cuidar-${care}`}
        />
      ))}
      {bloqueos.map(([care, bloqueo]) =>
        bloqueo === 'wet' || bloqueo === 'done' || bloqueo === 'brotes' ? (
          <Texto key={care} variante="secundario">
            {t(`jardin.bloqueos.${bloqueo === 'done' && care !== 'water' ? care : bloqueo === 'brotes' ? 'brotes' : 'wet'}`)}
          </Texto>
        ) : null,
      )}
    </View>
  );
}

/** Resultado de la última cosecha. */
export function UltimaCosecha({ cosecha }: { cosecha: NonNullable<GardenState['lastHarvest']> }) {
  const { t } = useTranslation();
  const partes = [t('jardin.cosecha.resultado', { cultivo: t(`jardin.cultivos.${cosecha.cropId}`), brotes: cosecha.brotes, xp: cosecha.xp })];
  if (cosecha.combo > 1) partes.push(t('jardin.cosecha.combo', { n: cosecha.combo }));
  if (cosecha.seed) partes.push(t('jardin.cosecha.semilla'));
  return (
    <View accessibilityLiveRegion="polite" testID="ultima-cosecha">
      <Mensaje tipo="ok">{partes.join(' ')}</Mensaje>
    </View>
  );
}

/** La parcela que sigue, con lo que falta para abrirla. */
export function SiguienteParcela({ state, onAbrir }: { state: GardenState; onAbrir: () => void }) {
  const { t } = useTranslation();
  const x = nextParcel(state);
  const hecho = milestoneProgress(state);
  if (x.reason === 'max') return <Texto variante="secundario">{t('jardin.desbloqueo.maximo')}</Texto>;
  const meta = x.milestone;
  return (
    <View testID="siguiente-parcela">
      <Texto variante="subtitulo">{t('jardin.desbloqueo.titulo', { n: x.parcelNumber })}</Texto>
      {meta && !x.milestoneMet ? (
        <>
          <Texto variante="secundario">{t('jardin.desbloqueo.hito')}</Texto>
          <Texto variante="secundario">{`• ${t('jardin.desbloqueo.rotaciones', { n: hecho.rotations, total: meta.rotations })}`}</Texto>
          <Texto variante="secundario">{`• ${t('jardin.desbloqueo.registros', { n: hecho.realLogs, total: meta.realLogs })}`}</Texto>
          <Texto variante="secundario">
            {`• ${t(meta.resolutions ? 'jardin.desbloqueo.encargoProblemas' : 'jardin.desbloqueo.encargo', { n: Math.min(hecho.families, meta.families), total: meta.families, r: Math.min(hecho.resolutions, meta.resolutions), totalR: meta.resolutions })}`}
          </Texto>
        </>
      ) : null}
      {x.missingBrotes ? <Texto variante="secundario">{t('jardin.desbloqueo.brotes', { n: x.missingBrotes })}</Texto> : null}
      <Boton texto={t('jardin.desbloqueo.boton', { n: x.cost })} icono={x.ok ? 'cultivo' : 'bloqueado'} disabled={!x.ok} onPress={onAbrir} testID="abrir-parcela" style={estilos.abrir} />
    </View>
  );
}

const estilos = StyleSheet.create({
  resumen: { gap: ESPACIO.sm, marginBottom: ESPACIO.md },
  nivel: { borderRadius: RADIO.tarjeta, padding: ESPACIO.md, gap: ESPACIO.xs },
  sello: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.sm, borderRadius: RADIO.tarjeta, borderWidth: TRAZO.fino, padding: ESPACIO.sm },
  mini: { height: MEDIDAS.escenaJardin, borderRadius: RADIO.interno, overflow: 'hidden' },
  miniParcelas: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around' },
  flex: { flex: 1 },
  titulo: { marginBottom: ESPACIO.sm },
  opcion: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.md },
  etiquetas: { marginVertical: ESPACIO.sm },
  abrir: { marginTop: ESPACIO.sm, marginBottom: 0 },
});
