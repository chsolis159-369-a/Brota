/** Un anuncio por foto en el plan Gratis (D-48): la decisión es pura y nunca traba por falta de anuncios. */
import { decidirFoto, trasAnuncioFoto, type UsoHoy } from '@/reglas/anuncios';

const USO: UsoHoy = { pro: false, preguntas: { usadas: 2, limite: 6, extra: 0 }, fotos: { usadas: 3, limite: 10 }, anuncios: { vistos: 0, tope: 3 } };
const base = { plan: 'gratis' as const, anuncioPorFoto: true, prohibida: false, uso: USO };

describe('anuncio por foto (D-48)', () => {
  it('en Gratis, con preguntas y fotos disponibles, pide un anuncio', () => {
    expect(decidirFoto(base)).toBe('anuncio');
  });

  it('en Pro, o con la bandera apagada, se manda sin anuncio', () => {
    expect(decidirFoto({ ...base, plan: 'pro' })).toBe('enviar');
    expect(decidirFoto({ ...base, anuncioPorFoto: false })).toBe('enviar');
    // Si el servidor ya ve Pro (compra recién hecha), tampoco hay anuncio.
    expect(decidirFoto({ ...base, uso: { ...USO, pro: true } })).toBe('enviar');
  });

  it('dosis, consumo o venta se responden sin anuncio, antes que todo', () => {
    expect(decidirFoto({ ...base, prohibida: true })).toBe('negativa');
    expect(decidirFoto({ ...base, prohibida: true, plan: 'pro' })).toBe('negativa');
  });

  it('sin conexión o sin preguntas o fotos para hoy, avisa sin anuncio', () => {
    expect(decidirFoto({ ...base, uso: 'sin_conexion' })).toBe('sin_conexion');
    expect(decidirFoto({ ...base, uso: { ...USO, preguntas: { usadas: 6, limite: 6, extra: 0 } } })).toBe('limite_preguntas');
    // Las preguntas extra por anuncios (D-38) cuentan.
    expect(decidirFoto({ ...base, uso: { ...USO, preguntas: { usadas: 6, limite: 6, extra: 3 } } })).toBe('anuncio');
    expect(decidirFoto({ ...base, uso: { ...USO, fotos: { usadas: 10, limite: 10 } } })).toBe('limite_fotos');
  });

  it('después del anuncio: visto, se manda; cerrado, sigue pendiente; sin anuncio, se manda igual', () => {
    expect(trasAnuncioFoto('recompensa')).toBe('enviar');
    expect(trasAnuncioFoto('cerrado')).toBe('pendiente');
    expect(trasAnuncioFoto('error')).toBe('enviar_sin_anuncio');
  });
});
