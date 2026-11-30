import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ResumenNivel, useAprendizaje, useTextoMotivoExamen } from '@/componentes/aprender';
import { Boton, Chip, Fila, ItemIcono, Medalla } from '@/componentes/controles';
import { Etiqueta } from '@/componentes/Etiqueta';
import { Barra } from '@/componentes/graficos';
import { Hero } from '@/componentes/Hero';
import { useTextoMotivoModulo } from '@/componentes/hoy';
import { Icono } from '@/componentes/Icono';
import { Pantalla } from '@/componentes/Pantalla';
import { Tarjeta, TarjetaToque } from '@/componentes/Tarjeta';
import { Texto } from '@/componentes/Texto';
import { MODULOS } from '@/contenido';
import type { Categoria } from '@/contenido/tipos';
import { EXAMENES, moduloAprobado } from '@/reglas/aprendizaje';
import { APROBAR_EXAMEN, MAX_PTS_MODULO } from '@/reglas/dominio';
import { NIVELES } from '@/reglas/niveles';
import { estrellas } from '@/reglas/test';
import { TAMANO_ICONO } from '@/tema/iconos';
import { ESPACIO, RADIO, useTema } from '@/tema/useTema';

const CATEGORIAS: ('todas' | Exclude<Categoria, 'cannabis'>)[] = ['todas', 'huerta', 'nutricion', 'hidro', 'inerte', 'luz', 'plagas'];

/**
 * Aprender (aprenderHTML del prototipo), D-41: el nivel en el bloque destacado, los niveles en píldoras (los
 * alcanzados con tilde), y los módulos y exámenes como tarjetas con su cuadro de ícono. Lo bloqueado va en el
 * tono más bajo, con candado y la palabra "Bloqueado": el estado no depende solo del color.
 */
export default function Aprender() {
  const { t } = useTranslation();
  const { c } = useTema();
  const router = useRouter();
  const a = useAprendizaje();
  const motivoModulo = useTextoMotivoModulo();
  const [sec, setSec] = useState<'modulos' | 'examenes'>('modulos');
  const [cat, setCat] = useState<(typeof CATEGORIAS)[number]>('todas');

  const { nivel } = a;
  const lista = MODULOS.filter((x) => cat === 'todas' || x.cat === cat);

  return (
    <Pantalla titulo={t('titulos.aprender')}>
      <Hero>
        <ResumenNivel />
      </Hero>

      <View style={estilos.niveles}>
        {NIVELES.map((n, k) => {
          const alcanzado = nivel.idx >= k;
          return (
            <View key={n.t} style={[estilos.nv, { backgroundColor: alcanzado ? c.accentSoft : c.surfaceAlt }]}>
              {alcanzado ? <Icono nombre="check" color={c.accent} tamano={TAMANO_ICONO.chico} /> : null}
              <Texto variante="etiqueta" color={alcanzado ? 'fg' : 'muted'}>
                {t('aprender.nivelChip', { t: t(`niveles.${n.t}`), min: n.min })}
              </Texto>
            </View>
          );
        })}
      </View>

      <Fila>
        <Chip texto={t('aprender.modulos')} activo={sec === 'modulos'} onPress={() => setSec('modulos')} testID="sec-modulos" />
        <Chip texto={t('aprender.examenes')} activo={sec === 'examenes'} onPress={() => setSec('examenes')} testID="sec-examenes" />
      </Fila>

      {sec === 'examenes' ? (
        <ListaExamenes />
      ) : (
        <>
          <Fila>
            {CATEGORIAS.map((k) => (
              <Chip key={k} texto={t(`categorias.${k}`)} activo={cat === k} onPress={() => setCat(k)} />
            ))}
          </Fila>
          {lista.map((mod) => {
            const dis = a.disponibleModulo(mod.id);
            const prog = a.datos.progreso[mod.id];
            const hecho = prog !== undefined;
            const apr = moduloAprobado(a.datos.progreso, mod.id);
            const pts = prog?.mejorPuntos ?? 0;
            const estado = dis.ok
              ? hecho
                ? (apr ? t('aprender.aprobadoPrefijo') : t('aprender.sinAprobarPrefijo')) + t('aprender.mejor', { pts, max: MAX_PTS_MODULO })
                : t('aprender.sinIntentar', { max: MAX_PTS_MODULO })
              : motivoModulo(dis.motivo);
            return (
              <TarjetaToque
                key={mod.id}
                tono={dis.ok ? 'elevada' : 'base'}
                accessibilityState={{ disabled: !dis.ok }}
                testID={`modulo-${mod.id}`}
                onPress={() => {
                  if (dis.ok) router.push({ pathname: '/aprender/modulo/[id]', params: { id: mod.id } });
                  else if (dis.motivo.tipo === 'pro') router.navigate('/plan');
                }}
                style={estilos.tarjeta}>
                <View style={estilos.cabeza}>
                  <Medalla icono={dis.ok ? mod.cat : 'bloqueado'} tono={dis.ok ? 'accent' : 'neutro'} relleno={apr} />
                  <View style={[estilos.titulo, estilos.flex]}>
                    <Texto variante="subtitulo" color={dis.ok ? 'fg' : 'muted'} style={estilos.encoger}>
                      {mod.t}
                    </Texto>
                    {mod.pro ? <Etiqueta tono="gold">{t('comun.pro')}</Etiqueta> : null}
                  </View>
                  {dis.ok ? (
                    <Texto variante="cuerpo" color="gold" style={estilos.estrellas}>
                      {estrellas(hecho ? prog.mejorAciertos : 0)}
                    </Texto>
                  ) : (
                    <Etiqueta icono="bloqueado" style={estilos.sinMargen}>
                      {t('aprender.bloqueado')}
                    </Etiqueta>
                  )}
                </View>
                <Texto variante="secundario">{mod.d}</Texto>
                <Texto variante="etiqueta" color={apr ? 'ok' : 'muted'}>
                  {estado}
                </Texto>
                {dis.ok ? <Barra valor={hecho ? pts / MAX_PTS_MODULO : 0} /> : null}
              </TarjetaToque>
            );
          })}
          <Boton texto={t('aprender.glosario')} variante="secundario" icono="glosario" onPress={() => router.push('/aprender/glosario')} testID="glosario" />
        </>
      )}
    </Pantalla>
  );
}

/** Lista de exámenes (examenesListaHTML del prototipo). */
function ListaExamenes() {
  const { t } = useTranslation();
  const { c } = useTema();
  const router = useRouter();
  const a = useAprendizaje();
  const motivo = useTextoMotivoExamen();
  return (
    <>
      <Tarjeta tono="alta">
        <ItemIcono icono="examen" titulo={t('examenes.titulo')} texto={t('examenes.intro', { pct: Math.round(APROBAR_EXAMEN * 100) })} />
      </Tarjeta>
      {EXAMENES.map((ex) => {
        const d = a.disponibleExamen(ex);
        const reg = a.datos.examenes[ex.id];
        const apr = !!reg?.aprobado;
        const abierto = d.ok || apr;
        const estado = apr
          ? t('examenes.estadoAprobado', { pct: Math.round(reg.mejor * 100) })
          : reg?.mejor
            ? t('examenes.estadoMejor', { pct: Math.round(reg.mejor * 100) }) + (d.ok ? '' : ' · ' + motivo(d.motivo))
            : d.ok
              ? t('examenes.estadoDisponible')
              : motivo(d.motivo);
        return (
          <TarjetaToque
            key={ex.id}
            tono={abierto ? 'elevada' : 'base'}
            testID={`examen-${ex.id}`}
            onPress={() => router.push({ pathname: '/aprender/examen/[id]', params: { id: ex.id } })}
            style={estilos.tarjeta}>
            <View style={estilos.cabeza}>
              <Medalla icono={apr ? 'logro' : ex.pro ? 'pro' : abierto ? 'examen' : 'bloqueado'} tono={abierto ? (apr ? 'gold' : 'accent') : 'neutro'} relleno={apr} />
              <View style={[estilos.titulo, estilos.flex]}>
                <Texto variante="subtitulo" color={abierto ? 'fg' : 'muted'} style={estilos.encoger}>
                  {t(`examenes.${ex.id}.t`)}
                </Texto>
                {ex.pro ? <Etiqueta tono="gold">{t('comun.pro')}</Etiqueta> : null}
              </View>
              {apr ? <Icono nombre="puntos" color={c.gold} relleno /> : <Icono nombre="ir" color={c.muted} />}
            </View>
            <Texto variante="secundario">{t(`examenes.${ex.id}.d`)}</Texto>
            <Texto variante="etiqueta" color={apr ? 'ok' : 'muted'}>
              {estado}
            </Texto>
          </TarjetaToque>
        );
      })}
    </>
  );
}

const estilos = StyleSheet.create({
  cabeza: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACIO.md },
  niveles: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.sm, marginBottom: ESPACIO.md },
  nv: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACIO.xs,
    borderRadius: RADIO.pildora,
    paddingHorizontal: ESPACIO.md,
    paddingVertical: ESPACIO.xs,
  },
  flex: { flex: 1 },
  sinMargen: { marginLeft: 0 },
  tarjeta: { gap: ESPACIO.xs },
  titulo: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, flexWrap: 'wrap' },
  encoger: { flexShrink: 1 },
  estrellas: { letterSpacing: ESPACIO.xxs },
});
