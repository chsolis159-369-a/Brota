import type { TFunction } from 'i18next';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { MILESTONE_LOG_ENTRIES, MILESTONE_PROBLEMS, MILESTONE_ROTATIONS, plotStage, type PlotStage } from '@/game/brotivoSimulation';
import { CROP_IDS, CROPS, seasonAt, seasonFit, type CropId } from '@/game/crops';
import { careBlock, CARES, COMPOST_COST, healthStateAt, milestoneProgress, minutesLeft, nextParcel, plantCostOf, progressOf, waterStateAt, type Care, type GardenState, type Plot } from '@/game/gardenReducer';
import { levelAt, type LevelName } from '@/game/levelProblems';
import { TAMANO_ICONO, type NombreIcono } from '@/tema/iconos';
import { ESPACIO, MEDIDAS, RADIO, superficie, TRAZO, useTema } from '@/tema/useTema';

import { Boton, Fila, Mensaje } from './controles';
import { DibujoParcela, EscenaNivel, type Suelo } from './dibujosJardin';
import { Etiqueta } from './Etiqueta';
import { Barra } from './graficos';
import { Icono } from './Icono';
import { Presionable } from './Presionable';
import { Tarjeta, TarjetaToque } from './Tarjeta';
import { Texto } from './Texto';

export const textoTiempo = (t: TFunction, minutos: number) =>
  minutos >= 60 ? t('jardin.tiempo.horas', { n: Math.ceil(minutos / 60) }) : t('jardin.tiempo.minutos', { n: Math.max(1, Math.ceil(minutos)) });

const ICONO_CUIDADO: Record<Care, NombreIcono> = { water: 'Riego', prune: 'Poda', compost: 'Fertilizante' };

/** Nivel, escena del lugar y lo que falta para el siguiente. */
export function NivelJardin({ xp }: { xp: number }) {
  const { t } = useTranslation();
  const { c } = useTema();
  const n = levelAt(xp);
  const nombre = t(`jardin.nivel.nombres.${n.name}`);
  return (
    <View style={[estilos.nivel, superficie(c)]} testID="nivel-jardin">
      <View style={estilos.escena}>
        <EscenaNivel nivel={n.name} alto={MEDIDAS.escenaJardin} />
      </View>
      <View style={estilos.nivelTextos} accessible>
        <Texto variante="subtitulo">{t('jardin.nivel.titulo', { n: n.level, nombre })}</Texto>
        <Barra valor={n.progress} />
        <Texto variante="secundario">{t('jardin.nivel.falta', { xp: n.nextXp - xp, n: n.level + 1 })}</Texto>
      </View>
    </View>
  );
}

type ParcelaProps = {
  plot: Plot;
  numero: number;
  etapa: PlotStage;
  suelo: Suelo;
  estresada: boolean;
  nivel: LevelName;
  lazoDerecha: boolean;
  lazoAbajo: boolean;
  elegida: boolean;
  compacta: boolean;
  onElegir: (id: string) => void;
};

/** Una parcela de la grilla. Memorizada: con el paso del tiempo solo se redibujan las que cambian. */
export const Parcela = memo(function Parcela({ plot, numero, etapa, suelo, estresada, nivel, lazoDerecha, lazoAbajo, elegida, compacta, onElegir }: ParcelaProps) {
  const { t } = useTranslation();
  const { c } = useTema();
  const nombre = plot.cropId ? t(`jardin.cultivos.${plot.cropId}`) : t('jardin.parcela', { n: numero });
  const problema = plot.problem?.id ?? null;
  const estado = problema ? t(`jardin.problemas.${problema}.nombre`) : t(`jardin.estados.${etapa}`);
  const progreso = progressOf(plot);
  return (
    <Presionable
      onPress={() => onElegir(plot.id)}
      testID={`parcela-${plot.id}`}
      escala="tarjeta"
      accessibilityRole="button"
      accessibilityLabel={`${t('jardin.parcela', { n: numero })}. ${plot.cropId ? `${nombre}. ` : ''}${estado}${etapa === 'growing' ? `, ${Math.floor(progreso * 100)} %` : ''}${plot.companion ? `. ${t('jardin.companera')}` : ''}`}
      accessibilityHint={problema ? t('jardin.ficha.abrir') : undefined}
      accessibilityState={{ selected: elegida }}
      style={[estilos.parcela, superficie(c), { borderWidth: TRAZO.anillo, borderColor: elegida ? c.accent : problema ? c.alert : c.border }]}>
      {lazoDerecha ? <View style={[estilos.lazoDerecha, { backgroundColor: c.accent }]} testID={`lazo-${plot.id}-derecha`} /> : null}
      {lazoAbajo ? <View style={[estilos.lazoAbajo, { backgroundColor: c.accent }]} testID={`lazo-${plot.id}-abajo`} /> : null}
      <DibujoParcela cultivo={plot.cropId} progreso={progreso} lista={etapa === 'ready' || etapa === 'overripe'} pasada={etapa === 'overripe'} suelo={suelo} problema={problema} estresada={estresada} nivel={nivel} tamano={MEDIDAS.dibujoParcela} />
      {problema ? (
        <View style={[estilos.marca, { backgroundColor: c.alertSoft }]} testID={`problema-${plot.id}`}>
          <Icono nombre="alerta" color={c.sobreAlertSoft} tamano={TAMANO_ICONO.chico} relleno />
        </View>
      ) : null}
      {/* Con letra grande los textos no entran en tres columnas: están en el detalle de abajo. */}
      {compacta ? null : (
        <>
          <Texto variante="etiqueta" style={estilos.centro} numberOfLines={2}>
            {nombre}
          </Texto>
          <Texto variante="etiqueta" color={problema ? 'alert' : etapa === 'ready' ? 'accent' : 'muted'} style={estilos.centro}>
            {estado}
          </Texto>
        </>
      )}
      <View style={estilos.barra}>{etapa === 'growing' ? <Barra valor={progreso} /> : null}</View>
    </Presionable>
  );
});

type DetalleProps = { state: GardenState; plot: Plot; numero: number; ahora: number; onPlantar: (id: CropId) => void; onCuidar: (care: Care) => void; onCosechar: () => void; onVerProblema: () => void };

/** Lo que se puede hacer en la parcela elegida: plantar, cuidar o cosechar. */
export function DetalleParcela({ state, plot, numero, ahora, onPlantar, onCuidar, onCosechar, onVerProblema }: DetalleProps) {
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
  const problema = plot.problem;
  // Con un problema, los cuidados se aplican desde su ficha.
  const bloqueos = (problema ? [] : CARES).map((care) => [care, careBlock(state, plot, care, ahora)] as const);
  return (
    <Tarjeta testID="detalle-parcela">
      <Texto variante="subtitulo">{t(`jardin.cultivos.${plot.cropId}`)}</Texto>
      {creciendo ? (
        <>
          <Texto variante="secundario">{t('jardin.falta', { tiempo: textoTiempo(t, minutesLeft(plot, ahora) ?? 0) })}</Texto>
          <Fila style={estilos.etiquetas}>
            <Etiqueta icono="Riego">{t(`jardin.riego.${waterStateAt(plot, ahora)}`)}</Etiqueta>
            <Etiqueta>{t(`jardin.estacion.${seasonFit(CROPS[plot.cropId], estacion)}`)}</Etiqueta>
            {salud === 'normal' ? null : <Etiqueta icono={salud === 'stressed' ? 'alerta' : 'puntos'}>{t(`jardin.salud.${salud}`)}</Etiqueta>}
            {plot.companion ? <Etiqueta icono="cultivo">{t('jardin.companera')}</Etiqueta> : null}
          </Fila>
          {problema ? (
            <>
              <Texto variante="cuerpo" style={estilos.etiquetas}>
                {t(`jardin.problemas.${problema.id}.que`)}
              </Texto>
              <Boton texto={t('jardin.ficha.abrir')} icono="alerta" onPress={onVerProblema} testID="ver-problema" />
            </>
          ) : null}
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
            bloqueo && bloqueo !== 'not_growing' && bloqueo !== 'not_needed' && bloqueo !== 'tried' ? (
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
  const hecho = milestoneProgress(state);
  if (x.reason === 'max') return <Texto variante="secundario">{t('jardin.desbloqueo.maximo')}</Texto>;
  return (
    <Tarjeta>
      <Texto variante="subtitulo">{t('jardin.desbloqueo.titulo', { n: x.parcelNumber })}</Texto>
      {x.milestoneMet ? null : (
        <>
          <Texto variante="secundario">{t('jardin.desbloqueo.hito')}</Texto>
          <Texto variante="secundario">{`• ${t('jardin.desbloqueo.rotaciones', { n: hecho.rotations, total: MILESTONE_ROTATIONS })}`}</Texto>
          <Texto variante="secundario">{`• ${t('jardin.desbloqueo.encargo', { n: hecho.problemsSolved, total: MILESTONE_PROBLEMS })}`}</Texto>
          <Texto variante="secundario">{`• ${t('jardin.desbloqueo.registros', { n: hecho.logEntries, total: MILESTONE_LOG_ENTRIES })}`}</Texto>
        </>
      )}
      {x.missingBrotes ? <Texto variante="secundario">{t('jardin.desbloqueo.brotes', { n: x.missingBrotes })}</Texto> : null}
      <Boton texto={t('jardin.desbloqueo.boton', { n: x.cost })} icono={x.ok ? 'cultivo' : 'bloqueado'} disabled={!x.ok} onPress={onAbrir} testID="abrir-parcela" style={estilos.abrir} />
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  // Tres columnas fijas: las vecinas de la pantalla son las mismas que usa la regla de las compañeras.
  parcela: { width: '31%', alignItems: 'center', borderRadius: RADIO.tarjeta, padding: ESPACIO.sm, gap: ESPACIO.xxs },
  nivel: { borderRadius: RADIO.tarjeta, marginBottom: ESPACIO.lg },
  escena: { overflow: 'hidden', borderTopLeftRadius: RADIO.tarjeta, borderTopRightRadius: RADIO.tarjeta },
  nivelTextos: { padding: ESPACIO.md, gap: ESPACIO.xs },
  marca: { position: 'absolute', top: ESPACIO.xs, right: ESPACIO.xs, width: MEDIDAS.marcaProblema, height: MEDIDAS.marcaProblema, borderRadius: RADIO.pildora, alignItems: 'center', justifyContent: 'center' },
  // El lazo cruza el espacio entre dos parcelas (ESPACIO.sm más los bordes).
  lazoDerecha: { position: 'absolute', right: -(ESPACIO.sm + TRAZO.anillo * 2), top: '35%', width: ESPACIO.sm + TRAZO.anillo * 2, height: MEDIDAS.lazoCompanera },
  lazoAbajo: { position: 'absolute', bottom: -(ESPACIO.sm + TRAZO.anillo * 2), left: '35%', height: ESPACIO.sm + TRAZO.anillo * 2, width: MEDIDAS.lazoCompanera },
  barra: { alignSelf: 'stretch', minHeight: ESPACIO.sm, justifyContent: 'flex-end' },
  centro: { textAlign: 'center' },
  flex: { flex: 1 },
  titulo: { marginBottom: ESPACIO.sm },
  opcion: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.md },
  etiquetas: { marginVertical: ESPACIO.sm },
  abrir: { marginTop: ESPACIO.sm, marginBottom: 0 },
});
