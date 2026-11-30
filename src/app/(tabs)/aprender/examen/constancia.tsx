import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useAprendizaje } from '@/componentes/aprender';
import { Boton, Campo, Chip } from '@/componentes/controles';
import { Pantalla } from '@/componentes/Pantalla';
import { Tarjeta } from '@/componentes/Tarjeta';
import { Texto } from '@/componentes/Texto';
import { APROBAR_EXAMEN } from '@/reglas/dominio';
import { MEDIDAS, useTema } from '@/tema/useTema';

/**
 * Constancia del Examen final (constanciaHTML del prototipo): solo con el final aprobado. El nombre es
 * opcional y no se guarda; es un reconocimiento interno, sin validez académica ni legal.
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
      <View style={estilos.subnav}>
        <Chip texto={t('examenes.volver')} onPress={() => router.back()} />
      </View>
      <Texto variante="titulo" style={estilos.titulo}>
        {t('examenes.constancia.titulo')}
      </Texto>
      <Tarjeta>
        <Texto variante="secundario">{t('examenes.constancia.ayuda')}</Texto>
        <Campo etiqueta={t('examenes.constancia.nombre')} value={nombre} onChangeText={setNombre} testID="constancia-nombre" />
        <View style={[estilos.texto, { borderColor: c.bordeCampo, backgroundColor: c.bg }]}>
          <Texto variante="cuerpo" selectable testID="constancia-texto">
            {texto}
          </Texto>
        </View>
        <Boton texto={t('examenes.constancia.copiar')} onPress={() => void Clipboard.setStringAsync(texto)} testID="copiar-constancia" />
        <Texto variante="secundario">{t('examenes.constancia.aviso')}</Texto>
      </Tarjeta>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  subnav: { flexDirection: 'row', marginBottom: 4 },
  titulo: { marginTop: 8, marginBottom: 12 },
  texto: { borderWidth: 1, borderRadius: MEDIDAS.radioControl, padding: 12, marginVertical: 12 },
});
