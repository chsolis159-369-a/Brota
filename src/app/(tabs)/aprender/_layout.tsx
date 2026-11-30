import { Stack } from 'expo-router';

import { animacionPantallas, useMovimientoReducido } from '@/tema/movimiento';
import { useTema } from '@/tema/useTema';

/** Al abrir un examen retomado, la lista queda debajo para poder volver. */
export const unstable_settings = { initialRouteName: 'index' };

/** Aprender: lista, módulo (lecciones, test y resultado), glosario y exámenes, dentro de la pestaña. */
export default function AprenderLayout() {
  const { c } = useTema();
  const reducido = useMovimientoReducido();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, ...animacionPantallas(reducido) }} />;
}
