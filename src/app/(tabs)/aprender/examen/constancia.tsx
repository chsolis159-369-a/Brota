import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { BarraVolver, useAprendizaje } from '@/componentes/aprender';
import { Boton, Campo } from '@/componentes/controles';
import { Icono } from '@/componentes/Icono';
import { Pantalla } from '@/componentes/Pantalla';
import { Tarjeta } from '@/componentes/Tarjeta';
import { Texto } from '@/componentes/Texto';
import { APROBAR_EXAMEN } from '@/reglas/dominio';
import { degrade, ESPACIO, MEDIDAS, RADIO, TRAZO, useTema } from '@/tema/useTema';

/**
 * Constancia del Examen final (constanciaHTML del prototipo): solo con el final aprobado. El nombre es
 * opcional y no se guarda; es un reconocimiento interno, sin validez académica ni legal. D-41: el texto va en
 * una tarjeta de certificado (degradé oscuro con un sello dorado), sin códigos ni firmas que la hagan pasar
 * por oficial.
 */
export default function PantallaConstancia() {
  const { t } = useTranslation();
  const { c } = useTema();
  const router = useRouter();
  const a = useAprendizaje();
  const [nombre, setNombre] = useState('');
  const reg = a.datos.examenes.final;
  if (!reg?.aprobado) return <Pantalla />;

  const texto = [
    t('examenes.constancia.encabezado'),
    t('examenes.constancia.lineaNombre', { n: nombre.trim() || t('examenes.constancia.sinNombre') }),
    t('examenes.constancia.lineaResultado', { pct: Math.round(reg.mejor * 100), min: Math.round(APROBAR_EXAMEN * 100) }),
    t('examenes.constancia.lineaFecha', { f: reg.fecha ?? '' }),
    t('examenes.constancia.lineaNivel', { nivel: t(`niveles.${a.nivel.nivel.t}`) }),
    '',
    t('examenes.constancia.lineaAviso'),
  ].join('\n');

  return (
    <Pantalla>
      <BarraVolver texto={t('examenes.volver')} onPress={() => router.back()} />
      <Texto variante="titulo" style={estilos.titulo}>
        {t('examenes.constancia.titulo')}
      </Texto>
      <Tarjeta>
        <Texto variante="secundario" style={estilos.ayuda}>
          {t('examenes.constancia.ayuda')}
        </Texto>
        <Campo etiqueta={t('examenes.constancia.nombre')} value={nombre} onChangeText={setNombre} testID="constancia-nombre" />
      </Tarjeta>
      <View
        style={[
          estilos.certificado,
          { backgroundColor: c.certificadoHasta, backgroundImage: degrade(c.certificadoDesde, c.certificadoHasta), boxShadow: c.sombraHero },
        ]}>
        <View style={[estilos.sello, { borderColor: c.gold, backgroundColor: c.goldSoft }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Icono nombre="pro" color={c.gold} relleno />
        </View>
        <Texto variante="cuerpo" color="sobreHero" selectable testID="constancia-texto">
          {texto}
        </Texto>
      </View>
      <Boton texto={t('examenes.constancia.copiar')} icono="registros" onPress={() => void Clipboard.setStringAsync(texto)} testID="copiar-constancia" />
      <Texto variante="secundario">{t('examenes.constancia.aviso')}</Texto>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  titulo: { marginTop: ESPACIO.sm, marginBottom: ESPACIO.md },
  ayuda: { marginBottom: ESPACIO.md },
  certificado: { borderRadius: RADIO.grande, padding: ESPACIO.xl, marginBottom: MEDIDAS.separacion, gap: ESPACIO.md },
  sello: {
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    width: MEDIDAS.sello,
    height: MEDIDAS.sello,
    borderWidth: TRAZO.anillo,
    borderRadius: RADIO.pildora,
  },
});
