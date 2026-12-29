import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ESPACIO, MEDIDAS, TRAZO, useTema } from '@/tema/useTema';

import { BotonAjustes, Encabezado } from './Encabezado';
import { Texto } from './Texto';

/** `cabecera`: reemplaza el encabezado de Brotivo (por ejemplo, la píldora para volver de Configuración). */
type Props = { titulo?: string; cabecera?: ReactNode; children?: ReactNode };

/**
 * Pantalla (D-41): cabecera fija de 64 px arriba (logo, "BROTIVO" y el plan), con un borde sutil, y debajo la
 * columna centrada de hasta 640 px que se desplaza, con el título grande y el botón de Configuración.
 */
export function Pantalla({ titulo, cabecera, children }: Props) {
  const { c } = useTema();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[estilos.raiz, { backgroundColor: c.bg }]}>
      <View style={[estilos.cabecera, { backgroundColor: c.cabecera, borderBottomColor: c.border }]}>
        <View style={estilos.columna}>{cabecera ?? <Encabezado />}</View>
      </View>
      <ScrollView contentContainerStyle={estilos.scroll} keyboardShouldPersistTaps="handled">
        <View style={estilos.columna}>
          {titulo ? (
            <View style={estilos.filaTitulo}>
              <Texto variante="tituloGrande" style={estilos.titulo}>
                {titulo}
              </Texto>
              {/* Configuración se abre desde el título de las pestañas, no desde su propia pantalla. */}
              {cabecera ? null : <BotonAjustes />}
            </View>
          ) : null}
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1 },
  cabecera: { minHeight: MEDIDAS.cabecera, justifyContent: 'center', paddingHorizontal: MEDIDAS.margen, borderBottomWidth: TRAZO.fino },
  scroll: { paddingHorizontal: MEDIDAS.margen, paddingTop: ESPACIO.lg, paddingBottom: MEDIDAS.finDeScroll },
  columna: { width: '100%', maxWidth: MEDIDAS.anchoMaximo, alignSelf: 'center' },
  filaTitulo: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.md, marginBottom: MEDIDAS.separacion },
  titulo: { flex: 1 },
});
