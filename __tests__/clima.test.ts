import { climaDelServidor, descripcionClima, desdeOpenMeteo, lluviaManana, openMeteo, proveedorClima } from '@/servicios/clima';

import { coordenadasClima, urlOpenMeteo } from '../supabase/functions/_shared/clima';

const RESPUESTA = {
  current: { time: '2026-11-23T10:00', temperature_2m: 21.6, weather_code: 2, wind_speed_10m: 12.4 },
  daily: {
    time: ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27'],
    weather_code: [2, 61, 0, 0, 3],
    temperature_2m_max: [27.2, 19.4, 21, 25.5, 23.1],
    temperature_2m_min: [14.1, 12, 13, 15, 16],
    precipitation_probability_max: [10, 70, null, 0, 30],
  },
};

describe('clima', () => {
  it('convierte la respuesta de Open-Meteo: hoy y los 4 días siguientes, redondeado', () => {
    const c = desdeOpenMeteo(RESPUESTA, new Date('2026-11-23T13:00:00Z'));
    expect(c.hoy).toEqual({ t: 22, min: 14, max: 27, lluvia: 10, viento: 12, codigo: 2 });
    expect(c.dias.map((d) => [d.fecha, d.max, d.lluvia])).toEqual([
      ['2026-11-24', 19, 70],
      ['2026-11-25', 21, 0],
      ['2026-11-26', 26, 0],
      ['2026-11-27', 23, 30],
    ]);
    expect(c.consultado).toBe('2026-11-23T13:00:00.000Z');
  });

  it('la lluvia de mañana es la del primer día siguiente', () => {
    expect(lluviaManana(desdeOpenMeteo(RESPUESTA))).toBe(70);
    expect(lluviaManana(null)).toBeNull();
  });

  it.each([
    [0, 'soleado'],
    [1, 'soleado'],
    [2, 'parcial'],
    [3, 'nublado'],
    [45, 'niebla'],
    [53, 'lluvia'],
    [63, 'lluvia'],
    [81, 'lluvia'],
    [73, 'nieve'],
    [95, 'tormenta'],
  ])('código %i: %s', (codigo, desc) => expect(descripcionClima(codigo)).toBe(desc));
});

describe('clima con uso comercial (D-51)', () => {
  type Cliente = Parameters<typeof climaDelServidor>[0];

  /** Cliente de Supabase simulado: lo que devuelve `functions.invoke`. */
  const cliente = (respuesta: { data: unknown; error: unknown }) => {
    const invoke = jest.fn(async (_nombre: string, _opciones: { body: unknown }) => respuesta);
    return { invoke, cliente: { functions: { invoke } } as unknown as Cliente };
  };
  /** Error de la función con su estado y su cuerpo, como los de supabase-js. */
  const errorHttp = (status: number, cuerpo: unknown) => ({ context: { status, json: async () => cuerpo } });
  const directo = { pronostico: jest.fn(async () => desdeOpenMeteo(RESPUESTA)) };

  beforeEach(() => directo.pronostico.mockClear());

  it('redondea las coordenadas a cerca de 1 km y descarta las inválidas', () => {
    expect(coordenadasClima(-34.60372, -58.38159)).toEqual({ lat: -34.6, lon: -58.38 });
    expect(coordenadasClima(-0.001, 0.004)).toEqual({ lat: 0, lon: 0 });
    expect(Object.is(coordenadasClima(-0.001, 0)!.lat, -0)).toBe(false);
    expect(coordenadasClima(91, 0)).toBeNull();
    expect(coordenadasClima(0, -181)).toBeNull();
    expect(coordenadasClima(Number.NaN, 0)).toBeNull();
    expect(coordenadasClima('-34.6', -58.4)).toBeNull();
  });

  it('con la clave usa el servidor para clientes; sin ella, el plan gratis', () => {
    const c = { lat: -34.6, lon: -58.38 };
    const conClave = urlOpenMeteo(c, 'a b&c');
    expect(conClave.startsWith('https://customer-api.open-meteo.com/v1/forecast?latitude=-34.60&longitude=-58.38&')).toBe(true);
    expect(conClave.endsWith('&apikey=a%20b%26c')).toBe(true);
    const gratis = urlOpenMeteo(c);
    expect(gratis.startsWith('https://api.open-meteo.com/v1/forecast?latitude=-34.60&longitude=-58.38&')).toBe(true);
    expect(gratis).not.toContain('apikey');
    // Las mismas variables que lee la app.
    expect(gratis).toContain('&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max');
  });

  it('pide el pronóstico a la función clima con las coordenadas redondeadas', async () => {
    const { invoke, cliente: c } = cliente({ data: RESPUESTA, error: null });
    const clima = await climaDelServidor(c, directo).pronostico(-34.60372, -58.38159);
    expect(invoke).toHaveBeenCalledWith('clima', { body: { lat: -34.6, lon: -58.38 } });
    expect(clima.hoy.t).toBe(22);
    expect(directo.pronostico).not.toHaveBeenCalled();
  });

  it('si el servidor no tiene la clave o la función no está publicada, va directo al plan gratis', async () => {
    for (const error of [errorHttp(503, { error: 'sin_clave' }), errorHttp(404, { code: 'NOT_FOUND' })]) {
      directo.pronostico.mockClear();
      const { cliente: c } = cliente({ data: null, error });
      expect((await climaDelServidor(c, directo).pronostico(-34.60372, -58.38159)).hoy.t).toBe(22);
      expect(directo.pronostico).toHaveBeenCalledWith(-34.6, -58.38);
    }
  });

  it('cualquier otra falla del servidor no usa el plan gratis: queda el último pronóstico guardado', async () => {
    for (const error of [errorHttp(502, { error: 'proveedor' }), errorHttp(503, { error: 'otro' }), { name: 'FunctionsFetchError' }]) {
      const { cliente: c } = cliente({ data: null, error });
      await expect(climaDelServidor(c, directo).pronostico(-34.6, -58.38)).rejects.toThrow();
    }
    const { cliente: raro } = cliente({ data: { otra: 1 }, error: null });
    await expect(climaDelServidor(raro, directo).pronostico(-34.6, -58.38)).rejects.toThrow();
    expect(directo.pronostico).not.toHaveBeenCalled();
  });

  it('sin servidor (desarrollo) usa Open-Meteo directo, con las coordenadas redondeadas', async () => {
    expect(proveedorClima(null)).toBe(openMeteo);
    const { cliente: c } = cliente({ data: RESPUESTA, error: null });
    expect(proveedorClima(c)).not.toBe(openMeteo);
    const fetchOriginal = global.fetch;
    const pedido = jest.fn(async (_url: string) => ({ ok: true, json: async () => RESPUESTA }));
    global.fetch = pedido as unknown as typeof fetch;
    try {
      await openMeteo.pronostico(-34.60372, -58.38159);
      expect(pedido.mock.calls[0]![0]).toContain('https://api.open-meteo.com/v1/forecast?latitude=-34.60&longitude=-58.38&');
    } finally {
      global.fetch = fetchOriginal;
    }
  });
});
