import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { moduloPorId } from '@/contenido';
import type { Tarea } from '@/reglas/actividad';
import { LOGROS, type IdLogro, type MotivoModulo, type Recomendacion } from '@/reglas/aprendizaje';
import { nivelPorPuntos } from '@/reglas/niveles';
import { descripcionClima } from '@/servicios/clima';
import { useClima } from '@/store/clima';
import { TAMANO_ICONO } from '@/tema/iconos';
import { FUENTES } from '@/tema/tipografia';
import { ESPACIO, MEDIDAS, RADIO, superficie, TRAZO, useTema } from '@/tema/useTema';

import { Boton, Explicacion, Medalla } from './controles';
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

/** Fila de tarea del día (.task). Se marca y desmarca; hecha, pasa al chip suave y se tacha. */
export function FilaTarea({ tarea, onPress }: { tarea: Tarea; onPress: () => void }) {
  const { t } = useTranslation();
  const { c } = useTema();
  const texto = t(`tareas.${tarea.tipo}`, { nombre: tarea.cultivoNombre });
  return (
    <Presionable
      onPress={onPress}
      testID={`tarea-${tarea.id}`}
      escala="tarjeta"
      accessibilityRole="checkbox"
      accessibilityState={{ checked: tarea.hecha }}
      accessibilityLabel={`${texto}. ${t('tareas.puntos', { pts: tarea.puntos, dificultad: t(`tareas.dificultad.${tarea.dificultad}`) })}`}
      style={[estilos.tarea, superficie(c), tarea.hecha ? { backgroundColor: c.accentSoft, borderColor: c.accentSoft } : null]}>
      <View style={[estilos.check, { borderColor: c.accent, backgroundColor: tarea.hecha ? c.accent : 'transparent' }]}>
        {tarea.hecha ? <Icono nombre="check" color={c.sobreAccent} tamano={TAMANO_ICONO.chico} /> : null}
      </View>
      <Texto
        variante="cuerpo"
        color={tarea.hecha ? 'muted' : 'fg'}
        style={[estilos.flex, tarea.hecha ? estilos.tachado : null]}>
        {texto}
      </Texto>
      <View style={[estilos.pts, { backgroundColor: tarea.hecha ? c.surface : c.accentSoft }]}>
        <Texto variante="etiqueta" color="accent">
          {t('tareas.puntos', { pts: tarea.puntos, dificultad: t(`tareas.dificultad.${tarea.dificultad}`) })}
        </Texto>
      </View>
    </Presionable>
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

/** Clima y consejo del día (consejoHTML del prototipo). */
export function ClimaConsejo({ ahora }: { ahora: Date }) {
  const { t } = useTranslation();
  const { clima, ciudad, cargando } = useClima();
  const tips = t('tips', { returnObjects: true }) as string[];
  const porque = t('tipsPorque', { returnObjects: true }) as string[];
  const dias = t('clima.diasSemana', { returnObjects: true }) as string[];
  const i = ahora.getDate() % tips.length;
  const tip = tips[i];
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

/** Tarjetas de recomendación de Hoy (recomendacionHTML del prototipo). */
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
  return (
    <>
      {r.propio ? (
        <Tarjeta style={estilos.recomendacion}>
          <Texto variante="etiqueta" color="accent">
            {t('recomendacion.propio')}
          </Texto>
          <Texto variante="subtitulo">{r.propio.modulo.t}</Texto>
          <Texto variante="secundario">{r.propio.modulo.d}</Texto>
          {r.propio.disponible.ok ? (
            empezar(r.propio.modulo.id)
          ) : (
            <View style={[estilos.bloqueo, { backgroundColor: c.surfaceAlt }]}>
              <Icono nombre="bloqueado" color={c.muted} tamano={TAMANO_ICONO.chico} />
              <Texto variante="secundario" style={estilos.flex}>
                {t('recomendacion.bloqueado', { motivo: motivo(r.propio.disponible.motivo) })}
              </Texto>
            </View>
          )}
        </Tarjeta>
      ) : null}
      {r.otro ? (
        <Tarjeta style={estilos.recomendacion}>
          <Texto variante="etiqueta" color="accent">
            {t(`recomendacion.${r.otro.titulo}`)}
          </Texto>
          <Texto variante="subtitulo">{r.otro.modulo.t}</Texto>
          <Texto variante="secundario">{r.otro.modulo.d}</Texto>
          {empezar(r.otro.modulo.id)}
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
  tarea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACIO.md,
    borderRadius: RADIO.tarjeta,
    paddingVertical: ESPACIO.md,
    paddingHorizontal: ESPACIO.md,
    marginBottom: ESPACIO.sm,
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
  climaGrados: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: ESPACIO.md },
  dias: { marginTop: ESPACIO.sm },
  porque: { marginTop: ESPACIO.sm },
  negrita: { fontFamily: FUENTES.textoBold },
  recomendacion: { gap: ESPACIO.xs },
  bloqueo: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.sm, borderRadius: RADIO.interno, padding: ESPACIO.md, marginTop: ESPACIO.sm },
  botonTarjeta: { marginTop: ESPACIO.sm, marginBottom: 0 },
});
