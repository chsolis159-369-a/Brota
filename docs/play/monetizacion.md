# Monetización: de hoy a compras funcionando en Google Play

Guía en orden para cobrar la suscripción Pro con RevenueCat y Google Play (D-56). Cada paso dice quién lo hace: **[Vos]** en los paneles web (RevenueCat, Play Console, Google Cloud) y **[Claude]** en el repositorio y la verificación. Los requisitos se verificaron el 7 de diciembre de 2026 en la documentación de Google y de RevenueCat (fuentes al final). El checklist general de la publicación sigue en [`checklist.md`](checklist.md).

Reglas: las claves secretas (`sk_…`, el JSON de la cuenta de servicio) nunca van al chat ni al repositorio. Los builds de EAS, los pagos y los envíos a revisión o a producción se hacen recién después de confirmarlo.

## Dónde estamos (7 de diciembre de 2026, tarde)

- Play Console: la app existe con el paquete `com.ceibolabs.brota` (D-54).
- Expo: sesión iniciada en la PC y proyecto `@cristian369/brota` vinculado en `app.json` (D-55). En EAS están las 8 variables de production (Supabase, RevenueCat y AdMob) y las 3 de preview, comprobadas (D-57).
- AdMob: la app y los cuatro bloques creados; lo que falta está en el [checklist, paso 7](checklist.md).
- Supabase: servidor publicado (D-53), listo para validar Pro en cuanto tenga la clave secreta de RevenueCat.
- Falta: todo RevenueCat, el perfil de pagos, el primer build, los productos y las pruebas de compra.

## Qué espera el código

No cambiar sin avisarle a Claude: la app y el servidor dependen de estos nombres.

| Qué | Valor | Dónde lo usa el código |
|---|---|---|
| Paquete de Android | `com.ceibolabs.brota` | `app.json`, `ID_APP` en `src/config/flags.ts` |
| Entitlement | `pro` (exacto, en minúsculas) | `ENTITLEMENT_PRO` en `src/servicios/compras.ts`; el servidor en `supabase/functions/_shared/pro.ts` |
| Offering | el marcado como predeterminado (*default*) | la app usa `offerings.current` |
| Paquetes del offering | uno mensual y uno anual, con los tipos estándar de RevenueCat (*Monthly* y *Annual*) | la app los busca por tipo de paquete, no por nombre |
| Suscripciones en Play | `brota_pro_mensual` y `brota_pro_anual` | los nombra CLAUDE.md; la app no los escribe a mano |
| Planes básicos (*base plans*) | `mensual` y `anual`, de renovación automática | en RevenueCat quedan como `brota_pro_mensual:mensual` y `brota_pro_anual:anual` |
| Prueba gratis | oferta `prueba-14-dias` en cada plan básico, 14 días gratis, solo para clientes nuevos | la app la muestra solo si la tienda dice que la persona puede usarla |
| Precio sugerido | US$ 5.99 por mes y US$ 49.99 por año | Plan muestra el precio que manda Google Play, en la moneda de quien compra |
| Clave pública de Android | `goog_…` | variable de EAS `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` (entornos production y preview) |
| Clave secreta | `sk_…`, **versión V1** | secreto de GitHub `REVENUECAT_SECRET_KEY`; el workflow de Supabase la pasa a las funciones, que consultan `GET /v1/subscribers/{id}` |
| Identidad | el ID del usuario anónimo de Supabase | `Purchases.logIn` en `src/servicios/compras.ts` |
| Restaurar compras | «Transfer to new App User ID» (el valor por defecto) | «Restaurar compras» después de reinstalar |

`tools\cargar-claves.ps1` no carga la clave secreta de RevenueCat: va con `gh secret set` (paso F5).

## Orden

### A. Clave pública de RevenueCat (para el primer build)

La app lleva la clave pública adentro: tiene que estar en EAS antes del build con el que se prueben las compras.

1. **[Vos]** Crear la cuenta en [app.revenuecat.com](https://app.revenuecat.com) (gratis).
2. **[Vos]** Crear el proyecto «BROTA» y agregarle la app de **Google Play** con el paquete `com.ceibolabs.brota`. El JSON de la cuenta de servicio se carga después (paso E3).
3. **[Vos]** En **API keys** copiar la clave pública de la app de Google Play (empieza con `goog_`; no la `test_` del Test Store) y pegarla en el paso 2 de `tools\cargar-claves-eas.ps1`. AdMob (pasos 3 a 5 del script) se puede saltear con Enter y cargar después: el script no borra lo que ya está cargado.
4. **[Claude]** Verificar que las variables quedaron en EAS (`eas env:list`, solo nombres).

### B. Perfil de pagos de Play Console (en paralelo con A)

Sin perfil de pagos no se pueden vender suscripciones. La Argentina está entre los países admitidos para registrarse como comerciante (la moneda predeterminada del desarrollador es USD).

1. **[Vos]** Play Console > **Manage account** > Play apps reports > **Financial** (informes financieros) > «**Set up a merchant account now**». Usá tus datos legales reales: el perfil de pagos se vincula **una sola vez** y después no se puede cambiar. En una cuenta personal, el nombre y la dirección legales salen de ese perfil y se verifican.
2. **[Vos]** Cuenta bancaria para cobrar: Manage account > Play apps settings > **Monetization settings** > Payments profile > «**Add payment method**».
3. **[Vos]** Ver si tu cuenta de desarrollador es **personal** y se creó después del 13 de noviembre de 2023: en ese caso Google exige una **prueba cerrada con al menos 12 testers durante 14 días seguidos** antes de habilitar Producción. Conviene juntar los 12 testers desde ya (cuentas de Google).

### C. Primer build y prueba interna

Google habilita la configuración de productos recién cuando hay una versión publicada (en cualquier pista, también la de prueba interna) con la biblioteca de facturación, que la app ya trae.

1. **[Claude, con tu OK]** Primer build de producción en EAS: `npx.cmd eas-cli@latest build --platform android --profile production` (genera el `.aab`). En el primero, EAS crea y guarda la clave de subida; después se baja una copia fuera del repositorio (checklist, paso 2).
2. **[Vos]** Play Console > **Test and release** (Probar y publicar) > **Internal testing** (Prueba interna) > crear una versión, subir el `.aab` a mano (la primera vez Google lo pide manual) y publicarla en la pista interna. La prueba interna no pasa por revisión: los testers (hasta 100) la tienen en segundos.
3. **[Vos]** Testers de licencia: Manage account > Play apps settings > Monetization settings > **License testing**: tu cuenta de Google y las de quienes prueben compras. Con esas cuentas las compras no se cobran.

### D. Suscripciones en Play Console (después de C2)

1. **[Vos]** **Monetize with Play** (Monetizar con Play) > Products > **Subscriptions** > crear:
   - ID de producto `brota_pro_mensual`, nombre «Brotivo Pro mensual». Plan básico `mensual`, **Auto-renewing**, período mensual, precio US$ 5.99 (Play lo convierte a cada país: revisá el de la Argentina en la lista de países).
   - ID de producto `brota_pro_anual`, nombre «Brotivo Pro anual». Plan básico `anual`, Auto-renewing, período anual, precio US$ 49.99.
   - Los IDs no se pueden cambiar ni reusar: en minúsculas, como están acá.
2. **[Vos]** En cada plan básico, **Add offer**: ID `prueba-14-dias`, elegibilidad **New customer acquisition** > «**Never had any subscription**» (así nadie encadena la prueba del mensual con la del anual), una fase **Free trial** de 14 días. Activar el plan básico y la oferta.

### E. Conectar RevenueCat con Google Play

1. **[Vos]** En [Google Cloud Console](https://console.cloud.google.com): un proyecto, habilitar **Google Play Android Developer API** y **Google Play Developer Reporting API**. Crear una cuenta de servicio (IAM & Admin > Service Accounts > Create Service Account) con los roles **Pub/Sub Editor** y **Monitoring Viewer**, y una clave **JSON** (Manage Keys > Add Key > Create new key). El JSON no se manda por el chat ni se guarda en el repositorio.
2. **[Vos]** Play Console > **Users and permissions** > invitar al correo de la cuenta de servicio (`client_email` del JSON), con la app Brotivo y estos permisos de cuenta: *View app information and download bulk reports (read-only)*, *View financial data, orders, and cancellation survey responses*, *Manage orders and subscriptions* y *Manage store presence*.
3. **[Vos]** RevenueCat > Apps > la app de Google Play > **Service Account Credentials JSON**: subir el archivo. Después borrá la copia local. Las credenciales nuevas pueden tardar **hasta 36 horas** en funcionar («Invalid Play Store credentials» mientras tanto).
4. **[Vos]** Notificaciones en tiempo real (muy recomendadas): en la app de Google Play de RevenueCat, dejar que cree el tema de Pub/Sub y tocar «**Connect to Google**»; copiar el Topic ID. En Play Console > Monetize with Play > **Monetization setup** > Real-time developer notifications: pegarlo en *Topic name*, elegir «Subscriptions, voided purchases, and all one-time products», «Send test notification» y guardar.

### Antes de mandar la prueba cerrada a revisión (D-60)

Google revisa Pro con el código de acceso ([`acceso-revision.md`](acceso-revision.md)), que necesita dos cosas de RevenueCat que no dependen de los productos. Se adelantan de la fase F:
- **Hecho (8 de diciembre de 2026, D-61):** el entitlement **`pro`** en RevenueCat (sin productos todavía; se le agregan en F2), la clave secreta **V1** en GitHub (`REVENUECAT_SECRET_KEY`) con el servidor publicado y el build **1.0.0 (3)** con la pantalla del código. Probado de punta a punta con una cuenta temporal: el código da Pro por 30 días y el servidor lo reconoce.

### F. Catálogo en RevenueCat

1. **[Vos]** Product catalog > **Products** > + New > **Import Products**: tienen que aparecer `brota_pro_mensual:mensual` y `brota_pro_anual:anual`.
2. **[Vos]** Product catalog > **Entitlements** > + New entitlement: identificador **`pro`** > Attach los dos productos.
3. **[Vos]** Product catalog > **Offerings** > + New: identificador `default`, marcado como predeterminado. Add package: el de duración mensual con `brota_pro_mensual:mensual` y el anual con `brota_pro_anual:anual`.
4. **[Vos]** Project settings > General > «Transferring purchases seen on multiple App User IDs»: dejar **Transfer to new App User ID** (es el valor por defecto).
5. **[Vos]** API keys > **+ New secret API key**: nombre `supabase`, versión **V1** (el servidor usa la API v1). Copiala y, en PowerShell: `gh secret set REVENUECAT_SECRET_KEY --repo chsolis159-369-a/Brota` (la pide sin mostrarla); después `gh workflow run supabase.yml --repo chsolis159-369-a/Brota`. Si el panel no ofrece la versión V1, avisale a Claude: hay que pasar el servidor a la API v2.
6. **[Claude]** Verificar que el workflow de Supabase terminó en verde.

### G. Probar una compra sin pagar

1. **[Vos]** Desinstalar las APK de prueba de GitHub (otra firma) e instalar Brotivo desde el enlace de la prueba interna, con una cuenta de tester de licencia como única cuenta de Play en el teléfono.
2. **[Vos]** Plan > Pro: tienen que aparecer los precios de la tienda y «Probá 14 días gratis». Comprar con el medio de prueba que ofrece Google. En pruebas, los períodos se aceleran: la prueba gratis dura 3 minutos y un mes, 5 minutos (hasta 6 renovaciones).
3. **[Claude]** Revisar con vos que la app pase a Pro, que «Restaurar compras» funcione y que el servidor la reconozca (Examen final e historial del guía; hasta 5 minutos de demora por la caché). En RevenueCat, la compra aparece con «View Sandbox Data».

### H. Producción

1. **[Vos]** Si te aplica (B3): prueba cerrada con 12 testers anotados durante 14 días seguidos. Quien se da de baja antes no cuenta.
2. **[Vos]** Solicitar el acceso a Producción desde el panel de Play Console (la revisión suele tardar 7 días o menos). También: completar la configuración de la app (privacidad, anuncios, seguridad de los datos, clasificación; checklist, paso 3).
3. **[Claude, con tu OK]** Build final con las claves reales (también las de AdMob) y envío.

## Costos

- **RevenueCat**: gratis hasta US$ 2.500 de ingresos mensuales rastreados (antes de la comisión de la tienda); desde ahí, 1 %. Sin tarjeta cargada, al pasar ese monto se limitan funciones.
- **Google Play**: 15 % de las suscripciones de renovación automática.
- **EAS**: los builds se hacen solo con tu OK.

## Fuentes (consultadas el 7 de diciembre de 2026)

Google:
- Publicar una versión con la biblioteca de facturación antes de configurar productos, y notificaciones en tiempo real: [developer.android.com/google/play/billing/getting-ready](https://developer.android.com/google/play/billing/getting-ready)
- Perfil de pagos: [answer/3092739](https://support.google.com/googleplay/android-developer/answer/3092739); países admitidos para comerciantes: [table/3539140](https://support.google.com/googleplay/android-developer/table/3539140)
- Prueba cerrada para cuentas personales nuevas: [answer/14151465](https://support.google.com/googleplay/android-developer/answer/14151465)
- Suscripciones, planes básicos y ofertas: [answer/140504](https://support.google.com/googleplay/android-developer/answer/140504) y [answer/12154973](https://support.google.com/googleplay/android-developer/answer/12154973)
- Testers de licencia: [answer/6062777](https://support.google.com/googleplay/android-developer/answer/6062777); tiempos acelerados: [developer.android.com/google/play/billing/test](https://developer.android.com/google/play/billing/test)
- Prueba interna: [answer/3131213](https://support.google.com/googleplay/android-developer/answer/3131213)
- Comisión de servicio: [answer/112622](https://support.google.com/googleplay/android-developer/answer/112622)

RevenueCat:
- Proyectos: [docs/projects/overview](https://www.revenuecat.com/docs/projects/overview); claves de API: [docs/projects/authentication](https://www.revenuecat.com/docs/projects/authentication) y [docs/api-v2](https://www.revenuecat.com/docs/api-v2)
- Credenciales de Google Play: [docs/service-credentials/creating-play-service-credentials](https://www.revenuecat.com/docs/service-credentials/creating-play-service-credentials)
- Notificaciones de Google: [docs/platform-resources/server-notifications/google-server-notifications](https://www.revenuecat.com/docs/platform-resources/server-notifications/google-server-notifications)
- Productos de Android: [docs/getting-started/entitlements/android-products](https://www.revenuecat.com/docs/getting-started/entitlements/android-products); catálogo: [docs/projects/configuring-products](https://www.revenuecat.com/docs/projects/configuring-products)
- Restaurar compras: [docs/projects/restore-behavior](https://www.revenuecat.com/docs/projects/restore-behavior); pruebas en Google Play: [docs/test-and-launch/sandbox/google-play-store](https://www.revenuecat.com/docs/test-and-launch/sandbox/google-play-store)
- Precios: [revenuecat.com/pricing](https://www.revenuecat.com/pricing)

Sin confirmar en esas fuentes: si los compradores de la Argentina ven el precio en pesos (Play convierte desde la moneda que elijas; revisalo al cargar el precio), los nombres exactos de los botones para agregar la app de Google Play en RevenueCat y si la clave secreta V1 se sigue pudiendo crear (el formulario pide elegir la versión).
