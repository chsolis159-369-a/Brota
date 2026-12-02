import { StyleSheet } from 'react-native';

import { MEDIDAS } from '@/tema/useTema';

import { Presionable } from './Presionable';
import { Texto } from './Texto';

/**
 * Enlace de texto: `secundario` en `accent`, subrayado, con al menos 48 px de alto para el dedo; los lectores de
 * pantalla lo anuncian como enlace. Términos y privacidad en Plan (D-47) y el crédito de los datos del clima (D-51).
 */
export function Enlace({ texto, onPress, testID }: { texto: string; onPress: () => void; testID?: string }) {
  return (
    <Presionable onPress={onPress} accessibilityRole="link" style={estilos.enlace} testID={testID}>
      <Texto variante="secundario" color="accent" style={estilos.subrayado}>
        {texto}
      </Texto>
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  enlace: { minHeight: MEDIDAS.toque, justifyContent: 'center', alignSelf: 'flex-start' },
  subrayado: { textDecorationLine: 'underline' },
});
