import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { BarraVolver, useAprendizaje, useTextoMotivoExamen } from '@/componentes/aprender';
import { Boton, ItemIcono, Mensaje } from '@/componentes/controles';
import { Hero, PildoraEstado } from '@/componentes/Hero';
import { Pantalla } from '@/componentes/Pantalla';
import { Tarjeta } from '@/componentes/Tarjeta';
import { Texto } from '@/componentes/Texto';
import { MODULOS, preguntasDe } from '@/contenido';
import { EXAMENES, intentosHoy, modulosExamen } from '@/reglas/aprendizaje';
import { APROBAR_EXAMEN, INTENTOS_DIA } from '@/reglas/dominio';
import type { MotivoErrorExamen } from '@/servicios/examenes';
import { empezarExamen } from '@/store/examen';
import type { NombreIcono } from '@/tema/iconos';
import { ESPACIO } from '@/tema/useTema';

/**
 * Ficha de un examen (exInfoHTML del prototipo). El examen se rinde en el servidor (H4, D-39): si no hay
 * conexión, o el servidor no lo deja empezar, se explica por qué. D-41: el examen en el bloque destacado y
 * sus reglas como filas con cuadro de ícono.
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

  const reglas: [NombreIcono, string][] = [
    ['examen', t('examenes.reglas.preguntas', { n, total })],
    ['tiempo', t('examenes.reglas.tiempo', { min: n })],
    ['tarea', t('examenes.reglas.nota', { pct })],
    ['info', t('examenes.reglas.intentos', { n: INTENTOS_DIA, hoy: intentosHoy(reg) })],
    ex.pts ? ['puntos', t('examenes.reglas.puntos', { pts: ex.pts })] : ['nivel', t('examenes.reglas.maestro')],
  ];

  return (
    <Pantalla>
      <BarraVolver texto={t('examenes.volver')} onPress={() => router.back()} />
      <Hero>
        {reg?.aprobado ? (
          <PildoraEstado texto={t('examenes.resultado.aprobado')} icono="logro" />
        ) : !d.ok ? (
          <PildoraEstado texto={t('aprender.bloqueado')} icono="bloqueado" />
        ) : null}
        <Texto variante="antetitulo">{t('examenes.titulo')}</Texto>
        <Texto variante="titulo">{t(`examenes.${ex.id}.t`)}</Texto>
        <Texto variante="secundario" style={estilos.descripcion}>
          {t(`examenes.${ex.id}.d`)}
        </Texto>
      </Hero>
      <Tarjeta>
        {reglas.map(([icono, linea]) => (
          <ItemIcono key={linea} icono={icono} texto={linea} />
        ))}
      </Tarjeta>
      {reg && reg.mejor ? (
        <Texto variante="cuerpoFuerte" color={reg.aprobado ? 'ok' : 'fg'} style={estilos.mejor}>
          {t('examenes.tuMejor', { pct: Math.round(reg.mejor * 100) }) + (reg.aprobado ? t('examenes.aprobadoSufijo') : '')}
        </Texto>
      ) : null}
      {ex.id === 'final' && reg?.aprobado ? (
        <Boton texto={t('examenes.resultado.verConstancia')} variante="secundario" icono="pro" onPress={() => router.push('/aprender/examen/constancia')} />
      ) : null}
      {d.ok ? (
        <>
          <Boton texto={t('examenes.empezar')} onPress={() => void empezar()} disabled={empezando} flecha testID="empezar-examen" />
          {error ? (
            <View accessibilityLiveRegion="polite">
              <Mensaje tipo="alerta">{textoError(error)}</Mensaje>
            </View>
          ) : null}
          {error === 'pro' ? <Boton texto={t('planes.verPlanes')} variante="secundario" icono="pro" onPress={() => router.navigate({ pathname: '/plan', params: { origen: 'examen' } })} /> : null}
        </>
      ) : (
        <>
          <Tarjeta tono="alta">
            <ItemIcono icono={d.motivo.tipo === 'pro' ? 'pro' : 'bloqueado'} tono="neutro" texto={motivo(d.motivo)} />
          </Tarjeta>
          {d.motivo.tipo === 'pro' ? (
            <Boton texto={t('planes.verPlanes')} icono="pro" onPress={() => router.navigate({ pathname: '/plan', params: { origen: 'examen' } })} testID="examen-ver-planes" />
          ) : null}
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  descripcion: { marginTop: ESPACIO.xs },
  mejor: { marginBottom: ESPACIO.md },
});
