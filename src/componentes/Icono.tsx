import { MaterialSymbols_400Regular_Filled } from '@expo-google-fonts/material-symbols/400Regular_Filled';
import { SymbolView } from 'expo-symbols';
import { Platform, useWindowDimensions } from 'react-native';

import { ICONOS, TAMANO_ICONO, type NombreIcono } from '@/tema/iconos';

/** Peso de Material Symbols relleno (Android): misma fuente que expo-symbols, en su versión rellena. */
const RELLENO = { ios: 'regular', android: { name: 'MaterialSymbols_400Regular_Filled', font: MaterialSymbols_400Regular_Filled } } as const;

type Props = {
  nombre: NombreIcono;
  color: string;
  tamano?: number;
  /** Versión rellena: solo para estados activos y logros (D-41). */
  relleno?: boolean;
};

/** Ícono decorativo (SF Symbols en iOS, Material Symbols en Android). Los lectores de pantalla lo saltean. */
export function Icono({ nombre, color, tamano = TAMANO_ICONO.normal, relleno = false }: Props) {
  const { ios, android, iosRelleno } = ICONOS[nombre];
  const { fontScale } = useWindowDimensions();
  // En Android, expo-symbols dibuja el ícono como un carácter de una fuente: con la letra del sistema
  // agrandada crece más que su caja y se corta. Se compensa para que mida siempre `tamano` (D-32).
  const escala = Platform.OS === 'android' && fontScale > 0 ? fontScale : 1;
  return (
    <SymbolView
      // expo-symbols carga la fuente una sola vez por ícono: al pasar de línea a relleno se vuelve a montar.
      key={relleno ? 'relleno' : 'linea'}
      name={{ ios: relleno && iosRelleno ? iosRelleno : ios, android, web: android }}
      weight={relleno ? RELLENO : undefined}
      size={tamano / escala}
      style={{ width: tamano, height: tamano }}
      tintColor={color}
      type="monochrome"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
