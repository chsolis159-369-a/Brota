import type { ReactNode } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { NombreIcono } from '@/tema/iconos';
import { TEXTO } from '@/tema/tipografia';
import { ESPACIO, MEDIDAS, RADIO, TRAZO, useTema } from '@/tema/useTema';

import { Medalla } from './controles';
import { Texto } from './Texto';

/**
 * Estados de carga y vacío (D-32): bloques grises suaves en lugar de una pantalla vacía, y vacíos con un
 * ícono neutro y el texto que ya existe. Sin animaciones: nada que apure ni distraiga.
 */

/** Bloque gris suave que ocupa el lugar de un contenido que todavía no llegó. */
export function Bloque({ alto, ancho = '100%', radio = RADIO.interno }: { alto: number; ancho?: DimensionValue; radio?: number }) {
  const { c } = useTema();
  return <View style={{ height: alto, width: ancho, borderRadius: radio, backgroundColor: c.border }} />;
}

/** Varias líneas grises, como un párrafo que se está cargando. */
export function LineasCargando({ lineas = 3 }: { lineas?: number }) {
  return (
    <View style={estilos.lineas} accessibilityState={{ busy: true }}>
      {Array.from({ length: lineas }, (_, i) => (
        <Bloque key={i} alto={TEXTO.cuerpo.fontSize} ancho={i === lineas - 1 ? '60%' : '100%'} />
      ))}
    </View>
  );
}

/** Pantalla mientras se cargan los datos locales: la forma de la pantalla, en gris suave. */
export function PantallaCargando() {
  const { c } = useTema();
  return (
    <SafeAreaView style={[estilos.raiz, { backgroundColor: c.bg }]} accessibilityState={{ busy: true }}>
      <View style={[estilos.cabecera, { backgroundColor: c.cabecera, borderBottomColor: c.border }]}>
        <View style={[estilos.columna, estilos.encabezado]}>
          <Bloque alto={MEDIDAS.cuadroIconoChico} ancho={MEDIDAS.cuadroIconoChico} />
          <Bloque alto={TEXTO.marca.fontSize} ancho="25%" />
          <View style={estilos.flex} />
          <Bloque alto={MEDIDAS.cuadroIconoChico} ancho="30%" radio={RADIO.pildora} />
        </View>
      </View>
      <View style={[estilos.columna, estilos.cuerpo]}>
        <Bloque alto={TEXTO.tituloGrande.lineHeight} ancho="40%" />
        <Bloque alto={MEDIDAS.anillo + MEDIDAS.rellenoTarjeta * 2} radio={RADIO.grande} />
        <Bloque alto={MEDIDAS.campoMultilinea} radio={RADIO.tarjeta} />
        <Bloque alto={MEDIDAS.campoMultilinea} radio={RADIO.tarjeta} />
      </View>
    </SafeAreaView>
  );
}

/** Estado vacío: un ícono neutro y el texto que ya existe. */
export function Vacio({ icono, children }: { icono: NombreIcono; children: ReactNode }) {
  return (
    <View style={estilos.vacio}>
      <Medalla icono={icono} tono="neutro" />
      <Texto variante="secundario" style={estilos.flex}>
        {children}
      </Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1 },
  flex: { flex: 1 },
  cabecera: { minHeight: MEDIDAS.cabecera, justifyContent: 'center', paddingHorizontal: MEDIDAS.margen, borderBottomWidth: TRAZO.fino },
  columna: { width: '100%', maxWidth: MEDIDAS.anchoMaximo, alignSelf: 'center' },
  cuerpo: { padding: MEDIDAS.margen, gap: MEDIDAS.separacion },
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.sm },
  lineas: { gap: ESPACIO.sm, paddingVertical: ESPACIO.xs },
  vacio: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.md, paddingVertical: ESPACIO.xs },
});
