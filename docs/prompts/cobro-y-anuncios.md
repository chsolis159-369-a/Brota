# Prompt para Claude Code · BROTA lista para cobrar, con anuncios en el plan Gratis

> Abrí la carpeta BROTA en VS Code y pegá en el chat de Claude Code todo lo que está debajo de la línea.

---

Quiero publicar BROTA en Google Play y que gane plata: la suscripción Pro cobrada de verdad, anuncios reales en el plan Gratis (en el Agente, una publicidad por cada foto, y algunos lugares más que te marco abajo). Dejala lista para eso.

## Reglas para este trabajo
- Leé `CLAUDE.md`, `AGENTS.md`, `PLAN.md` y `DECISIONS.md` (llega a D-44) y respetalos. En especial: textos nuevos en los cinco idiomas y en la lista de textos nuevos de `__tests__/textos.test.ts`; antes de tocar APIs de Expo o EAS, leé la documentación de la versión del `package.json` (SDK 58); dependencias con `npx expo install`; nada a mano en `android/` ni `ios/` (CNG); sin claves, modo simulado (D-09).
- Esto completa H5 (RevenueCat) y adelanta de H6 lo que exige la tienda (`eas.json`, borrado en el servidor, privacidad real).
- Preguntame solo por cuentas o claves que únicamente yo puedo crear. Si falta una, dejalo andando en modo simulado y seguí.
- Claves: nunca me las pidas por el chat ni escribas valores en archivos del repo. Las públicas van como variables de EAS o de GitHub; las secretas, como secretos de Supabase, GitHub o EAS. No generes ni commitees keystores.
- Trabajá en el orden de las fases. Al cerrar cada una: `npm run verificar` en verde, commit y push (así GitHub Actions verifica y publica las funciones) y un resumen de 3 líneas para mí.

## Decisiones ya tomadas (no las cambies sin avisarme)
1. **Un anuncio por foto, solo en Gratis.** Es un anuncio con recompensa que la persona elige ver ("Ver anuncio y analizar"), no un intersticial automático: AdMob no permite intersticiales después de cada acción del usuario. En Pro no hay anuncios.
2. **Nunca se traba por falta de anuncios.** Si no hay anuncio disponible (error o sin inventario), la foto se analiza igual. Si la persona cierra el anuncio antes del final, la foto no se manda y queda pendiente para reintentar sin volver a sacarla.
3. **Siguen los anuncios de D-38** para sumar preguntas, sin cambios.
4. **plant.id (Kindwise) solo en Pro.** En Gratis la foto la analiza solo Claude. Motivo (anotalo en DECISIONS): cada foto pide especie y salud (`health: 'all'`), o sea 2 créditos, unos €0,10 a precio base, y un anuncio con recompensa en Latinoamérica rinde del orden de US$0,002.
5. **Límites de D-34 sin cambios** (Gratis 6 preguntas por día, Pro 30, fotos 10), pero el de fotos pasa a ser por plan para poder bajarlo rápido. La foto sigue contando como una pregunta del día.
6. **Primero lo que pide Google Play**, así arranco la prueba cerrada (12 testers durante 14 días seguidos) mientras hacés el cobro y los anuncios.
7. **Más anuncios en Gratis, fuera del Agente**: un intersticial al terminar los tests de módulo (con tope) y tarjetas de anuncio nativo en Hoy y en Aprender. Sin banners ni anuncios al abrir la app: rinden poco y cansan en una app que se abre varias veces por día. Nada de anuncios en los datos de la persona (cultivos y bitácora) ni en exámenes. Con Pro, ningún anuncio en ningún lado.

## Fase 1 · Un build que Google Play acepte
- **EAS**: `eas.json` con perfiles `development`, `preview` (APK para instalar a mano, con anuncios de prueba) y `production` (AAB, `autoIncrement`), `cli.appVersionSource: "remote"` y `submit.production.android` con `track: "internal"` y `releaseStatus: "draft"`. Sin valores en `eas.json`.
- **Variables de producción** como variables de entorno de EAS (entorno `production`): Supabase, RevenueCat, bloques e ID de app de AdMob y dispositivos de prueba. Hacé `tools/cargar-claves-eas.ps1` al estilo de `tools/cargar-claves.ps1`: pide cada dato en la ventana y lo carga con `npx eas-cli env:create`, sin dejarlo en archivos ni en el log.
- **Firma**: la clave de subida la crea y la guarda EAS en el primer build de producción. Documentá en el README cómo bajar una copia con `npx eas-cli credentials` y guardarla fuera del repo. Sumá `*.keystore` al `.gitignore`.
- **Arquitecturas**: el AAB con armeabi-v7a, arm64-v8a, x86 y x86_64, para que entren los teléfonos de 32 bits. El APK de prueba de GitHub Actions puede seguir como está (actualizá su comentario).
- **Permisos**: bloqueá `ACCESS_FINE_LOCATION` (el clima usa ubicación aproximada) y `SYSTEM_ALERT_WINDOW` con `android.blockedPermissions`, y agregá `com.android.vending.BILLING` desde ya: Play no deja crear suscripciones hasta que se sube un build con facturación. Revisá el manifest final y anotá en DECISIONS cada permiso y para qué es.
- **Versión** 1.0.0 en la config y en `package.json`; el versionCode lo lleva EAS. Que siga en targetSdk 36.
- **Reportar respuestas del guía** (Google Play exige que las apps con contenido generado por IA permitan reportarlo sin salir de la app): en cada respuesta con IA, un botón chico "Reportar" (área táctil de 44 px o más) → motivo (ofensiva, peligrosa, incorrecta, otra) y comentario opcional → `accion: "reportar"` en la función `agente`, que guarda en una tabla nueva `reportes_ia` (migración con RLS; escribe solo el servidor) el texto reportado recortado, el motivo, el comentario, el idioma y la fecha. Al terminar: "Gracias, lo vamos a revisar." No va en las respuestas por reglas.
- **Borrar la cuenta también en el servidor**: "Borrar mi cuenta y todos los datos" borra además lo del servidor (uso del agente, exámenes, reportes y el usuario anónimo) con una función (`borrar-cuenta`, como dice PLAN.md, o una acción), y sigue la limpieza local de hoy.
- **Privacidad y términos reales**, en la app y en una carpeta `web/` (sitio estático para GitHub Pages, en un repositorio público aparte `chsolis159-369-a.github.io`): inicio, privacidad, términos, cómo borrar los datos y `app-ads.txt` con un marcador para mi ID de editor de AdMob.
  - La privacidad sale del código: qué queda en el teléfono, qué va a Supabase, que las fotos van a Anthropic (y en Pro también a Kindwise), AdMob y el ID de publicidad, compras con Google Play y RevenueCat, ubicación aproximada para el clima, cuánto se guarda, cómo borrar y contacto, más lo que pide la Ley 25.326 (derechos de acceso, rectificación y supresión, y la leyenda de la AAIP).
  - Los términos (D-35) dejan de decir "versión de prueba", suman suscripción, anuncios y reportes, y llevan la nota de revisarlos con un abogado.
- **Papeles para Play Console** en `docs/play/`: `seguridad-de-datos.md` (respuestas del formulario, dato por dato), `ficha.md` (nombre, descripción corta de hasta 80 caracteres y completa de hasta 4000, en español rioplatense, sin prometer lo que la app no hace y sin mencionar cannabis), `clasificacion.md` (cuestionario de clasificación: referencias a drogas por el logo de D-28, contenido generado por IA, compras y anuncios; público objetivo sugerido: mayores de 18) y `checklist.md` (abajo).
- Al cerrar la fase, decime exactamente qué comandos corro para el primer build de producción.

## Fase 2 · Cobrar la suscripción (H5)
- `react-native-purchases` (y `react-native-purchases-ui` solo si simplifica algo). Servicio nuevo `src/servicios/compras.ts`: configura RevenueCat con `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` / `EXPO_PUBLIC_REVENUECAT_IOS_KEY`; sin clave, modo simulado (todos Gratis y el paywall avisa que el cobro todavía no está disponible).
- **Identidad**: después de `asegurarSesion`, `Purchases.logIn(<id del usuario de Supabase>)`, así el servidor valida con `esPro(user.id)` (`supabase/functions/_shared/revenuecat.ts`). Si se reinstala la app, "Restaurar compras" pasa la suscripción al usuario nuevo.
- El plan de la app sale del entitlement `pro` activo (listener de CustomerInfo). `elegirPlanLocal` y el texto `planes.cobroLocal` quedan solo en desarrollo (`__DEV__`).
- **Paywall** = la pantalla Plan de hoy (D-42) con el offering por defecto (`brota_pro_mensual` y `brota_pro_anual`): precio y período que da la tienda (nunca escritos a mano), los 14 días gratis solo si la tienda dice que la persona puede usarlos, renovación automática y cómo cancelar, "Restaurar compras" y enlaces a términos y privacidad. Con Pro: "Gestionar suscripción" (managementURL), también en Configuración > Perfil. Errores: cancelada por la persona (sin mensaje), pendiente, sin conexión y ya suscripto.
- Todos los puntos de paywall de CLAUDE.md y el nuevo del anuncio por foto llevan a este paywall. Eventos `paywall_visto`, `trial_iniciado` y `compra_ok`.
- Al borrar la cuenta: `Purchases.logOut()`. Si tiene Pro, antes avisá que borrar la cuenta no cancela la suscripción y ofrecé "Gestionar suscripción".
- Servidor: cacheá unos minutos el resultado de `esPro` para no consultar a RevenueCat en cada pregunta.

## Fase 3 · Un anuncio por foto en el Agente
- Acción nueva `accion: "uso"` en la función `agente`: devuelve si es Pro, preguntas usadas, límite y extra de hoy, fotos usadas y límite, y anuncios de preguntas vistos y tope.
- En Gratis, después de sacar o elegir la foto (los dos botones de la tarjeta de fotos y "Mandar foto" del reconocimiento) y antes de mandarla:
  1. Las consultas de dosis, consumo o venta se responden como hoy, sin anuncio.
  2. Pedí `uso`. Si no quedan fotos o preguntas, mostrá el aviso de límite (y el botón de D-38 si corresponde) sin anuncio. Sin conexión, el aviso de sin conexión, sin anuncio.
  3. La foto aparece en el chat como pendiente, con "Para analizar la foto, mirá un anuncio corto." y los botones "Ver anuncio y analizar", "Pasate a Pro: sin anuncios" y "Descartar".
  4. Anuncio visto completo → se manda como hoy. Cerrado antes del final → queda pendiente. Sin anuncio disponible → se manda igual, con un aviso corto.
- Texto chico en la tarjeta de fotos, solo en Gratis: "En Gratis, cada foto se analiza después de un anuncio corto. Con Pro, sin anuncios."
- `verAnuncioConRecompensa` recibe el lugar (`'preguntas' | 'foto'`), con un bloque propio para fotos: `EXPO_PUBLIC_ADMOB_REWARDED_FOTO_ANDROID` / `EXPO_PUBLIC_ADMOB_REWARDED_FOTO_IOS` (sin él, el de prueba de Google). Precargá el próximo anuncio después de mostrar uno.
- La decisión "¿hay que mostrar anuncio?" va en una función pura de `src/reglas/`, con pruebas. Bandera `ANUNCIO_POR_FOTO = true` en `src/config/flags.ts`.
- **Costos**: plant.id solo si el servidor confirma Pro (constante `KINDWISE_EN_GRATIS = false` en `supabase/functions/_shared/agente.ts`). `LIMITE_FOTOS_DIARIO` pasa a `{ gratis: 10, pro: 10 }`. La app muestra los límites que devuelve `uso` (sin conexión, los de `src/reglas/dominio.ts`) y la prueba que sincroniza la app con el servidor sigue.
- Agregá `KINDWISE_API_KEY` al paso de secretos de `.github/workflows/supabase.yml` (quedó pendiente de D-31).

## Fase 4 · AdMob real
- Pasá la config a `app.config.ts` (o que complete `app.json`) para que el ID de la app de AdMob salga de `ADMOB_ANDROID_APP_ID` / `ADMOB_IOS_APP_ID` al compilar; sin ellas, los de prueba.
- En desarrollo, siempre bloques de prueba. Mis teléfonos de prueba van en `EXPO_PUBLIC_ADMOB_DISPOSITIVOS_PRUEBA` (lista separada por comas) con `setRequestConfiguration`, para probar el build de producción sin generar tráfico inválido. `maxAdContentRating` "T".
- Consentimiento con UMP (`AdsConsent.gatherConsent()`) antes del primer anuncio; si el formulario de opciones de privacidad es obligatorio, una entrada "Privacidad de los anuncios" en Configuración.
- En Android, que la personalización la decida el consentimiento (los anuncios personalizados rinden más donde están permitidos); en iOS siguen los no personalizados, sin pedir seguimiento (D-38). Actualizá la privacidad.
- La verificación del lado del servidor (SSV) de AdMob para los dos flujos queda para después: anotala en PLAN.md como siguiente paso.

## Fase 5 · Más anuncios en Gratis, fuera del Agente
Solo en Gratis. Sumá "Sin anuncios" a lo que incluye Pro en la pantalla Plan (texto nuevo).
- **Intersticial al terminar un test de módulo**: después de tocar "Ver mi puntaje" en la última pregunta y antes de la pantalla de resultado, con una pausa corta antes de mostrarlo (en el test se toca rápido y así se evitan toques sin querer). Es el final de un tramo de contenido, donde Google Play acepta un anuncio de pantalla completa, y AdMob recomienda mostrarlo antes de la pantalla con los botones para seguir, no después. El tope va en una función pura de `src/reglas/`, con pruebas: como mucho uno cada 2 tests terminados, con al menos 5 minutos entre uno y otro, hasta 4 por día, nunca justo después de otro anuncio y nunca el primer día de uso. Se precarga al empezar el test; si al terminar no está listo, se sigue sin anuncio (no se hace esperar a nadie). Nada de intersticiales al empezar un test, una lección o un examen.
- **Anuncio nativo**: una tarjeta con la etiqueta "Anuncio" arriba, hecha con `src/tema` pero distinta del contenido (fondo o borde propio) y con separación clara de los botones, para que no se toque sin querer. Componente reutilizable `AnuncioNativo` con `NativeAdView` de `react-native-google-mobile-ads`. Va en:
  - Hoy: una tarjeta al final, debajo del clima y el consejo del día.
  - Aprender > Módulos: una tarjeta después del tercer módulo de la lista (con el filtro de categoría que esté elegido).
  - Al final de cada lección, después del texto y antes del botón "Siguiente lección" o "Hacer el test".
  - Glosario: una tarjeta después del décimo término (o al final, si hay menos).
  Si no hay anuncio, la tarjeta no ocupa lugar. Nada de nativos el primer día de uso.
- **Sin anuncios** en: onboarding, Mis cultivos, detalle de cultivo y bitácora, exámenes y constancia, Plan, Configuración, ni al abrir o volver a la app. Sin banners.
- Bloques nuevos: `EXPO_PUBLIC_ADMOB_INTERSTICIAL_ANDROID` / `EXPO_PUBLIC_ADMOB_INTERSTICIAL_IOS` y `EXPO_PUBLIC_ADMOB_NATIVO_ANDROID` / `EXPO_PUBLIC_ADMOB_NATIVO_IOS` (sin ellos, los de prueba de Google). Sumalos a `tools/cargar-claves-eas.ps1` y al README.
- Bandera `ANUNCIOS_GRATIS = true` en `src/config/flags.ts` para apagar de golpe intersticiales y nativos. En los flujos de Maestro de GitHub Actions van apagados o simulados, para que no rompan las pruebas.
- Accesibilidad: el lector de pantalla dice "Anuncio"; que funcionen en modo oscuro y con letra grande, y que pase `__tests__/sinValoresFijos.test.ts`.

## Fase 6 · Clima con uso comercial
El plan gratis de Open-Meteo no permite uso comercial, y con suscripción y anuncios la app pasa a serlo. Elegí la opción más simple y anotala en DECISIONS: (a) plan comercial de Open-Meteo con la clave en una Edge Function (secreto `OPEN_METEO_API_KEY`, nunca en la app; la clave la consigo yo), o (b) otro proveedor detrás de `ProveedorClima` cuyos términos actuales permitan uso comercial gratis (con la atribución que pida), verificado en esos términos.

## Pruebas y cierre
- Jest: compras con RevenueCat simulado, la regla del anuncio por foto, el tope de los intersticiales, que con Pro no se pida ningún anuncio, `uso`, `reportar`, plant.id solo en Pro, límites sincronizados, textos e idiomas. Maestro: paywall desde cada punto y foto en Gratis con anuncio (si en CI el anuncio no es confiable, un modo simulado de anuncios solo para pruebas).
- DECISIONS desde D-45, una por tema. PLAN.md: H5 hecho y lo adelantado de H6 marcado. README: variables nuevas, cómo compilar para Play y cómo probar una compra sin pagar.
- Al final, mostrame `docs/play/checklist.md`.

## `docs/play/checklist.md` (lo que hago yo, en este orden)
1. Crear la cuenta de Play Console (pago único de US$25) y la app `com.ceibolabs.brota`.
2. `npx eas-cli login`, cargar las variables con `tools/cargar-claves-eas.ps1`, primer build de producción y copia de la clave de subida fuera del repo.
3. Publicar `web/` en GitHub Pages y completar en Play Console: privacidad, anuncios (sí), ID de publicidad, seguridad de los datos, clasificación y público objetivo.
4. Subir el primer AAB a mano a prueba interna y después a prueba cerrada. Con cuenta personal: 12 testers anotados durante 14 días seguidos (arrancar cuanto antes).
5. Crear `brota_pro_mensual` y `brota_pro_anual` con la oferta de 14 días gratis y precios en pesos para Argentina.
6. RevenueCat: proyecto, app de Android con la cuenta de servicio de Google Play, entitlement `pro`, offering por defecto y claves (la pública a EAS; la secreta a GitHub con `tools/cargar-claves.ps1`).
7. AdMob: app, cuatro bloques (con recompensa para preguntas, con recompensa para fotos, intersticial para los tests de módulo y nativo para Hoy y Aprender), mensaje de consentimiento, mi teléfono como dispositivo de prueba y `app-ads.txt` con mi ID. Ojo con D-38: el logo de plántula de cannabis puede limitar los anuncios.
8. Testers de licencia para probar compras sin pagar.
9. Desinstalar la APK de prueba antes de instalar la de Play (tiene otra firma).
10. Clima comercial si se eligió Open-Meteo; contador por monotributo y exportación de servicios; abogado para términos, privacidad y defensa del consumidor (botón de baja y de arrepentimiento).
