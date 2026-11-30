import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { claro, oscuro, type Colores } from '@/tema/colores';
import { superficie } from '@/tema/useTema';

const L = (h: string) => {
  const c = [1, 3, 5]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};
const contraste = (a: string, b: string) => {
  const [x, y] = [L(a), L(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
};

const SOMBRAS: (keyof Colores)[] = ['sombra', 'sombraBoton', 'sombraHero'];
/** Tokens con transparencia (#RRGGBBAA): solo se usan como fondo, sobre la superficie que se indica. */
const TRANSLUCIDOS: (keyof Colores)[] = ['accentVelo', 'heroVelo', 'heroRiel'];
const HEX = /^#[0-9A-F]{6}$/;
const HEX_ALFA = /^#[0-9A-F]{8}$/;

/** Color opaco que resulta de un token translúcido sobre un fondo. */
const sobre = (velo: string, fondo: string) => {
  const a = parseInt(velo.slice(7, 9), 16) / 255;
  const canal = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map((i) => Math.round(canal(velo, i) * a + canal(fondo, i) * (1 - a)).toString(16).padStart(2, '0')).join('').toUpperCase();
};

describe('paleta de seguridad y confort (D-41, sobre D-32 y D-29)', () => {
  it('claro y oscuro tienen los mismos tokens, en hexadecimal', () => {
    expect(Object.keys(oscuro).sort()).toEqual(Object.keys(claro).sort());
    for (const tema of [claro, oscuro]) {
      for (const [k, v] of Object.entries(tema)) {
        const token = k as keyof Colores;
        if (SOMBRAS.includes(token)) continue;
        expect([k, v]).toEqual([k, expect.stringMatching(TRANSLUCIDOS.includes(token) ? HEX_ALFA : HEX)]);
      }
    }
  });

  it('la profundidad sale de sombras suaves en los dos modos (sin bordes duros)', () => {
    for (const tema of [claro, oscuro]) for (const k of SOMBRAS) expect(tema[k]).not.toBe('');
  });

  it('toda superficie lleva el borde sutil de 1 px del sistema Verde Noche (D-42)', () => {
    for (const tema of [claro, oscuro])
      for (const tono of ['elevada', 'base', 'alta'] as const) expect(superficie(tema, tono)).toMatchObject({ borderWidth: 1, borderColor: tema.border });
  });

  it('oscuro usa los valores de la referencia de diseño', () => {
    expect(oscuro).toMatchObject({
      bg: '#121A16',
      surfaceAlt: '#16201B',
      surface: '#1A2420',
      accentSoft: '#1F3329',
      border: '#2C3B33',
      fg: '#E7EDE9',
      muted: '#A6B2AA',
      accent: '#8CCBA6',
      sobreAccent: '#10201A',
      heroDesde: '#2D6A4C',
      heroMedio: '#1B4332',
      heroHasta: '#25573F',
      gold: '#E3BA68',
      goldSoft: '#352B18',
      infoSoft: '#E4EDF5',
      sobreInfoSoft: '#2E5E83',
      alertSoft: '#FAE9E3',
      sobreAlertSoft: '#A8452C',
      certificadoDesde: '#1C3227',
      certificadoHasta: '#122019',
      cabecera: '#10201A',
    });
  });

  describe.each([
    ['claro', claro],
    ['oscuro', oscuro],
  ] as const)('contraste AA del texto en modo %s', (_modo, c) => {
    const pares: [keyof Colores, keyof Colores][] = [
      ['fg', 'bg'],
      ['fg', 'surface'],
      ['fg', 'surfaceAlt'],
      ['fg', 'accentSoft'],
      ['fg', 'goldSoft'],
      ['muted', 'bg'],
      ['muted', 'surface'],
      ['muted', 'surfaceAlt'],
      ['muted', 'accentSoft'],
      ['accent', 'bg'],
      ['accent', 'surface'],
      ['accent', 'surfaceAlt'],
      ['accent', 'accentSoft'],
      ['alert', 'bg'],
      ['alert', 'surface'],
      ['alert', 'surfaceAlt'],
      ['sobreAlertSoft', 'alertSoft'],
      ['ok', 'surface'],
      ['ok', 'accentSoft'],
      ['gold', 'bg'],
      ['gold', 'surface'],
      ['gold', 'goldSoft'],
      ['gold', 'accentSoft'],
      ['info', 'surface'],
      ['info', 'bg'],
      ['sobreInfoSoft', 'infoSoft'],
      ['sobreAccent', 'accent'],
      ['sobreHero', 'heroDesde'],
      ['sobreHero', 'heroMedio'],
      ['sobreHero', 'heroHasta'],
      ['sobreHeroSuave', 'heroDesde'],
      ['sobreHeroSuave', 'heroMedio'],
      ['sobreHeroSuave', 'heroHasta'],
      ['heroHasta', 'botonHero'],
      ['sobreHero', 'certificadoDesde'],
      ['sobreHero', 'certificadoHasta'],
      ['surface', 'alert'],
    ];
    it.each(pares)('%s sobre %s ≥ 4,5', (texto, fondo) => {
      expect(contraste(c[texto], c[fondo])).toBeGreaterThanOrEqual(4.5);
    });

    it('la opción elegida (velo primario sobre la tarjeta) se lee ≥ 4,5', () => {
      const fondo = sobre(c.accentVelo, c.surface);
      expect(contraste(c.fg, fondo)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(c.accent, fondo)).toBeGreaterThanOrEqual(4.5);
    });

    it.each(['heroDesde', 'heroMedio', 'heroHasta'] as const)('las píldoras del bloque destacado (velo sobre %s) se leen ≥ 4,5', (parada) => {
      const fondo = sobre(c.heroVelo, c[parada]);
      expect(contraste(c.sobreHero, fondo)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(c.sobreHeroSuave, fondo)).toBeGreaterThanOrEqual(4.5);
    });

    it('la cabecera y la barra inferior se leen ≥ 4,5', () => {
      for (const t of [c.fg, c.muted, c.accent]) expect(contraste(t, c.cabecera)).toBeGreaterThanOrEqual(4.5);
    });

    it.each(['surface', 'surfaceAlt', 'bg'] as const)('el borde de campos sobre %s ≥ 3 (WCAG 1.4.11)', (fondo) => {
      expect(contraste(c.bordeCampo, c[fondo])).toBeGreaterThanOrEqual(3);
    });

    it.each(['heroDesde', 'heroMedio', 'heroHasta'] as const)('los gráficos sobre %s ≥ 3 (objetos gráficos)', (parada) => {
      expect(contraste(c.lima, c[parada])).toBeGreaterThanOrEqual(3);
      expect(contraste(c.lima, sobre(c.heroRiel, c[parada]))).toBeGreaterThanOrEqual(3);
      expect(contraste(c.heroAcento, c[parada])).toBeGreaterThanOrEqual(3);
    });
  });
});

describe('marca (D-28)', () => {
  it('los íconos y los trazos generados están al día con tools/marca', () => {
    const salida = execFileSync('node', [join(__dirname, '..', 'tools', 'marca', 'generar-marca.js'), '--check'], { encoding: 'utf8' });
    expect(salida).toContain('Marca al día.');
  });

  it('el logo de la app, los íconos y la pantalla de carga están generados', () => {
    for (const f of ['logo', 'icon', 'android-icon-background', 'android-icon-foreground', 'android-icon-monochrome', 'splash-icon']) {
      expect(existsSync(join(__dirname, '..', 'assets', 'images', `${f}.png`))).toBe(true);
    }
  });
});
