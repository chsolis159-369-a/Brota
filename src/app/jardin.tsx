import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Desplegable, Estadisticas, Mensaje, PildoraVolver } from '@/componentes/controles';
import { Etiqueta } from '@/componentes/Etiqueta';
import { DetalleParcela, Parcela, SiguienteParcela, textoTiempo, UltimaCosecha } from '@/componentes/jardin';
import { Pantalla } from '@/componentes/Pantalla';
import { Tarjeta } from '@/componentes/Tarjeta';
import { Texto } from '@/componentes/Texto';
import { MINUTE_MS, plotStage } from '@/game/brotivoSimulation';
import { isSealActive, waterStateAt } from '@/game/gardenReducer';
import { useBrotivoGarden } from '@/game/useBrotivoGarden';
import { registrarEvento } from '@/servicios/analytics';
import { useLetraGrande } from '@/store/preferencias';
import { ESPACIO } from '@/tema/useTema';

const AYUDA = ['ausencia', 'bitacora', 'companeras', 'tiempos'] as const;

/** Jardín de juego (D-67): crece solo y con lo que la persona anota en la bitácora. Se abre desde Hoy. */
export default function Jardin() {
  const { t } = useTranslation();
  const router = useRouter();
  const letraGrande = useLetraGrande();
  const { ready, state, recovered, store } = useBrotivoGarden();
  const [elegida, setElegida] = useState('p1');
  // La hora del último avance: la pantalla se redibuja con el jardín, sin un reloj propio.
  const ahora = state.lastTickAt;
  const indice = Math.max(0, state.plots.findIndex((p) => p.id === elegida));
  const plot = state.plots[indice]!;

  useEffect(() => {
    registrarEvento('jardin_abierto');
  }, []);

  return (
    <Pantalla titulo={t('jardin.titulo')} cabecera={<PildoraVolver texto={t('jardin.volver')} onPress={() => router.back()} testID="volver-jardin" />}>
      {!ready ? null : (
        <>
          {recovered ? <Mensaje tipo="alerta">{t('jardin.recuperado')}</Mensaje> : null}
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
          {state.lastHarvest ? <UltimaCosecha cosecha={state.lastHarvest} /> : null}
          <View style={estilos.grilla}>
            {state.plots.map((p, i) => (
              <Parcela
                key={p.id}
                plot={p}
                numero={i + 1}
                etapa={plotStage(p, ahora)}
                seca={!!p.cropId && p.readyAt === null && waterStateAt(p, ahora) === 'dry'}
                elegida={i === indice}
                compacta={letraGrande}
                onElegir={setElegida}
              />
            ))}
          </View>
          <DetalleParcela
            state={state}
            plot={plot}
            numero={indice + 1}
            ahora={ahora}
            onPlantar={(id) => store.plant(plot.id, id)}
            onCuidar={(care) => store.care(plot.id, care)}
            onCosechar={() => store.harvest(plot.id)}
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
  grilla: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.sm, marginBottom: ESPACIO.lg },
  ayuda: { marginTop: ESPACIO.sm },
});
