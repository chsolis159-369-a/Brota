import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { VERSION_PRUEBA } from '@/config/flags';
import { useApp } from '@/store/app';
import { FUENTES } from '@/tema/tipografia';
import { ESPACIO, MEDIDAS, RADIO, useTema } from '@/tema/useTema';

import { Etiqueta } from './Etiqueta';
import { Icono } from './Icono';
import { Logo } from './Logo';
import { Presionable } from './Presionable';
import { Texto } from './Texto';

/** Logo y "BROTIVO", y el plan actual con la etiqueta "Prueba" en la versión pública de prueba. */
export function Encabezado() {
  const { t } = useTranslation();
  const { c } = useTema();
  const plan = useApp((s) => s.plan);
  const etiqueta = plan === 'gratis' ? t('encabezado.planGratis') : t('planes.pro');
  return (
    <View style={estilos.fila}>
      <View style={estilos.marca}>
        <Logo tamano={MEDIDAS.logo} />
        <Texto variante="marca" color="accent" accessibilityRole="header">
          {t('marca')}
        </Texto>
      </View>
      <View style={[estilos.plan, { backgroundColor: c.accentSoft }]}>
        <Texto variante="secundario" color="fg" style={estilos.nombrePlan}>
          {etiqueta}
        </Texto>
        {VERSION_PRUEBA ? (
          <>
            <Texto variante="secundario" accessibilityElementsHidden importantForAccessibility="no">
              {' · '}
            </Texto>
            <Etiqueta tono="gold">{t('encabezado.prueba')}</Etiqueta>
          </>
        ) : null}
      </View>
    </View>
  );
}

/**
 * Botón de Configuración (D-35), a la derecha del título de cada pestaña (en la cabecera no entra junto al
 * plan con letra grande), redondo, sobre el chip suave. Se desactiva durante un examen, como las pestañas.
 */
export function BotonAjustes() {
  const { t } = useTranslation();
  const { c } = useTema();
  const examenEnCurso = useApp((s) => s.examenEnCurso);
  return (
    <Presionable
      onPress={() => router.push('/configuracion')}
      disabled={examenEnCurso}
      accessibilityRole="button"
      accessibilityLabel={t('configuracion.abrir')}
      accessibilityState={{ disabled: examenEnCurso }}
      testID="abrir-configuracion"
      style={[estilos.ajustes, { backgroundColor: c.accentSoft }]}>
      <Icono nombre="ajustes" color={c.fg} />
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  fila: {
    paddingVertical: ESPACIO.sm,
    flexWrap: 'wrap',
    rowGap: ESPACIO.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: ESPACIO.sm,
  },
  marca: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.sm, flexShrink: 0 },
  plan: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, borderRadius: RADIO.pildora, paddingLeft: ESPACIO.md, paddingRight: ESPACIO.xs, paddingVertical: ESPACIO.xs },
  nombrePlan: { fontFamily: FUENTES.textoSemi },
  ajustes: { width: MEDIDAS.toque, height: MEDIDAS.toque, borderRadius: RADIO.pildora, alignItems: 'center', justifyContent: 'center' },
});
