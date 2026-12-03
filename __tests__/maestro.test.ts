/**
 * Flujos de Maestro (D-52): que se puedan leer antes de llegar al emulador. Un error de YAML (por ejemplo, un escape
 * que no vale dentro de comillas dobles) aparecía recién en GitHub Actions, después de compilar el APK.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

import { loadAll } from 'js-yaml';

import { ID_APP } from '@/config/flags';

const RAIZ = join(__dirname, '..', '.maestro');

/** Todos los .yaml de .maestro, con sus subcarpetas (subflujos y capturas). */
const archivos = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? archivos(join(dir, e.name)) : e.name.endsWith('.yaml') ? [join(dir, e.name)] : [],
  );

const FLUJOS: [string, string][] = archivos(RAIZ).map((f) => [relative(RAIZ, f).replace(/\\/g, '/'), f]);
const leer = (f: string): unknown[] => loadAll(readFileSync(f, 'utf8'));

/** Recorre los comandos y avisa cada clave con su valor (también dentro de repeat, retry y runFlow). */
function recorrer(nodo: unknown, visitar: (clave: string, valor: unknown) => void): void {
  if (Array.isArray(nodo)) {
    nodo.forEach((n) => recorrer(n, visitar));
  } else if (nodo && typeof nodo === 'object') {
    for (const [clave, valor] of Object.entries(nodo)) {
      visitar(clave, valor);
      recorrer(valor, visitar);
    }
  }
}

/** Claves cuyo texto Maestro interpreta como expresión regular. */
const CLAVES_DE_TEXTO = new Set(['text', 'visible', 'notVisible', 'tapOn', 'assertVisible', 'assertNotVisible']);

const esExpresionValida = (texto: string): boolean => {
  try {
    return RegExp(texto) instanceof RegExp;
  } catch {
    return false;
  }
};

describe('flujos de Maestro (D-52)', () => {
  it('están todos: la suite, los subflujos y las capturas', () => {
    const nombres = FLUJOS.map(([n]) => n);
    expect(nombres).toEqual(expect.arrayContaining(['paywall.yaml', 'comun/onboarding.yaml', 'comun/calentar.yaml', 'capturas/pantallas.yaml']));
  });

  it('un escape que no vale dentro de comillas dobles se detecta acá, no en el emulador', () => {
    expect(() => loadAll('- assertVisible: "corto\\. Con Pro"')).toThrow();
    expect(loadAll('- assertVisible: "corto\\\\. Con Pro"')).toEqual([[{ assertVisible: 'corto\\. Con Pro' }]]);
  });

  it.each(FLUJOS)('%s se puede leer: la app y la lista de comandos', (_nombre, f) => {
    const documentos = leer(f);
    expect(documentos).toHaveLength(2);
    expect(documentos[0]).toMatchObject({ appId: ID_APP });
    expect(Array.isArray(documentos[1])).toBe(true);
  });

  it.each(FLUJOS)('%s: los subflujos que llama existen', (_nombre, f) => {
    const faltan: string[] = [];
    recorrer(leer(f)[1], (clave, valor) => {
      if (clave !== 'runFlow') return;
      const archivo = typeof valor === 'string' ? valor : (valor as { file?: unknown }).file;
      if (typeof archivo === 'string' && !existsSync(join(dirname(f), archivo))) faltan.push(archivo);
    });
    expect(faltan).toEqual([]);
  });

  it.each(FLUJOS)('%s: los textos que busca son expresiones regulares válidas', (_nombre, f) => {
    const malas: string[] = [];
    recorrer(leer(f)[1], (clave, valor) => {
      if (CLAVES_DE_TEXTO.has(clave) && typeof valor === 'string' && !esExpresionValida(valor)) malas.push(valor);
    });
    expect(malas).toEqual([]);
  });
});
