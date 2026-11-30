import { Stack, usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { ResumenNivel, useAprendizaje } from '@/componentes/aprender';
import { Boton, Chip, Explicacion, Medalla, Mensaje, Opcion, PildoraVolver, Subtitulo } from '@/componentes/controles';
import { Etiqueta } from '@/componentes/Etiqueta';
import { BarraSegmentada, Emblema } from '@/componentes/graficos';
import { Icono } from '@/componentes/Icono';
import { Pantalla } from '@/componentes/Pantalla';
import { Tarjeta } from '@/componentes/Tarjeta';
import { Texto } from '@/componentes/Texto';
import { moduloPorId } from '@/contenido';
import { APROBAR_EXAMEN, INTENTOS_DIA } from '@/reglas/dominio';
import type { IntentoExamen, MotivoErrorExamen, ResultadoServidor } from '@/servicios/examenes';
import { formatoTiempo, segundosRestantes, useExamen } from '@/store/examen';
import { TAMANO_ICONO } from '@/tema/iconos';
import { ESPACIO, MEDIDAS, RADIO, useTema } from '@/tema/useTema';

/**
 * Examen en curso y su resultado (examenHTML y exResultadoHTML del prototipo). No se vuelve atrás: el
 * botón Atrás, el gesto y tocar otra vez la pestaña piden confirmar la salida, que pierde el intento.
 */
export default function PantallaExamenEnCurso() {
  const router = useRouter();
  const intento = useExamen((s) => s.intento);
  const resultado = useExamen((s) => s.resultado);
  const confirmarSalir = useExamen((s) => s.confirmarSalir);
  const enCurso = !!intento && !resultado;
  const habia = useRef(false);

  const liberar = usePreventRemove(enCurso, () => useExamen.getState().pedirSalir());

  // Si el intento se cierra sin resultado (salir o vencido en el servidor), se vuelve a la ficha.
  useEffect(() => {
    if (intento || resultado) habia.current = true;
    else if (habia.current) {
      habia.current = false;
      liberar();
      if (router.canGoBack()) router.back();
      else router.replace('/aprender');
    }
  }, [intento, resultado, router, liberar]);

  // Al dejar la pantalla del resultado se limpia la sesión.
  useEffect(
    () => () => {
      if (useExamen.getState().resultado) useExamen.getState().cerrar();
    },
    [],
  );

  return (
    <>
      <Stack.Screen options={{ gestureEnabled: !enCurso }} />
      {resultado ? (
        <Resultado r={resultado} n={intento?.preguntas.length ?? resultado.revision.length} />
      ) : intento ? (
        confirmarSalir ? (
          <ConfirmarSalida />
        ) : (
          <Pregunta intento={intento} />
        )
      ) : (
        <Pantalla />
      )}
    </>
  );
}

/** Texto de un error del servidor durante el examen. */
function useTextoError() {
  const { t } = useTranslation();
  return (m: MotivoErrorExamen): string => (m === 'agotado' ? t('examenes.motivos.agotado', { n: INTENTOS_DIA }) : t('examenes.errores.sinConexion'));
}

/**
 * Reloj del examen: cuenta con la hora del servidor y, al llegar a 0, pide la corrección. Va en una píldora
 * con ícono; en el último minuto pasa al chip de alerta (y lo anuncia a los lectores de pantalla).
 */
function Reloj({ intento }: { intento: IntentoExamen }) {
  const { t } = useTranslation();
  const { c } = useTema();
  const desfase = useExamen((s) => s.desfase);
  const [, setTic] = useState(0);
  const avisado = useRef(false);
  const r = segundosRestantes(intento, desfase);

  useEffect(() => {
    const id = setInterval(() => setTic((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (r <= 0) void useExamen.getState().vencer();
    else if (r <= 60 && !avisado.current) {
      avisado.current = true;
      AccessibilityInfo.announceForAccessibility(t('examenes.curso.tiempo', { t: formatoTiempo(r) }));
    }
  }, [r, t]);

  const urgente = r <= 60;
  return (
    <View style={[estilos.reloj, { backgroundColor: urgente ? c.alertSoft : c.accentSoft }]}>
      <Icono nombre="tiempo" color={urgente ? c.sobreAlertSoft : c.accent} tamano={TAMANO_ICONO.chico} relleno={urgente} />
      <Texto
        variante="cuerpoFuerte"
        color={urgente ? 'sobreAlertSoft' : 'fg'}
        accessibilityRole="timer"
        accessibilityLabel={t('examenes.curso.tiempo', { t: formatoTiempo(r) })}
        testID="reloj-examen">
        {formatoTiempo(r)}
      </Texto>
    </View>
  );
}

/**
 * Pregunta del examen (D-41): salida, reloj y avance arriba; las opciones como tarjetas seleccionables (la
 * elegida con anillo, fondo primario suave y la etiqueta "Seleccionada") y "No lo sé" apagada.
 */
function Pregunta({ intento }: { intento: IntentoExamen }) {
  const { t } = useTranslation();
  const textoError = useTextoError();
  const { i, sel, enviando, error, elegir, confirmar, pedirSalir } = useExamen();
  const n = intento.preguntas.length;
  const q = intento.preguntas[Math.min(i, n - 1)]!;

  const opcion = (idx: number, texto: string, apagada = false) => (
    <Opcion
      key={idx}
      texto={texto}
      onPress={() => elegir(idx)}
      seleccionada={sel === idx}
      etiquetaSeleccionada={t('examenes.curso.seleccionada')}
      apagada={apagada}
      disabled={enviando}
      testID={`examen-opcion-${idx}`}
    />
  );

  return (
    <Pantalla>
      <View style={estilos.subnav}>
        <PildoraVolver texto={t('examenes.curso.salir')} onPress={pedirSalir} testID="examen-salir" />
        <Reloj intento={intento} />
        <Texto variante="etiqueta" color="muted">
          {t('test.pregunta', { i: i + 1, n })}
        </Texto>
      </View>
      <BarraSegmentada total={n} hechos={i} />
      <Texto variante="seccion" style={estilos.pregunta}>
        {q.p}
      </Texto>
      {q.o.map((op, idx) => opcion(idx, op))}
      {opcion(-1, t('examenes.curso.noSe'), true)}
      {error ? (
        <View accessibilityLiveRegion="polite">
          <Mensaje tipo="alerta">{textoError(error)}</Mensaje>
        </View>
      ) : null}
      <Boton
        texto={i < n - 1 ? t('examenes.curso.seguir') : t('examenes.curso.terminar')}
        onPress={() => void confirmar()}
        disabled={sel === null || enviando}
        flecha
        testID="examen-confirmar"
        style={estilos.confirmar}
      />
    </Pantalla>
  );
}

function ConfirmarSalida() {
  const { t } = useTranslation();
  const textoError = useTextoError();
  const { enviando, error, abandonar, seguir } = useExamen();
  return (
    <Pantalla>
      <View style={estilos.salida}>
        <Medalla icono="alerta" tono="alert" relleno />
        <Texto variante="titulo" style={estilos.flex}>
          {t('examenes.curso.salirTitulo')}
        </Texto>
      </View>
      <Tarjeta>
        <Texto variante="cuerpo">{t('examenes.curso.salirTexto', { n: INTENTOS_DIA })}</Texto>
      </Tarjeta>
      {error ? <Mensaje tipo="alerta">{textoError(error)}</Mensaje> : null}
      <Boton texto={t('examenes.curso.salirOk')} variante="peligro" onPress={() => void abandonar()} disabled={enviando} testID="examen-salir-ok" />
      <Boton texto={t('examenes.curso.salirNo')} onPress={seguir} testID="examen-salir-no" />
    </Pantalla>
  );
}

function Resultado({ r, n }: { r: ResultadoServidor; n: number }) {
  const { t } = useTranslation();
  const router = useRouter();
  const a = useAprendizaje();
  const [todas, setTodas] = useState(false);
  const pct = Math.round(r.pct * 100);
  const filas = r.revision.filter((x) => todas || x.resp !== x.r);
  const tuya = (x: ResultadoServidor['revision'][number]) => (x.resp == null || x.resp < 0 ? t('examenes.resultado.sinResponder') : x.o[x.resp]!);
  const final = r.examen === 'final' && r.aprobado;

  return (
    <Pantalla>
      {/* Celebración (D-40): emblema, nota grande y pastillas con el conteo y los puntos. */}
      <View style={estilos.celebracion}>
        <Emblema aprobado={r.aprobado} icono={r.aprobado ? 'logro' : 'examen'} />
        <Texto variante="secundario" style={estilos.centro}>
          {t(`examenes.${r.examen}.t`)}
        </Texto>
        <Texto variante="tituloGrande" color={r.aprobado ? 'ok' : 'alert'} style={[estilos.centro, estilos.pct]} testID="examen-pct">
          {t('examenes.resultado.pct', { pct })}
        </Texto>
        <Texto variante="titulo" style={estilos.centro}>
          {r.aprobado ? t('examenes.resultado.aprobado') : t('examenes.resultado.noAprobado')}
        </Texto>
        <Texto variante="secundario" style={estilos.centro}>
          {t('examenes.resultado.minimo', { pct: Math.round(APROBAR_EXAMEN * 100) })}
        </Texto>
        <View style={estilos.pastillas}>
          <Etiqueta tono={r.aprobado ? 'ok' : 'muted'} icono="tarea" style={estilos.pastilla}>
            {t('examenes.resultado.conteo', { ac: r.ac, er: r.er, nc: r.nc, n })}
          </Etiqueta>
          {r.pts ? (
            <Etiqueta tono="gold" icono="logro" style={estilos.pastilla}>
              {t('examenes.resultado.puntos', { pts: r.pts })}
            </Etiqueta>
          ) : null}
        </View>
        {r.porTiempo ? (
          <Texto variante="secundario" style={[estilos.centro, estilos.conteo]}>
            {t('examenes.resultado.porTiempo')}
          </Texto>
        ) : null}
      </View>
      {final ? (
        <>
          <Mensaje tipo="ok">{t('examenes.resultado.final')}</Mensaje>
          <Boton texto={t('examenes.resultado.verConstancia')} onPress={() => router.push('/aprender/examen/constancia')} testID="ver-constancia" />
        </>
      ) : null}
      <Tarjeta>
        <ResumenNivel />
      </Tarjeta>
      {r.flojos.length ? (
        <>
          <Subtitulo>{t('examenes.resultado.repasar')}</Subtitulo>
          <View style={estilos.chips}>
            {r.flojos
              .map((id) => moduloPorId(id))
              .filter((m) => !!m)
              .map((m) => (
                <Chip
                  key={m.id}
                  texto={m.t}
                  onPress={() => {
                    if (a.disponibleModulo(m.id).ok) router.replace({ pathname: '/aprender/modulo/[id]', params: { id: m.id } });
                  }}
                />
              ))}
          </View>
        </>
      ) : null}
      {filas.length ? (
        <>
          <Subtitulo>{todas ? t('examenes.resultado.todas') : t('examenes.resultado.falladas')}</Subtitulo>
          {filas.map((x) => {
            const bien = x.resp === x.r;
            return (
              <Tarjeta key={x.p}>
                <View style={estilos.repaso}>
                  <Medalla icono={bien ? 'tarea' : 'alerta'} tono={bien ? 'accent' : 'alert'} tamano={MEDIDAS.cuadroIconoChico} relleno />
                  <View style={[estilos.flex, estilos.repasoTexto]}>
                    <Texto variante="secundario">{moduloPorId(x.mod)?.t ?? x.mod}</Texto>
                    <Texto variante="cuerpoFuerte">{x.p}</Texto>
                    <Texto variante="secundario">{t('examenes.resultado.tuRespuesta', { r: tuya(x) })}</Texto>
                    {bien ? null : <Mensaje tipo="ok">{t('examenes.resultado.correcta', { r: x.o[x.r] })}</Mensaje>}
                    <Explicacion>
                      <Texto variante="cuerpo">{x.e}</Texto>
                    </Explicacion>
                  </View>
                </View>
              </Tarjeta>
            );
          })}
        </>
      ) : (
        <Mensaje tipo="ok">{t('examenes.resultado.sinErrores')}</Mensaje>
      )}
      <Boton
        texto={todas ? t('examenes.resultado.verFalladas') : t('examenes.resultado.verTodas')}
        variante="secundario"
        onPress={() => setTodas(!todas)}
        testID="examen-ver-todas"
      />
      <Boton texto={t('examenes.resultado.volver')} onPress={() => router.dismissTo('/aprender')} testID="examen-volver" />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  subnav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACIO.sm, marginBottom: ESPACIO.xs, flexWrap: 'wrap' },
  reloj: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACIO.xs,
    borderRadius: RADIO.pildora,
    paddingHorizontal: ESPACIO.md,
    minHeight: MEDIDAS.toque,
  },
  salida: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.md, marginTop: ESPACIO.sm, marginBottom: ESPACIO.md },
  pregunta: { marginTop: ESPACIO.md, marginBottom: ESPACIO.lg },
  flex: { flex: 1 },
  confirmar: { marginTop: ESPACIO.xs },
  celebracion: { alignItems: 'stretch', paddingTop: ESPACIO.sm, paddingBottom: ESPACIO.lg },
  pastillas: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: ESPACIO.sm, marginTop: ESPACIO.md },
  pastilla: { marginLeft: 0 },
  repaso: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.md },
  repasoTexto: { gap: ESPACIO.xs },
  centro: { textAlign: 'center' },
  pct: { marginVertical: ESPACIO.sm },
  conteo: { marginTop: ESPACIO.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.sm, marginBottom: ESPACIO.sm },
});
