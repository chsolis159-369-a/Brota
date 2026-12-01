/** Ficha de Google Play (docs/play/ficha.md, D-45): largos que exige la tienda y nada de cannabis. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const FICHA = readFileSync(join(__dirname, '..', 'docs', 'play', 'ficha.md'), 'utf8');

/** Texto del bloque de código que sigue a un título de la ficha. */
function bloque(titulo: string): string {
  const i = FICHA.indexOf(`## ${titulo}`);
  if (i < 0) throw new Error(`Falta la sección ${titulo}`);
  const m = /```\r?\n([\s\S]*?)\r?\n```/.exec(FICHA.slice(i));
  if (!m) throw new Error(`Falta el texto de ${titulo}`);
  return m[1]!;
}

describe('ficha de Google Play (D-45)', () => {
  it.each([
    ['Nombre de la app', 30],
    ['Descripción breve', 80],
    ['Descripción completa', 4000],
  ])('%s: hasta %i caracteres', (titulo, maximo) => {
    const texto = bloque(titulo as string);
    expect(texto.trim().length).toBeGreaterThan(0);
    expect([...texto].length).toBeLessThanOrEqual(maximo as number);
  });

  it('los textos de la ficha no mencionan cannabis', () => {
    for (const titulo of ['Nombre de la app', 'Descripción breve', 'Descripción completa']) {
      expect(bloque(titulo)).not.toMatch(/cannabis|marihuana|marijuana/i);
    }
  });
});
