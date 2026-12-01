import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { CANNABIS_HABILITADO } from '@/config/flags';
import { MODULOS, moduloPorId } from '@/contenido';
import { imagenModulo } from '@/contenido/imagenesModulos';
import {
  EXAMENES,
  examenDisponible,
  moduloAprobado,
  moduloDisponible,
  modulosDelPlan,
  type Examen,
  type MotivoExamen,
} from '@/reglas/aprendizaje';
import { INTENTOS_DIA } from '@/reglas/dominio';
import { NIVELES, progresoNivel } from '@/reglas/niveles';
import { examenFinalAprobado, puntosTotales } from '@/reglas/puntos';
import { useApp } from '@/store/app';
import { useDatos } from '@/store/datos';
import { TAMANO_ICONO, type NombreIcono } from '@/tema/iconos';
import { OPACIDAD } from '@/tema/movimiento';
import { ESPACIO, MEDIDAS, RADIO, TRAZO, useTema } from '@/tema/useTema';

import { Boton, Medalla, PildoraVolver } from './controles';
import { Etiqueta } from './Etiqueta';
import { Barra } from './graficos';
import { useEnHero } from './Hero';
import { Icono } from './Icono';
import { Texto } from './Texto';

/** Estado de aprendizaje calculado: puntos, nivel y funciones de disponibilidad. */
export function useAprendizaje() {
  const datos = useDatos();
  const plan = useApp((s) => s.plan);
  const puntos = puntosTotales(datos);
  const finalAprobado = examenFinalAprobado(datos.examenes);
  const contexto = { plan, puntos, progreso: datos.progreso, examenes: datos.examenes, cannabisHabilitado: CANNABIS_HABILITADO };
  return {
    datos,
    plan,
    puntos,
    nivel: progresoNivel(puntos, finalAprobado),
    disponibleModulo: (id: string) => {
      const m = moduloPorId(id);
      return m ? moduloDisponible(m, contexto, MODULOS) : ({ ok: false, motivo: { tipo: 'cannabis' } } as const);
    },
    disponibleExamen: (ex: Examen) => examenDisponible(ex, contexto, MODULOS),
    examenesAprobados: EXAMENES.filter((x) => datos.examenes[x.id]?.aprobado).length,
  };
}

/** Texto del motivo por el que un examen no está disponible. */
export function useTextoMotivoExamen() {
  const { t } = useTranslation();
  return (m: MotivoExamen): string => {
    switch (m.tipo) {
      case 'pro':
        return t('examenes.motivos.pro');
      case 'preExamenes':
        return t('examenes.motivos.preExamenes', { lista: m.ids.map((id) => t(`examenes.${id}.t`)).join(', ') });
      case 'modulos':
        return t('examenes.motivos.modulos', { lista: m.ids.map((id) => moduloPorId(id)?.t ?? id).join(', ') });
      case 'agotado':
        return t('examenes.motivos.agotado', { n: INTENTOS_DIA });
    }
  };
}

/**
 * Nivel, puntos, barra hasta el siguiente nivel y módulos y exámenes aprobados. Va en el bloque destacado
 * de Aprender y, desde D-40, también en el resultado de un examen. Desde D-44 la barra lleva debajo el nivel
 * actual y el siguiente con sus puntos ("Inexperto · 0" y "Aprendiz · 60"), en lugar de la fila de seis
 * píldoras de niveles.
 */
export function ResumenNivel() {
  const { t } = useTranslation();
  const { c } = useTema();
  const router = useRouter();
  const enHero = useEnHero();
  const a = useAprendizaje();
  const { nivel, puntos } = a;
  const prox = NIVELES[nivel.idx + 1];
  const m = nivel.mensaje;
  const textoNivel =
    m.tipo === 'pendiente'
      ? t('aprender.pendiente')
      : m.tipo === 'faltan'
        ? t('aprender.faltan', { n: m.puntos, nivel: t(`niveles.${m.nivel}`) }) + (m.hastaMaestro ? t('aprender.hastaMaestro') : '') + '.'
        : t('aprender.maximo');
  const delPlan = modulosDelPlan(MODULOS, a.plan);
  const aprobados = delPlan.filter((x) => moduloAprobado(a.datos.progreso, x.id)).length;
  return (
    <>
      <View style={estilos.nivel}>
        <View style={estilos.encoger}>
          <Texto variante="secundario">{t('aprender.tuNivel')}</Texto>
          <Texto variante="titulo">
            {t(`niveles.${nivel.nivel.t}`)}
          </Texto>
        </View>
        <Texto variante="cuerpo">
          <Texto variante="numero">{String(puntos)}</Texto> {t('aprender.pts')}
        </Texto>
      </View>
      <Barra valor={nivel.pct / 100} />
      <View style={estilos.extremos}>
        <Texto variante="etiqueta" color="muted">
          {t('aprender.nivelChip', { t: t(`niveles.${nivel.nivel.t}`), min: nivel.nivel.min })}
        </Texto>
        {prox ? (
          <Texto variante="etiqueta" color="muted" style={estilos.derecha}>
            {t('aprender.nivelChip', { t: t(`niveles.${prox.t}`), min: prox.min })}
          </Texto>
        ) : null}
      </View>
      <View style={[estilos.divisor, { backgroundColor: enHero ? c.heroRiel : c.border }]} />
      <Texto variante="secundario">{textoNivel}</Texto>
      {m.tipo === 'pendiente' && a.plan !== 'pro' ? (
        // Aviso de Maestro pendiente: punto de paywall (D-47).
        <Boton
          texto={t('planes.verPlanes')}
          variante="secundario"
          icono="pro"
          onPress={() => router.navigate({ pathname: '/plan', params: { origen: 'maestro' } })}
          style={estilos.botonPlanes}
          testID="maestro-ver-planes"
        />
      ) : null}
      <Texto variante="secundario" style={estilos.resumen}>
        {t('aprender.resumen', { a: aprobados, n: delPlan.length, e: a.examenesAprobados, t: EXAMENES.length })}
      </Texto>
    </>
  );
}

/**
 * Portada de la lección (D-44): la foto del módulo a todo el ancho, entre el bloque destacado y el título de
 * la lección, con radio 16 y el borde sutil de las tarjetas. Es decorativa: el lector de pantalla la saltea.
 */
export function PortadaModulo({ id }: { id: string }) {
  const { c } = useTema();
  const imagen = imagenModulo(id);
  if (!imagen) return null;
  return (
    <Image
      source={imagen}
      style={[estilos.portada, { borderColor: c.border, backgroundColor: c.surfaceAlt }]}
      contentFit="cover"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={`portada-${id}`}
    />
  );
}

/**
 * Miniatura del módulo en la lista de Aprender (D-44): la foto en un cuadrado de 72 con radio 12, en lugar del
 * cuadro de ícono. Si el módulo está bloqueado, la foto se atenúa y lleva un candado encima (además de la
 * etiqueta "Bloqueado": el estado no depende solo de la imagen). Sin foto, el cuadro de ícono de siempre.
 */
export function MiniaturaModulo({ id, icono, bloqueado = false }: { id: string; icono: NombreIcono; bloqueado?: boolean }) {
  const { c } = useTema();
  const imagen = imagenModulo(id);
  if (!imagen) return <Medalla icono={bloqueado ? 'bloqueado' : icono} tono={bloqueado ? 'neutro' : 'accent'} />;
  return (
    <View style={[estilos.miniatura, { backgroundColor: c.surfaceAlt }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={imagen} style={[estilos.miniaturaFoto, bloqueado ? estilos.atenuada : null]} contentFit="cover" accessible={false} />
      {bloqueado ? (
        <View style={[StyleSheet.absoluteFill, estilos.sobreFoto]}>
          <View style={[estilos.candado, { backgroundColor: c.surface }]}>
            <Icono nombre="bloqueado" color={c.muted} tamano={TAMANO_ICONO.chico} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** Chip dorado con el nivel actual (D-41), arriba de las pantallas internas de Aprender. */
export function ChipNivel() {
  const { t } = useTranslation();
  const { nivel } = useAprendizaje();
  const nombre = t(`niveles.${nivel.nivel.t}`);
  return (
    <View accessible accessibilityLabel={`${t('aprender.tuNivel')}: ${nombre}`}>
      <Etiqueta tono="gold" icono="nivel" style={estilos.sinMargen}>
        {nombre}
      </Etiqueta>
    </View>
  );
}

/** Fila de arriba de una pantalla interna: píldora para volver (texto del prototipo) y chip de nivel. */
export function BarraVolver({ texto, onPress, testID, children }: { texto: string; onPress: () => void; testID?: string; children?: React.ReactNode }) {
  return (
    <View style={estilos.barraVolver}>
      <PildoraVolver texto={texto} onPress={onPress} testID={testID} />
      {children}
      <ChipNivel />
    </View>
  );
}

const estilos = StyleSheet.create({
  sinMargen: { marginLeft: 0 },
  barraVolver: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: ESPACIO.sm, marginBottom: ESPACIO.sm },
  nivel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACIO.md },
  encoger: { flexShrink: 1 },
  resumen: { marginTop: ESPACIO.xs },
  botonPlanes: { marginTop: ESPACIO.sm, marginBottom: ESPACIO.xs },
  extremos: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: ESPACIO.sm },
  derecha: { marginLeft: 'auto', textAlign: 'right' },
  divisor: { height: TRAZO.fino, marginVertical: ESPACIO.md },
  portada: { width: '100%', height: MEDIDAS.portadaModulo, borderRadius: RADIO.grande, borderWidth: TRAZO.fino, marginBottom: ESPACIO.sm },
  miniatura: { width: MEDIDAS.miniaturaModulo, height: MEDIDAS.miniaturaModulo, borderRadius: RADIO.control, overflow: 'hidden', flexShrink: 0 },
  miniaturaFoto: { width: '100%', height: '100%' },
  atenuada: { opacity: OPACIDAD.deshabilitado },
  sobreFoto: { alignItems: 'center', justifyContent: 'center' },
  candado: {
    width: MEDIDAS.cuadroIconoChico,
    height: MEDIDAS.cuadroIconoChico,
    borderRadius: RADIO.pildora,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
