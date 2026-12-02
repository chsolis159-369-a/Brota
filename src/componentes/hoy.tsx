import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { moduloPorId } from '@/contenido';
import type { Tarea } from '@/reglas/actividad';
import { LOGROS, type IdLogro, type MotivoModulo, type Recomendacion } from '@/reglas/aprendizaje';
import { nivelPorPuntos } from '@/reglas/niveles';
import { descripcionClima, URL_OPEN_METEO } from '@/servicios/clima';
import { abrirEnlace } from '@/servicios/enlaces';
import { useClima } from '@/store/clima';
import { useLetraGrande } from '@/store/preferencias';
import { TAMANO_ICONO } from '@/tema/iconos';
import { FUENTES } from '@/tema/tipografia';
import { ESPACIO, MEDIDAS, RADIO, superficie, TRAZO, useTema } from '@/tema/useTema';

import { Boton, Desplegable, Explicacion, Medalla } from './controles';
import { Enlace } from './Enlace';
import { LineasCargando, Vacio } from './estados';
import { Icono } from './Icono';
import { Presionable } from './Presionable';
import { Tarjeta } from './Tarjeta';
import { Texto } from './Texto';

/** Texto del motivo de bloqueo de un módulo. */
export function useTextoMotivoModulo() {
  const { t } = useTranslation();
  return (m: MotivoModulo): string => {
    switch (m.tipo) {
      case 'puntos':
        return t('motivos.puntos', { nivel: t(`niveles.${nivelPorPuntos(m.req).t}`), req: m.req });
      case 'pre':
        return t('motivos.pre', { lista: m.ids.map((id) => moduloPorId(id)?.t ?? id).join(', ') });
      default:
        return t(`motivos.${m.tipo}`);
    }
  };
}

/**
 * Fila de tarea del día (.task). Se marca y desmarca; hecha, se tacha y el casillero se llena. Desde D-44 las
 * tareas van todas en una tarjeta, separadas por una línea sutil (`primera` no la lleva).
 */
export function FilaTarea({ tarea, onPress, primera = false }: { tarea: Tarea; onPress: () => void; primera?: boolean }) {
  const { t } = useTranslation();
  const { c } = useTema();
  // Con letra grande la píldora de puntos va debajo del texto: al lado lo dejaba sin ancho (D-44).
  const apilar = useLetraGrande();
  const texto = t(`tareas.${tarea.tipo}`, { nombre: tarea.cultivoNombre });
  const puntos = (
    <View style={[estilos.pts, apilar ? estilos.ptsApilado : null, { backgroundColor: tarea.hecha ? c.surface : c.accentSoft }]}>
      <Texto variante="etiqueta" color="accent">
        {t('tareas.puntos', { pts: tarea.puntos, dificultad: t(`tareas.dificultad.${tarea.dificultad}`) })}
      </Texto>
    </View>
  );
  return (
    <Presionable
      onPress={onPress}
      testID={`tarea-${tarea.id}`}
      escala="tarjeta"
      accessibilityRole="checkbox"
      accessibilityState={{ checked: tarea.hecha }}
      accessibilityLabel={`${texto}. ${t('tareas.puntos', { pts: tarea.puntos, dificultad: t(`tareas.dificultad.${tarea.dificultad}`) })}`}
      style={[estilos.tarea, primera ? null : { borderTopWidth: TRAZO.fino, borderTopColor: c.border }]}>
      <View style={[estilos.check, { borderColor: c.accent, backgroundColor: tarea.hecha ? c.accent : 'transparent' }]}>
        {tarea.hecha ? <Icono nombre="check" color={c.sobreAccent} tamano={TAMANO_ICONO.chico} /> : null}
      </View>
      <View style={[estilos.flex, apilar ? estilos.textoApilado : estilos.textoEnFila]}>
        <Texto variante="cuerpo" color={tarea.hecha ? 'muted' : 'fg'} style={[estilos.encoger, tarea.hecha ? estilos.tachado : null]}>
          {texto}
        </Texto>
        {puntos}
      </View>
    </Presionable>
  );
}

/** Tareas de hoy en una sola tarjeta (D-44), una debajo de la otra. */
export function ListaTareas({ tareas, alternar }: { tareas: Tarea[]; alternar: (id: string) => void }) {
  return (
    <Tarjeta style={estilos.listaTareas}>
      {tareas.map((tarea, i) => (
        <FilaTarea key={tarea.id} tarea={tarea} primera={i === 0} onPress={() => alternar(tarea.id)} />
      ))}
    </Tarjeta>
  );
}

/** Grilla de logros (.badges): los obtenidos en dorado con el trofeo relleno; los que faltan, en el tono base con candado. */
export function Logros({ obtenidos }: { obtenidos: Record<IdLogro, boolean> }) {
  const { t } = useTranslation();
  const { c } = useTema();
  return (
    <View style={estilos.badges}>
      {LOGROS.map((id) => {
        const ok = obtenidos[id];
        return (
          <View
            key={id}
            accessible
            accessibilityState={{ checked: ok }}
            style={[estilos.badge, ok ? { backgroundColor: c.goldSoft, borderColor: c.goldSoft } : superficie(c, 'base')]}>
            <Icono nombre={ok ? 'logro' : 'bloqueado'} color={ok ? c.gold : c.muted} relleno={ok} />
            <Texto variante={ok ? 'cuerpoFuerte' : 'secundario'} color={ok ? 'fg' : 'muted'} style={estilos.flex}>
              {t(`logros.${id}`)}
            </Texto>
          </View>
        );
      })}
    </View>
  );
}

/**
 * Clima y consejo del día (consejoHTML del prototipo). `compacto` (D-44, Agente): el clima de hoy en una
 * tarjeta corta, sin la ciudad ni el pronóstico de los próximos días, y el consejo aparte, con el "Por qué:"
 * plegado (se abre al tocarlo).
 */
/** Crédito de los datos del clima junto al pronóstico, como pide su licencia CC BY 4.0 (D-51). */
function FuenteClima() {
  const { t } = useTranslation();
  return <Enlace texto={t('clima.fuente')} onPress={() => void abrirEnlace(URL_OPEN_METEO)} testID="clima-fuente" />;
}

export function ClimaConsejo({ ahora, compacto = false }: { ahora: Date; compacto?: boolean }) {
  const { t } = useTranslation();
  const { c } = useTema();
  const { clima, ciudad, cargando } = useClima();
  const tips = t('tips', { returnObjects: true }) as string[];
  const porque = t('tipsPorque', { returnObjects: true }) as string[];
  const dias = t('clima.diasSemana', { returnObjects: true }) as string[];
  const i = ahora.getDate() % tips.length;
  const tip = tips[i];
  if (compacto) {
    return (
      <>
        <Tarjeta>
          {clima ? (
            <>
              <View style={estilos.climaFila} accessible>
                <Medalla icono={descripcionClima(clima.hoy.codigo)} tono="info" />
                <View style={estilos.flex}>
                  <View style={estilos.climaCompacto}>
                    <Texto variante="numero">{t('clima.grados', { t: clima.hoy.t })}</Texto>
                    <Texto variante="cuerpo">{t(`clima.desc.${descripcionClima(clima.hoy.codigo)}`)}</Texto>
                  </View>
                  <Texto variante="secundario">{t('clima.lluviaViento', { lluvia: clima.hoy.lluvia, viento: clima.hoy.viento })}</Texto>
                </View>
              </View>
              <FuenteClima />
            </>
          ) : cargando ? (
            <LineasCargando />
          ) : (
            <Vacio icono="nublado">{t('clima.sinPronostico')}</Vacio>
          )}
        </Tarjeta>
        <Explicacion icono="consejo">
          <Texto variante="cuerpo">
            <Texto variante="cuerpoFuerte" color="accent">
              {t('clima.consejoDelDia')}
            </Texto>{' '}
            {tip}
          </Texto>
          {porque[i] ? (
            <View style={[estilos.porqueCompacto, { borderTopColor: c.border }]}>
              <Desplegable
                cabecera={
                  <Texto variante="cuerpoFuerte" color="accent">
                    {t('clima.porQue')}
                  </Texto>
                }
                testID="consejo-porque">
                <Texto variante="secundario" color="fg" style={estilos.porqueTexto}>
                  {porque[i]}
                </Texto>
              </Desplegable>
            </View>
          ) : null}
        </Explicacion>
      </>
    );
  }
  return (
    <Tarjeta>
      {clima ? (
        <>
          <View style={estilos.climaFila}>
            <Medalla icono={descripcionClima(clima.hoy.codigo)} tono="info" />
            <View style={estilos.flex}>
              <Texto variante="secundario">{t('clima.hoyEn', { ciudad })}</Texto>
              <View style={estilos.climaGrados}>
                <Texto variante="numeroGrande">{t('clima.grados', { t: clima.hoy.t })}</Texto>
                <Texto variante="secundario">{t(`clima.desc.${descripcionClima(clima.hoy.codigo)}`)}</Texto>
              </View>
            </View>
          </View>
          <Texto variante="secundario">{t('clima.lluviaViento', { lluvia: clima.hoy.lluvia, viento: clima.hoy.viento })}</Texto>
          <Texto variante="secundario" style={estilos.dias}>
            {clima.dias
              .map((d) => t('clima.dia', { dia: dias[new Date(d.fecha + 'T12:00:00').getDay()], t: t('clima.grados', { t: d.max }), lluvia: d.lluvia }))
              .join(' · ')}
          </Texto>
          <FuenteClima />
        </>
      ) : (
        cargando ? <LineasCargando /> : <Vacio icono="nublado">{t('clima.sinPronostico')}</Vacio>
      )}
      <Explicacion icono="consejo">
        <Texto variante="cuerpo">
          <Texto variante="cuerpoFuerte">{t('clima.consejoDelDia')}</Texto> {tip}
        </Texto>
        {porque[i] ? (
          <Texto variante="secundario" color="fg" style={estilos.porque}>
            <Texto variante="secundario" color="fg" style={estilos.negrita}>
              {t('clima.porQue')}
            </Texto>{' '}
            {porque[i]}
          </Texto>
        ) : null}
      </Explicacion>
    </Tarjeta>
  );
}

/**
 * Tarjetas de recomendación de Hoy (recomendacionHTML del prototipo). Desde D-44 el módulo para empezar y el
 * recomendado para tu forma de cultivar van en una sola tarjeta: arriba el que se puede empezar y, si el
 * recomendado todavía está bloqueado, una línea con candado debajo que dice cuál es y cuándo se desbloquea.
 */
export function TarjetasRecomendacion({ r, intentado }: { r: Recomendacion; intentado: (id: string) => boolean }) {
  const { t } = useTranslation();
  const { c } = useTema();
  const router = useRouter();
  const motivo = useTextoMotivoModulo();
  const empezar = (id: string) => (
    <Boton
      texto={intentado(id) ? t('recomendacion.retomar') : t('recomendacion.empezar')}
      onPress={() => router.navigate({ pathname: '/aprender/modulo/[id]', params: { id } })}
      flecha
      style={estilos.botonTarjeta}
      testID={`empezar-${id}`}
    />
  );
  // El que se puede empezar: el recomendado si está libre; si no, otro módulo libre.
  const principal = r.propio?.disponible.ok
    ? { etiqueta: t('recomendacion.propio'), modulo: r.propio.modulo }
    : r.otro
      ? { etiqueta: t(`recomendacion.${r.otro.titulo}`), modulo: r.otro.modulo }
      : r.propio
        ? { etiqueta: t('recomendacion.propio'), modulo: r.propio.modulo }
        : null;
  const bloqueado = r.propio && !r.propio.disponible.ok ? { modulo: r.propio.modulo, motivo: motivo(r.propio.disponible.motivo) } : null;
  return (
    <>
      {principal ? (
        <Tarjeta style={estilos.recomendacion}>
          <Texto variante="etiqueta" color="accent">
            {principal.etiqueta}
          </Texto>
          <Texto variante="subtitulo">{principal.modulo.t}</Texto>
          <Texto variante="secundario">{principal.modulo.d}</Texto>
          {bloqueado && principal.modulo.id === bloqueado.modulo.id ? (
            // Solo está el recomendado y está bloqueado: el motivo, como en el prototipo.
            <View style={[estilos.bloqueo, { backgroundColor: c.surfaceAlt }]}>
              <Icono nombre="bloqueado" color={c.muted} tamano={TAMANO_ICONO.chico} />
              <Texto variante="secundario" style={estilos.flex}>
                {t('recomendacion.bloqueado', { motivo: bloqueado.motivo })}
              </Texto>
            </View>
          ) : (
            empezar(principal.modulo.id)
          )}
          {bloqueado && principal.modulo.id !== bloqueado.modulo.id ? (
            <View style={[estilos.pendiente, { borderTopColor: c.border }]} accessible>
              <Icono nombre="bloqueado" color={c.muted} tamano={TAMANO_ICONO.chico} />
              <Texto variante="secundario" style={estilos.flex}>
                {`${t('recomendacion.propio')}: ${bloqueado.modulo.t} · ${bloqueado.motivo}`}
              </Texto>
            </View>
          ) : null}
        </Tarjeta>
      ) : null}
      {r.examen ? (
        <Tarjeta style={estilos.recomendacion}>
          <Texto variante="etiqueta" color="accent">
            {t('recomendacion.yaPodesRendir')}
          </Texto>
          <Texto variante="subtitulo">{t(`examenes.${r.examen.id}.t`)}</Texto>
          <Texto variante="secundario">{t(`examenes.${r.examen.id}.d`)}</Texto>
          <Boton
            texto={t('recomendacion.verExamen')}
            variante="secundario"
            flecha
            onPress={() => router.navigate({ pathname: '/aprender/examen/[id]', params: { id: r.examen!.id } })}
            style={estilos.botonTarjeta}
          />
        </Tarjeta>
      ) : null}
    </>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  listaTareas: { paddingVertical: ESPACIO.xs },
  tarea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACIO.md,
    paddingVertical: ESPACIO.md,
    minHeight: MEDIDAS.botonPrincipal,
  },
  check: {
    width: MEDIDAS.casilla,
    height: MEDIDAS.casilla,
    borderRadius: RADIO.pildora,
    borderWidth: TRAZO.anillo,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  tachado: { textDecorationLine: 'line-through' },
  pts: { flexShrink: 0, borderRadius: RADIO.pildora, paddingHorizontal: ESPACIO.sm, paddingVertical: ESPACIO.xs },
  ptsApilado: { alignSelf: 'flex-start' },
  textoEnFila: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.md },
  textoApilado: { gap: ESPACIO.xs },
  encoger: { flexShrink: 1, flexGrow: 1 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.sm },
  badge: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACIO.sm,
    borderWidth: TRAZO.fino,
    borderRadius: RADIO.tarjeta,
    padding: ESPACIO.md,
    minHeight: MEDIDAS.botonPrincipal,
  },
  climaFila: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.md },
  climaCompacto: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: ESPACIO.sm },
  porqueCompacto: { borderTopWidth: TRAZO.fino, marginTop: ESPACIO.sm },
  porqueTexto: { paddingBottom: ESPACIO.sm },
  climaGrados: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: ESPACIO.md },
  dias: { marginTop: ESPACIO.sm },
  porque: { marginTop: ESPACIO.sm },
  negrita: { fontFamily: FUENTES.textoBold },
  recomendacion: { gap: ESPACIO.xs },
  bloqueo: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.sm, borderRadius: RADIO.interno, padding: ESPACIO.md, marginTop: ESPACIO.sm },
  pendiente: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.sm, borderTopWidth: TRAZO.fino, paddingTop: ESPACIO.md, marginTop: ESPACIO.md },
  botonTarjeta: { marginTop: ESPACIO.sm, marginBottom: 0 },
});
