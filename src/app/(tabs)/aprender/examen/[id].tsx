import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useAprendizaje, useTextoMotivoExamen } from '@/componentes/aprender';
import { Boton, Chip } from '@/componentes/controles';
import { Pantalla } from '@/componentes/Pantalla';
import { Tarjeta } from '@/componentes/Tarjeta';
import { Texto } from '@/componentes/Texto';
import { MODULOS, preguntasDe } from '@/contenido';
import { EXAMENES, intentosHoy, modulosExamen } from '@/reglas/aprendizaje';
import { APROBAR_EXAMEN, INTENTOS_DIA } from '@/reglas/dominio';
import type { MotivoErrorExamen } from '@/servicios/examenes';
import { empezarExamen } from '@/store/examen';

/**
 * Ficha de un examen (exInfoHTML del prototipo). El examen se rinde en el servidor (H4, D-39): si no hay
 * conexión, o el servidor no lo deja empezar, se explica por qué.
 */
export default function FichaExamen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const a = useAprendizaje();
  const motivo = useTextoMotivoExamen();
  const [empezando, setEmpezando] = useState(false);
  const [error, setError] = useState<MotivoErrorExamen | null>(null);
  const ex = EXAMENES.find((x) => x.id === id);
  if (!ex) return <Pantalla />;

  const d = a.disponibleExamen(ex);
  const reg = a.datos.examenes[ex.id];
  const total = modulosExamen(ex, MODULOS, a.plan).reduce((s, m) => s + preguntasDe(m).length, 0);
  const n = Math.min(ex.n, total);
  const pct = Math.round(APROBAR_EXAMEN * 100);

  const empezar = async () => {
    if (empezando) return;
    setEmpezando(true);
    setError(null);
    const r = await empezarExamen(ex.id);
    setEmpezando(false);
    if (r.ok) router.push('/aprender/examen/curso');
    else setError(r.motivo);
  };

  const textoError = (m: MotivoErrorExamen): string => {
    switch (m) {
      case 'agotado':
        return motivo({ tipo: 'agotado' });
      case 'pro':
        return motivo({ tipo: 'pro' });
      case 'requisitos':
        return t('examenes.errores.requisitos');
      default:
        return t('examenes.errores.sinConexion');
    }
  };

  return (
    <Pantalla>
      <View style={estilos.subnav}>
        <Chip texto={t('examenes.volver')} onPress={() => router.back()} />
      </View>
      <Texto variante="titulo" style={estilos.titulo}>
        {t(`examenes.${ex.id}.t`)}
      </Texto>
      <Tarjeta>
        <Texto variante="secundario">{t(`examenes.${ex.id}.d`)}</Texto>
        {[
          t('examenes.reglas.preguntas', { n, total }),
          t('examenes.reglas.tiempo', { min: n }),
          t('examenes.reglas.nota', { pct }),
          t('examenes.reglas.intentos', { n: INTENTOS_DIA, hoy: intentosHoy(reg) }),
          ex.pts ? t('examenes.reglas.puntos', { pts: ex.pts }) : t('examenes.reglas.maestro'),
        ].map((linea) => (
          <View key={linea} style={estilos.item}>
            <Texto variante="cuerpo">•</Texto>
            <Texto variante="cuerpo" style={estilos.flex}>
              {linea}
            </Texto>
          </View>
        ))}
      </Tarjeta>
      {reg && reg.mejor ? (
        <Texto variante="secundario" style={estilos.mejor}>
          {t('examenes.tuMejor', { pct: Math.round(reg.mejor * 100) }) + (reg.aprobado ? t('examenes.aprobadoSufijo') : '')}
        </Texto>
      ) : null}
      {ex.id === 'final' && reg?.aprobado ? (
        <Boton texto={t('examenes.resultado.verConstancia')} variante="secundario" onPress={() => router.push('/aprender/examen/constancia')} />
      ) : null}
      {d.ok ? (
        <>
          <Boton texto={t('examenes.empezar')} onPress={() => void empezar()} disabled={empezando} testID="empezar-examen" />
          {error ? (
            <View accessibilityLiveRegion="polite">
              <Tarjeta>
                <Texto variante="secundario">{textoError(error)}</Texto>
              </Tarjeta>
            </View>
          ) : null}
          {error === 'pro' ? <Boton texto={t('planes.verPlanes')} onPress={() => router.navigate('/plan')} /> : null}
        </>
      ) : (
        <>
          <Tarjeta>
            <Texto variante="secundario">{motivo(d.motivo)}</Texto>
          </Tarjeta>
          {d.motivo.tipo === 'pro' ? <Boton texto={t('planes.verPlanes')} onPress={() => router.navigate('/plan')} /> : null}
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  subnav: { flexDirection: 'row', marginBottom: 4 },
  titulo: { marginTop: 8, marginBottom: 12 },
  item: { flexDirection: 'row', gap: 8, marginTop: 8 },
  flex: { flex: 1 },
  mejor: { marginBottom: 10 },
});
