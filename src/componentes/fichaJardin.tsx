import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HOUR_MS, MINUTE_MS } from '@/game/brotivoSimulation';
import { CROPS } from '@/game/crops';
import { CARE_ACTIONS, careBlock, compostCostOf, fromRecommended, resolveCare, type CareAction, type GardenState, type Plot } from '@/game/gardenReducer';
import { levelAt, PHOTO_PROBLEM_IDS, problemFits, PROBLEMS, type ProblemId } from '@/game/levelProblems';
import { hoyStr } from '@/reglas/fechas';
import type { NombreIcono } from '@/tema/iconos';
import { DIBUJO_JARDIN } from '@/tema/jardin';
import { useMovimientoReducido } from '@/tema/movimiento';
import { ESPACIO, MEDIDAS, RADIO, useTema } from '@/tema/useTema';

import { aspectoDe } from './arteJardin';
import { Boton, Chip, Desplegable, Fila, Mensaje } from './controles';
import { RetratoParcela } from './dibujosJardin';
import { textoTiempo } from './jardin';
import { Tarjeta } from './Tarjeta';
import { Texto } from './Texto';

const ICONO_ACCION: Record<CareAction, NombreIcono> = { water: 'Riego', prune: 'Poda', compost: 'Fertilizante', prune_compost: 'Poda', drainage: 'hidro', shade: 'parcial', rotate: 'cultivo' };

/** Panel que sube desde abajo: plantar, cuidar, diagnóstico o abrir una parcela. */
export function PanelJardin({ visible, onCerrar, textoCerrar, children }: { visible: boolean; onCerrar: () => void; textoCerrar: string; children: ReactNode }) {
  const { c } = useTema();
  const reducido = useMovimientoReducido();
  return (
    <Modal visible={visible} transparent animationType={reducido ? 'none' : 'slide'} onRequestClose={onCerrar} statusBarTranslucent navigationBarTranslucent>
      <View style={[estilos.fondo, { backgroundColor: DIBUJO_JARDIN.velo }]}>
        {/* Para el lector de pantalla está el botón de cerrar. */}
        <Pressable style={StyleSheet.absoluteFill} onPress={onCerrar} accessible={false} importantForAccessibility="no" testID="fondo-panel" />
        <SafeAreaView edges={['bottom', 'left', 'right']} accessibilityViewIsModal style={[estilos.hoja, { backgroundColor: c.surface }]}>
          <ScrollView contentContainerStyle={estilos.contenido} testID="panel-jardin">
            {children}
            <Boton texto={textoCerrar} variante="secundario" onPress={onCerrar} testID="cerrar-panel" style={estilos.cerrar} />
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

type FichaProps = { state: GardenState; plot: Plot; numero: number; ahora: number; onAplicar: (care: CareAction) => void; onBitacora: () => void };

/** El problema recién resuelto en esta parcela, para contarlo en el panel. */
export const resueltoEn = (state: GardenState, plot: Plot) => (!plot.problem && state.lastResolution?.plotId === plot.id && state.lastResolution.outcome === 'solved' ? state.lastResolution : null);

/** Diagnóstico de una parcela: síntoma, por qué y cómo resolver, con los botones para aplicarlo. */
export function FichaProblema({ state, plot, numero, ahora, onAplicar, onBitacora }: FichaProps) {
  const { t } = useTranslation();
  const problema = plot.problem;
  const resuelto = resueltoEn(state, plot);
  const nombreAccion = (care: CareAction) => (care === 'compost' || care === 'prune_compost' ? t(`jardin.acciones.${care}`, { n: compostCostOf(state) }) : t(`jardin.remedios.${care}`));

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
    // La segunda a mano: podar y abonar, o regar.
    const segunda: CareAction = mejor === 'water' || mejor === 'prune' ? 'prune_compost' : 'water';
    const bloqueo = careBlock(state, plot, mejor, ahora);
    const ultimaPrueba = problema.tried[problema.tried.length - 1];
    const aMedias = ultimaPrueba && resolveCare(problema.id, ultimaPrueba) === 'partial';
    const freno = plot.stressedUntil - ahora;
    return (
      <>
        {(
          [
            ['que', PROBLEMS[problema.id].symptomLabel],
            ['porque', PROBLEMS[problema.id].whyExplanation],
            ['como', `jardin.problemas.${problema.id}.como`],
          ] as const
        ).map(([parte, texto]) => (
          <Texto key={parte} variante="cuerpo">
            <Texto variante="cuerpoFuerte">{`${t(`jardin.ficha.${parte}`)}: `}</Texto>
            {t(texto)}
          </Texto>
        ))}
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
        <Boton texto={nombreAccion(mejor)} icono={ICONO_ACCION[mejor]} onPress={() => onAplicar(mejor)} disabled={bloqueo !== null} testID="aplicar-solucion" style={estilos.aplicar} />
        <Boton texto={nombreAccion(segunda)} icono={ICONO_ACCION[segunda]} variante="secundario" onPress={() => onAplicar(segunda)} disabled={careBlock(state, plot, segunda, ahora) !== null} testID={`probar-${segunda}`} style={estilos.aplicar} />
        {[mejor, segunda].some((x) => careBlock(state, plot, x, ahora) === 'brotes') ? <Texto variante="secundario">{t('jardin.bloqueos.brotes')}</Texto> : null}
        <Desplegable cabecera={<Texto variante="cuerpo">{t('jardin.ficha.otras')}</Texto>} testID="ficha-otras">
          {CARE_ACTIONS.filter((x) => x !== mejor && x !== segunda).map((care) => (
            <Boton key={care} texto={nombreAccion(care)} variante="secundario" onPress={() => onAplicar(care)} disabled={careBlock(state, plot, care, ahora) !== null} testID={`probar-${care}`} />
          ))}
        </Desplegable>
      </>
    );
  };

  return (
    <View style={estilos.ficha} testID="ficha-problema">
      <RetratoParcela nivel={levelAt(state.xp).name} aspecto={aspectoDe(plot, ahora)} />
      <Texto variante="seccion" style={estilos.titulo}>
        {t('jardin.ficha.titulo', { n: numero, cultivo: plot.cropId ? t(`jardin.cultivos.${plot.cropId}`) : '' })}
      </Texto>
      {problema ? <Texto variante="cuerpoFuerte" color="alert">{t(`jardin.problemas.${problema.id}.nombre`)}</Texto> : null}
      {contenido()}
      <Boton texto={t(state.lastSealDay === hoyStr(new Date(ahora)) ? 'jardin.ficha.bitacora' : 'jardin.ficha.bitacoraSello')} variante="secundario" icono="registros" onPress={onBitacora} testID="ficha-bitacora" style={estilos.cerrar} />
    </View>
  );
}

/** Lo que se lleva de una foto: un problema para practicar, o un impulso. */
export type EleccionFoto = ProblemId | 'impulso';
type FotoProps = { plots: readonly Plot[]; onLlevar: (plotId: string, eleccion: EleccionFoto) => void };

/** Después de una foto con el guía: la persona elige qué vio, o una mejora, y en qué parcela. El guía no decide. */
export function LlevarFoto({ plots, onLlevar }: FotoProps) {
  const { t } = useTranslation();
  const [eleccion, setEleccion] = useState<EleccionFoto | null>(null);
  const [parcela, setParcela] = useState<string | null>(null);
  const creciendo = plots.map((p, i) => ({ p, n: i + 1 })).filter(({ p }) => p.cropId && p.readyAt === null);
  const sirven = creciendo.filter(({ p }) => !eleccion || eleccion === 'impulso' || (!p.problem && problemFits(eleccion, CROPS[p.cropId!].family)));
  const elegida = sirven.find(({ p }) => p.id === parcela)?.p.id ?? null;
  return (
    <Tarjeta testID="llevar-foto">
      <Texto variante="subtitulo">{t('jardin.foto.titulo')}</Texto>
      {creciendo.length === 0 ? (
        <Texto variante="secundario">{t('jardin.foto.sinParcela')}</Texto>
      ) : (
        <>
          <Texto variante="secundario" style={estilos.freno}>
            {t('jardin.foto.ayuda')}
          </Texto>
          <Fila>
            <Chip texto={t('jardin.foto.impulso')} activo={eleccion === 'impulso'} onPress={() => setEleccion('impulso')} testID="foto-impulso" />
            {PHOTO_PROBLEM_IDS.filter((id) => creciendo.some(({ p }) => !p.problem && problemFits(id, CROPS[p.cropId!].family))).map((id) => (
              <Chip key={id} texto={t(`jardin.problemas.${id}.nombre`)} activo={eleccion === id} onPress={() => setEleccion(id)} testID={`foto-problema-${id}`} />
            ))}
          </Fila>
          <Fila>
            {sirven.map(({ p, n }) => (
              <Chip key={p.id} texto={`${n}. ${t(`jardin.cultivos.${p.cropId!}`)}`} activo={elegida === p.id} onPress={() => setParcela(p.id)} testID={`foto-parcela-${p.id}`} />
            ))}
          </Fila>
          <Boton texto={t('jardin.ficha.aplicar')} disabled={!eleccion || !elegida} onPress={() => eleccion && elegida && onLlevar(elegida, eleccion)} testID="foto-aplicar" style={estilos.aplicar} />
        </>
      )}
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, justifyContent: 'flex-end' },
  hoja: { maxHeight: '88%', width: '100%', maxWidth: MEDIDAS.anchoMaximo, alignSelf: 'center', borderTopLeftRadius: RADIO.grande, borderTopRightRadius: RADIO.grande },
  contenido: { padding: MEDIDAS.margen, gap: ESPACIO.sm },
  ficha: { gap: ESPACIO.sm },
  titulo: { marginBottom: ESPACIO.xs },
  freno: { marginVertical: ESPACIO.xs },
  aplicar: { marginBottom: ESPACIO.xs },
  cerrar: { marginBottom: 0 },
});
