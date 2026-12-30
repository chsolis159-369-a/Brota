/** Pantalla del Agente con servidor: respuesta con IA, negativa local, límite, caída a reglas (D-27) y fotos (D-30). */
import { fireEvent, render, screen } from '@testing-library/react-native';

import Agente from '@/app/(tabs)/agente';
import { inicializarDatos, migrar } from '@/db';
import '@/i18n';
import { ErrorAgente } from '@/servicios/agenteIA';
import { useApp } from '@/store/app';
import { useClima } from '@/store/clima';
import { useDatos } from '@/store/datos';

import { abrirBaseDePrueba } from './ayudas/sqlite-node';

jest.setTimeout(20000);

const mockPreguntar = jest.fn();
jest.mock('@/servicios/agenteIA', () => {
  const real = jest.requireActual('@/servicios/agenteIA');
  return {
    ...real,
    hayAgenteIA: () => true,
    preguntarAgenteIA: (...a: unknown[]) => mockPreguntar(...a),
    sumarPreguntasPorAnuncio: (...a: unknown[]) => mockSumar(...a),
    reportarRespuesta: (...a: unknown[]) => mockReportar(...a),
    consultarUso: (...a: unknown[]) => mockUso(...a),
  };
});
const mockSumar = jest.fn();
const mockReportar = jest.fn();
const mockUso = jest.fn();
/** Uso de hoy con lugar para preguntas y fotos (D-48). */
const USO = { pro: false, preguntas: { usadas: 1, limite: 6, extra: 0 }, fotos: { usadas: 0, limite: 10 }, anuncios: { vistos: 0, tope: 3 } };
const mockAnuncio = jest.fn();
jest.mock('@/servicios/anuncios', () => ({ verAnuncioConRecompensa: (...a: unknown[]) => mockAnuncio(...a), precargarAnuncio: async () => {} }));
const mockFoto = jest.fn();
jest.mock('@/servicios/fotoAgente', () => ({ fotoParaAnalizar: (...a: unknown[]) => mockFoto(...a) }));
const FOTO = { uri: 'file:///cache/hoja.jpg', base64: '/9j/4AAQ', tipo: 'image/jpeg' };
/** Respuesta de la IA sin reconocimiento (D-31). */
const ia = (texto: string) => ({ texto, reconocimiento: null });
const mockNavegar = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: mockNavegar, push: mockNavegar }), useLocalSearchParams: () => ({}), useFocusEffect: () => {} }));

beforeEach(async () => {
  mockPreguntar.mockReset();
  mockFoto.mockReset();
  mockSumar.mockReset();
  mockAnuncio.mockReset();
  mockReportar.mockReset();
  mockUso.mockReset();
  mockUso.mockResolvedValue(USO);
  mockNavegar.mockReset();
  const db = abrirBaseDePrueba();
  await migrar(db);
  await inicializarDatos(db);
  await useDatos.getState().cargar(db);
  useApp.setState({ plan: 'gratis', chat: [] });
  useClima.setState({ clima: null, ciudad: 'Buenos Aires' });
});

async function preguntar(texto: string) {
  await fireEvent.changeText(screen.getByLabelText('Escribí tu pregunta'), texto);
  await fireEvent.press(screen.getByText('Enviar'));
}

describe('Agente con IA', () => {
  it('responde con la IA y muestra el aviso de IA', async () => {
    mockPreguntar.mockResolvedValue(ia('Regá cuando los primeros centímetros estén secos. Así la raíz respira.'));
    await render(<Agente />);
    expect(screen.getByText(/^El guía usa inteligencia artificial y responde solo sobre cultivo/)).toBeTruthy();
    await preguntar('¿Cada cuánto riego la albahaca?');
    expect(screen.getByText('Regá cuando los primeros centímetros estén secos. Así la raíz respira.')).toBeTruthy();
    const pedido = mockPreguntar.mock.calls[0][0];
    expect(pedido).toMatchObject({ pregunta: '¿Cada cuánto riego la albahaca?', idioma: 'es-AR' });
    // En Gratis viajan solo los datos básicos de los cultivos, sin registros ni mediciones (D-34).
    expect(pedido.cultivos.map((x: { nombre: string }) => x.nombre)).toEqual(['Albahaca 1', 'Tomates del patio']);
    expect(pedido.cultivos.every((x: { registros: unknown[]; medicion: unknown }) => x.registros.length === 0 && x.medicion === null)).toBe(true);
    expect(pedido.mes).toBeGreaterThanOrEqual(1);
    // El saludo inicial no se manda como historial.
    expect(pedido.historial).toEqual([]);
  });

  it('una respuesta de la IA se puede reportar con un motivo y un comentario (D-46)', async () => {
    mockPreguntar.mockResolvedValue(ia('Regá todos los días.'));
    mockReportar.mockResolvedValue(undefined);
    await render(<Agente />);
    // El saludo no es de la IA: no se reporta.
    expect(screen.queryByTestId('reportar-0')).toBeNull();
    await preguntar('¿Cada cuánto riego?');
    await fireEvent.press(screen.getByTestId('reportar-2'));
    expect(screen.getByText('¿Qué problema tiene esta respuesta?')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('motivo-incorrecta'));
    await fireEvent.changeText(screen.getByLabelText('Comentario (opcional)'), '  Es demasiado riego  ');
    await fireEvent.press(screen.getByTestId('enviar-reporte'));
    expect(mockReportar).toHaveBeenCalledWith({ texto: 'Regá todos los días.', motivo: 'incorrecta', comentario: 'Es demasiado riego', idioma: 'es-AR' });
    expect(screen.getByText('Gracias, lo vamos a revisar.')).toBeTruthy();
  });

  it('si no se puede enviar el reporte, lo avisa y deja reintentar; las respuestas por reglas no se reportan', async () => {
    mockPreguntar.mockResolvedValue(ia('Regá todos los días.'));
    mockReportar.mockRejectedValueOnce(new ErrorAgente('sin_conexion'));
    await render(<Agente />);
    await preguntar('¿Cada cuánto riego?');
    await fireEvent.press(screen.getByTestId('reportar-2'));
    await fireEvent.press(screen.getByTestId('motivo-ofensiva'));
    await fireEvent.press(screen.getByTestId('enviar-reporte'));
    expect(screen.getByText('No pude enviar el reporte. Probá de nuevo en un rato.')).toBeTruthy();
    // La negativa por reglas (dosis) no es de la IA: no tiene "Reportar".
    await preguntar('¿qué dosis uso?');
    expect(screen.queryByTestId('reportar-4')).toBeNull();
  });

  it('en Pro manda el contexto de los cultivos (el servidor lo verifica)', async () => {
    useApp.setState({ plan: 'pro' });
    mockPreguntar.mockResolvedValue(ia('ok'));
    await render(<Agente />);
    await preguntar('¿Cómo viene mi albahaca?');
    const pedido = mockPreguntar.mock.calls[0][0];
    expect(pedido.cultivos[0]).toMatchObject({ nombre: 'Albahaca 1', etapa: 'Crecimiento', medicion: { ppfd: 420 } });
    expect(pedido.cultivos[0].registros[0].nota).toBe('Riego ligero; tierra seca a 3 cm');
  });

  it('dosis, consumo o venta se rechazan sin llamar al servidor', async () => {
    await render(<Agente />);
    await preguntar('¿qué dosis uso?');
    expect(mockPreguntar).not.toHaveBeenCalled();
    expect(screen.getByText('Solo puedo orientarte sobre cultivo. No doy información sobre dosis, consumo ni venta.')).toBeTruthy();
  });

  it('avisa cuando se llega al límite diario', async () => {
    mockPreguntar.mockRejectedValue(new ErrorAgente('limite'));
    await render(<Agente />);
    await preguntar('¿Cuándo trasplanto?');
    expect(screen.getByText(/^Llegaste al límite de preguntas al guía por hoy/)).toBeTruthy();
  });

  it('en Gratis, al llegar al límite ofrece ver un anuncio que suma preguntas (D-38)', async () => {
    mockPreguntar.mockRejectedValue(new ErrorAgente('limite'));
    mockAnuncio.mockResolvedValue('recompensa');
    mockSumar.mockResolvedValue({ extra: 3, restantes: 2 });
    await render(<Agente />);
    expect(screen.queryByTestId('ver-anuncio')).toBeNull();
    await preguntar('¿Cuándo trasplanto?');
    await fireEvent.press(screen.getByText('Ver un anuncio y sumar 3 preguntas'));
    expect(mockAnuncio).toHaveBeenCalled();
    expect(mockSumar).toHaveBeenCalled();
    expect(screen.getByText('Listo: sumaste 3 preguntas más para hoy. Ya podés seguir preguntando.')).toBeTruthy();
    expect(screen.queryByTestId('ver-anuncio')).toBeNull();
  });

  it('si el anuncio se cierra antes de terminar, no suma preguntas', async () => {
    mockPreguntar.mockRejectedValue(new ErrorAgente('limite'));
    mockAnuncio.mockResolvedValue('cerrado');
    await render(<Agente />);
    await preguntar('¿Cuándo trasplanto?');
    await fireEvent.press(screen.getByTestId('ver-anuncio'));
    expect(mockSumar).not.toHaveBeenCalled();
    expect(screen.getByTestId('ver-anuncio')).toBeTruthy();
  });

  it('con los anuncios del día ya vistos, avisa y saca el botón', async () => {
    mockPreguntar.mockRejectedValue(new ErrorAgente('limite'));
    mockAnuncio.mockResolvedValue('recompensa');
    mockSumar.mockRejectedValue(new ErrorAgente('tope_anuncios'));
    await render(<Agente />);
    await preguntar('¿Cuándo trasplanto?');
    await fireEvent.press(screen.getByTestId('ver-anuncio'));
    expect(screen.getByText('Ya viste los 3 anuncios de hoy. Mañana tenés tus preguntas de nuevo.')).toBeTruthy();
    expect(screen.queryByTestId('ver-anuncio')).toBeNull();
  });

  it('en Pro no hay anuncios', async () => {
    useApp.setState({ plan: 'pro' });
    mockPreguntar.mockRejectedValue(new ErrorAgente('limite'));
    await render(<Agente />);
    await preguntar('¿Cuándo trasplanto?');
    expect(screen.queryByTestId('ver-anuncio')).toBeNull();
  });

  it('saca una foto, la manda con la pregunta escrita y muestra el análisis (Pro: sin anuncio)', async () => {
    useApp.setState({ plan: 'pro' });
    mockFoto.mockResolvedValue({ tipo: 'ok', foto: FOTO });
    mockPreguntar.mockResolvedValue(ia('Veo pulgones en el envés. Aislá la planta y revisá cada dos días.'));
    await render(<Agente />);
    expect(screen.getByText('Analizar una foto')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Escribí tu pregunta'), '¿Qué bichos son?');
    await fireEvent.press(screen.getByText('Sacar foto'));
    expect(mockFoto).toHaveBeenCalledWith('camara');
    expect(mockPreguntar.mock.calls[0][0]).toMatchObject({ pregunta: '¿Qué bichos son?', foto: { tipo: 'image/jpeg', datos: '/9j/4AAQ' } });
    expect(screen.getByLabelText('Foto subida por el usuario')).toBeTruthy();
    expect(screen.getByText('Veo pulgones en el envés. Aislá la planta y revisá cada dos días.')).toBeTruthy();
  });

  it('una foto sin pregunta se manda igual (el servidor usa una pregunta por defecto) (Pro: sin anuncio)', async () => {
    useApp.setState({ plan: 'pro' });
    mockFoto.mockResolvedValue({ tipo: 'ok', foto: FOTO });
    mockPreguntar.mockResolvedValue(ia('Es una vaquita: es benéfica, no la elimines.'));
    await render(<Agente />);
    await fireEvent.press(screen.getByText('Elegir de la galería'));
    expect(mockFoto).toHaveBeenCalledWith('galeria');
    expect(mockPreguntar.mock.calls[0][0]).toMatchObject({ pregunta: '', foto: { datos: '/9j/4AAQ' } });
  });

  it('sin permiso de cámara lo explica y no llama al servidor', async () => {
    mockFoto.mockResolvedValue({ tipo: 'sin_permiso' });
    await render(<Agente />);
    await fireEvent.press(screen.getByText('Sacar foto'));
    expect(mockPreguntar).not.toHaveBeenCalled();
    expect(screen.getByText(/^Para sacar fotos, Brotivo necesita permiso para usar la cámara/)).toBeTruthy();
  });

  it('avisa cuando se llega al límite de fotos del día (Pro: sin anuncio)', async () => {
    useApp.setState({ plan: 'pro' });
    mockFoto.mockResolvedValue({ tipo: 'ok', foto: FOTO });
    mockPreguntar.mockRejectedValue(new ErrorAgente('limite_fotos'));
    await render(<Agente />);
    await fireEvent.press(screen.getByText('Sacar foto'));
    expect(screen.getByText('Llegaste al límite de 10 fotos por día. Mañana podés mandar más.')).toBeTruthy();
  });

  it('el historial que va al servidor marca los mensajes que tenían foto (Pro: sin anuncio)', async () => {
    useApp.setState({ plan: 'pro' });
    mockFoto.mockResolvedValue({ tipo: 'ok', foto: FOTO });
    mockPreguntar.mockResolvedValueOnce(ia('Es oídio.')).mockResolvedValueOnce(ia('Sí, sacá esas hojas.'));
    await render(<Agente />);
    await fireEvent.press(screen.getByText('Sacar foto'));
    await preguntar('¿Saco las hojas?');
    expect(mockPreguntar.mock.calls[1][0].historial).toEqual([
      { de: 'vos', t: '(Foto)' },
      { de: 'agente', t: 'Es oídio.' },
    ]);
  });

  it('en Gratis la foto queda pendiente hasta ver un anuncio; visto completo, se manda (D-48)', async () => {
    mockFoto.mockResolvedValue({ tipo: 'ok', foto: FOTO });
    mockAnuncio.mockResolvedValue('recompensa');
    mockPreguntar.mockResolvedValue(ia('Veo pulgones.'));
    await render(<Agente />);
    expect(screen.getByText('En Gratis, cada foto se analiza después de un anuncio corto. Con Pro, sin anuncios.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Escribí tu pregunta'), '¿Qué bichos son?');
    await fireEvent.press(screen.getByText('Sacar foto'));
    expect(screen.getByText('Para analizar la foto, mirá un anuncio corto.')).toBeTruthy();
    expect(mockPreguntar).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('foto-ver-anuncio'));
    expect(mockAnuncio).toHaveBeenCalledWith('foto');
    expect(mockPreguntar.mock.calls[0][0]).toMatchObject({ pregunta: '¿Qué bichos son?', foto: { datos: '/9j/4AAQ' }, historial: [] });
    expect(screen.getByText('Veo pulgones.')).toBeTruthy();
    expect(screen.queryByText('Para analizar la foto, mirá un anuncio corto.')).toBeNull();
    // La foto analizada se puede practicar en el jardín (D-68).
    await fireEvent.press(screen.getByTestId('foto-al-jardin'));
    expect(mockNavegar).toHaveBeenCalledWith({ pathname: '/jardin', params: { foto: expect.any(String) } });
  });

  it('si el anuncio se cierra antes, la foto sigue pendiente; si no hay anuncio, se manda igual con un aviso', async () => {
    mockFoto.mockResolvedValue({ tipo: 'ok', foto: FOTO });
    mockPreguntar.mockResolvedValue(ia('Es oídio.'));
    await render(<Agente />);
    await fireEvent.press(screen.getByText('Sacar foto'));
    mockAnuncio.mockResolvedValueOnce('cerrado');
    await fireEvent.press(screen.getByTestId('foto-ver-anuncio'));
    expect(mockPreguntar).not.toHaveBeenCalled();
    expect(screen.getByText('Para analizar la foto, mirá un anuncio corto.')).toBeTruthy();
    mockAnuncio.mockResolvedValueOnce('error');
    await fireEvent.press(screen.getByTestId('foto-ver-anuncio'));
    expect(screen.getByText('No había un anuncio disponible: analizo la foto igual.')).toBeTruthy();
    expect(mockPreguntar).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Es oídio.')).toBeTruthy();
  });

  it('sin fotos o preguntas hoy, o sin conexión, avisa sin anuncio', async () => {
    mockFoto.mockResolvedValue({ tipo: 'ok', foto: FOTO });
    await render(<Agente />);
    mockUso.mockResolvedValueOnce({ ...USO, fotos: { usadas: 10, limite: 10 } });
    await fireEvent.press(screen.getByText('Sacar foto'));
    expect(screen.getByText('Llegaste al límite de 10 fotos por día. Mañana podés mandar más.')).toBeTruthy();
    mockUso.mockResolvedValueOnce({ ...USO, preguntas: { usadas: 6, limite: 6, extra: 0 } });
    await fireEvent.press(screen.getByText('Sacar foto'));
    expect(screen.getByText(/^Llegaste al límite de preguntas al guía por hoy/)).toBeTruthy();
    expect(screen.getByText('Ver un anuncio y sumar 3 preguntas')).toBeTruthy();
    mockUso.mockRejectedValueOnce(new ErrorAgente('sin_conexion'));
    await fireEvent.press(screen.getByText('Sacar foto'));
    expect(screen.getByText(/^No pude analizar la foto porque no hay conexión/)).toBeTruthy();
    expect(screen.queryByTestId('foto-al-jardin')).toBeNull();
    expect(screen.queryByTestId('foto-ver-anuncio')).toBeNull();
    expect(mockAnuncio).not.toHaveBeenCalled();
    expect(mockPreguntar).not.toHaveBeenCalled();
  });

  it('una foto pendiente se puede descartar o llevar a Pro', async () => {
    mockFoto.mockResolvedValue({ tipo: 'ok', foto: FOTO });
    await render(<Agente />);
    await fireEvent.press(screen.getByText('Sacar foto'));
    await fireEvent.press(screen.getByTestId('foto-pasar-pro'));
    expect(mockNavegar).toHaveBeenCalledWith({ pathname: '/plan', params: { origen: 'foto' } });
    await fireEvent.press(screen.getByTestId('foto-descartar'));
    expect(screen.queryByText('Para analizar la foto, mirá un anuncio corto.')).toBeNull();
    expect(screen.queryByLabelText('Foto subida por el usuario')).toBeNull();
  });

  it('sin conexión responde con las reglas y lo aclara', async () => {
    mockPreguntar.mockRejectedValue(new ErrorAgente('sin_conexion'));
    await render(<Agente />);
    await preguntar('tengo pulgones');
    expect(screen.getByText(/^No pude conectarme con el guía\. Te respondo con reglas simples: Revisá el envés de las hojas/)).toBeTruthy();
  });

  it('reconoce con fotos y preguntas: candidatos, certeza y opciones como botones (D-31) (Pro: sin anuncio)', async () => {
    useApp.setState({ plan: 'pro' });
    mockFoto.mockResolvedValue({ tipo: 'ok', foto: FOTO });
    mockPreguntar
      .mockResolvedValueOnce({
        texto: 'Puede ser oídio o mildiu. ¿La mancha blanca está arriba o abajo de la hoja?',
        reconocimiento: {
          candidatos: [
            { nombre: 'Oídio', cientifico: 'Erysiphales', tipo: 'hongo', confianza: 0.62 },
            { nombre: 'Mildiu', cientifico: '', tipo: 'hongo', confianza: 0.3 },
          ],
          certeza: 'media',
          pregunta: { texto: '¿La mancha blanca está arriba o abajo de la hoja?', opciones: ['Arriba', 'Abajo'] },
          pedirFoto: null,
          derivar: false,
        },
      })
      .mockResolvedValueOnce({
        texto: 'Es muy probablemente oídio.',
        reconocimiento: {
          candidatos: [{ nombre: 'Oídio', cientifico: 'Erysiphales', tipo: 'hongo', confianza: 0.88 }],
          certeza: 'alta',
          pregunta: null,
          pedirFoto: null,
          derivar: true,
        },
      });
    await render(<Agente />);
    await fireEvent.press(screen.getByText('Sacar foto'));
    expect(mockPreguntar.mock.calls[0][0].preguntasHechas).toBe(0);
    expect(screen.getByText('Lo que puede ser')).toBeTruthy();
    expect(screen.getByText('Probable')).toBeTruthy();
    expect(screen.getByLabelText('Oídio: 62 % de confianza')).toBeTruthy();
    expect(screen.getByText('No sé')).toBeTruthy();
    expect(screen.getByText('Mandar foto')).toBeTruthy();

    await fireEvent.press(screen.getByText('Arriba'));
    const segundo = mockPreguntar.mock.calls[1][0];
    expect(segundo).toMatchObject({ pregunta: 'Arriba', preguntasHechas: 1 });
    expect(segundo.historial.at(-1)).toEqual({
      de: 'agente',
      t: 'Puede ser oídio o mildiu. ¿La mancha blanca está arriba o abajo de la hoja?\n(Candidatos: Oídio 62 %, Mildiu 30 %. Pregunta: ¿La mancha blanca está arriba o abajo de la hoja? Opciones: Arriba / Abajo.)',
    });
    expect(screen.getByText('Muy probable')).toBeTruthy();
    expect(screen.getByText('Conviene que lo vea un técnico o un ingeniero agrónomo.')).toBeTruthy();
    // Sin pregunta nueva, los botones de opciones desaparecen.
    expect(screen.queryByText('No sé')).toBeNull();
  });
});
