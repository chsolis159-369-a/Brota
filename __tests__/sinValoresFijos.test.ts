/**
 * Las pantallas y los componentes no escriben colores ni medidas a mano (D-41): todo sale de src/tema
 * (colores, ESPACIO, RADIO, TRAZO, MEDIDAS y la tipografía). Los archivos de PENDIENTES todavía tienen
 * márgenes o tamaños escritos a mano y se migran pantalla por pantalla; la lista solo puede achicarse.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const RAIZ = join(__dirname, '..');

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const ruta = join(dir, n);
    return statSync(ruta).isDirectory() ? archivos(ruta) : ruta.endsWith('.tsx') ? [ruta] : [];
  });
}

const TODOS = [...archivos(join(RAIZ, 'src', 'app')), ...archivos(join(RAIZ, 'src', 'componentes'))].map((r) => relative(RAIZ, r).split('\\').join('/'));

/** Pantallas y componentes que todavía tienen medidas escritas a mano (etapa 4 de D-41). */
const PENDIENTES = new Set([
  'src/app/(tabs)/agente.tsx',
  'src/app/(tabs)/aprender/examen/[id].tsx',
  'src/app/(tabs)/aprender/examen/constancia.tsx',
  'src/app/(tabs)/aprender/examen/curso.tsx',
  'src/app/(tabs)/aprender/glosario.tsx',
  'src/app/(tabs)/aprender/index.tsx',
  'src/app/(tabs)/aprender/modulo/[id].tsx',
  'src/app/(tabs)/cultivos/[id].tsx',
  'src/app/(tabs)/cultivos/index.tsx',
  'src/app/(tabs)/index.tsx',
  'src/app/(tabs)/plan.tsx',
  'src/app/configuracion.tsx',
  'src/app/onboarding.tsx',
  'src/componentes/cultivo.tsx',
  'src/componentes/estados.tsx',
  'src/componentes/hoy.tsx',
]);

/** Sin comentarios, para no contar los colores que se nombran en la documentación del código. */
const codigo = (ruta: string) =>
  readFileSync(join(RAIZ, ruta), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

const COLOR = /['"]#[0-9A-Fa-f]{3,8}['"]|\brgba?\(/;
const MEDIDA = /\b(margin|padding|gap|rowGap|columnGap|borderRadius|borderWidth|fontSize|lineHeight|letterSpacing|minHeight|maxHeight|minWidth|maxWidth|width|height|top|left|right|bottom)[A-Za-z]*: -?(?:[1-9]\d*(?:\.\d+)?|0\.\d+)\b/;

describe('sin valores escritos a mano (D-41)', () => {
  it.each(TODOS)('%s no tiene colores escritos a mano', (ruta) => {
    expect(codigo(ruta).match(COLOR)?.[0] ?? null).toBeNull();
  });

  it.each(TODOS.filter((r) => !PENDIENTES.has(r)))('%s toma las medidas del tema', (ruta) => {
    expect(codigo(ruta).match(MEDIDA)?.[0] ?? null).toBeNull();
  });

  it('la lista de pendientes solo tiene archivos que todavía tienen medidas escritas a mano', () => {
    const yaMigrados = [...PENDIENTES].filter((r) => !TODOS.includes(r) || !MEDIDA.test(codigo(r)));
    expect(yaMigrados).toEqual([]);
  });
});
