/**
 * Exámenes (H4): sorteo estratificado y puntaje, portados de las comprobaciones del prototipo v9
 * ("Exámenes: sorteo" y "Exámenes: puntaje"), con los seis exámenes de D-34.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { MODULOS } from '@/contenido';
import { modulosExamen } from '@/reglas/aprendizaje';
import * as D from '@/reglas/dominio';

import {
  APROBAR_EXAMEN,
  EXAMENES,
  INTENTOS_DIA,
  armarPreguntaExamen,
  cerrarIntento,
  diaArgentina,
  examenPorId,
  modulosDelExamen,
  modulosFlojos,
  poolDelExamen,
  preguntasPublicas,
  puntuarExamen,
  respuestaValida,
  sortearExamen,
  vencido,
  type ModuloBanco,
  type PreguntaPool,
} from '../supabase/functions/_shared/examenes';

const BANCO = (JSON.parse(readFileSync(join(__dirname, '..', 'supabase', 'functions', '_shared', 'banco.json'), 'utf8')) as { modulos: ModuloBanco[] }).modulos;
const ex = (id: string) => examenPorId(id)!;
const contar = <T>(xs: readonly T[], f: (x: T) => string | number) => xs.reduce<Record<string, number>>((c, x) => ({ ...c, [f(x)]: (c[f(x)] ?? 0) + 1 }), {});

describe('banco del servidor', () => {
  it('está al día con content/modulos.json y no tiene cannabis', () => {
    expect(execFileSync('node', [join(__dirname, '..', 'tools', 'generar-banco.js'), '--check'], { encoding: 'utf8' })).toContain('Banco al día.');
    expect(BANCO.some((m) => m.cat === 'cannabis')).toBe(false);
  });

  it('el servidor y la app ven los mismos módulos en cada examen, en Gratis y en Pro', () => {
    for (const x of EXAMENES) {
      for (const pro of [false, true]) {
        const servidor = modulosDelExamen(x, BANCO, pro).map((m) => m.id).sort();
        const app = modulosExamen(x, MODULOS, pro ? 'pro' : 'gratis').map((m) => m.id).sort();
        expect([x.id, pro, servidor]).toEqual([x.id, pro, app]);
      }
    }
  });

  it('usa las mismas constantes que la app', () => {
    expect([INTENTOS_DIA, APROBAR_EXAMEN]).toEqual([D.INTENTOS_DIA, D.APROBAR_EXAMEN]);
  });
});

describe('Exámenes: sorteo', () => {
  const objetivo = (n: number) => {
    const d1 = Math.max(1, Math.round(n * 0.2));
    const d3 = Math.round(n * 0.4);
    return [d1, n - d1 - d3, d3];
  };

  it.each(EXAMENES.map((x) => [x.id]))('%s: 20 % básicas, 40 % intermedias y 40 % trampa', (id) => {
    const x = ex(id);
    const preguntas = sortearExamen(poolDelExamen(x, BANCO, true), x.n);
    const c = contar(preguntas, (q) => q.d);
    expect(preguntas).toHaveLength(x.n);
    expect([c[1], c[2], c[3]]).toEqual(objetivo(x.n));
  });

  it('reparto parejo entre módulos (diferencia máxima 1)', () => {
    for (const x of EXAMENES) {
      const mods = modulosDelExamen(x, BANCO, true).map((m) => m.id);
      for (let k = 0; k < 20; k++) {
        const c = contar(sortearExamen(poolDelExamen(x, BANCO, true), x.n), (q) => q.mod);
        const n = mods.map((m) => c[m] ?? 0);
        expect(Math.max(...n) - Math.min(...n)).toBeLessThanOrEqual(1);
      }
    }
  });

  it('las preguntas pertenecen al bloque', () => {
    const ids = modulosDelExamen(ex('hidro'), BANCO, false).map((m) => m.id);
    expect(sortearExamen(poolDelExamen(ex('hidro'), BANCO, false), 12).every((q) => ids.includes(q.mod))).toBe(true);
  });

  it('prioriza preguntas no vistas en el intento anterior', () => {
    // Banco de prueba con preguntas de sobra de cada dificultad en cada módulo.
    const pool: PreguntaPool[] = ['a', 'b'].flatMap((mod) =>
      Array.from({ length: 30 }, (_, i) => ({ mod, d: ((i % 3) + 1) as 1 | 2 | 3, p: `${mod}${i}`, ok: 'si', no: ['n1', 'n2', 'n3'], e: 'x' })),
    );
    for (let k = 0; k < 30; k++) {
      const a = sortearExamen(pool, 12);
      const b = sortearExamen(pool, 12, new Set(a.map((q) => q.p)));
      expect(b.filter((q) => a.some((x) => x.p === q.p))).toHaveLength(0);
    }
  });

  it('las opciones se mezclan y la correcta es la "ok"', () => {
    const orig = (q: { mod: string; p: string }) => {
      const m = BANCO.find((x) => x.id === q.mod)!;
      return [...m.quiz, ...m.banco].find((x) => x.p === q.p)!;
    };
    for (const q of sortearExamen(poolDelExamen(ex('suelo'), BANCO, false), 12)) {
      expect(q.o).toHaveLength(4);
      expect(q.o[q.r]).toBe(orig(q).ok);
      expect([1, 2, 3]).toContain(q.d);
      expect(q.e).toBeTruthy();
    }
    const posiciones = new Set(Array.from({ length: 40 }, () => armarPreguntaExamen({ mod: 'a', d: 1, p: 'x', ok: 'si', no: ['n1', 'n2', 'n3'], e: 'e' }).r));
    expect(posiciones.size).toBeGreaterThan(1);
  });
});

describe('Exámenes: puntaje', () => {
  const falso = (ds: number[]) => ds.map((d, i) => ({ d: d as 1 | 2 | 3, r: 0, mod: i % 2 ? 'luz' : 'suelo' }));
  it('acierto suma la dificultad', () => expect(puntuarExamen(falso([3]), [0]).pct).toBe(1));
  it('error resta un tercio de la dificultad', () => expect(puntuarExamen(falso([3, 3]), [0, 1]).pct).toBeCloseTo((3 - 1) / 6));
  it('"No lo sé" no suma ni resta', () => expect(puntuarExamen(falso([2, 2]), [0, -1]).pct).toBe(0.5));
  it('sin responder no suma ni resta', () => expect(puntuarExamen(falso([2, 2]), [0]).pct).toBe(0.5));
  it('porcentaje = max(0, neto) / suma de dificultades', () => expect(puntuarExamen(falso([1, 2, 3]), [0, 0, 1]).pct).toBeCloseTo((1 + 2 - 1) / 6));
  it('neto negativo da 0 %', () => expect(puntuarExamen(falso([3, 3]), [1, 1]).pct).toBe(0));
  it('aprueba con 80 % exacto', () => {
    const r = puntuarExamen(falso([1, 1, 1, 1, 1]), [0, 0, 0, 0, -1]);
    expect([r.pct, r.aprobado]).toEqual([0.8, true]);
  });
  it('no aprueba por debajo de 80 %', () => {
    const r = puntuarExamen(falso([2, 2, 2, 2, 2, 1, 1, 1, 1, 1]), [0, 0, 0, 0, 0, 0, -1, -1, -1, -1]);
    expect(r.pct).toBeCloseTo(11 / 15);
    expect(r.aprobado).toBe(false);
  });
  it('los errores pueden hacer reprobar aunque los aciertos lleguen a 80 %', () => {
    const r = puntuarExamen(falso(Array(10).fill(3)), [0, 0, 0, 0, 0, 0, 0, 0, 1, 1]);
    expect(r.pct).toBeCloseTo(22 / 30);
    expect(r.aprobado).toBe(false);
  });
  it('cuenta aciertos, errores y sin responder', () => {
    const r = puntuarExamen(falso([1, 1, 1, 1]), [0, 1, -1]);
    expect([r.ac, r.er, r.nc]).toEqual([1, 1, 2]);
  });
  it('agrupa aciertos por módulo y marca los flojos (menos de 70 %)', () => {
    const r = puntuarExamen(falso([1, 1, 1, 1]), [0, 0, 1, 1]);
    expect(r.mods).toEqual({ suelo: { ac: 1, n: 2 }, luz: { ac: 1, n: 2 } });
    expect(modulosFlojos(r.mods).sort()).toEqual(['luz', 'suelo']);
    expect(modulosFlojos({ suelo: { ac: 3, n: 4 } })).toEqual([]);
  });
});

describe('Exámenes: lo que hace el servidor con un intento', () => {
  const x = ex('suelo');
  const preguntas = sortearExamen(poolDelExamen(x, BANCO, false), x.n);
  const todasBien = preguntas.map((q) => q.r);
  const previo = { mejor: 0, aprobado: false, fecha: null, puntos: 0, hist: [] };
  const AHORA = new Date('2026-11-29T15:00:00Z');

  it('al teléfono no le llegan ni la correcta ni la explicación', () => {
    const publicas = preguntasPublicas(preguntas);
    expect(publicas.every((q) => !('r' in q) && !('e' in q))).toBe(true);
    expect(publicas[0]).toEqual({ mod: preguntas[0]!.mod, p: preguntas[0]!.p, o: preguntas[0]!.o, d: preguntas[0]!.d });
  });

  it('solo acepta una opción de 0 a 3 o "No lo sé" (−1)', () => {
    expect([-1, 0, 3].every(respuestaValida)).toBe(true);
    expect([4, -2, 1.5, '1', null].some(respuestaValida)).toBe(false);
  });

  it('vence pasado el tiempo, con un margen para la red', () => {
    const vence = new Date(AHORA.getTime() - 5_000);
    expect(vencido(vence, AHORA)).toBe(false);
    expect(vencido(vence, AHORA, 0)).toBe(true);
    expect(vencido(new Date(AHORA.getTime() - 11_000), AHORA)).toBe(true);
  });

  it('la primera aprobación da los puntos y la fecha; las siguientes, no', () => {
    const uno = cerrarIntento(x, preguntas, todasBien, previo, AHORA, '2026-11-29');
    expect([uno.cierre.aprobado, uno.cierre.pts, uno.estado.puntos, uno.estado.fecha]).toEqual([true, 40, 40, '2026-11-29']);
    const dos = cerrarIntento(x, preguntas, todasBien, uno.estado, AHORA, '2026-11-30');
    expect([dos.cierre.pts, dos.estado.puntos, dos.estado.fecha]).toEqual([0, 40, '2026-11-29']);
  });

  it('guarda la mejor marca y los últimos 10 resultados', () => {
    let estado = cerrarIntento(x, preguntas, todasBien, previo, AHORA, '2026-11-29').estado;
    for (let k = 0; k < 12; k++) estado = cerrarIntento(x, preguntas, [], estado, AHORA, '2026-11-29').estado;
    expect(estado.mejor).toBe(1);
    expect(estado.aprobado).toBe(true);
    expect(estado.hist).toHaveLength(10);
    expect(estado.hist[0]).toEqual({ f: AHORA.toISOString(), pct: 0, ok: false });
  });

  it('el final no da puntos y los módulos flojos salen en el cierre', () => {
    const final = ex('final');
    const ps = sortearExamen(poolDelExamen(final, BANCO, true), final.n);
    const { cierre } = cerrarIntento(final, ps, [], previo, AHORA, '2026-11-29');
    expect(cierre.pts).toBe(0);
    expect(cierre.flojos.length).toBeGreaterThan(0);
  });

  it('el día es el de Argentina', () => {
    expect(diaArgentina(new Date('2026-11-29T02:00:00Z'))).toBe('2026-11-28');
    expect(diaArgentina(new Date('2026-11-29T04:00:00Z'))).toBe('2026-11-29');
  });
});
