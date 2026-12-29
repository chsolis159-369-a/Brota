/**
 * Exámenes en la app (H4, D-39 y D-40): servicio de la Edge Function, sesión del examen (store) y
 * pantallas del examen en curso, el resultado y la constancia. El servidor se simula: sus reglas se
 * prueban en examenes.test.ts.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AccessibilityInfo } from 'react-native';

import PantallaConstancia from '@/app/(tabs)/aprender/examen/constancia';
import PantallaExamenEnCurso from '@/app/(tabs)/aprender/examen/curso';
import FichaExamen from '@/app/(tabs)/aprender/examen/[id]';
import { inicializarDatos, migrar } from '@/db';
import '@/i18n';
import { borrarCuentaServidor } from '@/servicios/cuenta';
import * as Servicio from '@/servicios/examenes';
import { useApp } from '@/store/app';
import { useDatos } from '@/store/datos';
import { empezarExamen, formatoTiempo, segundosRestantes, sincronizarExamenes, useExamen } from '@/store/examen';

import {
  examenPorId,
  poolDelExamen,
  preguntasPublicas,
  sortearExamen,
  type ModuloBanco,
} from '../supabase/functions/_shared/examenes';
import { abrirBaseDePrueba } from './ayudas/sqlite-node';

jest.setTimeout(20000);

const mockRouter = { push: jest.fn(), navigate: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissTo: jest.fn(), canGoBack: jest.fn(() => true) };
let mockParams: Record<string, string> = {};
let mockPrevenir: { activo: boolean; cb?: () => void } = { activo: false };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
  useFocusEffect: () => {},
  usePreventRemove: (activo: boolean, cb?: () => void) => {
    mockPrevenir = { activo, cb };
    return () => {};
  },
  Stack: { Screen: () => null },
}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('@/servicios/fotos', () => ({ elegirFoto: jest.fn(), borrarArchivo: jest.fn() }));
jest.mock('@/servicios/cuenta', () => ({ borrarCuentaServidor: jest.fn(async () => 'ok'), reintentarBorradoPendiente: jest.fn(async () => null) }));
jest.mock('@/servicios/examenes', () => {
  const real = jest.requireActual('@/servicios/examenes');
  return {
    ...real,
    real,
    hayExamenes: jest.fn(() => true),
    estadoExamenes: jest.fn(),
    iniciarExamen: jest.fn(),
    responderExamen: jest.fn(),
    finalizarExamen: jest.fn(),
    abandonarExamen: jest.fn(async () => ({ ok: true })),
    borrarExamenes: jest.fn(async () => ({ ok: true })),
  };
});

const real = (Servicio as unknown as { real: typeof Servicio }).real;
const M = Servicio as jest.Mocked<typeof Servicio>;

const BANCO = (JSON.parse(readFileSync(join(__dirname, '..', 'supabase', 'functions', '_shared', 'banco.json'), 'utf8')) as { modulos: ModuloBanco[] }).modulos;
const SUELO = examenPorId('suelo')!;
const SORTEO = sortearExamen(poolDelExamen(SUELO, BANCO, false), SUELO.n);

function intento(o: Partial<Servicio.IntentoExamen> = {}): Servicio.IntentoExamen {
  const ahora = Date.now();
  return {
    id: 'int-1',
    examen: 'suelo',
    preguntas: preguntasPublicas(SORTEO),
    respondidas: 0,
    inicio: new Date(ahora).toISOString(),
    vence: new Date(ahora + 12 * 60_000).toISOString(),
    ahora: new Date(ahora).toISOString(),
    ...o,
  };
}

/** Resultado como lo devuelve el servidor: `bien` preguntas bien y el resto sin responder. */
function resultado(bien: number, o: Partial<Servicio.ResultadoServidor> = {}): Servicio.ResultadoServidor {
  const revision = SORTEO.map((q, i) => ({ mod: q.mod, p: q.p, o: q.o, r: q.r, e: q.e, resp: i < bien ? q.r : i === bien ? (q.r + 1) % 4 : null }));
  return {
    examen: 'suelo',
    pct: bien / SORTEO.length,
    ac: bien,
    er: bien < SORTEO.length ? 1 : 0,
    nc: Math.max(0, SORTEO.length - bien - 1),
    mods: {},
    aprobado: bien / SORTEO.length >= 0.8,
    pts: 0,
    flojos: [],
    porTiempo: false,
    revision,
    ...o,
  };
}

const ESTADO = { mejor: 0.9, aprobado: true, fecha: '2026-11-29', puntos: 40, intentosHoy: 1 };
const S = () => useDatos.getState();
const aprobar = async (id: string) => S().terminarTest(id, { aciertos: 2, puntos: 30, bonus: 0, total: 30, aprobado: true, perfecto: false });

beforeEach(async () => {
  mockParams = {};
  mockPrevenir = { activo: false };
  jest.clearAllMocks();
  M.hayExamenes.mockReturnValue(true);
  const db = abrirBaseDePrueba();
  await migrar(db);
  await inicializarDatos(db);
  await S().cargar(db);
  S().guardarExamenes({}, true);
  useApp.setState({ plan: 'gratis', ciclo: 'mensual', chat: [], examenEnCurso: false });
  useExamen.setState({ intento: null, i: 0, sel: null, desfase: 0, enviando: false, confirmarSalir: false, resultado: null, error: null });
});

describe('servicio de exámenes', () => {
  function cliente(respuesta: { data: unknown; error: unknown }) {
    const invoke = jest.fn(async () => respuesta);
    const c = {
      auth: { getSession: jest.fn(async () => ({ data: { session: {} } })), signInAnonymously: jest.fn() },
      functions: { invoke },
    } as unknown as SupabaseClient;
    return { c, invoke };
  }
  const conCodigo = (status: number, error: string) => ({ data: null, error: { context: { status, json: async () => ({ error }) } } });

  it('sin servidor configurado no hay exámenes', async () => {
    expect(real.hayExamenes(null)).toBe(false);
    await expect(real.estadoExamenes(null)).rejects.toMatchObject({ motivo: 'sin_conexion' });
  });

  it('manda la acción y los módulos aprobados al empezar', async () => {
    const { c, invoke } = cliente({ data: { intento: intento(), retomado: false }, error: null });
    await real.iniciarExamen('suelo', ['suelo', 'compost'], c);
    expect(invoke).toHaveBeenCalledWith('examenes', { body: { accion: 'iniciar', examen: 'suelo', aprobados: ['suelo', 'compost'] } });
  });

  it('responde con el índice y la opción ("No lo sé" = −1)', async () => {
    const { c, invoke } = cliente({ data: { respondidas: 1 }, error: null });
    await real.responderExamen('int-1', 0, -1, c);
    expect(invoke).toHaveBeenCalledWith('examenes', { body: { accion: 'responder', intento: 'int-1', indice: 0, opcion: -1 } });
  });

  it.each([
    [409, 'agotado'],
    [409, 'requisitos'],
    [403, 'pro'],
    [404, 'intento'],
  ])('el error %i "%s" llega con su motivo', async (status, codigo) => {
    const { c } = cliente(conCodigo(status, codigo));
    await expect(real.iniciarExamen('suelo', [], c)).rejects.toEqual(new real.ErrorExamen(codigo as Servicio.MotivoErrorExamen));
  });

  it('cualquier otro error es "sin conexión"', async () => {
    await expect(real.finalizarExamen('x', cliente({ data: null, error: { message: 'Failed to fetch' } }).c)).rejects.toMatchObject({ motivo: 'sin_conexion' });
    await expect(real.finalizarExamen('x', cliente(conCodigo(400, 'respuesta')).c)).rejects.toMatchObject({ motivo: 'sin_conexion' });
  });
});

describe('reloj', () => {
  it('cuenta los segundos con la hora del servidor', () => {
    const i = intento({ vence: '2026-11-30T15:12:00.000Z' });
    const ahora = Date.parse('2026-11-30T15:00:00.000Z');
    expect(segundosRestantes(i, 0, ahora)).toBe(720);
    // El teléfono atrasa 5 s respecto del servidor.
    expect(segundosRestantes(i, 5000, ahora)).toBe(715);
    expect(segundosRestantes(i, 0, ahora + 13 * 60_000)).toBe(0);
  });

  it('formato mm:ss', () => {
    expect([formatoTiempo(720), formatoTiempo(61), formatoTiempo(9), formatoTiempo(0)]).toEqual(['12:00', '01:01', '00:09', '00:00']);
  });
});

describe('sesión del examen', () => {
  it('al empezar bloquea las otras pestañas y manda los módulos aprobados', async () => {
    for (const id of ['suelo', 'rotacion', 'compost']) await aprobar(id);
    M.iniciarExamen.mockResolvedValue({ intento: intento(), retomado: false });
    expect(await empezarExamen('suelo')).toEqual({ ok: true });
    expect(M.iniciarExamen).toHaveBeenCalledWith('suelo', expect.arrayContaining(['suelo', 'rotacion', 'compost']));
    expect(useApp.getState().examenEnCurso).toBe(true);
    expect(useExamen.getState().intento?.id).toBe('int-1');
  });

  it('si el servidor no deja empezar, devuelve el motivo', async () => {
    M.iniciarExamen.mockRejectedValue(new real.ErrorExamen('agotado'));
    expect(await empezarExamen('suelo')).toEqual({ ok: false, motivo: 'agotado' });
    expect(useApp.getState().examenEnCurso).toBe(false);
  });

  it('confirma, avanza y al terminar muestra el resultado y libera las pestañas', async () => {
    M.iniciarExamen.mockResolvedValue({ intento: intento(), retomado: false });
    await empezarExamen('suelo');
    M.responderExamen.mockResolvedValueOnce({ respondidas: 1 });
    useExamen.getState().elegir(2);
    await useExamen.getState().confirmar();
    expect(M.responderExamen).toHaveBeenLastCalledWith('int-1', 0, 2);
    expect([useExamen.getState().i, useExamen.getState().sel]).toEqual([1, null]);

    M.estadoExamenes.mockResolvedValue({ examenes: { suelo: ESTADO }, abierto: null });
    M.responderExamen.mockResolvedValueOnce({ resultado: resultado(11) });
    useExamen.getState().elegir(-1);
    await useExamen.getState().confirmar();
    expect(useExamen.getState().resultado?.ac).toBe(11);
    expect(useApp.getState().examenEnCurso).toBe(false);
  });

  it('sin una opción elegida no confirma', async () => {
    useExamen.setState({ intento: intento() });
    await useExamen.getState().confirmar();
    expect(M.responderExamen).not.toHaveBeenCalled();
  });

  it('sin conexión al confirmar, conserva la opción para reintentar', async () => {
    useExamen.setState({ intento: intento() });
    M.responderExamen.mockRejectedValue(new real.ErrorExamen('sin_conexion'));
    useExamen.getState().elegir(1);
    await useExamen.getState().confirmar();
    expect([useExamen.getState().error, useExamen.getState().sel, useExamen.getState().i]).toEqual(['sin_conexion', 1, 0]);
  });

  it('salir pierde el intento y libera las pestañas', async () => {
    M.iniciarExamen.mockResolvedValue({ intento: intento(), retomado: false });
    M.estadoExamenes.mockResolvedValue({ examenes: {}, abierto: null });
    await empezarExamen('suelo');
    await useExamen.getState().abandonar();
    expect(M.abandonarExamen).toHaveBeenCalledWith('int-1');
    expect(useExamen.getState().intento).toBeNull();
    expect(useApp.getState().examenEnCurso).toBe(false);
  });

  it('al sincronizar copia el estado del servidor y retoma el intento abierto', async () => {
    M.estadoExamenes.mockResolvedValue({ examenes: { suelo: ESTADO }, abierto: intento({ respondidas: 4 }) });
    expect(await sincronizarExamenes()).toBe(true);
    expect(S().examenes.suelo).toMatchObject({ aprobado: true, mejor: 0.9, pts: 40, fecha: '2026-11-29', n: 1 });
    expect(useExamen.getState().i).toBe(4);
    expect(useApp.getState().examenEnCurso).toBe(true);
  });

  it('sin servidor no sincroniza', async () => {
    M.hayExamenes.mockReturnValue(false);
    expect(await sincronizarExamenes()).toBe(false);
    expect(M.estadoExamenes).not.toHaveBeenCalled();
  });

  it('"Borrar mi cuenta" también borra la cuenta y los exámenes del servidor (D-46)', async () => {
    await S().borrarTodo();
    expect(borrarCuentaServidor).toHaveBeenCalled();
  });
});

describe('pantallas', () => {
  it('la ficha empieza el examen y abre la pantalla del examen', async () => {
    for (const id of ['suelo', 'rotacion', 'compost']) await aprobar(id);
    M.iniciarExamen.mockResolvedValue({ intento: intento(), retomado: false });
    mockParams = { id: 'suelo' };
    await render(<FichaExamen />);
    await fireEvent.press(screen.getByText('Empezar el examen'));
    expect(mockRouter.push).toHaveBeenCalledWith('/aprender/examen/curso');
  });

  it('la ficha explica por qué el servidor no dejó empezar', async () => {
    for (const id of ['suelo', 'rotacion', 'compost']) await aprobar(id);
    M.iniciarExamen.mockRejectedValue(new real.ErrorExamen('sin_conexion'));
    mockParams = { id: 'suelo' };
    await render(<FichaExamen />);
    await fireEvent.press(screen.getByText('Empezar el examen'));
    expect(screen.getByText('Los exámenes necesitan conexión. Probá de nuevo cuando tengas internet.')).toBeTruthy();
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('la ficha muestra el mejor resultado', async () => {
    S().guardarExamenes({ suelo: { aprobado: true, mejor: 0.9, pts: 40, fecha: '2026-11-29' } });
    mockParams = { id: 'suelo' };
    await render(<FichaExamen />);
    expect(screen.getByText('Tu mejor resultado: 90 % · aprobado')).toBeTruthy();
  });

  it('examen en curso: pregunta, opciones, "No lo sé", reloj y confirmar', async () => {
    const i = intento();
    useExamen.setState({ intento: i });
    await render(<PantallaExamenEnCurso />);
    expect(screen.getByText('Pregunta 1 de 12')).toBeTruthy();
    expect(screen.getByText(i.preguntas[0]!.p)).toBeTruthy();
    i.preguntas[0]!.o.forEach((op) => expect(screen.getByText(op)).toBeTruthy());
    expect(screen.getByText('No lo sé (no suma ni resta)')).toBeTruthy();
    expect(screen.getByTestId('reloj-examen').props.children).toBe('12:00');
    expect(screen.getByLabelText('Tiempo restante: 12:00')).toBeTruthy();
    expect(screen.getByTestId('examen-confirmar').props.accessibilityState).toMatchObject({ disabled: true });

    M.responderExamen.mockResolvedValue({ respondidas: 1 });
    await fireEvent.press(screen.getByTestId('examen-opcion--1'));
    await fireEvent.press(screen.getByText('Confirmar y seguir'));
    expect(M.responderExamen).toHaveBeenCalledWith('int-1', 0, -1);
    expect(screen.getByText('Pregunta 2 de 12')).toBeTruthy();
  });

  it('la última pregunta dice "Confirmar y terminar"', async () => {
    useExamen.setState({ intento: intento(), i: 11 });
    await render(<PantallaExamenEnCurso />);
    expect(screen.getByText('Confirmar y terminar')).toBeTruthy();
  });

  it('en el último minuto el reloj avisa a los lectores de pantalla', async () => {
    useExamen.setState({ intento: intento({ vence: new Date(Date.now() + 30_000).toISOString() }) });
    await render(<PantallaExamenEnCurso />);
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(expect.stringMatching(/^Tiempo restante: 00:(29|30)$/));
  });

  it('al vencer el tiempo pide la corrección al servidor', async () => {
    M.finalizarExamen.mockResolvedValue({ resultado: resultado(5, { porTiempo: true }), estado: { ...ESTADO, examen: 'suelo' } });
    M.estadoExamenes.mockResolvedValue({ examenes: {}, abierto: null });
    useExamen.setState({ intento: intento({ vence: new Date(Date.now() - 1000).toISOString() }) });
    await render(<PantallaExamenEnCurso />);
    expect(M.finalizarExamen).toHaveBeenCalledWith('int-1');
    expect(await screen.findByText('Se acabó el tiempo: se corrigió lo que alcanzaste a responder.')).toBeTruthy();
  });

  it('salir pide confirmación, también con el botón Atrás', async () => {
    useExamen.setState({ intento: intento() });
    await render(<PantallaExamenEnCurso />);
    expect(mockPrevenir.activo).toBe(true);
    await fireEvent.press(screen.getByText('Salir'));
    expect(screen.getByText('¿Salir del examen?')).toBeTruthy();
    expect(screen.getByText('Este intento ya cuenta entre tus 3 de hoy y no se guarda el resultado.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Seguir con el examen'));
    expect(screen.getByText('Pregunta 1 de 12')).toBeTruthy();

    await act(async () => mockPrevenir.cb?.());
    expect(await screen.findByText('Sí, salir y perder el intento')).toBeTruthy();
    M.estadoExamenes.mockResolvedValue({ examenes: {}, abierto: null });
    await fireEvent.press(screen.getByText('Sí, salir y perder el intento'));
    expect(M.abandonarExamen).toHaveBeenCalledWith('int-1');
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('resultado aprobado: nota, conteo, puntos, nivel y repaso de las falladas', async () => {
    const r = resultado(11, { pts: 40, flojos: ['compost'] });
    useExamen.setState({ intento: intento(), resultado: r });
    await render(<PantallaExamenEnCurso />);
    expect(mockPrevenir.activo).toBe(false);
    expect(screen.getByText('92 %')).toBeTruthy();
    expect(screen.getByText('Aprobado')).toBeTruthy();
    expect(screen.getByText('Mínimo para aprobar: 80 %')).toBeTruthy();
    expect(screen.getByText('11 aciertos · 1 errores · 0 sin responder (de 12)')).toBeTruthy();
    expect(screen.getByText('+40 pts por aprobar por primera vez')).toBeTruthy();
    expect(screen.getByText('Tu nivel')).toBeTruthy();
    expect(screen.getByText('Para repasar')).toBeTruthy();
    expect(screen.getByText('Preguntas para repasar')).toBeTruthy();
    const fallada = r.revision[11]!;
    expect(screen.getByText(fallada.p)).toBeTruthy();
    expect(screen.getByText(`Tu respuesta: ${fallada.o[fallada.resp!]}`)).toBeTruthy();
    expect(screen.getByText(`Correcta: ${fallada.o[fallada.r]}`)).toBeTruthy();
    expect(screen.getByText(fallada.e)).toBeTruthy();
    expect(screen.queryByText(r.revision[0]!.p)).toBeNull();

    await fireEvent.press(screen.getByText('Ver todas las preguntas'));
    expect(screen.getByText('Todas las preguntas')).toBeTruthy();
    expect(screen.getByText(r.revision[0]!.p)).toBeTruthy();
    expect(screen.getByText('Ver solo las que fallé')).toBeTruthy();

    await fireEvent.press(screen.getByText('Volver a exámenes'));
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/aprender');
  });

  it('resultado sin aprobar y sin errores que repasar', async () => {
    const r = resultado(12, { pct: 0.5, aprobado: false, revision: resultado(12).revision });
    useExamen.setState({ intento: intento(), resultado: r });
    await render(<PantallaExamenEnCurso />);
    expect(screen.getByText('No aprobado')).toBeTruthy();
    expect(screen.getByText('No tuviste errores.')).toBeTruthy();
    expect(screen.queryByText(/pts por aprobar/)).toBeNull();
  });

  it('el final aprobado habilita la constancia', async () => {
    useExamen.setState({ intento: intento({ examen: 'final' }), resultado: resultado(12, { examen: 'final' }) });
    await render(<PantallaExamenEnCurso />);
    expect(screen.getByText('Habilitaste el nivel Maestro de cultivo (si ya tenés los puntos) y tu constancia.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Ver mi constancia'));
    expect(mockRouter.push).toHaveBeenCalledWith('/aprender/examen/constancia');
  });

  it('constancia: nombre opcional, texto con el aviso y copiar', async () => {
    S().guardarExamenes({ final: { aprobado: true, mejor: 0.87, pts: 0, fecha: '2026-11-29' } });
    await render(<PantallaConstancia />);
    expect(screen.getByText('Tu constancia')).toBeTruthy();
    const texto = () => screen.getByTestId('constancia-texto').props.children as string;
    expect(texto()).toContain('Nombre: (sin nombre)');
    await fireEvent.changeText(screen.getByTestId('constancia-nombre'), 'Ana');
    expect(texto().split('\n')).toEqual([
      'Brotivo · Constancia del Examen final',
      'Nombre: Ana',
      'Resultado: 87 % (mínimo 80 %)',
      'Fecha de aprobación: 2026-11-29',
      'Nivel actual: Inexperto',
      '',
      'Aviso: es un reconocimiento interno de la app Brotivo. No es un título oficial ni tiene validez académica o legal.',
    ]);
    await fireEvent.press(screen.getByText('Copiar constancia'));
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(texto());
    expect(screen.getByText('Es un reconocimiento interno de Brotivo: no tiene validez oficial.')).toBeTruthy();
  });

  it('sin el final aprobado no hay constancia', async () => {
    await render(<PantallaConstancia />);
    expect(screen.queryByText('Tu constancia')).toBeNull();
  });
});
