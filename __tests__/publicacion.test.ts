/**
 * Configuración para publicar en Google Play (D-45): versión, permisos, perfiles de EAS y archivos que nunca
 * se suben al repositorio.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { VERSION_APP } from '@/config/flags';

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
