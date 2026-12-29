# Checklist para publicar Brotivo en Google Play

Lo que hacés vos, en este orden (D-45). El código, la configuración y los textos ya están en el repositorio; acá van las cuentas, las claves y los formularios que solo puede completar la persona dueña de la app.

## 0. Servidor de Supabase (hecho el 2 de diciembre de 2026)

- **Hecho:** el servidor quedó publicado con un token de permisos acotados (D-53): reportar respuestas del guía y borrar la cuenta también en el servidor (requisitos de Google Play), el uso del día para el anuncio por foto y la función del clima. Las migraciones van por el pooler, porque GitHub no tiene IPv6.
- **Cuando venza el token** (le pusiste un año), generá uno nuevo en [supabase.com/dashboard/account/tokens](https://supabase.com/dashboard/account/tokens) («Generate new token», nombre `github`), limitado al proyecto de Brotivo y con estos permisos, con los nombres de la guía de Supabase:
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
- **Variables:** `powershell -ExecutionPolicy Bypass -File tools\cargar-claves-eas.ps1`. Carga todo al final, después del paso 5, y comprueba en EAS que cada variable haya quedado (D-57: hasta el 7 de diciembre decía «OK» sin cargar nada). Cargadas y comprobadas el 7 de diciembre: las 8 de production (Supabase, RevenueCat y AdMob) y las 3 de preview (Supabase y RevenueCat), todas *sensitive*. Solo falta la de teléfonos de prueba, que es opcional (paso 7). Cada dato es opcional: lo que todavía no tengas (AdMob), lo salteás con Enter y volvés a correr el script después, sin perder lo ya cargado.
- **Primer build** (solo con tu OK, porque usa la cuota de EAS): `npx.cmd eas-cli@latest build --platform android --profile production`. Conviene hacerlo con la clave de RevenueCat ya cargada: es el build con el que se prueban las compras ([`monetizacion.md`](monetizacion.md), fase C).
- En el primer build, EAS pregunta si genera la **clave de subida** (*upload keystore*): respondé que sí. La guarda EAS.
- **Copia de la clave, fuera del repositorio:** `npx.cmd eas-cli@latest credentials --platform android` → perfil **production** → *Keystore* → *Download existing keystore*. Guardá el archivo y las contraseñas que muestra en un lugar seguro (un gestor de contraseñas o un pendrive), **nunca** dentro de la carpeta del proyecto. Si se pierde, Google permite pedir un cambio de clave de subida, pero lleva días.
- El build termina en expo.dev con un archivo **.aab** para descargar.

## 3. Sitio web y formularios de la tienda

- **Hecho (7 de diciembre de 2026): correo de contacto** `ceibolabs.soporte1@gmail.com`, en el sitio (privacidad, términos y borrado de datos) y en la ficha (D-59).
- **Hecho (7 de diciembre de 2026): sitio publicado** en [chsolis159-369-a.github.io](https://chsolis159-369-a.github.io), desde el repositorio público `chsolis159-369-a.github.io` (GitHub Pages, rama `main`): inicio, [privacidad](https://chsolis159-369-a.github.io/privacidad.html), términos, cómo borrar los datos y `app-ads.txt` con tu ID de editor. Si cambia algo de `web/`, Claude lo vuelve a subir.
- **Avance (7 de diciembre de 2026, en borrador, sin enviar):** configuración de la tienda (categoría «Vivienda y hogar», correo y sitio), ficha principal con los textos, precio Gratis y en Contenido de la app: privacidad, anuncios, ID de publicidad, apps gubernamentales, funciones financieras, salud, estado de comerciante y seguridad de los datos. Faltan: las imágenes de la ficha, **Detalles de acceso** ([`acceso-revision.md`](acceso-revision.md), D-60), **Público objetivo** (depende de Detalles de acceso) y **Clasificación del contenido**.
- En Play Console > Contenido de la app, completá con los textos de esta carpeta:
  - Política de privacidad: `https://chsolis159-369-a.github.io/privacidad.html`.
  - Anuncios: **Sí**. ID de publicidad: **Sí** (publicidad, estadísticas y prevención de fraudes).
  - Seguridad de los datos: [`seguridad-de-datos.md`](seguridad-de-datos.md).
  - Clasificación del contenido y público objetivo (**18 o más**): [`clasificacion.md`](clasificacion.md).
- Ficha de la tienda: textos en [`ficha.md`](ficha.md) e imágenes listas en `docs/play/imagenes/` (ícono, gráfico destacado y 8 capturas).
- **Abogado:** antes de producción, que revise los términos, la privacidad (incluidas las dos leyendas de la Ley 25.326, que no se pudieron cotejar con el texto oficial porque las páginas del Estado no respondían) y lo de defensa del consumidor (botón de baja y de arrepentimiento).

## 4. Prueba interna y prueba cerrada

- **Hecho (8 de diciembre de 2026):** la versión **3 (1.0.0)** en Prueba interna, subida a mano (la primera la pide Google así; después se puede usar `npx.cmd eas-cli@latest submit --platform android --profile production`, que manda a prueba interna como borrador). Instalada en el teléfono del usuario desde el enlace de prueba, con el código de acceso probado (D-61).
- **Prueba cerrada:** Probar y publicar > Pruebas > **Prueba cerrada** > la pista por defecto > Administrar pista. **Testers:** una lista de correo con los **12 testers** y, como URL o correo para comentarios, `ceibolabs.soporte1@gmail.com`. **Países o regiones:** la Argentina (y los de los testers). **Versiones:** crear versión > Agregar desde la biblioteca > 3 (1.0.0), o promocionarla desde Prueba interna. Después, en **Descripción general de la publicación**, «Enviar cambios a revisión». Antes tienen que estar completas la ficha (con las imágenes de `docs/play/imagenes/`) y todo Contenido de la app.
- Cuando Google la aprueba (para una app nueva puede tardar unos días): Testers > «Cómo se unen los testers» > copiar el vínculo y mandárselo a los 12. Cada uno lo abre con la cuenta de Google de la lista, toca «Convertirte en tester» e instala desde Play. Tienen que quedar anotados **14 días seguidos** (si alguien se da de baja, sus días se cuentan de nuevo). Recién después se puede pedir el acceso a producción.

## 5. Productos de la suscripción

- Ver [`monetizacion.md`](monetizacion.md), fases B y D: el perfil de pagos (se vincula una sola vez) y las suscripciones `brota_pro_mensual` y `brota_pro_anual` con planes básicos `mensual` y `anual` y la oferta `prueba-14-dias`. Google habilita los productos recién con una versión publicada en alguna pista (la prueba interna del paso 4 alcanza).

## 6. RevenueCat

- Ver [`monetizacion.md`](monetizacion.md), fases A, E y F: proyecto y app de Google Play (`com.ceibolabs.brota`), clave pública `goog_` a EAS con `tools\cargar-claves-eas.ps1`, cuenta de servicio de Google Cloud con sus permisos en Play Console (hasta 36 horas en activarse), notificaciones en tiempo real, entitlement **`pro`**, offering por defecto y la clave secreta **V1** a GitHub con `gh secret set REVENUECAT_SECRET_KEY --repo chsolis159-369-a/Brota` (`tools\cargar-claves.ps1` no la carga).

## 7. AdMob

- **Hecho (7 de diciembre de 2026):** la cuenta, la app BROTA en AdMob (todavía sin tienda) y los cuatro bloques: dos con recompensa (sumar preguntas y analizar fotos), un intersticial (final de los tests de módulo) y un nativo avanzado (Hoy, Aprender, lecciones y glosario). El ID de editor `pub-2686045828442323` ya está en `web/app-ads.txt` (D-58).
- **IDs en EAS:** cargados y comprobados el 7 de diciembre (D-57): el ID de la app y los cuatro bloques, solo en production (el APK preview sigue con los anuncios de prueba de Google).
- **Dispositivo de prueba**, antes de instalar el build de producción: AdMob > **Settings** > **Test devices** > **Add test device**: un nombre, plataforma Android y el ID de publicidad del teléfono (en el teléfono: Ajustes > Google > Anuncios). Empieza a valer en minutos y puede tardar hasta 24 horas. En ese teléfono los anuncios salen marcados «Test Ad» (en los nativos, al principio del título). Nunca toques anuncios reales de tu propia app: es tráfico inválido y AdMob puede limitar o suspender la cuenta. (El paso 5 del script, con el ID que aparece en el registro de Android, es la otra forma; con la de AdMob alcanza.)
- **Mensaje de consentimiento:** AdMob > **Privacy & messaging** > tarjeta **European regulations** > Create > **Create message**: Select apps > BROTA > Confirm; idioma español (y los que quieras sumar); dejá activada la opción «Do not consent»; Targeting: **Countries subject to GDPR (EEA, UK, and Switzerland)**; la URL de privacidad `https://chsolis159-369-a.github.io/privacidad.html`; **Publish**. La app ya lo muestra con el SDK de consentimiento (D-49). El mensaje de *US state regulations* es opcional.
- **Pagos:** AdMob > **Payments** > **Set up payments**: tipo de cuenta **Individual** (no se puede cambiar después), nombre igual al de tu cuenta bancaria, una dirección postal donde recibas correo y tu teléfono. Después, los datos fiscales: Payments > Settings > Manage settings > el lápiz junto al país > Manage tax info. La verificación de la cuenta (con los datos de pago) también es requisito para que la app sirva anuncios, y suele tardar hasta 24 horas. Al llegar a US$ 10 de ganancias Google verifica tu identidad y tu dirección (manda un PIN por correo postal, que tarda 2 o 3 semanas) y te pide el medio de cobro; paga una vez por mes, cuando el saldo supera los US$ 100.
- **Cuando Brotivo esté publicada en producción** (en prueba interna o cerrada no se puede vincular):
  1. Publicá el sitio de `web/` (paso 3) y, en Play Console > **Grow users** > **Store presence** > **Store settings** > Store listing contact details, poné como sitio web `https://chsolis159-369-a.github.io`. `app-ads.txt` tiene que estar en la raíz de ese sitio.
  2. AdMob > **Apps** > **View all apps** > BROTA > **Add store**: buscá `com.ceibolabs.brota` y agregala. Si la publicaste recién, puede tardar de 24 a 48 horas en aparecer.
  3. Pasadas 24 horas, AdMob > Apps > **app-ads.txt** > «Check for updates», y en la app, App settings > **Verify app**. Desde enero de 2025 las apps nuevas se verifican con `app-ads.txt`, y recién ahí empieza la revisión de AdMob (2 o 3 días). Hasta que la app quede «Ready», AdMob sirve anuncios de forma limitada.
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
