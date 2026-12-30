import type { TFunction } from 'i18next';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { plotStage, type PlotStage } from '@/game/brotivoSimulation';
import { CROP_IDS, CROPS, seasonAt, seasonFit, type CropId } from '@/game/crops';
import { careBlock, CARES, COMPOST_COST, healthStateAt, minutesLeft, nextParcel, plantCostOf, progressOf, waterStateAt, type Care, type GardenState, type Plot } from '@/game/gardenReducer';
import type { NombreIcono } from '@/tema/iconos';
import { ESPACIO, MEDIDAS, RADIO, superficie, TRAZO, useTema } from '@/tema/useTema';

import { Boton, Fila, Mensaje } from './controles';
import { DibujoParcela } from './dibujosJardin';
import { Etiqueta } from './Etiqueta';
import { Barra } from './graficos';
import { Presionable } from './Presionable';
import { Tarjeta, TarjetaToque } from './Tarjeta';
import { Texto } from './Texto';

export const textoTiempo = (t: TFunction, minutos: number) =>
  minutos >= 60 ? t('jardin.tiempo.horas', { n: Math.ceil(minutos / 60) }) : t('jardin.tiempo.minutos', { n: Math.max(1, Math.ceil(minutos)) });

const ICONO_CUIDADO: Record<Care, NombreIcono> = { water: 'Riego', prune: 'Poda', compost: 'Fertilizante' };

type ParcelaProps = { plot: Plot; numero: number; etapa: PlotStage; seca: boolean; elegida: boolean; compacta: boolean; onElegir: (id: string) => void };

/** Una parcela de la grilla. Memorizada: con el paso del tiempo solo se redibujan las que cambian. */
export const Parcela = memo(function Parcela({ plot, numero, etapa, seca, elegida, compacta, onElegir }: ParcelaProps) {
  const { t } = useTranslation();
  const { c } = useTema();
  const nombre = plot.cropId ? t(`jardin.cultivos.${plot.cropId}`) : t('jardin.parcela', { n: numero });
  const estado = t(`jardin.estados.${etapa}`);
  const progreso = progressOf(plot);
  return (
    <Presionable
      onPress={() => onElegir(plot.id)}
      testID={`parcela-${plot.id}`}
      escala="tarjeta"
      accessibilityRole="button"
      accessibilityLabel={`${t('jardin.parcela', { n: numero })}. ${plot.cropId ? `${nombre}. ` : ''}${estado}${etapa === 'growing' ? `, ${Math.floor(progreso * 100)} %` : ''}`}
      accessibilityState={{ selected: elegida }}
      style={[estilos.parcela, superficie(c), { borderWidth: TRAZO.anillo, borderColor: elegida ? c.accent : c.border }]}>
      <DibujoParcela cultivo={plot.cropId} progreso={progreso} lista={etapa === 'ready' || etapa === 'overripe'} pasada={etapa === 'overripe'} seca={seca} tamano={MEDIDAS.dibujoParcela} />
      {/* Con letra grande los textos no entran en tres columnas: están en el detalle de abajo. */}
      {compacta ? null : (
        <>
          <Texto variante="etiqueta" style={estilos.centro} numberOfLines={2}>
            {nombre}
          </Texto>
          <Texto variante="etiqueta" color={etapa === 'ready' ? 'accent' : 'muted'} style={estilos.centro}>
            {estado}
          </Texto>
        </>
      )}
      <View style={estilos.barra}>{etapa === 'growing' ? <Barra valor={progreso} /> : null}</View>
    </Presionable>
  );
});

type DetalleProps = { state: GardenState; plot: Plot; numero: number; ahora: number; onPlantar: (id: CropId) => void; onCuidar: (care: Care) => void; onCosechar: () => void };

/** Lo que se puede hacer en la parcela elegida: plantar, cuidar o cosechar. */
export function DetalleParcela({ state, plot, numero, ahora, onPlantar, onCuidar, onCosechar }: DetalleProps) {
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

  const etapa = plotStage(plot, ahora);
  const creciendo = etapa === 'growing';
  const salud = healthStateAt(plot, ahora);
  const bloqueos = CARES.map((care) => [care, careBlock(state, plot, care, ahora)] as const);
  return (
    <Tarjeta testID="detalle-parcela">
      <Texto variante="subtitulo">{t(`jardin.cultivos.${plot.cropId}`)}</Texto>
      {creciendo ? (
        <>
          <Texto variante="secundario">{t('jardin.falta', { tiempo: textoTiempo(t, minutesLeft(plot, ahora) ?? 0) })}</Texto>
          <Fila style={estilos.etiquetas}>
            <Etiqueta icono="Riego">{t(`jardin.riego.${waterStateAt(plot, ahora)}`)}</Etiqueta>
            <Etiqueta>{t(`jardin.estacion.${seasonFit(CROPS[plot.cropId], estacion)}`)}</Etiqueta>
            {salud === 'normal' ? null : <Etiqueta icono={salud === 'stressed' ? 'Plaga' : 'puntos'}>{t(`jardin.salud.${salud}`)}</Etiqueta>}
            {plot.companion ? <Etiqueta icono="cultivo">{t('jardin.companera')}</Etiqueta> : null}
          </Fila>
          {bloqueos.map(([care, bloqueo]) => (
            <Boton
              key={care}
              texto={care === 'compost' ? t('jardin.acciones.compost', { n: COMPOST_COST }) : t(`jardin.acciones.${care}`)}
              icono={ICONO_CUIDADO[care]}
              variante="secundario"
              disabled={bloqueo !== null}
              onPress={() => onCuidar(care)}
              testID={`cuidar-${care}`}
            />
          ))}
          {bloqueos.map(([care, bloqueo]) =>
            bloqueo ? (
              <Texto key={care} variante="secundario">
                {t(`jardin.bloqueos.${bloqueo === 'done' ? care : bloqueo}`)}
              </Texto>
            ) : null,
          )}
        </>
      ) : (
        <>
          <Texto variante="cuerpo" style={estilos.etiquetas}>
            {t(etapa === 'overripe' ? 'jardin.pasada' : 'jardin.lista')}
          </Texto>
          <Boton texto={t('jardin.acciones.cosechar')} icono="cosecha" onPress={onCosechar} testID="cosechar" />
        </>
      )}
    </Tarjeta>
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
  if (x.reason === 'max') return <Texto variante="secundario">{t('jardin.desbloqueo.maximo')}</Texto>;
  return (
    <Tarjeta>
      <Texto variante="subtitulo">{t('jardin.desbloqueo.titulo', { n: x.parcelNumber })}</Texto>
      {x.milestoneMet ? null : <Texto variante="secundario">{t('jardin.desbloqueo.hito', { n: state.completedRotations })}</Texto>}
      {x.missingBrotes ? <Texto variante="secundario">{t('jardin.desbloqueo.brotes', { n: x.missingBrotes })}</Texto> : null}
      <Boton texto={t('jardin.desbloqueo.boton', { n: x.cost })} icono={x.ok ? 'cultivo' : 'bloqueado'} disabled={!x.ok} onPress={onAbrir} testID="abrir-parcela" style={estilos.abrir} />
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  // Tres columnas fijas: las vecinas de la pantalla son las mismas que usa la regla de las compañeras.
  parcela: { width: '31%', alignItems: 'center', borderRadius: RADIO.tarjeta, padding: ESPACIO.sm, gap: ESPACIO.xxs },
  barra: { alignSelf: 'stretch', minHeight: ESPACIO.sm, justifyContent: 'flex-end' },
  centro: { textAlign: 'center' },
  flex: { flex: 1 },
  titulo: { marginBottom: ESPACIO.sm },
  opcion: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.md },
  etiquetas: { marginVertical: ESPACIO.sm },
  abrir: { marginTop: ESPACIO.sm, marginBottom: 0 },
});
