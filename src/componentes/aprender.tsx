import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { CANNABIS_HABILITADO } from '@/config/flags';
import { MODULOS, moduloPorId } from '@/contenido';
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
import { progresoNivel } from '@/reglas/niveles';
import { examenFinalAprobado, puntosTotales } from '@/reglas/puntos';
import { useApp } from '@/store/app';
import { useDatos } from '@/store/datos';
import { ESPACIO } from '@/tema/useTema';

import { PildoraVolver } from './controles';
import { Etiqueta } from './Etiqueta';
import { Barra } from './graficos';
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
 * de Aprender y, desde D-40, también en el resultado de un examen.
 */
export function ResumenNivel() {
  const { t } = useTranslation();
  const a = useAprendizaje();
  const { nivel, puntos } = a;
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
      <Texto variante="secundario">{textoNivel}</Texto>
      <Texto variante="secundario" style={estilos.resumen}>
        {t('aprender.resumen', { a: aprobados, n: delPlan.length, e: a.examenesAprobados, t: EXAMENES.length })}
      </Texto>
    </>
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
});
