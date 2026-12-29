# Checklist para publicar Brotivo en el App Store (iOS)

Lo que falta para que Brotivo funcione y se publique en iPhone (D-62), en orden. **[Vos]** son las cuentas, los pagos y los formularios de Apple; **[Claude]**, el repositorio y las verificaciones. Lo de Apple se verificó el 8 de diciembre de 2026 en developer.apple.com (fuentes al final). Sin Mac: los builds se hacen en EAS.

Reglas de siempre: las claves secretas (la clave de compras `.p8`, la de la API de App Store Connect) no pasan por el chat ni por el repositorio; los builds de EAS, los pagos y los envíos a revisión, solo con tu OK.

## Lo que ya está listo en el código

- Mismo identificador que Android: `com.ceibolabs.brota` (`app.json`, D-54). Solo iPhone (`supportsTablet: false`).
- Compras: RevenueCat con la clave pública de iOS (`EXPO_PUBLIC_REVENUECAT_IOS_KEY`, empieza con `appl_`), prueba gratis con la oferta introductoria de Apple, «Restaurar compras», «Gestionar suscripción» y el enlace a las suscripciones del App Store.
- Anuncios: AdMob sin personalizar en iOS y sin pedir permiso de seguimiento (D-38, D-49); sin el ID real, el de prueba de Google. Los 50 identificadores de SKAdNetwork que pide Google (`plugins/skadnetwork.json`).
- `Info.plist`: solo los permisos que usa la app (cámara, fotos y ubicación aproximada «mientras se usa», con los textos de la app); sin «siempre», movimiento, precisión completa ni micrófono. Declara que no usa cifrado propio (`ITSAppUsesNonExemptEncryption = false`, así App Store Connect no lo pregunta en cada build).
- Manifiesto de privacidad (`ios.privacyManifests`): sin seguimiento, las API de motivo obligatorio que usa React Native y los datos que la app junta (ID de la cuenta anónima, uso del guía y reportes), todo para el funcionamiento de la app.
- El código de acceso para la revisión (D-60) sirve igual en iPhone: Pro queda en la misma cuenta de RevenueCat.
- Perfil de EAS `ios-simulador`, para comprobar que compila para iOS sin cuenta de Apple.
- Dependencias que compilan en iOS: `react-native-worklets` vinculado solo en iOS (D-63) y RevenueCat en la versión 11, la última que se instala con CocoaPods (D-64).

## Decisión antes de empezar: el ícono

La pauta **2.3.8** de Apple dice que el ícono, las capturas y los videos tienen que ser aptos para **4+** aunque la app tenga una clasificación más alta. El ícono es una plántula de cannabis (D-28): es posible que App Review lo objete. La pauta **1.4.3** no permite incentivar el consumo de drogas (Brotivo no lo hace) y, para apps de cannabis, la revisión puede pedir documentación. **Decidido (D-65): se prueba con el mismo ícono y se cambia solo si Apple lo rechaza.** Si App Review lo objeta, se hace un ícono solo para iOS con otra plántula (el usuario elige el diseño), se cambian las capturas que lo muestren y se manda de nuevo.

## Orden

### 1. Cuenta de Apple
1. **[Vos]** Inscribirte en el [Apple Developer Program](https://developer.apple.com/programs/enroll/) como persona: **US$ 99 por año**. Hace falta una cuenta de Apple con verificación en dos pasos y tu nombre legal (con un alias o un nombre de empresa se demora).
2. **[Vos]** En App Store Connect > Negocios: firmar el **Acuerdo de apps pagas** (sin él no se pueden vender suscripciones) y cargar los datos bancarios y fiscales que pida.

### 2. La app en App Store Connect
1. **[Vos]** Apps > «+» > Nueva app: iOS, nombre «Brotivo: bitácora de cultivo», idioma principal español, identificador de paquete `com.ceibolabs.brota` (si no aparece, lo registra EAS en el primer build) y un SKU (por ejemplo, `brota`).
2. **[Claude]** Textos de la ficha (descripción, palabras clave de hasta 100 caracteres, texto promocional) a partir de `docs/play/ficha.md`, con la información de la suscripción y los enlaces a los términos y la privacidad, que Apple pide en la ficha y en la app.

### 3. Primer build para iOS
1. ~~**[Claude, con tu OK]** Build para el simulador (`npx.cmd eas-cli@latest build -p ios --profile ios-simulador`)~~ **Hecho el 9 de diciembre de 2026** (build `10863753`, después de D-63 y D-64). Revisado el `.app`: identificador `com.ceibolabs.brota`, versión 1.0.0, sin cifrado propio, 50 SKAdNetwork, solo los permisos de cámara, fotos y ubicación «mientras se usa» (con el texto de la app), sin pedir seguimiento, manifiesto de privacidad con las cuatro API y los tres tipos de datos, solo iPhone, iOS 16.4 o más. Usa el ID de prueba de AdMob y no tiene la clave `appl_`: el perfil del simulador toma las variables de preview.
2. **[Vos, con la cuenta de Apple]** Build de producción: `npx.cmd eas-cli@latest build -p ios --profile production`. La primera vez pide entrar con tu cuenta de Apple, y EAS crea y guarda el certificado de distribución y el perfil de aprovisionamiento.
3. **[Vos]** Subirlo: `npx.cmd eas-cli@latest submit -p ios` (la primera vez pide la cuenta de Apple; después se puede usar una clave de la API de App Store Connect).

### 4. Suscripciones en App Store Connect
1. **[Vos]** En la app > Suscripciones: un grupo (por ejemplo, «Brotivo Pro») con `brota_pro_mensual` (1 mes) y `brota_pro_anual` (1 año), con sus precios (US$ 5.99 y US$ 49.99 como en Android). Las primeras suscripciones se mandan a revisión junto con una versión de la app.
2. **[Vos]** En cada una, una oferta introductoria **gratis de 2 semanas** para clientes nuevos (Apple permite 3 días, 1 o 2 semanas, 1, 2, 3 o 6 meses y 1 año; cada persona usa una sola oferta introductoria por grupo).

### 5. RevenueCat para iOS
1. **[Vos]** En el proyecto BROTA de RevenueCat, agregar la app del **App Store** con el identificador `com.ceibolabs.brota` y cargar la **clave de compras dentro de la app** (archivo `.p8` que se genera en App Store Connect > Usuarios y acceso > Integraciones). El archivo va directo a RevenueCat: nunca por el chat ni al repositorio.
2. **[Vos]** Importar los dos productos de Apple, sumarlos al entitlement `pro` y a los paquetes mensual y anual del offering `default` (cada paquete lleva el producto de Google y el de Apple).
3. **[Vos o Claude]** La clave pública de iOS (`appl_…`) a EAS: `EXPO_PUBLIC_REVENUECAT_IOS_KEY` en production y preview. Es pública (va dentro de la app).

### 6. AdMob para iOS
1. **[Vos]** En AdMob, agregar la app de iOS (todavía sin tienda) y sus cuatro bloques, como en Android: dos con recompensa, un intersticial y un nativo avanzado.
2. **[Vos o Claude]** A EAS, solo en production: `ADMOB_IOS_APP_ID`, `EXPO_PUBLIC_ADMOB_REWARDED_IOS`, `EXPO_PUBLIC_ADMOB_REWARDED_FOTO_IOS`, `EXPO_PUBLIC_ADMOB_INTERSTICIAL_IOS` y `EXPO_PUBLIC_ADMOB_NATIVO_IOS` (son públicos).
3. **[Vos]** Cuando la app esté publicada: vincularla con su ficha del App Store en AdMob. `app-ads.txt` ya sirve para las dos tiendas.

### 7. Probar en un iPhone
1. **[Vos]** TestFlight: los testers internos (hasta 100 usuarios de App Store Connect) no pasan por revisión; los externos sí, la primera vez. Hace falta un iPhone.
2. **[Vos]** Probar una compra con una cuenta de prueba de Apple (Sandbox) y el código de acceso.

### 8. Ficha, privacidad, clasificación y revisión
1. **[Claude, con tu OK]** Capturas de iPhone. Hace falta al menos el juego de 1206 × 2622 o 1179 × 2556 (sin transparencia, hasta 10). Las de Android no sirven: muestran la barra de pestañas de Android. Se sacan del simulador de iOS en EAS con los flujos de Maestro.
2. **[Vos, con el texto de Claude]** Privacidad de la app (la «etiqueta» de App Store Connect), a partir de `docs/play/seguridad-de-datos.md`, incluidos los datos que juntan AdMob y RevenueCat. URL de privacidad: `https://chsolis159-369-a.github.io/privacidad.html`; soporte: `https://chsolis159-369-a.github.io`.
3. **[Vos]** Clasificación por edad: en «Alcohol, tabaco o drogas (uso o referencias)», referencias **poco frecuentes**, como en Google (D-61). Con los niveles nuevos de Apple, eso da 13+.
4. **[Vos]** Información para la revisión: el texto de [`docs/play/acceso-revision.md`](../play/acceso-revision.md) en Notas (inicio de sesión: no), con el código de acceso. Apple además prueba la compra con su cuenta de Sandbox.
5. **[Vos]** Enviar a revisión.

## Fuentes (8 de diciembre de 2026)

- Inscripción: https://developer.apple.com/programs/enroll/
- Pautas de revisión (1.4.3, 2.1, 2.3.8, 3.1.2, 5.1.1): https://developer.apple.com/app-store/review/guidelines/
- Clasificación por edad: https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/
- Capturas: https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/
- Suscripciones y ofertas introductorias: https://developer.apple.com/help/app-store-connect/manage-subscriptions/offer-auto-renewable-subscriptions/ y https://developer.apple.com/help/app-store-connect/manage-subscriptions/set-up-introductory-offers-for-auto-renewable-subscriptions/
- Acuerdos: https://developer.apple.com/help/app-store-connect/manage-agreements/sign-and-update-agreements
- TestFlight: https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview
- Información para la revisión: https://developer.apple.com/help/app-review/before-submitting-for-review/complete-review
- Privacidad en Expo: https://docs.expo.dev/guides/apple-privacy/ · Builds para el simulador: https://docs.expo.dev/build-reference/simulators/ · Envío: https://docs.expo.dev/submit/ios/
- SKAdNetwork de AdMob: https://developers.google.com/admob/ios/3p-skadnetworks

Sin confirmar en esas fuentes: requisitos específicos para inscribirse desde la Argentina, los pasos de RevenueCat para iOS (la página de la clave `.p8` daba error) y si Apple acepta un código de acceso en lugar de una cuenta de prueba (acepta «códigos de autenticación» en las Notas).
