/**
 * AdMob al compilar (D-49): pasa al complemento de react-native-google-mobile-ads el ID de la app que viene de las
 * variables de entorno ADMOB_ANDROID_APP_ID y ADMOB_IOS_APP_ID (variables de EAS del entorno production). Sin
 * ellas (desarrollo, GitHub Actions, APK de prueba), los IDs de PRUEBA públicos de Google.
 *
 * Es un complemento y no un app.config.ts: con una configuración dinámica, `eas init` ya no puede guardar solo el
 * ID del proyecto en app.json.
 */
const modulo = require('react-native-google-mobile-ads/app.plugin');
/** El complemento de la librería (exportado como `default`). */
const conAnunciosDeGoogle = modulo.default ?? modulo;

/** IDs de app de prueba de Google (públicos). */
const PRUEBA = {
  android: 'ca-app-pub-3940256099942544~3347511713',
  ios: 'ca-app-pub-3940256099942544~1458002511',
};

/** Identificadores de SKAdNetwork que pide Google para iOS (D-62): sin ellos los anuncios andan, pero rinden menos. */
const { identificadores: SKADNETWORK } = require('./skadnetwork.json');

const valido = (id) => typeof id === 'string' && /^ca-app-pub-\d{16}~\d{10}$/.test(id.trim());

module.exports = function conAdmob(config) {
  const android = process.env.ADMOB_ANDROID_APP_ID;
  const ios = process.env.ADMOB_IOS_APP_ID;
  return conAnunciosDeGoogle(config, {
    androidAppId: valido(android) ? android.trim() : PRUEBA.android,
    iosAppId: valido(ios) ? ios.trim() : PRUEBA.ios,
    delayAppMeasurementInit: true,
    skAdNetworkItems: SKADNETWORK,
  });
};

module.exports.PRUEBA = PRUEBA;
module.exports.SKADNETWORK = SKADNETWORK;
