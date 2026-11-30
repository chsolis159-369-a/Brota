import { create } from 'zustand';

import { MODULOS } from '@/contenido';
import { moduloAprobado } from '@/reglas/aprendizaje';
import { hoyStr } from '@/reglas/fechas';
import type { EstadoExamen } from '@/reglas/puntos';
import { registrarEvento } from '@/servicios/analytics';
import {
  abandonarExamen,
  ErrorExamen,
  estadoExamenes,
  finalizarExamen,
  hayExamenes,
  iniciarExamen,
  responderExamen,
  type IntentoExamen,
  type MotivoErrorExamen,
  type ResultadoServidor,
} from '@/servicios/examenes';
import { useApp } from '@/store/app';
import { useDatos } from '@/store/datos';

import type { IdExamen } from '../../supabase/functions/_shared/examenes';

/**
 * Examen en curso (H4). El servidor sortea, cuenta, vence y corrige; acá vive lo que ve la persona: la
 * pregunta actual, la opción elegida, el reloj (corregido con la hora del servidor) y el resultado.
 * Mientras corre, las otras pestañas quedan bloqueadas (useApp.examenEnCurso), como en el prototipo.
 */
type EstadoSesion = {
  intento: IntentoExamen | null;
  /** Pregunta actual (las anteriores ya se respondieron: no se vuelve atrás). */
  i: number;
  /** Opción elegida: 0 a 3, −1 = "No lo sé", null = ninguna. */
  sel: number | null;
  /** Diferencia entre el reloj del servidor y el del teléfono, en ms. */
  desfase: number;
  enviando: boolean;
  confirmarSalir: boolean;
  resultado: ResultadoServidor | null;
  error: MotivoErrorExamen | null;

  elegir: (sel: number) => void;
  confirmar: () => Promise<void>;
  /** Se acabó el tiempo: el servidor corrige lo respondido. */
  vencer: () => Promise<void>;
  pedirSalir: () => void;
  seguir: () => void;
  /** "Sí, salir y perder el intento": cuenta y no se guarda resultado. */
  abandonar: () => Promise<void>;
  /** Cierra el resultado y vuelve a la lista. */
  cerrar: () => void;
};

const INICIAL = { intento: null, i: 0, sel: null, desfase: 0, enviando: false, confirmarSalir: false, resultado: null, error: null };

export const useExamen = create<EstadoSesion>()((set, get) => {
  const terminar = (resultado: ResultadoServidor) => {
    set({ resultado, enviando: false, confirmarSalir: false, sel: null, error: null });
    useApp.getState().setExamenEnCurso(false);
    registrarEvento('examen_fin', { examen: resultado.examen, porcentaje: Math.round(resultado.pct * 100), aprobado: resultado.aprobado });
    void useDatos.getState().estudiar().catch(() => {});
    void sincronizarExamenes().catch(() => {});
  };
  const fallar = (e: unknown) => {
    const motivo = e instanceof ErrorExamen ? e.motivo : 'sin_conexion';
    if (motivo === 'intento') {
      // El servidor ya lo había cerrado (por ejemplo, venció con la app cerrada): se vuelve a la lista.
      set({ ...INICIAL });
      useApp.getState().setExamenEnCurso(false);
      void sincronizarExamenes().catch(() => {});
      return;
    }
    set({ enviando: false, error: motivo });
  };

  return {
    ...INICIAL,
    elegir: (sel) => set({ sel, error: null }),
    async confirmar() {
      const { intento, i, sel, enviando } = get();
      if (!intento || sel === null || enviando) return;
      set({ enviando: true, error: null });
      try {
        const r = await responderExamen(intento.id, i, sel);
        if (r.resultado) terminar(r.resultado);
        else set({ i: i + 1, sel: null, enviando: false });
      } catch (e) {
        fallar(e);
      }
    },
    async vencer() {
      const { intento, enviando, resultado } = get();
      if (!intento || enviando || resultado) return;
      set({ enviando: true });
      try {
        terminar((await finalizarExamen(intento.id)).resultado);
      } catch (e) {
        fallar(e);
      }
    },
    pedirSalir: () => set({ confirmarSalir: true }),
    seguir: () => set({ confirmarSalir: false }),
    async abandonar() {
      const { intento } = get();
      if (!intento) return;
      set({ enviando: true });
      try {
        await abandonarExamen(intento.id);
      } catch (e) {
        if (!(e instanceof ErrorExamen && e.motivo === 'intento')) {
          set({ enviando: false, error: e instanceof ErrorExamen ? e.motivo : 'sin_conexion' });
          return;
        }
      }
      set({ ...INICIAL });
      useApp.getState().setExamenEnCurso(false);
      void sincronizarExamenes().catch(() => {});
    },
    cerrar: () => set({ ...INICIAL }),
  };
});

/** Abre un intento (nuevo o retomado) en la sesión y bloquea las otras pestañas. */
function abrir(intento: IntentoExamen) {
  useExamen.setState({ ...INICIAL, intento, i: intento.respondidas, desfase: Date.parse(intento.ahora) - Date.now() });
  useApp.getState().setExamenEnCurso(true);
}

/** Módulos aprobados en el teléfono (el servidor los usa como requisito hasta que se sincronicen, H6). */
const modulosAprobados = (): string[] => {
  const { progreso } = useDatos.getState();
  return MODULOS.filter((m) => moduloAprobado(progreso, m.id)).map((m) => m.id);
};

/** Empieza un examen. Devuelve `ok` o el motivo por el que el servidor no lo dejó empezar. */
export async function empezarExamen(id: IdExamen): Promise<{ ok: true } | { ok: false; motivo: MotivoErrorExamen }> {
  try {
    const { intento, retomado } = await iniciarExamen(id, modulosAprobados());
    abrir(intento);
    if (!retomado) {
      registrarEvento('examen_inicio', { examen: id });
      void useDatos.getState().estudiar().catch(() => {});
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, motivo: e instanceof ErrorExamen ? e.motivo : 'sin_conexion' };
  }
}

/**
 * Trae del servidor el estado de los exámenes (copia local para puntos, nivel y logros) y, si hay un
 * intento abierto, lo retoma. Devuelve true si retomó uno.
 */
export async function sincronizarExamenes(): Promise<boolean> {
  if (!hayExamenes()) return false;
  const { examenes, abierto } = await estadoExamenes();
  const hoy = hoyStr();
  const copia: Record<string, EstadoExamen> = Object.fromEntries(
    Object.entries(examenes).map(([id, e]) => [id, { aprobado: e.aprobado, mejor: e.mejor, pts: e.puntos, ...(e.fecha ? { fecha: e.fecha } : {}), dia: hoy, n: e.intentosHoy }]),
  );
  useDatos.getState().guardarExamenes(copia, true);
  if (abierto && !useExamen.getState().intento) {
    abrir(abierto);
    return true;
  }
  return false;
}

/** Segundos que le quedan al examen según el reloj del servidor. */
export const segundosRestantes = (intento: IntentoExamen, desfase: number, ahora: number = Date.now()): number =>
  Math.max(0, Math.ceil((Date.parse(intento.vence) - (ahora + desfase)) / 1000));

/** mm:ss, como fmtTiempo del prototipo. */
export const formatoTiempo = (s: number): string => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
