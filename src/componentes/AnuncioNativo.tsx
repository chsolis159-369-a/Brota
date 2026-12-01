import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, Text, View, type TextStyle } from 'react-native';

import { anunciosGratisActivos } from '@/config/flags';
import { puedeMostrarNativo } from '@/reglas/anuncios';
import { esPrimerDiaDeUso } from '@/servicios/frecuenciaAnuncios';
import { cargarNativo, type AnuncioNativoCargado } from '@/servicios/nativo';
import { useApp } from '@/store/app';
import { useEscalaLetra } from '@/store/preferencias';
import type { Colores } from '@/tema/colores';
import { TEXTO, type VarianteTexto } from '@/tema/tipografia';
import { ESPACIO, MEDIDAS, RADIO, TRAZO, useTema } from '@/tema/useTema';

import { Etiqueta } from './Etiqueta';

type Ads = typeof import('react-native-google-mobile-ads');

/**
 * Tarjeta de anuncio nativo (D-50), solo en Gratis, nunca el primer día de uso. Se distingue del contenido: fondo
 * `surfaceAlt`, borde punteado y la etiqueta «Anuncio» arriba (que también lee el lector de pantalla), con aire
 * arriba y abajo para no tocarla sin querer junto a otros botones. Si no hay anuncio, no ocupa lugar. Los textos
 * del anuncio van en `Text` de React Native: así el SDK registra cada parte (título, texto y botón) para los toques.
 */
export function AnuncioNativo() {
  const { t } = useTranslation();
  const { c } = useTema();
  const escala = useEscalaLetra();
  const plan = useApp((s) => s.plan);
  const activo = puedeMostrarNativo({ plan, activos: anunciosGratisActivos(), primerDia: esPrimerDiaDeUso() });
  const [anuncio, setAnuncio] = useState<AnuncioNativoCargado | null>(null);

  useEffect(() => {
    if (!activo) return;
    let vigente = true;
    let propio: AnuncioNativoCargado | null = null;
    void cargarNativo().then((a) => {
      if (!vigente) {
        a?.destroy();
        return;
      }
      propio = a;
      setAnuncio(a);
    });
    return () => {
      vigente = false;
      propio?.destroy();
    };
  }, [activo]);

  if (!activo || !anuncio) return null;
  let ads: Ads;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    ads = require('react-native-google-mobile-ads') as Ads;
  } catch {
    return null;
  }
  const { NativeAdView, NativeAsset, NativeAssetType, NativeMediaView } = ads;
  const texto = (variante: VarianteTexto, color: keyof Colores): TextStyle => {
    const base = TEXTO[variante];
    return { ...base, fontSize: base.fontSize * escala, lineHeight: base.lineHeight * escala, color: c[color] };
  };

  return (
    <NativeAdView nativeAd={anuncio} style={[estilos.tarjeta, { backgroundColor: c.surfaceAlt, borderColor: c.bordeCampo }]} testID="anuncio-nativo">
      <Etiqueta style={estilos.etiqueta}>{t('anuncios.etiqueta')}</Etiqueta>
      <View style={estilos.cabeza}>
        {anuncio.icon ? (
          <NativeAsset assetType={NativeAssetType.ICON}>
            <Image source={{ uri: anuncio.icon.url }} style={estilos.icono} />
          </NativeAsset>
        ) : null}
        <View style={estilos.flex}>
          <NativeAsset assetType={NativeAssetType.HEADLINE}>
            <Text style={texto('cuerpoFuerte', 'fg')}>{anuncio.headline}</Text>
          </NativeAsset>
          {anuncio.advertiser ? (
            <NativeAsset assetType={NativeAssetType.ADVERTISER}>
              <Text style={texto('secundario', 'muted')}>{anuncio.advertiser}</Text>
            </NativeAsset>
          ) : null}
        </View>
      </View>
      {anuncio.body ? (
        <NativeAsset assetType={NativeAssetType.BODY}>
          <Text style={texto('secundario', 'fg')} numberOfLines={3}>
            {anuncio.body}
          </Text>
        </NativeAsset>
      ) : null}
      <NativeMediaView style={estilos.media} resizeMode="cover" />
      {anuncio.callToAction ? (
        <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
          <Text style={[texto('boton', 'accent'), estilos.accion, { backgroundColor: c.accentSoft }]}>{anuncio.callToAction}</Text>
        </NativeAsset>
      ) : null}
    </NativeAdView>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    borderWidth: TRAZO.control,
    borderStyle: 'dashed',
    borderRadius: RADIO.tarjeta,
    padding: MEDIDAS.rellenoTarjeta,
    marginVertical: ESPACIO.xl,
    gap: ESPACIO.sm,
  },
  etiqueta: { alignSelf: 'flex-start', marginLeft: 0 },
  cabeza: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.md },
  icono: { width: MEDIDAS.cuadroIcono, height: MEDIDAS.cuadroIcono, borderRadius: RADIO.interno },
  flex: { flex: 1 },
  media: { width: '100%', height: MEDIDAS.mediaAnuncio, borderRadius: RADIO.interno, overflow: 'hidden' },
  accion: {
    textAlign: 'center',
    textAlignVertical: 'center',
    minHeight: MEDIDAS.toque,
    paddingVertical: ESPACIO.md,
    paddingHorizontal: ESPACIO.xl,
    borderRadius: RADIO.control,
    overflow: 'hidden',
  },
});
