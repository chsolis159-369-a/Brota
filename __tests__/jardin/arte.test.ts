import { existsSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

import { aireArriba, APOYO, aspectoDe, FONDO_NIVEL, imagenPlanta, ladoPlanta, PLANTAS, RECIPIENTE } from '@/componentes/arteJardin';

import { CROP_IDS, CROPS } from '@/game/crops';
import { createGarden } from '@/game/gardenReducer';
import { LEVELS, PROBLEM_IDS, problemFits } from '@/game/levelProblems';
import { DIBUJO_JARDIN as d } from '@/tema/jardin';

const CARPETA = join(__dirname, '../../assets/jardin');
const pesoDe = (carpeta: string): number =>
  readdirSync(carpeta, { withFileTypes: true }).reduce((suma, x) => suma + (x.isDirectory() ? pesoDe(join(carpeta, x.name)) : statSync(join(carpeta, x.name)).size), 0);
const KB = 1024;

/** Contraste de un texto sobre un fondo translúcido, con blanco o negro puros detrás: lo peor que puede tener la foto. */
const canales = (color: string): number[] => (color.startsWith('#') ? [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) : color.match(/[\d.]+/g)!.map(Number));
const luz = (rgb: number[]): number => {
  const [r, g, b] = rgb.slice(0, 3).map((x) => (x / 255 <= 0.03928 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const peorContraste = (texto: string, fondo: string): number => {
  const [r, g, b, a = 1] = canales(fondo);
  return Math.min(
    ...[0, 255].map((foto) => {
      const [x, y] = [luz(canales(texto)), luz([r!, g!, b!].map((c) => c * a + foto * (1 - a)))].sort((m, n) => n - m);
      return (x! + 0.05) / (y! + 0.05);
    }),
  );
};

const base = { progreso: 0.8, lista: false, pasada: false, problema: null, estresada: false };

describe('imágenes del jardín (D-70)', () => {
  it('cada nivel tiene su fondo y los dos recipientes muestran los cuatro estados de la tierra', () => {
    for (const { name } of LEVELS) {
      expect(FONDO_NIVEL[name]).toBeTruthy();
      expect(existsSync(join(CARPETA, 'niveles', `${name}.webp`))).toBe(true);
    }
    for (const r of Object.values(RECIPIENTE)) for (const suelo of ['dry', 'normal', 'optimal', 'soaked'] as const) expect(r[suelo]).toBeTruthy();
  });

  it('los textos sobre la foto se leen con cualquier foto detrás (4,5:1)', () => {
    for (const [texto, fondo] of [
      [d.cartelTexto, d.cartel],
      [d.cartelSuave, d.cartel],
      [d.cartelTexto, d.cartelListo],
      [d.cartelSuave, d.cartelListo],
      [d.cartelListoTexto, d.cartelListo],
      [d.cartelTexto, d.cartelAlerta],
      [d.cartelSuave, d.cartelAlerta],
      [d.cartelAlertaTexto, d.cartelAlerta],
      [d.scrimTexto, d.scrim],
    ] as const)
      expect(peorContraste(texto, fondo)).toBeGreaterThanOrEqual(4.5);
  });

  it('no inflan la app: menos de 5 MB en total, 600 KB por fondo y 80 KB por planta', () => {
    expect(pesoDe(CARPETA)).toBeLessThan(5 * KB * KB);
    for (const f of readdirSync(join(CARPETA, 'niveles'))) expect(statSync(join(CARPETA, 'niveles', f)).size).toBeLessThan(600 * KB);
    for (const f of readdirSync(join(CARPETA, 'cultivos'))) expect(statSync(join(CARPETA, 'cultivos', f)).size).toBeLessThan(80 * KB);
  });

  it.each(CROP_IDS)('%s: hay una imagen para cada estado y cada problema que le puede tocar', (cultivo) => {
    expect(Object.values(PLANTAS[cultivo]).every(Boolean)).toBe(true);
    expect(imagenPlanta({ ...base, cultivo, progreso: 0.02 })).toBeTruthy();
    expect(imagenPlanta({ ...base, cultivo, progreso: 1, lista: true })).toBe(PLANTAS[cultivo].lista);
    expect(imagenPlanta({ ...base, cultivo, progreso: 1, lista: true, pasada: true })).toBe(PLANTAS[cultivo].pasada);
    for (const problema of PROBLEM_IDS.filter((id) => problemFits(id, CROPS[cultivo].family))) expect(imagenPlanta({ ...base, cultivo, problema, estresada: true })).toBeTruthy();
    expect(!!PLANTAS[cultivo].apical).toBe(problemFits('blossom_rot', CROPS[cultivo].family));
  });

  it('un problema a la vista no se confunde con la planta sana', () => {
    const sana = imagenPlanta({ ...base, cultivo: 'tomate' });
    // Falta y exceso de agua se ven además en la tierra; ahí la planta cambia cuando se frena.
    for (const problema of ['humid_fungus', 'sunscald', 'pests', 'tired_soil', 'blossom_rot'] as const) expect(imagenPlanta({ ...base, cultivo: 'tomate', problema })).not.toBe(sana);
    expect(imagenPlanta({ ...base, cultivo: 'tomate', estresada: true })).not.toBe(sana);
  });

  it('la planta crece sin saltar para atrás y entra en su cuadro', () => {
    for (const cultivo of CROP_IDS) {
      let antes = 0;
      for (let p = 0; p <= 1.0001; p += 0.02) {
        const lado = ladoPlanta(cultivo, p);
        expect(lado).toBeGreaterThanOrEqual(antes);
        antes = lado;
      }
      for (const nivel of ['patio', 'cantero'] as const) {
        const aire = aireArriba(cultivo, 1, nivel);
        expect(aire).toBeGreaterThanOrEqual(0);
        expect(aire).toBeLessThanOrEqual(APOYO.maceta.borde / 150);
      }
    }
  });

  it('una parcela vacía no muestra planta ni problema', () => {
    expect(aspectoDe(createGarden(0).plots[0]!, 0)).toEqual({ cultivo: null, progreso: 0, lista: false, pasada: false, suelo: 'normal', problema: null, estresada: false });
  });
});
