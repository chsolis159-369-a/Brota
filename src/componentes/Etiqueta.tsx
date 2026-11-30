import { StyleSheet, View, type ViewStyle } from 'react-native';

import type { Colores } from '@/tema/colores';
import { TAMANO_ICONO, type NombreIcono } from '@/tema/iconos';
import { ESPACIO, RADIO, useTema } from '@/tema/useTema';

import { useEnHero } from './Hero';
import { Icono } from './Icono';
import { Texto } from './Texto';

type Props = { children: string; tono?: Extract<keyof Colores, 'muted' | 'gold' | 'ok'>; icono?: NombreIcono; style?: ViewStyle };

/**
 * Etiqueta chica (.tag del prototipo) en una píldora de color suave, 13/18 sin mayúsculas forzadas (D-32), sin
 * borde (D-41). Con `icono`, el color nunca va solo: lo acompañan el ícono y el texto.
 */
export function Etiqueta({ children, tono = 'muted', icono, style }: Props) {
  const { c } = useTema();
  const enHero = useEnHero();
  const fondo = enHero ? c.heroVelo : tono === 'gold' ? c.goldSoft : c.accentSoft;
  return (
    <View style={[estilos.tag, { backgroundColor: fondo }, style]}>
      {icono ? <Icono nombre={icono} color={enHero ? c.sobreHero : c[tono]} tamano={TAMANO_ICONO.chico} relleno={tono === 'gold'} /> : null}
      <Texto variante="etiqueta" color={tono}>
        {children}
      </Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACIO.xs,
    borderRadius: RADIO.pildora,
    paddingHorizontal: ESPACIO.sm,
    paddingVertical: ESPACIO.xxs,
    marginLeft: ESPACIO.xs,
  },
});
