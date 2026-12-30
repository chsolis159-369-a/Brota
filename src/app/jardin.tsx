import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Desplegable, Estadisticas, Mensaje, PildoraVolver } from '@/componentes/controles';
import { Etiqueta } from '@/componentes/Etiqueta';
import { FichaProblema, LlevarFoto } from '@/componentes/fichaJardin';
import { DetalleParcela, NivelJardin, Parcela, SiguienteParcela, textoTiempo, UltimaCosecha } from '@/componentes/jardin';
import { Pantalla } from '@/componentes/Pantalla';
import { Tarjeta } from '@/componentes/Tarjeta';
import { Texto } from '@/componentes/Texto';
import { MINUTE_MS, plotStage } from '@/game/brotivoSimulation';
import { photoEntryId } from '@/game/gardenStore';
import { companionLinks, healthStateAt, isSealActive, waterStateAt } from '@/game/gardenReducer';
import { appTelemetry } from '@/game/gardenTelemetry';
import { levelAt, type ProblemId } from '@/game/levelProblems';
import { useBrotivoGarden } from '@/game/useBrotivoGarden';
import { useLetraGrande } from '@/store/preferencias';
import { ESPACIO } from '@/tema/useTema';

const AYUDA = ['ausencia', 'problemas', 'combo', 'bitacora', 'companeras', 'tiempos'] as const;

/**
 * Jardín de juego (D-67, D-68): crece solo y con lo que la persona anota en la bitácora. Se abre desde Hoy, o desde
 * una foto que analizó el guía (`foto`: su id), para practicar en una parcela lo que se vio.
 */
export default function Jardin() {
  const { t } = useTranslation();
  const router = useRouter();
  const { foto } = useLocalSearchParams<{ foto?: string }>();
  const letraGrande = useLetraGrande();
  const { ready, state, recovered, store } = useBrotivoGarden();
  const [elegida, setElegida] = useState('p1');
  const [fichaAbierta, setFichaAbierta] = useState(false);
  const [problemaFoto, setProblemaFoto] = useState<ProblemId | null>(null);
  // La hora del último avance: la pantalla se redibuja con el jardín, sin un reloj propio.
  const ahora = state.lastTickAt;
  const indice = Math.max(0, state.plots.findIndex((p) => p.id === elegida));
  const plot = state.plots[indice]!;
  const nivel = levelAt(state.xp).name;

  useEffect(() => {
    appTelemetry.track('jardin_abierto', {});
  }, []);

  // Estable: así las parcelas memorizadas no se redibujan. Una con problema abre directo su ficha.
  const elegir = useCallback(
    (id: string) => {
      setElegida(id);
      setFichaAbierta(!!store.getSnapshot().state.plots.find((p) => p.id === id)?.problem);
    },
    [store],
  );

  return (
    <Pantalla titulo={t('jardin.titulo')} cabecera={<PildoraVolver texto={t('jardin.volver')} onPress={() => router.back()} testID="volver-jardin" />}>
      {!ready ? null : (
        <>
          {recovered ? <Mensaje tipo="alerta">{t('jardin.recuperado')}</Mensaje> : null}
          <NivelJardin xp={state.xp} />
          <Estadisticas
            compacta
            items={[
              { valor: state.brotes, etiqueta: t('jardin.brotes') },
              { valor: state.xp, etiqueta: t('jardin.xp') },
            ]}
          />
          {isSealActive(state, ahora) ? (
            <Etiqueta tono="gold" icono="logro" style={estilos.sello}>
              {t('jardin.sello.activo', { tiempo: textoTiempo(t, (state.sealUntil - ahora) / MINUTE_MS) })}
            </Etiqueta>
          ) : (
            <Texto variante="secundario" style={estilos.sello}>
              {t('jardin.sello.inactivo')}
            </Texto>
          )}
          {foto && !state.entryIds.includes(photoEntryId(foto)) ? (
            <LlevarFoto
              plots={state.plots}
              parcela={elegida}
              problema={problemaFoto}
              onParcela={setElegida}
              onProblema={setProblemaFoto}
              onLlevar={() => {
                if (problemaFoto && store.linkPhoto(foto, elegida, problemaFoto)) setFichaAbierta(true);
              }}
            />
          ) : null}
          {state.lastHarvest ? <UltimaCosecha cosecha={state.lastHarvest} /> : null}
          <View style={estilos.grilla}>
            {state.plots.map((p, i) => {
              const lazos = companionLinks(state.plots, i);
              return (
                <Parcela
                  key={p.id}
                  plot={p}
                  numero={i + 1}
                  etapa={plotStage(p, ahora)}
                  suelo={!p.cropId || p.readyAt !== null ? 'normal' : p.problem?.id === 'waterlogged' ? 'soaked' : waterStateAt(p, ahora)}
                  estresada={p.readyAt === null && healthStateAt(p, ahora) === 'stressed'}
                  nivel={nivel}
                  lazoDerecha={lazos.right}
                  lazoAbajo={lazos.down}
                  elegida={i === indice}
                  compacta={letraGrande}
                  onElegir={elegir}
                />
              );
            })}
          </View>
          <Texto variante="secundario" style={estilos.sello} testID="nota-companeras">
            {t('jardin.notaCompaneras')}
          </Texto>
          <DetalleParcela
            state={state}
            plot={plot}
            numero={indice + 1}
            ahora={ahora}
            onPlantar={(id) => store.plant(plot.id, id)}
            onCuidar={(care) => store.care(plot.id, care)}
            onCosechar={() => store.harvest(plot.id)}
            onVerProblema={() => setFichaAbierta(true)}
          />
          <FichaProblema
            state={state}
            plot={plot}
            numero={indice + 1}
            ahora={ahora}
            visible={fichaAbierta}
            onAplicar={(care) => store.care(plot.id, care)}
            onCerrar={() => setFichaAbierta(false)}
          />
          <SiguienteParcela state={state} onAbrir={() => store.unlock()} />
          <Tarjeta>
            <Desplegable cabecera={<Texto variante="cuerpoFuerte">{t('jardin.ayuda.titulo')}</Texto>} testID="ayuda-jardin">
              {AYUDA.map((k) => (
                <Texto key={k} variante="secundario" style={estilos.ayuda}>
                  {t(`jardin.ayuda.${k}`)}
                </Texto>
              ))}
            </Desplegable>
          </Tarjeta>
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  sello: { marginBottom: ESPACIO.md },
  grilla: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.sm, marginBottom: ESPACIO.md },
  ayuda: { marginTop: ESPACIO.sm },
});
