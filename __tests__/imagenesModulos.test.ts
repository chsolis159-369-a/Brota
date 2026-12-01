/**
 * Fotos de los módulos (D-44): cada módulo visible tiene la suya en assets/modulos, ninguna sobra, los de
 * cannabis no tienen y todas son livianas (JPEG de 1024 × 576).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { CONTENIDO, MODULOS } from '@/contenido';
import { imagenModulo, MODULOS_CON_IMAGEN } from '@/contenido/imagenesModulos';

const CARPETA = join(__dirname, '..', 'assets', 'modulos');
const ARCHIVOS = readdirSync(CARPETA);

describe('fotos de los módulos (D-44)', () => {
  it.each(MODULOS.map((m) => m.id))('%s tiene foto', (id) => {
    expect(imagenModulo(id)).not.toBeNull();
    expect(ARCHIVOS).toContain(`${id}.jpg`);
  });

  it('no sobra ninguna foto', () => {
    expect(ARCHIVOS.map((a) => a.replace(/\.jpg$/, '')).sort()).toEqual([...MODULOS_CON_IMAGEN].sort());
  });

  it('los módulos de cannabis no tienen foto', () => {
    const cannabis = CONTENIDO.modulos.filter((m) => m.cat === 'cannabis');
    expect(cannabis.length).toBeGreaterThan(0);
    cannabis.forEach((m) => expect(imagenModulo(m.id)).toBeNull());
  });

  it.each(ARCHIVOS)('%s es un JPEG de 1024 × 576 y pesa menos de 250 KB', (archivo) => {
    const ruta = join(CARPETA, archivo);
    const b = readFileSync(ruta);
    expect(b[0]).toBe(0xff);
    expect(b[1]).toBe(0xd8);
    expect(statSync(ruta).size).toBeLessThan(250 * 1024);
    // Tamaño del marco SOF0/SOF2 del JPEG.
    let i = 2;
    let medida: [number, number] | null = null;
    while (i < b.length && !medida) {
      const marca = b[i + 1]!;
      const largo = b.readUInt16BE(i + 2);
      if (marca === 0xc0 || marca === 0xc2) medida = [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + largo;
    }
    expect(medida).toEqual([1024, 576]);
  });
});
