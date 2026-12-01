import * as WebBrowser from 'expo-web-browser';
import { Linking } from 'react-native';

/**
 * Abre una página web (privacidad, términos, gestión de la suscripción) en el navegador dentro de la app; si
 * no se puede, en el navegador del teléfono. Nunca rompe la pantalla si falla.
 */
export async function abrirEnlace(url: string): Promise<void> {
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch {
    try {
      await Linking.openURL(url);
    } catch {
      // Sin navegador: no hay nada más para hacer.
    }
  }
}
