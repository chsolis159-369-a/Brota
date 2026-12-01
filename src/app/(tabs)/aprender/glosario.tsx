import { useRouter } from 'expo-router';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { BarraVolver } from '@/componentes/aprender';
import { AnuncioNativo } from '@/componentes/AnuncioNativo';
import { Pantalla } from '@/componentes/Pantalla';
import { Tarjeta } from '@/componentes/Tarjeta';
import { Texto } from '@/componentes/Texto';
import { GLOSARIO } from '@/contenido';
import { ESPACIO } from '@/tema/useTema';

/** Glosario (glosarioHTML del prototipo): cada término en una tarjeta, con su definición debajo. */
export default function Glosario() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Pantalla>
      <BarraVolver texto={t('aprender.volverAprender')} onPress={() => router.back()} />
      <Texto variante="titulo" style={estilos.titulo}>
        {t('aprender.glosario')}
      </Texto>
      {GLOSARIO.map(([termino, definicion], i) => (
        <Fragment key={termino}>
          <Tarjeta style={estilos.termino}>
            <Texto variante="subtitulo" color="accent">
              {termino}
            </Texto>
            <Texto variante="cuerpo">{definicion}</Texto>
          </Tarjeta>
          {/* Anuncio nativo en Gratis (D-50): después del décimo término, o al final si hay menos. */}
          {i === Math.min(9, GLOSARIO.length - 1) ? <AnuncioNativo /> : null}
        </Fragment>
      ))}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  titulo: { marginTop: ESPACIO.sm, marginBottom: ESPACIO.md },
  termino: { gap: ESPACIO.xs },
});
