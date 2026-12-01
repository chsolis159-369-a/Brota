import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AnuncioNativo } from '@/componentes/AnuncioNativo';
import { BarraVolver, PortadaModulo, useAprendizaje } from '@/componentes/aprender';
import { Boton, Explicacion, Medalla, Mensaje, Opcion } from '@/componentes/controles';
import { Etiqueta } from '@/componentes/Etiqueta';
import { BarraSegmentada, Emblema } from '@/componentes/graficos';
import { Hero, PildoraEstado } from '@/componentes/Hero';
import { Pantalla } from '@/componentes/Pantalla';
import { Tarjeta } from '@/componentes/Tarjeta';
import { Texto } from '@/componentes/Texto';
import { MODULOS, moduloPorId } from '@/contenido';
import type { Modulo } from '@/contenido/tipos';
import { EXAMENES, moduloAprobado } from '@/reglas/aprendizaje';
import { APROBAR_MODULO, BONUS_PERFECTO, MAX_PTS_MODULO, PREGS_TEST } from '@/reglas/dominio';
import {
  armarTest,
  corregirTest,
  estrellas,
  mensajeResultado,
  puntosPregunta,
  type PreguntaArmada,
  type ResultadoTest,
} from '@/reglas/test';
import { anunciosGratisActivos } from '@/config/flags';
import { intersticialAlTerminarTest, precargarIntersticial } from '@/servicios/intersticial';
import { useApp } from '@/store/app';
import { useDatos } from '@/store/datos';
import { ESPACIO, MEDIDAS, RADIO, useTema } from '@/tema/useTema';

type Fase =
  | { tipo: 'leccion'; i: number }
  | { tipo: 'test'; pregs: PreguntaArmada[]; q: number; resp: number | null; respuestas: number[] }
  | { tipo: 'resultado'; pregs: PreguntaArmada[]; r: ResultadoTest; gan: number; mejor: number };

/** Módulo: lecciones, test y resultado (moduloHTML, quizHTML y resultadoHTML del prototipo). */
export default function PantallaModulo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const m = moduloPorId(id);
  const a = useAprendizaje();
  if (!m || !a.disponibleModulo(m.id).ok) return <Pantalla />;
  return <Contenido key={m.id} m={m} />;
}

function Contenido({ m }: { m: Modulo }) {
  const [fase, setFase] = useState<Fase>({ tipo: 'leccion', i: 0 });
  const empezarTest = () => {
    // En Gratis se precarga el intersticial por si toca al terminar (D-50).
    if (useApp.getState().plan === 'gratis' && anunciosGratisActivos()) void precargarIntersticial();
    const pregs = armarTest(m, useDatos.getState().vistasTest[m.id] ?? []);
    useDatos.getState().recordarVistas(m.id, pregs.map((q) => q.p));
    setFase({ tipo: 'test', pregs, q: 0, resp: null, respuestas: [] });
  };
  if (fase.tipo === 'leccion') return <Lecciones m={m} i={fase.i} setI={(i) => setFase({ tipo: 'leccion', i })} empezarTest={empezarTest} />;
  if (fase.tipo === 'test') return <Test m={m} fase={fase} setFase={setFase} />;
  return <Resultado m={m} fase={fase} repetir={empezarTest} />;
}

/**
 * Lección (D-41): bloque destacado del módulo con la lección en curso, la categoría, el título y el avance en
 * segmentos; debajo, la foto del módulo (D-44), el título de la lección y su texto en la letra de lectura (17/26).
 */
function Lecciones({ m, i, setI, empezarTest }: { m: Modulo; i: number; setI: (i: number) => void; empezarTest: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const l = m.lec[i]!;
  const n = m.lec.length;
  const ultima = i === n - 1;
  return (
    <Pantalla>
      <BarraVolver texto={t('aprender.volverModulos')} onPress={() => router.back()} />
      <Hero>
        <PildoraEstado texto={t('aprender.leccion', { i: i + 1, n })} icono="glosario" />
        <Texto variante="antetitulo">{t(`categorias.${m.cat}`)}</Texto>
        <Texto variante="titulo">{m.t}</Texto>
        <BarraSegmentada total={n} hechos={i + 1} />
      </Hero>
      {m.aviso ? (
        <Explicacion icono="info">
          <Texto variante="cuerpo">{m.aviso}</Texto>
        </Explicacion>
      ) : null}
      <PortadaModulo id={m.id} />
      <Texto variante="seccion" style={estilos.tituloLeccion}>
        {l.t}
      </Texto>
      <Tarjeta>
        <Texto variante="lectura">{l.x}</Texto>
      </Tarjeta>
      {ultima ? (
        <Explicacion icono="tarea">
          <Texto variante="cuerpo">{t('aprender.comoAprobar', { a: APROBAR_MODULO, n: PREGS_TEST })}</Texto>
        </Explicacion>
      ) : null}
      <AnuncioNativo />
      <Boton
        texto={ultima ? t('aprender.hacerTest', { n: PREGS_TEST }) : t('aprender.siguienteLeccion')}
        onPress={() => (ultima ? empezarTest() : setI(i + 1))}
        flecha
        testID="leccion-siguiente"
      />
    </Pantalla>
  );
}

/**
 * Test del módulo (D-41): avance en segmentos, la dificultad y sus puntos en una etiqueta dorada, la pregunta
 * en letra de título y las opciones como tarjetas. Al responder se marcan la correcta y la elegida (con
 * ícono, no solo color), las demás se apagan y aparece la explicación.
 */
function Test({ m, fase, setFase }: { m: Modulo; fase: Extract<Fase, { tipo: 'test' }>; setFase: (f: Fase) => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { pregs, q, resp } = fase;
  const preg = pregs[q]!;
  const n = pregs.length;
  const respondida = resp !== null;
  const [terminando, setTerminando] = useState(false);

  const responder = (idx: number) => {
    if (!respondida) setFase({ ...fase, resp: idx, respuestas: [...fase.respuestas, idx] });
  };
  const siguiente = async () => {
    if (!respondida || terminando) return;
    if (q < n - 1) return setFase({ ...fase, q: q + 1, resp: null });
    setTerminando(true);
    const r = corregirTest(pregs, fase.respuestas);
    const { gan, mejor } = await useDatos.getState().terminarTest(m.id, r);
    // Intersticial (D-50): solo en Gratis, antes del resultado y si los topes lo permiten.
    if (useApp.getState().plan === 'gratis' && anunciosGratisActivos()) await intersticialAlTerminarTest();
    setFase({ tipo: 'resultado', pregs, r, gan, mejor });
  };

  return (
    <Pantalla>
      <BarraVolver texto={t('test.salir')} onPress={() => router.back()}>
        <Texto variante="etiqueta" color="muted">
          {t('test.pregunta', { i: q + 1, n })}
        </Texto>
      </BarraVolver>
      <BarraSegmentada total={n} hechos={q + (respondida ? 1 : 0)} />
      <Etiqueta tono="gold" icono="puntos" style={estilos.etiquetaPregunta}>
        {t('test.etiqueta', { dificultad: t(`test.dificultad.${preg.d}`), pts: puntosPregunta(preg.d) })}
      </Etiqueta>
      <Texto variante="seccion" style={estilos.pregunta}>
        {preg.p}
      </Texto>
      {preg.o.map((op, idx) => {
        const esCorrecta = respondida && idx === preg.r;
        const esMal = respondida && idx === resp && idx !== preg.r;
        return (
          <Opcion
            key={op}
            texto={op}
            onPress={() => responder(idx)}
            seleccionada={resp === idx}
            resultado={esCorrecta ? 'correcta' : esMal ? 'incorrecta' : undefined}
            apagada={respondida && !esCorrecta && !esMal}
            disabled={respondida}
            testID={`opcion-${idx}`}
          />
        );
      })}
      {respondida ? (
        <>
          <View accessibilityLiveRegion="polite">
            <Explicacion icono={resp === preg.r ? 'tarea' : 'consejo'}>
              <Texto variante="cuerpo">
                <Texto variante="cuerpoFuerte">{resp === preg.r ? t('test.correcto') : t('test.casi')}</Texto> {preg.e}
              </Texto>
            </Explicacion>
          </View>
          <Boton texto={q < n - 1 ? t('test.siguiente') : t('test.verPuntaje')} onPress={() => void siguiente()} disabled={terminando} flecha testID="test-siguiente" />
        </>
      ) : null}
    </Pantalla>
  );
}

/**
 * Resultado del test (D-41): emblema, estrellas y aciertos; los puntos en una tarjeta dorada de recompensa y,
 * debajo, el mensaje del prototipo y los caminos para seguir.
 */
function Resultado({ m, fase, repetir }: { m: Modulo; fase: Extract<Fase, { tipo: 'resultado' }>; repetir: () => void }) {
  const { t } = useTranslation();
  const { c } = useTema();
  const router = useRouter();
  const a = useAprendizaje();
  const { r, pregs } = fase;
  const n = pregs.length;
  const tipo = mensajeResultado(r);
  const mensaje =
    tipo === 'perfecto'
      ? t('test.mensajes.perfecto', { bonus: BONUS_PERFECTO })
      : tipo === 'aprobado'
        ? t('test.mensajes.aprobado')
        : t(`test.mensajes.${tipo}`, { a: APROBAR_MODULO, n });
  const siguiente = MODULOS.find((x) => x.id !== m.id && !moduloAprobado(a.datos.progreso, x.id) && a.disponibleModulo(x.id).ok);
  const examen = EXAMENES.find((ex) => a.disponibleExamen(ex).ok && !a.datos.examenes[ex.id]?.aprobado);

  return (
    <Pantalla>
      <View style={estilos.celebracion}>
        <Emblema aprobado={r.aprobado} icono={r.aprobado ? 'logro' : 'examen'} tamano={MEDIDAS.emblemaChico} />
        <Texto variante="secundario" style={estilos.centro}>
          {t('test.resultado', { modulo: m.t })}
        </Texto>
        <Texto variante="tituloGrande" color="gold" style={[estilos.centro, estilos.estrellas]} accessibilityLabel={`${r.aciertos} / ${n}`}>
          {estrellas(r.aciertos, n)}
        </Texto>
        <Texto variante="titulo" style={estilos.centro}>
          {t('test.aciertos', { a: r.aciertos, n })}
        </Texto>
        <View style={estilos.centrado}>
          <Mensaje tipo={r.aprobado ? 'ok' : 'alerta'}>{r.aprobado ? t('test.aprobado') : t('test.sinAprobar')}</Mensaje>
        </View>
      </View>
      <View style={[estilos.recompensa, { backgroundColor: c.goldSoft }]}>
        <Medalla icono="puntos" tono="gold" relleno />
        <Texto variante="cuerpoFuerte" color="gold" style={estilos.flex}>
          {t('test.puntosNuevos', { gan: fase.gan, mejor: fase.mejor, max: MAX_PTS_MODULO })}
        </Texto>
      </View>
      <Tarjeta>
        <Texto variante="cuerpo">{mensaje}</Texto>
        <Texto variante="secundario" style={estilos.nota}>
          {t('test.mejorMarca')}
        </Texto>
      </Tarjeta>
      <Boton texto={t('test.repetir')} onPress={repetir} icono="examen" testID="repetir-test" />
      {examen ? (
        <Boton
          texto={t('test.yaPodesRendir', { examen: t(`examenes.${examen.id}.t`) })}
          onPress={() => router.replace({ pathname: '/aprender/examen/[id]', params: { id: examen.id } })}
          flecha
        />
      ) : null}
      {siguiente ? (
        <Boton
          texto={t('test.seguirCon', { modulo: siguiente.t })}
          variante="secundario"
          onPress={() => router.replace({ pathname: '/aprender/modulo/[id]', params: { id: siguiente.id } })}
          flecha
        />
      ) : null}
      <Boton texto={t('test.volver')} variante="secundario" onPress={() => router.back()} testID="volver-modulos" />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  tituloLeccion: { marginTop: ESPACIO.sm, marginBottom: ESPACIO.md },
  etiquetaPregunta: { alignSelf: 'flex-start', marginLeft: 0, marginTop: ESPACIO.sm },
  pregunta: { marginTop: ESPACIO.md, marginBottom: ESPACIO.lg },
  flex: { flex: 1 },
  celebracion: { alignItems: 'stretch', paddingTop: ESPACIO.sm, paddingBottom: ESPACIO.lg },
  centro: { textAlign: 'center' },
  centrado: { alignItems: 'center', marginTop: ESPACIO.sm },
  estrellas: { marginVertical: ESPACIO.sm, letterSpacing: ESPACIO.xxs },
  recompensa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACIO.md,
    borderRadius: RADIO.tarjeta,
    padding: ESPACIO.lg,
    marginBottom: ESPACIO.lg,
  },
  nota: { marginTop: ESPACIO.sm },
});
