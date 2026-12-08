/**
 * Código de acceso para la revisión de las tiendas (D-60): la lógica pura del servidor y cómo se publica la
 * función `codigo-revision`.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  codigoCoincide,
  DIAS_PRO_REVISION,
  ENTITLEMENT_REVISION,
  finRevision,
  normalizarCodigo,
  urlPromocional,
} from '../supabase/functions/_shared/revision';

const RAIZ = join(__dirname, '..');
const leer = (archivo: string) => readFileSync(join(RAIZ, archivo), 'utf8');

describe('código de revisión (D-60)', () => {
  it('se puede escribir en minúsculas, con espacios o sin guiones', () => {
    expect(normalizarCodigo(' brota-7k4q 9xpm ')).toBe('BROTA7K4Q9XPM');
    expect(codigoCoincide('brota 7k4q-9xpm', 'BROTA-7K4Q-9XPM')).toBe(true);
  });

  it('rechaza otro código, uno vacío, uno corto o algo que no es texto', () => {
    expect(codigoCoincide('BROTA-7K4Q-9XPN', 'BROTA-7K4Q-9XPM')).toBe(false);
    expect(codigoCoincide('BROTA-7K4Q', 'BROTA-7K4Q-9XPM')).toBe(false);
    expect(codigoCoincide('', '')).toBe(false);
    expect(codigoCoincide('ABC', 'ABC')).toBe(false);
    expect(codigoCoincide(12345678, '12345678')).toBe(false);
    expect(codigoCoincide(undefined, 'BROTA-7K4Q-9XPM')).toBe(false);
  });

  it('da el entitlement pro de las compras por 30 días, con la API v1 de RevenueCat', () => {
    expect(ENTITLEMENT_REVISION).toBe('pro');
    expect(DIAS_PRO_REVISION).toBe(30);
    expect(finRevision(0)).toBe(30 * 24 * 60 * 60 * 1000);
    expect(urlPromocional('a b/c')).toBe('https://api.revenuecat.com/v1/subscribers/a%20b%2Fc/entitlements/pro/promotional');
  });

  it('la función exige sesión y se chequea, se publica y recibe su secreto en GitHub Actions', () => {
    expect(leer('supabase/config.toml')).toMatch(/\[functions\.codigo-revision\][^[]*verify_jwt = true/);
    const flujo = leer('.github/workflows/supabase.yml');
    expect(flujo).toContain('deno check --config supabase/functions/codigo-revision/deno.json supabase/functions/codigo-revision/index.ts');
    expect(flujo).toContain('CODIGO_REVISION: ${{ secrets.CODIGO_REVISION }}');
    expect(flujo).toContain('supabase functions deploy codigo-revision --use-api --yes');
  });

  it('la función no escribe el código ni la respuesta de RevenueCat en el registro', () => {
    const codigo = leer('supabase/functions/codigo-revision/index.ts');
    const registros = codigo.split('\n').filter((l) => /console\.(log|error|warn)/.test(l));
    expect(registros.length).toBeGreaterThan(0);
    for (const l of registros) expect(l).not.toMatch(/\$\{\s*(codigo|esperado|claveRevenueCat|user\.id)|res\.(text|json)\(/);
  });

  it('el código nunca está en el repositorio: es un secreto del servidor', () => {
    expect(leer('supabase/functions/codigo-revision/index.ts')).toContain("Deno.env.get('CODIGO_REVISION')");
    expect(leer('src/servicios/compras.ts')).not.toContain('CODIGO_REVISION');
  });
});
