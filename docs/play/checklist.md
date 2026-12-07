# Checklist para publicar BROTA en Google Play

Lo que hacés vos, en este orden (D-45). El código, la configuración y los textos ya están en el repositorio; acá van las cuentas, las claves y los formularios que solo puede completar la persona dueña de la app.

## 0. Servidor de Supabase (hecho el 2 de diciembre de 2026)

- **Hecho:** el servidor quedó publicado con un token de permisos acotados (D-53): reportar respuestas del guía y borrar la cuenta también en el servidor (requisitos de Google Play), el uso del día para el anuncio por foto y la función del clima. Las migraciones van por el pooler, porque GitHub no tiene IPv6.
- **Cuando venza el token** (le pusiste un año), generá uno nuevo en [supabase.com/dashboard/account/tokens](https://supabase.com/dashboard/account/tokens) («Generate new token», nombre `github`), limitado al proyecto de BROTA y con estos permisos, con los nombres de la guía de Supabase:
  - **Project settings**, **API keys** y **API key secrets**: *Read only* (vincular el proyecto).
  - **Connection pooling**: *Read only* (las migraciones van por el pooler).
  - **Auth config**: *Read only* (comprobar que las sesiones anónimas estén activadas).
  - **Edge Functions** y **Edge function secrets**: *Read and write* (publicar las funciones y cargar sus claves).
- Cargalo con `gh secret set SUPABASE_ACCESS_TOKEN --repo chsolis159-369-a/Brota` (lo pide sin mostrarlo) y volvé a publicar con `gh workflow run supabase.yml --repo chsolis159-369-a/Brota`; fijate que termine en verde (`gh run list --workflow supabase.yml --limit 1`). Las migraciones usan la contraseña de la base (`SUPABASE_DB_PASSWORD`), que no cambia.

## 1. Cuenta de Play Console y la app

- Crear la cuenta de desarrollador en [Play Console](https://play.google.com/console) (pago único de US$ 25). Con cuenta **personal**, Google exige una prueba cerrada con **12 testers durante 14 días seguidos** antes de poder publicar en producción: conviene arrancarla cuanto antes (paso 4).
- Crear la app con el paquete **`com.ceibolabs.brota`** (`com.brota.app` ya estaba en uso en Play, D-54), idioma predeterminado español (Latinoamérica), app (no juego), gratis (con compras).

## 2. EAS: proyecto, variables y primer build de producción

- **Hecho (7 de diciembre de 2026):** sesión de Expo en la PC (`cristian369`) y proyecto `@cristian369/brota` vinculado en `app.json` (D-55). En PowerShell, `npx.cmd` en lugar de `npx` (la política de ejecución bloquea `npx.ps1`).
- **Variables:** `powershell -ExecutionPolicy Bypass -File tools\cargar-claves-eas.ps1`. Carga todo al final, después del paso 5. Cada dato es opcional: lo que todavía no tengas (AdMob), lo salteás con Enter y volvés a correr el script después, sin perder lo ya cargado.
- **Primer build** (solo con tu OK, porque usa la cuota de EAS): `npx.cmd eas-cli@latest build --platform android --profile production`. Conviene hacerlo con la clave de RevenueCat ya cargada: es el build con el que se prueban las compras ([`monetizacion.md`](monetizacion.md), fase C).
- En el primer build, EAS pregunta si genera la **clave de subida** (*upload keystore*): respondé que sí. La guarda EAS.
- **Copia de la clave, fuera del repositorio:** `npx.cmd eas-cli@latest credentials --platform android` → perfil **production** → *Keystore* → *Download existing keystore*. Guardá el archivo y las contraseñas que muestra en un lugar seguro (un gestor de contraseñas o un pendrive), **nunca** dentro de la carpeta del proyecto. Si se pierde, Google permite pedir un cambio de clave de subida, pero lleva días.
- El build termina en expo.dev con un archivo **.aab** para descargar.

## 3. Sitio web y formularios de la tienda

- **Correo de contacto:** elegí uno para la app (conviene uno nuevo, no el personal) y reemplazá `CORREO-DE-CONTACTO` en los archivos de `web/`. Es el que figura en la privacidad, los términos y la ficha.
- **GitHub Pages:** creá un repositorio **público** llamado `chsolis159-369-a.github.io` y subí ahí el contenido de la carpeta `web/` (los archivos sueltos en la raíz, con `.nojekyll`). En unos minutos queda en `https://chsolis159-369-a.github.io`.
- En Play Console > Contenido de la app, completá con los textos de esta carpeta:
  - Política de privacidad: `https://chsolis159-369-a.github.io/privacidad.html`.
  - Anuncios: **Sí**. ID de publicidad: **Sí** (publicidad, estadísticas y prevención de fraudes).
  - Seguridad de los datos: [`seguridad-de-datos.md`](seguridad-de-datos.md).
  - Clasificación del contenido y público objetivo (**18 o más**): [`clasificacion.md`](clasificacion.md).
- Ficha de la tienda: [`ficha.md`](ficha.md), con el ícono, la imagen destacada y las capturas.
- **Abogado:** antes de producción, que revise los términos, la privacidad (incluidas las dos leyendas de la Ley 25.326, que no se pudieron cotejar con el texto oficial porque las páginas del Estado no respondían) y lo de defensa del consumidor (botón de baja y de arrepentimiento).

## 4. Prueba interna y prueba cerrada

- Subí el primer **.aab** a mano en Play Console > Probar y publicar > **Prueba interna** > Crear versión. (Después se puede subir con `npx eas-cli@latest submit --platform android --profile production`, que manda a prueba interna como borrador, pero el primer envío lo pide Google a mano.)
- Pasalo a **Prueba cerrada** y sumá **12 testers** (sus correos de Google). Tienen que quedar anotados y con la app instalada **14 días seguidos**. Recién después se puede pedir el acceso a producción.

## 5. Productos de la suscripción

- Ver [`monetizacion.md`](monetizacion.md), fases B y D: el perfil de pagos (se vincula una sola vez) y las suscripciones `brota_pro_mensual` y `brota_pro_anual` con planes básicos `mensual` y `anual` y la oferta `prueba-14-dias`. Google habilita los productos recién con una versión publicada en alguna pista (la prueba interna del paso 4 alcanza).

## 6. RevenueCat

- Ver [`monetizacion.md`](monetizacion.md), fases A, E y F: proyecto y app de Google Play (`com.ceibolabs.brota`), clave pública `goog_` a EAS con `tools\cargar-claves-eas.ps1`, cuenta de servicio de Google Cloud con sus permisos en Play Console (hasta 36 horas en activarse), notificaciones en tiempo real, entitlement **`pro`**, offering por defecto y la clave secreta **V1** a GitHub con `gh secret set REVENUECAT_SECRET_KEY --repo chsolis159-369-a/Brota` (`tools\cargar-claves.ps1` no la carga).

## 7. AdMob

- Crear la app en [AdMob](https://admob.google.com) y vincularla con la de Play Console.
- Crear **cuatro bloques de anuncios**:
  1. Con recompensa, para sumar preguntas al guía.
  2. Con recompensa, para analizar fotos.
  3. Intersticial, para el final de los tests de módulo.
  4. Nativo, para Hoy, Aprender, las lecciones y el glosario.
- Cargar el ID de la app y los cuatro bloques en EAS con `tools\cargar-claves-eas.ps1`.
- **Mensaje de consentimiento:** en AdMob > Privacidad y mensajería, crear el mensaje del RGPD (y el de las leyes de EE. UU. si querés) para la app.
- Tu teléfono como **dispositivo de prueba** (AdMob > Configuración > Dispositivos de prueba, y en el script), para no generar tráfico inválido al probar el build de producción.
- Poner tu **ID de editor** en `web/app-ads.txt` (reemplazá `pub-0000000000000000`) y volver a publicar el sitio.
- Ojo (D-38): el logo es una plántula de cannabis y las políticas de AdMob restringen los anuncios en apps con referencias a drogas. Puede que AdMob limite o rechace los anuncios; si pasa, avisale a Claude.

## 8. Probar compras sin pagar

- Ver [`monetizacion.md`](monetizacion.md), fases C3 y G: testers de licencia (Manage account > Play apps settings > Monetization settings > License testing) y la app instalada desde el enlace de la prueba interna (no el APK de GitHub). En las pruebas, la prueba gratis dura 3 minutos y un mes, 5.

## 9. Antes de instalar la versión de Play

- **Desinstalá la APK de prueba** de GitHub Actions: tiene otra firma y Android no deja instalar encima. Al desinstalar se borran los datos de prueba del teléfono.
- Si tenés una APK de prueba anterior al cambio de paquete (D-54), figura como otra app (`com.brota.app`) y no se actualiza más: desinstalala también.

## 10. Antes de producción

- **Clima con uso comercial (D-51):** el plan gratis de Open-Meteo no permite apps con suscripción o anuncios. Antes de publicar, contratá el plan **API Standard** en [open-meteo.com/en/pricing](https://open-meteo.com/en/pricing) (precio fijo por mes, 1 millón de consultas: alcanza de sobra, sin cobros por exceso), cargá la clave con `gh secret set OPEN_METEO_API_KEY --repo chsolis159-369-a/Brota` (la pide sin mostrarla) y volvé a publicar con `gh workflow run supabase.yml --repo chsolis159-369-a/Brota`. No hace falta otra versión de la app: apenas el servidor tiene la clave, el clima pasa por el plan comercial.
- **Contador:** monotributo y exportación de servicios (las tiendas te pagan desde el exterior).
- **Abogado:** términos, privacidad y defensa del consumidor (botón de baja y de arrepentimiento).
- **Etiqueta «Prueba»:** la cabecera dice «Plan gratis · Prueba» (`VERSION_PRUEBA`). Decidí si se saca para producción.
