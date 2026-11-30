/**
 * Las pantallas y los componentes no escriben colores ni medidas a mano (D-41, D-42): todo sale de src/tema
 * (colores, ESPACIO, RADIO, TRAZO, MEDIDAS y la tipografía). Desde D-42 no queda ninguna pantalla pendiente.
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

/** Sin comentarios, para no contar los colores que se nombran en la documentación del código. */
const codigo = (ruta: string) =>
  readFileSync(join(RAIZ, ruta), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

const COLOR = /['"]#[0-9A-Fa-f]{3,8}['"]|\brgba?\(/;
const MEDIDA = /\b(margin|padding|gap|rowGap|columnGap|borderRadius|borderWidth|fontSize|lineHeight|letterSpacing|minHeight|maxHeight|minWidth|maxWidth|width|height|top|left|right|bottom)[A-Za-z]*: -?(?:[1-9]\d*(?:\.\d+)?|0\.\d+)\b/;
/** Tamaños pasados como número a un componente (`tamano={36}`, `alto={14}`). */
const PROP_MEDIDA = /\b(tamano|size|width|height|radio|alto|ancho)=\{-?\d/;

describe('sin valores escritos a mano (D-41, D-42)', () => {
  it.each(TODOS)('%s no tiene colores escritos a mano', (ruta) => {
    expect(codigo(ruta).match(COLOR)?.[0] ?? null).toBeNull();
  });

  it.each(TODOS)('%s toma las medidas del tema', (ruta) => {
    expect(codigo(ruta).match(MEDIDA)?.[0] ?? null).toBeNull();
    expect(codigo(ruta).match(PROP_MEDIDA)?.[0] ?? null).toBeNull();
  });
});
