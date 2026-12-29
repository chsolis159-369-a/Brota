# Brotivo

Bitácora de cultivo con aprendizaje, exámenes y suscripción Pro, para iOS y Android.

- Reglas del proyecto: [CLAUDE.md](CLAUDE.md)
- Plan por hitos y estado: [PLAN.md](PLAN.md)
- Decisiones tomadas: [DECISIONS.md](DECISIONS.md)
- Observaciones de contenido: [CONTENIDO_PENDIENTE.md](CONTENIDO_PENDIENTE.md)
- Fuente de verdad del comportamiento y los textos: `reference/brota-v9-prototipo.html`

## Requisitos

- Node.js LTS (probado con 26.13.1), npm, Git y la CLI de GitHub (`gh`)
- No hace falta Android Studio en la PC: el APK y los flujos de Maestro se compilan y corren en
  GitHub Actions (D-21, D-23). Para probar en un teléfono, se descarga el artefacto `brota-apk`.

## Primeros pasos

```bash
npm install
npm run verificar        # tipos, lint, contenido y pruebas, como en GitHub
git push                 # dispara GitHub Actions: APK + Maestro
```

Si alguna vez se instala Android localmente: `npm run android` (development build en el emulador),
`npm run android:release` (build con el JS incluido) y `npm run test:e2e` (Maestro).

## Scripts

| Comando | Qué hace |
|---|---|
| `npm test` | Pruebas con Jest (lógica, base de datos con SQLite real, textos, tema) |
| `npm run test:prototipo` | 259 comprobaciones que corren el prototipo v9 real en Node |
| `npm run lint:contenido` | Auditoría de `content/modulos.json` (falla ante preguntas mal formadas) |
| `npm run contenido:check` | Verifica que `content/modulos.json` siga igual al prototipo |
| `npm run contenido:extraer` | Vuelve a extraer el contenido del prototipo |
| `npm run typecheck` | TypeScript estricto |
| `npm run lint` | ESLint |
| `npm run verificar` | Todo lo anterior en orden |
| `npm run test:e2e` | Flujos de Maestro en el emulador |

## Integración continua (GitHub Actions)

`.github/workflows/android.yml` corre en cada push a `main`, en cada pull request y a mano:
1. `npm run verificar` (tipos, lint, contenido y pruebas).
2. Compila el APK release para arm64-v8a (teléfonos) y x86_64 (emulador) y lo guarda como artefacto `brota-apk`. Está firmado con la clave de depuración: sirve para instalar a mano en un teléfono de prueba, no para la tienda (eso es H6, con EAS).
3. Levanta un emulador Android 16 y corre los flujos de Maestro; los resultados quedan en el artefacto `maestro`.

En Windows la compilación local de Android choca con el límite de 260 caracteres de ruta (D-23); por eso se compila en Linux.

## Activar el Agente con IA (Supabase + Claude)

El Agente responde con IA a través de la Edge Function `agente` (D-27). La forma más simple de activarlo es crear las cuentas de Supabase y Anthropic (pasos 1 y 2) y correr `powershell -ExecutionPolicy Bypass -File tools\cargar-claves.ps1`: pide cada dato, abre la página de donde sacarlo, lo carga en GitHub y publica la función. A mano:

1. **Supabase** (https://supabase.com): crear un proyecto. Las sesiones anónimas las activa el workflow (si falla, en *Authentication → Sign In / Providers → Allow anonymous sign-ins*).
2. **Anthropic** (https://console.anthropic.com): cargar crédito en *Billing* (la API no usa la suscripción de claude.ai), crear una API key y, recomendado, fijar un límite de gasto mensual.
3. **GitHub** → el repositorio → *Settings → Secrets and variables → Actions*:
   - Pestaña **Variables** (públicas):
     - `SUPABASE_PROJECT_REF`: el *Reference ID* del proyecto (está en la URL: `https://<ref>.supabase.co`).
     - `EXPO_PUBLIC_SUPABASE_URL`: `https://<ref>.supabase.co`.
     - `EXPO_PUBLIC_SUPABASE_ANON_KEY`: la clave pública (*publishable* o *anon*) de *Project Settings → API Keys*.
   - Pestaña **Secrets** (privados):
     - `SUPABASE_ACCESS_TOKEN`: de *Account → Access Tokens* en Supabase.
     - `SUPABASE_DB_PASSWORD`: la contraseña de la base que se eligió al crear el proyecto.
     - `ANTHROPIC_API_KEY`: la API key de Anthropic.
4. Correr el workflow **Supabase** (*Actions → Supabase → Run workflow*): aplica la migración, carga los secretos y publica la función.
5. El siguiente APK que compile GitHub ya trae el Agente con IA.

Las claves secretas nunca se pegan en el código ni en el chat: van solo en *Secrets* de GitHub. También se pueden cargar desde la terminal con `gh secret set NOMBRE` (pide el valor sin mostrarlo).

El Agente también analiza fotos de la planta, hojas, plagas o insectos (D-30): hasta 10 fotos por usuario y por día, además de las preguntas del plan.

El mismo workflow publica `borrar-cuenta` (D-46), que borra la cuenta anónima y sus datos del servidor cuando se usa «Borrar mi cuenta y todos los datos», y aplica la tabla `reportes_ia`, donde la función `agente` guarda las respuestas del guía que se reportan desde la app.

## Publicar en Google Play (EAS)

La app se compila para la tienda con EAS (D-45). La lista completa de pasos, en orden, está en [`docs/play/checklist.md`](docs/play/checklist.md); los textos para Play Console, en [`docs/play/`](docs/play/).

- **Perfiles** (`eas.json`): `development` (development build), `preview` (APK para instalar a mano, con los anuncios de prueba de Google) y `production` (AAB para la tienda, con las cuatro arquitecturas: armeabi-v7a, arm64-v8a, x86 y x86_64). La versión visible (`1.0.0`) está en `app.json` y `package.json`; el *versionCode* lo lleva EAS (`appVersionSource: remote`, `autoIncrement`). `eas.json` no tiene valores.
- **Variables de producción**: van como variables de entorno de EAS (entorno `production`; las de Supabase y RevenueCat también en `preview`). `powershell -ExecutionPolicy Bypass -File tools\cargar-claves-eas.ps1` pide cada dato en la ventana y lo carga con `npx eas-cli env:set`, sin dejarlo en archivos ni en el registro.
- **Primer build**: `npx eas-cli@latest login`, el script de variables y `npx eas-cli@latest build --platform android --profile production`. El envío a la tienda: `npx eas-cli@latest submit --platform android --profile production` (prueba interna, como borrador; el primer AAB se sube a mano).
- **Firma**: la clave de subida la crea y la guarda EAS en el primer build de producción. Para tener una copia: `npx eas-cli@latest credentials --platform android` → perfil *production* → *Keystore* → *Download existing keystore*. Guardala (con sus contraseñas) **fuera del repositorio**, en un gestor de contraseñas o un pendrive. `*.keystore` y `*.jks` están en `.gitignore`.
- **Permisos**: `app.json` bloquea la ubicación precisa y la ventana flotante (`blockedPermissions`) y declara la facturación de Google Play. El workflow de Android lista en su registro los permisos del manifest final; cada uno está explicado en D-45.
- **Sitio web** (publicado en https://chsolis159-369-a.github.io, D-59): la carpeta `web/` (inicio, privacidad, términos, cómo borrar los datos y `app-ads.txt`) se publica con GitHub Pages en un repositorio público aparte, `chsolis159-369-a.github.io`. Antes, reemplazá `CORREO-DE-CONTACTO` y el ID de editor de AdMob.

## Suscripción Pro (RevenueCat)

El cobro de Pro usa RevenueCat (D-47): entitlement `pro`, offering por defecto con los paquetes mensual (`brota_pro_mensual`) y anual (`brota_pro_anual`), y la prueba de 14 días como oferta de la tienda. El orden completo para dejar las compras andando (RevenueCat, perfil de pagos, productos, cuenta de servicio y pruebas) está en [`docs/play/monetizacion.md`](docs/play/monetizacion.md). La clave secreta de RevenueCat es de la versión V1 (el servidor usa la API v1) y va con `gh secret set REVENUECAT_SECRET_KEY`. La app necesita un development build o un build de EAS (Expo Go no procesa compras). Sin `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` (o la de iOS), la app queda en modo simulado: en una versión publicada nadie es Pro y Plan avisa que el cobro no está disponible; en desarrollo el plan se elige a mano.

**Probar una compra sin pagar:**
1. En Play Console > Configuración > **Pruebas de licencias**, agregá los correos de Google de quienes prueban.
2. Subí un build de producción a la **prueba interna** e instalá la app desde el enlace de la prueba (no el APK de GitHub: tiene otra firma).
3. En Plan, elegí Pro: Google muestra tarjetas de prueba («Tarjeta de prueba: siempre se aprueba», y otras que rechazan o dejan el pago pendiente). Con esas cuentas no se cobra nada y los períodos duran minutos (la renovación mensual, unos 5 minutos), así se ven la prueba gratis, las renovaciones y la cancelación.
4. La compra aparece en el panel de RevenueCat (como *sandbox*) y el servidor la reconoce para el Examen final y el historial del guía (con hasta 5 minutos de demora, por la caché).

## Logo e íconos

El logo (una plántula de cannabis saliendo de la tierra, D-28) parte de la foto `assets/marca/brota-foto.jpg` (versión realista hecha con Google Stitch, D-37); el ícono monocromático de Android sale del dibujo de `tools/marca/`. Para cambiarlo, reemplazá la foto (1024 × 1024) o editá el dibujo y corré `node tools/marca/generar-marca.js`: regenera el ícono de la app, el ícono adaptable y monocromático de Android, la pantalla de carga, los SVG de `assets/marca/` y `assets/images/logo.png` (el logo dentro de la app). Con `--vista <carpeta>` genera solo una vista previa.

## Variables de entorno

Se cargan desde `.env` (ver `.env.example`). Nunca se commitean valores.

En la app (se incluyen en el bundle; no van secretos acá):

| Variable | Para qué |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | URL del proyecto de Supabase |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Clave pública (anon) de Supabase |
| `EXPO_PUBLIC_REVENUECAT_IOS_KEY` | Clave pública de RevenueCat para iOS |
| `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` | Clave pública de RevenueCat para Android |
| `EXPO_PUBLIC_ADMOB_REWARDED_ANDROID` | Bloque de anuncios con recompensa de AdMob para Android (D-38). Sin él se usan los de prueba de Google |
| `EXPO_PUBLIC_ADMOB_REWARDED_IOS` | Bloque de anuncios con recompensa de AdMob para iOS (D-38). Sin él se usan los de prueba de Google |
| `EXPO_PUBLIC_ADMOB_REWARDED_FOTO_ANDROID` | Bloque con recompensa para analizar una foto en Gratis, Android (D-48). Sin él, el de prueba |
| `EXPO_PUBLIC_ADMOB_REWARDED_FOTO_IOS` | Bloque con recompensa para analizar una foto en Gratis, iOS (D-48). Sin él, el de prueba |
| `EXPO_PUBLIC_ADMOB_INTERSTICIAL_ANDROID` | Bloque intersticial de AdMob para Android: al terminar algunos tests de módulo en Gratis, con tope (D-50). Sin él, el de prueba |
| `EXPO_PUBLIC_ADMOB_INTERSTICIAL_IOS` | Bloque intersticial de AdMob para iOS (D-50). Sin él, el de prueba |
| `EXPO_PUBLIC_ADMOB_NATIVO_ANDROID` | Bloque de anuncios nativos de AdMob para Android: tarjetas «Anuncio» en Hoy, Aprender, las lecciones y el glosario en Gratis (D-50). Sin él, el de prueba |
| `EXPO_PUBLIC_ADMOB_NATIVO_IOS` | Bloque de anuncios nativos de AdMob para iOS (D-50). Sin él, el de prueba |
| `EXPO_PUBLIC_ANUNCIOS_APAGADOS` | Con `1`, sin intersticiales ni tarjetas de anuncio (D-50). Solo para el APK de GitHub Actions, así los flujos de Maestro no dependen de anuncios; no se carga en EAS |
| `EXPO_PUBLIC_ADMOB_DISPOSITIVOS_PRUEBA` | IDs de tus teléfonos de prueba de anuncios, separados por comas (D-49): ven anuncios de prueba aunque el build sea de producción |

Al compilar (no van en el JavaScript de la app; las lee `plugins/admob.js`, D-49):

| Variable | Para qué |
|---|---|
| `ADMOB_ANDROID_APP_ID` | ID de la app en AdMob para Android (`ca-app-pub-…~…`). Sin él, el de prueba de Google |
| `ADMOB_IOS_APP_ID` | ID de la app en AdMob para iOS. Sin él, el de prueba de Google |

En desarrollo los anuncios siempre usan los bloques de prueba de Google, aunque estén cargados los reales.

Solo en el servidor (secretos de las Edge Functions de Supabase, nunca en la app):

| Variable | Para qué |
|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Acceso de servicio a la base (borrado de cuenta, exámenes) |
| `ANTHROPIC_API_KEY` | API de Claude para el Agente |
| `ANTHROPIC_MODEL` | Modelo del Agente; por defecto `claude-sonnet-5-5` |
| `REVENUECAT_SECRET_KEY` | Validar el entitlement `pro` antes del Examen final y del historial del Agente |
| `OPEN_METEO_API_KEY` | Plan comercial de Open-Meteo para el clima (D-51): el plan gratis no permite apps con suscripción o anuncios. Va como secreto de GitHub (`gh secret set OPEN_METEO_API_KEY`) y el workflow de Supabase lo pasa a la función `clima`. Mientras falte, la función responde «sin clave» y la app pide el pronóstico directo al plan gratis: sirve para probar, no para publicar |
| `CODIGO_REVISION` | Código de acceso para la revisión de las tiendas (D-60): con él, la función `codigo-revision` le da Pro por 30 días a la cuenta que lo usa (en la pestaña Plan). Necesita `REVENUECAT_SECRET_KEY` (V1) y el entitlement `pro` en RevenueCat. Se carga como secreto de GitHub; el texto para Google está en `docs/play/acceso-revision.md` |
| `KINDWISE_API_KEY` | Opcional: reconocimiento de especies y problemas con plant.id antes de Claude (D-31), solo en Pro (D-48). Consume créditos por foto. Se carga como secreto de GitHub y el workflow de Supabase lo pasa a la función |

Sin estas variables la app funciona en modo local: exámenes y Agente avisan que requieren conexión y el plan queda en Gratis (D-09).

## Estructura

```
src/app/          pantallas (Expo Router)
src/reglas/       lógica pura de puntos, niveles, tests y exámenes
src/db/           SQLite: migraciones y repositorios
src/contenido/    carga de content/modulos.json
src/componentes/  componentes compartidos
src/tema/         colores y tipografías del prototipo
src/i18n/         textos (es-AR)
__tests__/        pruebas de Jest
reference/        prototipo v9 y sus pruebas
tools/            extracción y auditoría del contenido
```
