import { create } from 'zustand';

import type { Plan } from '@/db/repos/perfil';
import type { Foto, Reconocimiento } from '@/servicios/agenteIA';

export type { Plan };

/**
 * Mensaje del chat con el Agente. `foto`: URI local de la foto que mandó el usuario (D-30).
 * `reco`: candidatos, pregunta y avisos del reconocimiento con fotos y preguntas (D-31).
 * `ia`: respuesta generada por la IA (se puede reportar, D-46); las de reglas y los avisos no lo tienen.
 * `pendiente`: foto del plan Gratis que espera un anuncio para analizarse (D-48), con sus datos para mandarla.
 */
export type MensajeChat = {
  de: 'agente' | 'vos';
  t: string;
  foto?: string;
  reco?: Reconocimiento;
  ia?: boolean;
  pendiente?: { tipo: Foto['tipo']; datos: string };
  /** La respuesta analizó una foto: con este id se la puede llevar a una parcela del jardín (D-68). */
  fotoJardin?: string;
};

type EstadoApp = {
  /** Plan vigente: lo decide el entitlement `pro` de RevenueCat (D-47); sin cobro real, el perfil local. */
  plan: Plan;
  /** Página para gestionar o cancelar la suscripción (la da RevenueCat), si hay una activa. */
  gestion: string | null;
  /** Ciclo elegido para Pro (solo para la opinión de la prueba, como el prototipo). */
  ciclo: 'mensual' | 'anual';
  /** Hay un examen en curso: se bloquean las otras pestañas. */
  examenEnCurso: boolean;
  /** Conversación con el Agente durante la sesión (como el prototipo: no se guarda). */
  chat: MensajeChat[];
  setPlan: (plan: Plan) => void;
  setGestion: (gestion: string | null) => void;
  setCiclo: (ciclo: 'mensual' | 'anual') => void;
  setExamenEnCurso: (v: boolean) => void;
  agregarAlChat: (...mensajes: MensajeChat[]) => void;
  /** Cambia un mensaje del chat (por ejemplo, una foto pendiente que ya se mandó). */
  actualizarMensaje: (indice: number, mensaje: MensajeChat) => void;
  quitarMensaje: (indice: number) => void;
  reiniciarChat: (saludo: string) => void;
};

export const useApp = create<EstadoApp>()((set, get) => ({
  plan: 'gratis',
  gestion: null,
  ciclo: 'mensual',
  examenEnCurso: false,
  chat: [],
  setPlan: (plan) => set({ plan }),
  setGestion: (gestion) => set({ gestion }),
  setCiclo: (ciclo) => set({ ciclo }),
  setExamenEnCurso: (examenEnCurso) => set({ examenEnCurso }),
  agregarAlChat: (...mensajes) => set({ chat: [...get().chat, ...mensajes] }),
  actualizarMensaje: (indice, mensaje) => set({ chat: get().chat.map((m, i) => (i === indice ? mensaje : m)) }),
  quitarMensaje: (indice) => set({ chat: get().chat.filter((_, i) => i !== indice) }),
  reiniciarChat: (saludo) => set({ chat: [{ de: 'agente', t: saludo }] }),
}));
