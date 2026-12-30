import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { Desplegable, Mensaje, PildoraVolver } from '@/componentes/controles';
import { EscenaJardin } from '@/componentes/escenaJardin';
import { FichaProblema, LlevarFoto, PanelJardin, resueltoEn } from '@/componentes/fichaJardin';
import { DetalleParcela, ResumenJardin, SiguienteParcela, UltimaCosecha } from '@/componentes/jardin';
import { Pantalla } from '@/componentes/Pantalla';
import { Tarjeta } from '@/componentes/Tarjeta';
import { Texto } from '@/componentes/Texto';
import { photoEntryId } from '@/game/gardenStore';
import { appTelemetry } from '@/game/gardenTelemetry';
import { useBrotivoGarden } from '@/game/useBrotivoGarden';
import { ESPACIO } from '@/tema/useTema';

const AYUDA = ['ausencia', 'problemas', 'compostera', 'combo', 'bitacora', 'companeras', 'tiempos'] as const;
const SIGUIENTE = 'siguiente';

/**
 * Jardín de juego (D-67 a D-69): crece solo y con lo que la persona anota en la bitácora. Se abre desde Hoy, o desde
 * una foto que analizó el guía (`foto`: su id), para llevar a una parcela lo que se vio.
 */
export default function Jardin() {
  const { t } = useTranslation();
  const router = useRouter();
  const { foto } = useLocalSearchParams<{ foto?: string }>();
  const { ready, state, recovered, store } = useBrotivoGarden();
  /** Qué muestra el panel: una parcela, la que sigue, o nada. `diagnostico`: se abrió por un problema. */
  const [panel, setPanel] = useState<{ id: string; diagnostico: boolean } | null>(null);
  // La hora del último avance: la pantalla se redibuja con el jardín, sin un reloj propio.
  const ahora = state.lastTickAt;
  const indice = state.plots.findIndex((p) => p.id === panel?.id);
  const plot = state.plots[indice];
  // Lo que se cosechó o maduró con el panel abierto ya no tiene nada para mostrar ahí, salvo el problema resuelto.
  const resuelto = !!plot && !!panel?.diagnostico && !!resueltoEn(state, plot);
  const conFicha = !!plot && (!!plot.problem || resuelto);
  const visible = panel?.id === SIGUIENTE || (!!plot && (conFicha || plot.readyAt === null));

  useEffect(() => {
    appTelemetry.track('jardin_abierto', {});
  }, []);

  // Estables: así las parcelas memorizadas no se redibujan.
  const cerrar = useCallback(() => setPanel(null), []);
  const abrirSiguiente = useCallback(() => setPanel({ id: SIGUIENTE, diagnostico: false }), []);
  const tocar = useCallback(
    (id: string) => {
      const p = store.getSnapshot().state.plots.find((x) => x.id === id);
      if (p?.readyAt != null) store.harvest(id);
      else setPanel({ id, diagnostico: !!p?.problem });
    },
    [store],
  );

  return (
    <Pantalla titulo={t('jardin.titulo')} cabecera={<PildoraVolver texto={t('jardin.volver')} onPress={() => router.back()} testID="volver-jardin" />}>
      {!ready ? null : (
        <>
          {recovered ? <Mensaje tipo="alerta">{t('jardin.recuperado')}</Mensaje> : null}
          <ResumenJardin state={state} ahora={ahora} />
          {foto && !state.entryIds.includes(photoEntryId(foto)) ? (
            <LlevarFoto
              plots={state.plots}
              onLlevar={(id, eleccion) => {
                const problema = eleccion === 'impulso' ? null : eleccion;
                if (store.linkPhoto(foto, id, problema)) setPanel({ id, diagnostico: problema !== null });
              }}
            />
          ) : null}
          <EscenaJardin state={state} ahora={ahora} onParcela={tocar} onSiguiente={abrirSiguiente} />
          {state.lastHarvest ? <UltimaCosecha cosecha={state.lastHarvest} /> : null}
          <Texto variante="secundario" style={estilos.nota} testID="nota-companeras">
            {t('jardin.notaCompaneras')}
          </Texto>
          <Tarjeta>
            <Desplegable cabecera={<Texto variante="cuerpoFuerte">{t('jardin.ayuda.titulo')}</Texto>} testID="ayuda-jardin">
              {AYUDA.map((k) => (
                <Texto key={k} variante="secundario" style={estilos.ayuda}>
                  {t(`jardin.ayuda.${k}`)}
                </Texto>
              ))}
            </Desplegable>
          </Tarjeta>
          <PanelJardin visible={visible} onCerrar={cerrar} textoCerrar={t(resuelto ? 'jardin.ficha.listo' : 'jardin.ficha.cerrar')}>
            {panel?.id === SIGUIENTE ? (
              <SiguienteParcela
                state={state}
                onAbrir={() => {
                  store.unlock();
                  cerrar();
                }}
              />
            ) : plot && conFicha ? (
              <FichaProblema
                state={state}
                plot={plot}
                numero={indice + 1}
                ahora={ahora}
                onAplicar={(care) => store.care(plot.id, care)}
                onBitacora={() => {
                  cerrar();
                  router.dismissTo('/cultivos');
                }}
              />
            ) : plot ? (
              <DetalleParcela
                state={state}
                plot={plot}
                numero={indice + 1}
                ahora={ahora}
                onPlantar={(id) => {
                  store.plant(plot.id, id);
                  cerrar();
                }}
                onCuidar={(care) => store.care(plot.id, care)}
              />
            ) : null}
          </PanelJardin>
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  nota: { marginBottom: ESPACIO.md },
  ayuda: { marginTop: ESPACIO.sm },
});
