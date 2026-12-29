/**
 * Configuración para publicar en Google Play (D-45): versión, permisos, perfiles de EAS y archivos que nunca
 * se suben al repositorio.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ID_APP, VERSION_APP } from '@/config/flags';

const RAIZ = join(__dirname, '..');
const leer = (archivo: string) => readFileSync(join(RAIZ, archivo), 'utf8');
const app = JSON.parse(leer('app.json')).expo;
const eas = JSON.parse(leer('eas.json'));

describe('publicación en Google Play (D-45)', () => {
  it('la versión visible es la de app.json y package.json (el versionCode lo lleva EAS)', () => {
    expect(app.version).toBe('1.0.0');
    expect(JSON.parse(leer('package.json')).version).toBe(app.version);
    expect(VERSION_APP).toBe(app.version);
    expect(app.android.versionCode).toBeUndefined();
  });

  it('se llama Brotivo en todos los textos que se ven (D-66)', () => {
    expect(app.name).toBe('Brotivo');
    for (const idioma of ['es-AR', 'en', 'it', 'fr', 'zh-CN']) {
      const textos = leer(`src/i18n/${idioma}.json`);
      expect(JSON.parse(textos).marca).toBe('BROTIVO');
      expect(textos).not.toMatch(/BROTA/i);
    }
    for (const texto of [JSON.stringify(app.plugins), leer('web/index.html'), leer('web/borrar-datos.html'), leer('docs/play/ficha.md')]) expect(texto).not.toMatch(/BROTA\b/);
  });

  it('el identificador de la app es el de Play Console, igual en Android e iOS (D-54)', () => {
    expect(ID_APP).toBe('com.ceibolabs.brota');
    expect(app.android.package).toBe(ID_APP);
    expect(app.ios.bundleIdentifier).toBe(ID_APP);
  });

  it('app.json solo tiene lo propio: el proyecto de EAS y nada de lo que generan los complementos (D-55)', () => {
    expect(app.owner).toBe('cristian369');
    expect(app.extra).toEqual({ eas: { projectId: expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/) } });
    // Un permiso bloqueado nunca puede estar también pedido (eas init llegó a escribir ACCESS_FINE_LOCATION).
    const pedidos: string[] = app.android.permissions;
    expect(pedidos.filter((p) => (app.android.blockedPermissions as string[]).includes(p))).toEqual([]);
    expect(pedidos).toEqual(['com.android.vending.BILLING']);
  });

  it('el sitio no tiene marcadores pendientes y da el correo de contacto (D-59)', () => {
    for (const pagina of ['index.html', 'privacidad.html', 'terminos.html', 'borrar-datos.html']) {
      const html = leer('web/' + pagina);
      expect(html).not.toMatch(/CORREO-DE-CONTACTO|pub-0{16}/);
      expect(html).toContain('mailto:ceibolabs.soporte1@gmail.com');
    }
  });

  it('app-ads.txt autoriza a AdMob con el ID de editor de la cuenta (D-58)', () => {
    const lineas = leer('web/app-ads.txt').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
    expect(lineas).toEqual(['google.com, pub-2686045828442323, DIRECT, f08c47fec0942fa0']);
  });

  it('iOS: sin cifrado propio, manifiesto de privacidad y solo los permisos que usa la app (D-62)', () => {
    expect(app.ios.supportsTablet).toBe(false);
    expect(app.ios.config.usesNonExemptEncryption).toBe(false);
    const manifiesto = app.ios.privacyManifests;
    expect(manifiesto.NSPrivacyTracking).toBe(false);
    expect(manifiesto.NSPrivacyAccessedAPITypes.map((x: { NSPrivacyAccessedAPIType: string }) => x.NSPrivacyAccessedAPIType)).toEqual(
      expect.arrayContaining(['NSPrivacyAccessedAPICategoryUserDefaults', 'NSPrivacyAccessedAPICategoryFileTimestamp', 'NSPrivacyAccessedAPICategorySystemBootTime', 'NSPrivacyAccessedAPICategoryDiskSpace']),
    );
    for (const d of manifiesto.NSPrivacyCollectedDataTypes) expect(d.NSPrivacyCollectedDataTypeTracking).toBe(false);
    const [, ubicacion] = app.plugins.find((x: unknown) => Array.isArray(x) && x[0] === 'expo-location');
    // Solo «mientras se usa», aproximada por defecto: nada de «siempre», movimiento ni precisión completa.
    expect(ubicacion).toMatchObject({ locationAlwaysAndWhenInUsePermission: false, locationAlwaysPermission: false, locationFullAccuracyPermission: false, motionUsagePermission: false, isIosReducedAccuracyByDefault: true });
    const [, fotos] = app.plugins.find((x: unknown) => Array.isArray(x) && x[0] === 'expo-image-picker');
    expect(fotos.microphonePermission).toBe(false);
  });

  it('iOS: los identificadores de SKAdNetwork de Google para AdMob y un build para el simulador (D-62)', () => {
    const { identificadores } = JSON.parse(leer('plugins/skadnetwork.json'));
    expect(identificadores[0]).toBe('cstr6suwn9.skadnetwork');
    expect(new Set(identificadores).size).toBe(identificadores.length);
    for (const id of identificadores) expect(id).toMatch(/^[a-z0-9]+\.skadnetwork$/);
    expect(leer('plugins/admob.js')).toContain('skAdNetworkItems: SKADNETWORK');
    expect(eas.build['ios-simulador']).toMatchObject({ ios: { simulator: true } });
  });

  it('bloquea la ubicación precisa y la ventana flotante, y declara la facturación de Google Play', () => {
    expect(app.android.blockedPermissions).toEqual(expect.arrayContaining(['android.permission.ACCESS_FINE_LOCATION', 'android.permission.SYSTEM_ALERT_WINDOW']));
    expect(app.android.permissions).toContain('com.android.vending.BILLING');
  });

  it('perfiles de EAS: APK de prueba, AAB de producción con versión remota y envío a prueba interna en borrador', () => {
    expect(eas.cli.appVersionSource).toBe('remote');
    expect(eas.build.development).toMatchObject({ developmentClient: true, distribution: 'internal', environment: 'development' });
    expect(eas.build.preview).toMatchObject({ distribution: 'internal', environment: 'preview', android: { buildType: 'apk' } });
    expect(eas.build.production).toMatchObject({ environment: 'production', autoIncrement: true, android: { buildType: 'app-bundle' } });
    expect(eas.submit.production.android).toEqual({ track: 'internal', releaseStatus: 'draft' });
  });

  it('eas.json no tiene valores de variables: van como variables de entorno de EAS', () => {
    for (const perfil of Object.values(eas.build) as Record<string, unknown>[]) expect(perfil.env).toBeUndefined();
  });

  it('las claves de firma y los .env nunca se suben', () => {
    const ignorados = leer('.gitignore').split(/\r?\n/);
    expect(ignorados).toEqual(expect.arrayContaining(['*.keystore', '*.jks', '.env', '.env.*']));
  });
});

describe('clima con uso comercial (D-51)', () => {
  it('la función clima no pide sesión, se chequea y se publica con la clave del plan comercial', () => {
    expect(leer('supabase/config.toml')).toMatch(/[functions.clima][^[]*verify_jwt = false/);
    const flujo = leer('.github/workflows/supabase.yml');
    expect(flujo).toContain('deno check --config supabase/functions/clima/deno.json supabase/functions/clima/index.ts');
    expect(flujo).toContain('OPEN_METEO_API_KEY: ${{ secrets.OPEN_METEO_API_KEY }}');
    expect(flujo).toContain('supabase functions deploy clima --use-api --no-verify-jwt --yes');
  });

  it('la clave de Open-Meteo nunca está en la app', () => {
    const archivos = (dir: string): string[] =>
      readdirSync(join(RAIZ, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? archivos(join(dir, e.name)) : [join(dir, e.name)]));
    for (const f of archivos('src')) expect(leer(f)).not.toContain('OPEN_METEO_API_KEY');
  });
});

describe('código nativo vinculado (D-22, D-63)', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const config = require('../react-native.config.js') as { dependencies: Record<string, { platforms: Record<string, null> }> };

  it('reanimated no se compila en ninguna plataforma', () => {
    expect(config.dependencies['react-native-reanimated']?.platforms).toEqual({ android: null, ios: null });
  });

  it('worklets se vincula solo en iOS, donde gesture-handler pide su pod', () => {
    expect(config.dependencies['react-native-worklets']?.platforms).toEqual({ android: null });
    const paquete = JSON.parse(leer('package.json'));
    expect(paquete.dependencies['react-native-worklets']).toBeDefined();
  });

  it('RevenueCat queda fijo en la 11: la 12 no se instala con CocoaPods en iOS (D-64)', () => {
    const paquete = JSON.parse(leer('package.json'));
    expect(paquete.dependencies['react-native-purchases']).toMatch(/^11\.\d+\.\d+$/);
  });
});
