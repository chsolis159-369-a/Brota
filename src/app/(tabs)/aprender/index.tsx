import { useRouter } from 'expo-router';
import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AnuncioNativo } from '@/componentes/AnuncioNativo';
import { MiniaturaModulo, ResumenNivel, useAprendizaje, useTextoMotivoExamen } from '@/componentes/aprender';
import { Boton, Chip, FilaDeslizable, ItemIcono, Medalla, Segmentado } from '@/componentes/controles';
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
import { estrellas } from '@/reglas/test';
import { ESPACIO, useTema } from '@/tema/useTema';

const CATEGORIAS: ('todas' | Exclude<Categoria, 'cannabis'>)[] = ['todas', 'huerta', 'nutricion', 'hidro', 'inerte', 'luz', 'plagas'];

/**
 * Aprender (aprenderHTML del prototipo), D-41 y D-44: el nivel en el bloque destacado con la barra hasta el
 * siguiente nivel; Módulos y Exámenes en un control segmentado; los temas en una fila deslizable, y los módulos
 * como tarjetas con su foto. Lo bloqueado va en el tono más bajo, con candado y la palabra "Bloqueado": el
 * estado no depende solo del color.
 */
export default function Aprender() {
  const { t } = useTranslation();
  const router = useRouter();
  const a = useAprendizaje();
  const motivoModulo = useTextoMotivoModulo();
  const [sec, setSec] = useState<'modulos' | 'examenes'>('modulos');
  const [cat, setCat] = useState<(typeof CATEGORIAS)[number]>('todas');

  const lista = MODULOS.filter((x) => cat === 'todas' || x.cat === cat);

  return (
    <Pantalla titulo={t('titulos.aprender')}>
      <Hero>
        <ResumenNivel />
      </Hero>

      <Segmentado
        opciones={[
          { valor: 'modulos', texto: t('aprender.modulos'), testID: 'sec-modulos' },
          { valor: 'examenes', texto: t('aprender.examenes'), testID: 'sec-examenes' },
        ]}
        valor={sec}
        onCambio={setSec}
      />

      {sec === 'examenes' ? (
        <ListaExamenes />
      ) : (
        <>
          <FilaDeslizable>
            {CATEGORIAS.map((k) => (
              <Chip key={k} texto={t(`categorias.${k}`)} activo={cat === k} onPress={() => setCat(k)} />
            ))}
          </FilaDeslizable>
          {lista.map((mod, i) => {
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
              <Fragment key={mod.id}>
                <TarjetaToque
                  tono={dis.ok ? 'elevada' : 'base'}
                  accessibilityState={{ disabled: !dis.ok }}
                  testID={`modulo-${mod.id}`}
                  onPress={() => {
                    if (dis.ok) router.push({ pathname: '/aprender/modulo/[id]', params: { id: mod.id } });
                    else if (dis.motivo.tipo === 'pro') router.navigate({ pathname: '/plan', params: { origen: 'modulo' } });
                  }}
                  style={estilos.tarjeta}>
                  <View style={estilos.cabezaModulo}>
                    <MiniaturaModulo id={mod.id} icono={mod.cat} bloqueado={!dis.ok} />
                    <View style={[estilos.flex, estilos.textosModulo]}>
                      <View style={estilos.cabeza}>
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
                        ) : null}
                      </View>
                      <Texto variante="secundario">{mod.d}</Texto>
                      {dis.ok ? null : (
                        <Etiqueta icono="bloqueado" style={estilos.etiquetaBloqueo}>
                          {t('aprender.bloqueado')}
                        </Etiqueta>
                      )}
                    </View>
                  </View>
                  <Texto variante="etiqueta" color={apr ? 'ok' : 'muted'}>
                    {estado}
                  </Texto>
                  {dis.ok ? <Barra valor={hecho ? pts / MAX_PTS_MODULO : 0} /> : null}
                </TarjetaToque>
                {i === 2 ? <AnuncioNativo /> : null}
              </Fragment>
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
      <Tarjeta>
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
  cabezaModulo: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.md },
  textosModulo: { gap: ESPACIO.xxs },
  etiquetaBloqueo: { alignSelf: 'flex-start', marginLeft: 0, marginTop: ESPACIO.xs },
  flex: { flex: 1 },
  tarjeta: { gap: ESPACIO.xs },
  titulo: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, flexWrap: 'wrap' },
  encoger: { flexShrink: 1 },
  estrellas: { letterSpacing: ESPACIO.xxs },
});
