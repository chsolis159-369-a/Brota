import { useTranslation } from 'react-i18next';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HOUR_MS, MINUTE_MS } from '@/game/brotivoSimulation';
import { CARE_ACTIONS, careBlock, COMPOST_COST, fromRecommended, toRecommended, type CareAction, type GardenState, type Plot } from '@/game/gardenReducer';
import { PHOTO_PROBLEM_IDS, PROBLEMS, resolveAction, type ProblemId } from '@/game/levelProblems';
import { DIBUJO_JARDIN } from '@/tema/jardin';
import { useMovimientoReducido } from '@/tema/movimiento';
import { ESPACIO, MEDIDAS, RADIO, useTema } from '@/tema/useTema';

import { Boton, Chip, Desplegable, Fila, ItemIcono, Mensaje } from './controles';
import { textoTiempo } from './jardin';
import { Tarjeta } from './Tarjeta';
import { Texto } from './Texto';

type FichaProps = { state: GardenState; plot: Plot; numero: number; ahora: number; visible: boolean; onAplicar: (care: CareAction) => void; onCerrar: () => void };

/** Ficha de un problema: qué pasa, por qué, cómo se resuelve y el botón para aplicarlo en la parcela. */
export function FichaProblema({ state, plot, numero, ahora, visible, onAplicar, onCerrar }: FichaProps) {
  const { t } = useTranslation();
  const { c } = useTema();
  const reducido = useMovimientoReducido();
  const problema = plot.problem;
  const ultimo = state.lastResolution?.plotId === plot.id ? state.lastResolution : null;
  const resuelto = !problema && ultimo?.outcome === 'solved' ? ultimo : null;
  const nombreAccion = (care: CareAction) => (care === 'compost' ? t('jardin.acciones.compost', { n: COMPOST_COST }) : t(`jardin.remedios.${care}`));

  const contenido = () => {
    if (resuelto) {
      return (
        <View accessibilityLiveRegion="polite" testID="ficha-resuelto">
          <Mensaje tipo="ok">
            {t('jardin.ficha.resuelto', { problema: t(`jardin.problemas.${resuelto.problemId}.nombre`), tiempo: textoTiempo(t, resuelto.growthMinutes), xp: resuelto.xp })}
          </Mensaje>
        </View>
      );
    }
    if (!problema) return null;
    const mejor = fromRecommended(PROBLEMS[problema.id].recommendedActions[0]);
    const bloqueo = careBlock(state, plot, mejor, ahora);
    const ultimaPrueba = problema.tried[problema.tried.length - 1];
    const aMedias = ultimaPrueba && resolveAction(problema.id, toRecommended(ultimaPrueba)) === 'partial';
    const freno = plot.stressedUntil - ahora;
    return (
      <>
        <ItemIcono icono="alerta" tono="alert" titulo={t('jardin.ficha.que')} texto={t(PROBLEMS[problema.id].symptomLabel)} />
        <ItemIcono icono="info" tono="info" titulo={t('jardin.ficha.porque')} texto={t(PROBLEMS[problema.id].whyExplanation)} />
        <ItemIcono icono="consejo" titulo={t('jardin.ficha.como')} texto={t(`jardin.problemas.${problema.id}.como`)} />
        {ultimaPrueba ? (
          <View accessibilityLiveRegion="polite" testID="ficha-pista">
            <Mensaje tipo="alerta">
              {aMedias ? t(`jardin.problemas.${problema.id}.parcial`) : t(`jardin.problemas.${problema.id}.pista`, { accion: t(`jardin.remedios.${ultimaPrueba}`) })}
            </Mensaje>
          </View>
        ) : null}
        <Texto variante="secundario" style={estilos.freno}>
          {freno > 0 ? t('jardin.ficha.freno', { tiempo: textoTiempo(t, Math.min(freno, PROBLEMS[problema.id].maxPenaltyHours * HOUR_MS) / MINUTE_MS) }) : t('jardin.ficha.sinFreno')}
        </Texto>
        <Texto variante="cuerpoFuerte">{t('jardin.ficha.aplicar')}</Texto>
        <Boton texto={nombreAccion(mejor)} onPress={() => onAplicar(mejor)} disabled={bloqueo !== null} testID="aplicar-solucion" style={estilos.aplicar} />
        {bloqueo === 'brotes' ? <Texto variante="secundario">{t('jardin.bloqueos.brotes')}</Texto> : null}
        <Desplegable cabecera={<Texto variante="cuerpo">{t('jardin.ficha.otras')}</Texto>} testID="ficha-otras">
          {CARE_ACTIONS.filter((x) => x !== mejor).map((care) => (
            <Boton key={care} texto={nombreAccion(care)} variante="secundario" onPress={() => onAplicar(care)} disabled={careBlock(state, plot, care, ahora) !== null} testID={`probar-${care}`} />
          ))}
        </Desplegable>
      </>
    );
  };

  return (
    <Modal visible={visible && (!!problema || !!resuelto)} transparent animationType={reducido ? 'none' : 'slide'} onRequestClose={onCerrar} statusBarTranslucent navigationBarTranslucent>
      <View style={[estilos.fondo, { backgroundColor: DIBUJO_JARDIN.velo }]}>
        <SafeAreaView edges={['bottom', 'left', 'right']} accessibilityViewIsModal style={[estilos.hoja, { backgroundColor: c.surface }]}>
          <ScrollView contentContainerStyle={estilos.contenido} testID="ficha-problema">
            <Texto variante="seccion" style={estilos.titulo}>
              {t('jardin.ficha.titulo', { n: numero, problema: t(`jardin.problemas.${(problema?.id ?? resuelto?.problemId) || 'dry_pot'}.nombre`) })}
            </Texto>
            {contenido()}
            <Boton texto={resuelto ? t('jardin.ficha.listo') : t('jardin.ficha.cerrar')} variante="secundario" onPress={onCerrar} testID="cerrar-ficha" style={estilos.cerrar} />
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

type FotoProps = { plots: readonly Plot[]; parcela: string | null; problema: ProblemId | null; onParcela: (id: string) => void; onProblema: (id: ProblemId) => void; onLlevar: () => void };

/** Después de una foto con el guía: la persona elige qué vio y en qué parcela practicarlo. El guía no decide. */
export function LlevarFoto({ plots, parcela, problema, onParcela, onProblema, onLlevar }: FotoProps) {
  const { t } = useTranslation();
  const libres = plots.map((p, i) => ({ p, n: i + 1 })).filter(({ p }) => p.cropId && p.readyAt === null && !p.problem);
  return (
    <Tarjeta testID="llevar-foto">
      <Texto variante="subtitulo">{t('jardin.foto.titulo')}</Texto>
      {libres.length === 0 ? (
        <Texto variante="secundario">{t('jardin.foto.sinParcela')}</Texto>
      ) : (
        <>
          <Texto variante="secundario" style={estilos.freno}>
            {t('jardin.foto.ayuda')}
          </Texto>
          <Fila>
            {PHOTO_PROBLEM_IDS.map((id) => (
              <Chip key={id} texto={t(`jardin.problemas.${id}.nombre`)} activo={problema === id} onPress={() => onProblema(id)} testID={`foto-problema-${id}`} />
            ))}
          </Fila>
          <Fila>
            {libres.map(({ p, n }) => (
              <Chip key={p.id} texto={`${n}. ${t(`jardin.cultivos.${p.cropId!}`)}`} activo={parcela === p.id} onPress={() => onParcela(p.id)} testID={`foto-parcela-${p.id}`} />
            ))}
          </Fila>
          <Boton texto={t('jardin.ficha.aplicar')} disabled={!problema || !libres.some(({ p }) => p.id === parcela)} onPress={onLlevar} testID="foto-aplicar" style={estilos.aplicar} />
        </>
      )}
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, justifyContent: 'flex-end' },
  hoja: { maxHeight: '88%', width: '100%', maxWidth: MEDIDAS.anchoMaximo, alignSelf: 'center', borderTopLeftRadius: RADIO.grande, borderTopRightRadius: RADIO.grande },
  contenido: { padding: MEDIDAS.margen, gap: ESPACIO.sm },
  titulo: { marginBottom: ESPACIO.xs },
  freno: { marginVertical: ESPACIO.xs },
  aplicar: { marginBottom: ESPACIO.xs },
  cerrar: { marginBottom: 0 },
});
