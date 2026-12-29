import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Boton, Chip, Fila } from '@/componentes/controles';
import { Logo, PROPORCION_RADIO_LOGO } from '@/componentes/Logo';
import { Texto } from '@/componentes/Texto';
import { PERFILES } from '@/reglas/dominio';
import { useDatos } from '@/store/datos';
import { ESPACIO, MEDIDAS, RADIO, useTema } from '@/tema/useTema';

/**
 * Onboarding de 4 pasos; el último elige la forma de cultivar (onboardingHTML del prototipo). D-42, como el paso 4
 * de Stitch: el logo grande y "BROTIVO" arriba, el título en Literata, los puntos de avance y el botón con flecha.
 */
export default function Onboarding() {
  const { t } = useTranslation();
  const { c } = useTema();
  const router = useRouter();
  const perfil = useDatos((s) => s.perfil.perfil);
  const [paso, setPaso] = useState(0);
  const pasos = t('onboarding.pasos', { returnObjects: true }) as { t: string; x: string }[];
  const ultimo = paso === pasos.length - 1;
  const actual = pasos[paso]!;

  const siguiente = async () => {
    if (!ultimo) return setPaso(paso + 1);
    await useDatos.getState().completarOnboarding();
    router.replace('/');
  };

  return (
    <SafeAreaView style={[estilos.raiz, { backgroundColor: c.bg }]}>
      <ScrollView contentContainerStyle={estilos.scroll}>
        <View style={estilos.columna}>
          <View style={estilos.marca}>
            <View style={[estilos.logo, { boxShadow: c.sombra || undefined }]}>
              <Logo tamano={MEDIDAS.logoGrande} />
            </View>
            <Texto variante="marcaGrande" color="accent">
              {t('marca')}
            </Texto>
          </View>
          <Texto variante="tituloGrande" style={estilos.titulo}>
            {actual.t}
          </Texto>
          <Texto variante="cuerpo">{actual.x}</Texto>
          {ultimo ? (
            <Fila style={estilos.chips}>
              {PERFILES.map((p) => (
                <Chip
                  key={p}
                  texto={t(`onboarding.perfiles.${p}`)}
                  activo={perfil === p}
                  onPress={() => void useDatos.getState().elegirPerfil(p)}
                  testID={`perfil-${p}`}
                />
              ))}
            </Fila>
          ) : null}
          <View style={estilos.puntos} accessibilityLabel={`${paso + 1} / ${pasos.length}`}>
            {pasos.map((_, k) => (
              <View key={k} style={[estilos.punto, k === paso ? { backgroundColor: c.accent, width: MEDIDAS.barra * 3 } : { backgroundColor: c.border }]} />
            ))}
          </View>
          <Boton texto={ultimo ? t('onboarding.empezar') : t('onboarding.siguiente')} onPress={() => void siguiente()} flecha testID="onboarding-siguiente" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: MEDIDAS.margen },
  columna: { width: '100%', maxWidth: MEDIDAS.anchoMaximo, alignSelf: 'center', paddingVertical: ESPACIO.xxl },
  marca: { alignItems: 'center', gap: ESPACIO.md },
  logo: { borderRadius: MEDIDAS.logoGrande * PROPORCION_RADIO_LOGO },
  titulo: { marginTop: ESPACIO.xxl, marginBottom: ESPACIO.md },
  chips: { marginTop: ESPACIO.sm },
  puntos: { flexDirection: 'row', justifyContent: 'center', gap: ESPACIO.sm, marginVertical: ESPACIO.xl },
  punto: { width: MEDIDAS.barra, height: MEDIDAS.barra, borderRadius: RADIO.pildora },
});
