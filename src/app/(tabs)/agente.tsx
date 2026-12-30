import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Boton, BotonRapido, Campo, Chip, Fila, FilaDeslizable, ItemIcono, Mensaje, Subtitulo } from '@/componentes/controles';
import { Etiqueta } from '@/componentes/Etiqueta';
import { Barra } from '@/componentes/graficos';
import { ClimaConsejo } from '@/componentes/hoy';
import { Icono } from '@/componentes/Icono';
import { Logo } from '@/componentes/Logo';
import { Pantalla } from '@/componentes/Pantalla';
import { Presionable } from '@/componentes/Presionable';
import { Tarjeta } from '@/componentes/Tarjeta';
import { Texto } from '@/componentes/Texto';
import { syncPhotoDiagnosis } from '@/game/garden';
import { ANUNCIO_POR_FOTO, ANUNCIOS_AGENTE, FOTO_AGENTE } from '@/config/flags';
import { PREGUNTAS_RAPIDAS, responder, type RespuestaAgente } from '@/reglas/agente';
import { diasDeCultivo } from '@/reglas/cultivos';
import { decidirFoto, trasAnuncioFoto } from '@/reglas/anuncios';
import { ANUNCIOS_POR_DIA, FOTOS_AGENTE_DIA, PREGUNTAS_POR_ANUNCIO } from '@/reglas/dominio';
import { preguntasDeLaRonda, resumenReconocimiento } from '@/reglas/reconocimiento';
import {
  consultarUso,
  ErrorAgente,
  hayAgenteIA,
  MOTIVOS_REPORTE,
  preguntarAgenteIA,
  reportarRespuesta,
  sumarPreguntasPorAnuncio,
  type CultivoContexto,
  type Foto,
  type MotivoReporte,
  type Reconocimiento,
  type UsoAgente,
} from '@/servicios/agenteIA';
import { precargarAnuncio, verAnuncioConRecompensa } from '@/servicios/anuncios';
import { lluviaManana } from '@/servicios/clima';
import { fotoParaAnalizar } from '@/servicios/fotoAgente';
import { useApp, type MensajeChat } from '@/store/app';
import { useClima } from '@/store/clima';
import { useDatos, type CultivoCompleto } from '@/store/datos';
import { useLetraGrande } from '@/store/preferencias';
import { nuevoId } from '@/util/id';
import { TAMANO_ICONO } from '@/tema/iconos';
import { ESPACIO, MEDIDAS, RADIO, superficie, TRAZO, useTema } from '@/tema/useTema';

/** Contexto de los cultivos para el Agente con IA (solo se manda en Pro; el servidor lo vuelve a verificar). */
function contextoCultivos(cultivos: readonly CultivoCompleto[]): CultivoContexto[] {
  return cultivos.slice(0, 3).map((c) => ({
    nombre: c.nombre,
    tipo: c.tipo,
    ubicacion: c.ubicacion,
    etapa: c.etapa,
    dia: diasDeCultivo(c.fecha),
    registros: c.bitacora.slice(0, 5).map((r) => ({ fecha: r.fecha, tipo: r.tipo, nota: r.nota })),
    medicion: c.mediciones[0]
      ? { ppfd: c.mediciones[0].ppfd, temp: c.mediciones[0].temp, humedad: c.mediciones[0].humedad, alturaCm: c.mediciones[0].alturaCm }
      : null,
  }));
}

/** Arma el texto de una respuesta del agente por reglas, en el orden del prototipo. */
function useTextoRespuesta() {
  const { t } = useTranslation();
  const tips = t('tips', { returnObjects: true }) as string[];
  return (r: RespuestaAgente): string => {
    let s = r.clave === 'masDatos' ? t('agente.respuestas.masDatos', { consejo: tips[r.consejo ?? 0] }) : t(`agente.respuestas.${r.clave}`);
    if (r.lluvia) s += t('agente.lluvia');
    if (r.cultivos) s += t('agente.proCultivos', { plan: t('planes.pro'), n: r.cultivos });
    if (r.ultimo) s += t('agente.proUltimo', r.ultimo);
    return s;
  };
}

/** El historial que se manda al servidor: solo texto; las fotos anteriores quedan marcadas y el reconocimiento, resumido. */
const historialParaServidor = (chat: MensajeChat[]) =>
  chat.slice(1).map((m) => {
    if (m.foto) return { de: m.de, t: `(Foto) ${m.t}`.trim() };
    const resumen = m.reco ? resumenReconocimiento(m.reco) : '';
    return { de: m.de, t: resumen ? `${m.t}\n${resumen}` : m.t };
  });

/**
 * Agente (agenteHTML del prototipo). Con servidor responde con IA (Edge Function `agente`, D-27) y
 * analiza fotos de la planta, hojas, plagas o insectos (D-30); sin servidor o sin conexión, responde
 * con las reglas del prototipo. D-44: el clima en una tarjeta corta, el "Por qué:" del consejo plegado, los dos
 * botones de foto lado a lado y las preguntas rápidas en una fila que se desliza.
 */
export default function Agente() {
  const { t, i18n } = useTranslation();
  const { c } = useTema();
  const chat = useApp((s) => s.chat);
  const plan = useApp((s) => s.plan);
  const clima = useClima((s) => s.clima);
  const cultivos = useDatos((s) => s.cultivos);
  const textoRespuesta = useTextoRespuesta();
  const tips = t('tips', { returnObjects: true }) as string[];
  const [pregunta, setPregunta] = useState('');
  const [pensando, setPensando] = useState<false | 'texto' | 'foto'>(false);
  // Al llegar al límite de preguntas en Gratis se ofrece ver un anuncio para sumar más (D-38).
  const [ofrecerAnuncio, setOfrecerAnuncio] = useState(false);
  const [viendoAnuncio, setViendoAnuncio] = useState(false);
  // Al llegar al límite en Gratis también se ofrece Pro: más preguntas y el historial de cada cultivo (D-47).
  const [ofrecerPro, setOfrecerPro] = useState(false);
  const router = useRouter();
  const conIA = hayAgenteIA();
  // Con letra grande los dos botones de foto van uno debajo del otro (D-44).
  const letraGrande = useLetraGrande();
  const conFotos = conIA && FOTO_AGENTE;

  useEffect(() => {
    if (!useApp.getState().chat.length) useApp.getState().reiniciarChat(t('agente.saludo'));
  }, [t]);

  const respuestaPorReglas = (texto: string) =>
    responder(texto, {
      plan,
      lluviaManana: lluviaManana(clima),
      cultivos: cultivos.map((x) => ({ nombre: x.nombre, etapa: x.etapa, ubicacion: x.ubicacion, ultimaNota: x.bitacora[0]?.nota ?? null })),
      totalConsejos: tips.length,
    });

  /**
   * Agrega el mensaje del usuario al chat, manda la pregunta (y la foto, si hay) al servidor y agrega la
   * respuesta. El historial se toma antes de sumar el mensaje nuevo, que va aparte. Una foto que esperaba un
   * anuncio (D-48) ya está en el chat: se manda desde su lugar (`pendiente`), con el historial anterior a ella.
   */
  const consultar = async (mensaje: MensajeChat, foto?: Foto, pendiente?: MensajeChat) => {
    const chatActual = useApp.getState().chat;
    const lugar = pendiente ? chatActual.indexOf(pendiente) : -1;
    const chatPrevio = lugar >= 0 ? chatActual.slice(0, lugar) : chatActual;
    const historial = historialParaServidor(chatPrevio);
    // Una foto nueva empieza otra ronda de reconocimiento.
    const preguntasHechas = foto ? 0 : preguntasDeLaRonda(chatPrevio);
    if (lugar >= 0) useApp.getState().actualizarMensaje(lugar, mensaje);
    else useApp.getState().agregarAlChat(mensaje);
    const texto = mensaje.t;
    setPensando(foto ? 'foto' : 'texto');
    try {
      const respuesta = await preguntarAgenteIA({
        pregunta: texto,
        historial,
        // Memoria según el plan (D-34): en Gratis viajan solo los datos básicos de cada cultivo; en Pro,
        // también los registros y la última medición. El servidor igual recorta según el plan que confirma.
        cultivos: contextoCultivos(cultivos).map((x) => (plan === 'pro' ? x : { ...x, registros: [], medicion: null })),
        mes: new Date().getMonth() + 1,
        preguntasHechas,
        // El guía responde en el idioma elegido en Configuración (D-36).
        idioma: i18n.language,
        ...(foto ? { foto } : {}),
      });
      // Una foto analizada también cuenta en el jardín (D-67) y se puede llevar a una parcela (D-68).
      const fotoJardin = foto ? nuevoId() : null;
      useApp.getState().agregarAlChat({ de: 'agente', t: respuesta.texto, ia: true, ...(respuesta.reconocimiento ? { reco: respuesta.reconocimiento } : {}), ...(fotoJardin ? { fotoJardin } : {}) });
      if (fotoJardin) syncPhotoDiagnosis(fotoJardin);
    } catch (e) {
      const motivo = e instanceof ErrorAgente ? e.motivo : 'sin_conexion';
      const aviso =
        motivo === 'limite'
          ? t('agente.limite')
          : motivo === 'limite_fotos'
            ? t('agente.foto.limite', { n: FOTOS_AGENTE_DIA[plan] })
            : foto
              ? t('agente.foto.sinConexion')
              : `${t('agente.sinConexion')} ${textoRespuesta(respuestaPorReglas(texto))}`;
      useApp.getState().agregarAlChat({ de: 'agente', t: aviso });
      if (motivo === 'limite' && plan === 'gratis' && ANUNCIOS_AGENTE) setOfrecerAnuncio(true);
      if (motivo === 'limite' && plan === 'gratis') setOfrecerPro(true);
    } finally {
      setPensando(false);
    }
  };

  /** Muestra el anuncio y, si se vio completo, el servidor suma las preguntas de hoy (D-38). */
  const verAnuncio = async () => {
    if (viendoAnuncio) return;
    setViendoAnuncio(true);
    try {
      const resultado = await verAnuncioConRecompensa('preguntas');
      if (resultado === 'cerrado') return;
      if (resultado === 'error') {
        useApp.getState().agregarAlChat({ de: 'agente', t: t('agente.anuncio.error') });
        return;
      }
      const { extra } = await sumarPreguntasPorAnuncio();
      useApp.getState().agregarAlChat({ de: 'agente', t: t('agente.anuncio.listo', { n: extra }) });
      setOfrecerAnuncio(false);
    } catch (e) {
      const tope = e instanceof ErrorAgente && e.motivo === 'tope_anuncios';
      useApp.getState().agregarAlChat({ de: 'agente', t: tope ? t('agente.anuncio.tope', { n: ANUNCIOS_POR_DIA }) : t('agente.anuncio.error') });
      if (tope) setOfrecerAnuncio(false);
    } finally {
      setViendoAnuncio(false);
    }
  };

  const enviar = async (texto: string) => {
    const limpio = texto.trim();
    if (!limpio || pensando) return;
    setPregunta('');
    const reglas = respuestaPorReglas(limpio);
    // Sin servidor, o si es una consulta de dosis, consumo o venta: se responde acá, sin gastar una pregunta.
    if (!conIA || reglas.clave === 'negativa') {
      useApp.getState().agregarAlChat({ de: 'vos', t: limpio }, { de: 'agente', t: textoRespuesta(reglas) });
      return;
    }
    await consultar({ de: 'vos', t: limpio });
  };

  const analizarFoto = async (origen: 'camara' | 'galeria') => {
    if (pensando) return;
    const r = await fotoParaAnalizar(origen);
    if (r.tipo === 'cancelada') return;
    if (r.tipo === 'sin_permiso' || r.tipo === 'error') {
      useApp.getState().agregarAlChat({ de: 'agente', t: r.tipo === 'sin_permiso' ? t('agente.foto.sinPermiso') : t('agente.foto.error') });
      return;
    }
    const texto = pregunta.trim();
    if (texto && respuestaPorReglas(texto).clave === 'negativa') {
      setPregunta('');
      useApp.getState().agregarAlChat({ de: 'vos', t: texto, foto: r.foto.uri }, { de: 'agente', t: t('agente.respuestas.negativa') });
      return;
    }
    setPregunta('');
    const mensaje: MensajeChat = { de: 'vos', t: texto, foto: r.foto.uri };
    const foto: Foto = { tipo: r.foto.tipo, datos: r.foto.base64 };
    // En Gratis, la foto se analiza después de un anuncio corto (D-48). Antes se mira el uso de hoy: sin fotos o
    // preguntas, o sin conexión, se avisa sin anuncio.
    if (plan === 'gratis' && ANUNCIO_POR_FOTO) {
      setPensando('texto');
      let uso: UsoAgente | 'sin_conexion';
      try {
        uso = await consultarUso();
      } catch {
        uso = 'sin_conexion';
      } finally {
        setPensando(false);
      }
      const decision = decidirFoto({ plan, anuncioPorFoto: ANUNCIO_POR_FOTO, prohibida: false, uso });
      const avisar = (aviso: string) => useApp.getState().agregarAlChat(mensaje, { de: 'agente', t: aviso });
      if (decision === 'sin_conexion') return avisar(t('agente.foto.sinConexion'));
      if (decision === 'limite_preguntas') {
        avisar(t('agente.limite'));
        if (ANUNCIOS_AGENTE) setOfrecerAnuncio(true);
        setOfrecerPro(true);
        return;
      }
      if (decision === 'limite_fotos') {
        avisar(t('agente.foto.limite', { n: uso === 'sin_conexion' ? FOTOS_AGENTE_DIA.gratis : uso.fotos.limite }));
        setOfrecerPro(true);
        return;
      }
      if (decision === 'anuncio') {
        useApp.getState().agregarAlChat({ ...mensaje, pendiente: foto });
        void precargarAnuncio('foto');
        return;
      }
    }
    await consultar(mensaje, foto);
  };

  /**
   * Foto pendiente (D-48): con el anuncio visto completo se manda; si se cerró antes, sigue pendiente; si no había
   * anuncio, se manda igual con un aviso. Nunca se traba por falta de anuncios.
   */
  const verAnuncioFoto = async (m: MensajeChat) => {
    if (viendoAnuncio || pensando || !m.pendiente) return;
    setViendoAnuncio(true);
    const resultado = await verAnuncioConRecompensa('foto');
    setViendoAnuncio(false);
    const accion = trasAnuncioFoto(resultado);
    if (accion === 'pendiente' || !useApp.getState().chat.includes(m)) return;
    const { pendiente, ...enviado } = m;
    if (accion === 'enviar_sin_anuncio') useApp.getState().agregarAlChat({ de: 'agente', t: t('agente.foto.sinAnuncio') });
    await consultar(enviado, pendiente, m);
  };

  const descartarFoto = (m: MensajeChat) => {
    const lugar = useApp.getState().chat.indexOf(m);
    if (lugar >= 0) useApp.getState().quitarMensaje(lugar);
  };

  return (
    <Pantalla titulo={t('titulos.agente')}>
      <ClimaConsejo ahora={new Date()} compacto />

      {conFotos ? (
        <Tarjeta grande>
          <ItemIcono icono="camara" titulo={t('agente.foto.titulo')} texto={t('agente.foto.ayuda')} style={estilos.cabeceraFoto} />
          <View style={estilos.botonesFoto}>
            <Boton
              texto={t('agente.foto.sacar')}
              icono="camara"
              onPress={() => void analizarFoto('camara')}
              disabled={!!pensando}
              testID="foto-camara"
              style={letraGrande ? estilos.botonFotoApilado : estilos.botonFoto}
            />
            <Boton
              texto={t('agente.foto.elegir')}
              icono="galeria"
              variante="secundario"
              onPress={() => void analizarFoto('galeria')}
              disabled={!!pensando}
              testID="foto-galeria"
              style={letraGrande ? estilos.botonFotoApilado : estilos.botonFoto}
            />
          </View>
          <View style={estilos.pista}>
            <Icono nombre="consejo" color={c.accent} tamano={TAMANO_ICONO.chico} />
            <Texto variante="secundario" style={estilos.flex}>
              {t('agente.foto.pista')}
            </Texto>
          </View>
          {plan === 'gratis' && ANUNCIO_POR_FOTO ? (
            <View style={[estilos.pista, estilos.arriba]}>
              <Icono nombre="anuncio" color={c.muted} tamano={TAMANO_ICONO.chico} />
              <Texto variante="secundario" style={estilos.flex}>
                {t('agente.foto.anuncioGratis')}
              </Texto>
            </View>
          ) : null}
        </Tarjeta>
      ) : null}

      <Subtitulo>{t('agente.preguntasRapidas')}</Subtitulo>
      <FilaDeslizable>
        {PREGUNTAS_RAPIDAS.map((p, i) => (
          <BotonRapido key={p} texto={t(`agente.rapidas.${i}`)} onPress={() => void enviar(t(`agente.rapidas.${i}`))} testID={`pregunta-${i}`} enFila />
        ))}
      </FilaDeslizable>

      <Subtitulo>{t('agente.chat')}</Subtitulo>
      {chat.map((m, i) => (
        <View key={i}>
          <Burbuja m={m} ultima={i === chat.length - 1} alt={t('agente.foto.alt')} />
          {m.ia ? <ReportarRespuesta texto={m.t} idioma={i18n.language} indice={i} /> : null}
          {m.fotoJardin ? (
            <Boton
              texto={t('jardin.foto.llevar')}
              variante="secundario"
              icono="cultivo"
              onPress={() => router.push({ pathname: '/jardin', params: { foto: m.fotoJardin! } })}
              testID="foto-al-jardin"
            />
          ) : null}
          {m.pendiente ? (
            <Tarjeta style={estilos.pendiente}>
              <Texto variante="cuerpo">{t('agente.foto.pendiente')}</Texto>
              <Boton
                texto={viendoAnuncio ? t('agente.anuncio.cargando') : t('agente.foto.verAnuncio')}
                icono="anuncio"
                onPress={() => void verAnuncioFoto(m)}
                disabled={viendoAnuncio || !!pensando}
                style={estilos.arriba}
                testID="foto-ver-anuncio"
              />
              <Boton
                texto={t('agente.foto.pasarPro')}
                variante="secundario"
                icono="pro"
                onPress={() => router.navigate({ pathname: '/plan', params: { origen: 'foto' } })}
                testID="foto-pasar-pro"
              />
              <Boton texto={t('agente.foto.descartar')} variante="secundario" onPress={() => descartarFoto(m)} style={estilos.sinMargenAbajo} testID="foto-descartar" />
            </Tarjeta>
          ) : null}
        </View>
      ))}
      {(() => {
        // Opciones de la pregunta de reconocimiento (D-31): solo en el último mensaje del guía.
        const ultimo = chat[chat.length - 1];
        const pregunta = ultimo?.de === 'agente' ? ultimo.reco?.pregunta : null;
        if (!pregunta || pensando) return null;
        return (
          <View style={estilos.opciones}>
            <Fila>
              {pregunta.opciones.map((op, i) => (
                <BotonRapido key={op} texto={op} onPress={() => void enviar(op)} testID={`opcion-${i}`} />
              ))}
              <BotonRapido texto={t('agente.reco.noSe')} onPress={() => void enviar(t('agente.reco.noSe'))} testID="opcion-nose" />
              {conFotos ? (
                <BotonRapido texto={t('agente.reco.mandarFoto')} icono="camara" onPress={() => void analizarFoto('camara')} testID="opcion-foto" />
              ) : null}
            </Fila>
          </View>
        );
      })()}
      {ofrecerAnuncio && !pensando ? (
        <Boton
          texto={viendoAnuncio ? t('agente.anuncio.cargando') : t('agente.anuncio.boton', { n: PREGUNTAS_POR_ANUNCIO })}
          variante="secundario"
          icono="anuncio"
          onPress={() => void verAnuncio()}
          disabled={viendoAnuncio}
          testID="ver-anuncio"
        />
      ) : null}
      {ofrecerPro && !pensando ? (
        <Boton
          texto={t('planes.verPlanes')}
          variante="secundario"
          icono="pro"
          onPress={() => router.navigate({ pathname: '/plan', params: { origen: 'agente' } })}
          testID="agente-ver-planes"
        />
      ) : null}
      {pensando ? (
        <View style={estilos.filaAgente} accessibilityLiveRegion="polite">
          <Logo tamano={MEDIDAS.avatar} />
          <View style={[estilos.burbuja, estilos.burbujaAgente, superficie(c)]}>
            <Texto variante="secundario">{pensando === 'foto' ? t('agente.foto.analizando') : t('agente.pensando')}</Texto>
          </View>
        </View>
      ) : null}

      <Campo
        etiqueta={t('agente.placeholder')}
        value={pregunta}
        onChangeText={setPregunta}
        onSubmitEditing={() => void enviar(pregunta)}
        returnKeyType="send"
        style={estilos.campo}
        testID="campo-pregunta"
      />
      <Boton texto={t('agente.enviar')} icono="enviar" onPress={() => void enviar(pregunta)} disabled={!!pensando} testID="enviar-pregunta" />
      <View style={[estilos.pie, { backgroundColor: c.surfaceAlt }]}>
        <Icono nombre={conIA ? 'ia' : 'info'} color={c.muted} tamano={TAMANO_ICONO.chico} />
        <Texto variante="secundario" style={estilos.flex}>
          {conIA ? t('agente.modoIA') : t('agente.modoReglas')}
        </Texto>
      </View>
    </Pantalla>
  );
}

/**
 * Reportar una respuesta del guía con IA (D-46, lo pide Google Play): un enlace chico debajo de la respuesta
 * (área táctil de 48 px) que abre el motivo y un comentario opcional. Al enviarlo, el servidor lo guarda.
 */
function ReportarRespuesta({ texto, idioma, indice }: { texto: string; idioma: string; indice: number }) {
  const { t } = useTranslation();
  const { c } = useTema();
  const [estado, setEstado] = useState<'cerrado' | 'abierto' | 'enviando' | 'enviado'>('cerrado');
  const [motivo, setMotivo] = useState<MotivoReporte | null>(null);
  const [comentario, setComentario] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);

  const enviar = async () => {
    if (!motivo || estado === 'enviando') return;
    setEstado('enviando');
    setAviso(null);
    try {
      await reportarRespuesta({ texto, motivo, comentario: comentario.trim(), idioma });
      setEstado('enviado');
    } catch (e) {
      setAviso(e instanceof ErrorAgente && e.motivo === 'tope_reportes' ? t('agente.reporte.tope') : t('agente.reporte.error'));
      setEstado('abierto');
    }
  };

  if (estado === 'enviado') {
    return (
      <View style={estilos.reporte} accessibilityLiveRegion="polite">
        <Mensaje tipo="ok">{t('agente.reporte.gracias')}</Mensaje>
      </View>
    );
  }
  if (estado === 'cerrado') {
    return (
      <Presionable
        onPress={() => setEstado('abierto')}
        accessibilityRole="button"
        accessibilityLabel={t('agente.reporte.a11y')}
        testID={`reportar-${indice}`}
        style={estilos.enlaceReporte}>
        <Icono nombre="reportar" color={c.muted} tamano={TAMANO_ICONO.chico} />
        <Texto variante="secundario">{t('agente.reporte.boton')}</Texto>
      </Presionable>
    );
  }
  return (
    <Tarjeta style={estilos.reporte}>
      <Texto variante="cuerpoFuerte">{t('agente.reporte.titulo')}</Texto>
      <Fila>
        {MOTIVOS_REPORTE.map((m) => (
          <Chip key={m} texto={t(`agente.reporte.motivos.${m}`)} activo={motivo === m} onPress={() => setMotivo(m)} testID={`motivo-${m}`} />
        ))}
      </Fila>
      <Campo etiqueta={t('agente.reporte.comentario')} value={comentario} onChangeText={setComentario} multiline maxLength={500} testID="comentario-reporte" />
      {aviso ? <Mensaje tipo="alerta">{aviso}</Mensaje> : null}
      <Boton texto={t('agente.reporte.enviar')} onPress={() => void enviar()} disabled={!motivo || estado === 'enviando'} testID="enviar-reporte" />
      <Boton texto={t('comun.cancelar')} variante="secundario" onPress={() => setEstado('cerrado')} style={estilos.sinMargenAbajo} />
    </Tarjeta>
  );
}

/** Certeza (D-31) con color, ícono y texto; "Poco seguro" en tono neutro, no de alerta (D-32). */
const CERTEZA = {
  alta: { tono: 'ok', icono: 'tarea' },
  media: { tono: 'gold', icono: 'duda' },
  baja: { tono: 'muted', icono: 'info' },
} as const;

/** Candidatos del reconocimiento, con su certeza, la foto pedida y el aviso de derivar (D-31). */
function TarjetaReconocimiento({ r }: { r: Reconocimiento }) {
  const { t } = useTranslation();
  const { c } = useTema();
  return (
    <View style={[estilos.reco, { borderTopColor: c.border }]}>
      {r.candidatos.length && r.certeza ? (
        <View style={estilos.recoCabecera}>
          <Texto variante="cuerpoFuerte">{t('agente.reco.titulo')}</Texto>
          <Etiqueta tono={CERTEZA[r.certeza].tono} icono={CERTEZA[r.certeza].icono}>
            {t(`agente.reco.certeza.${r.certeza}`)}
          </Etiqueta>
        </View>
      ) : null}
      {r.candidatos.map((x) => {
        const n = Math.round(x.confianza * 100);
        return (
          <View key={x.nombre} accessible accessibilityLabel={t('agente.reco.a11y', { nombre: x.nombre, n })}>
            <View style={estilos.candidato}>
              <View style={estilos.flex}>
                <Texto variante="cuerpo">{x.nombre}</Texto>
                {x.cientifico ? <Texto variante="secundario">{x.cientifico}</Texto> : null}
              </View>
              <Texto variante="cuerpoFuerte" color="accent">
                {t('agente.reco.confianza', { n })}
              </Texto>
            </View>
            <Barra valor={x.confianza} />
          </View>
        );
      })}
      {r.pedirFoto ? <Texto variante="secundario">{t('agente.reco.pedirFoto', { que: r.pedirFoto })}</Texto> : null}
      {r.derivar ? <Texto variante="secundario">{t('agente.reco.derivar')}</Texto> : null}
    </View>
  );
}

/** Mensaje del chat: los tuyos a la derecha en verde; los del guía a la izquierda, con el logo. */
function Burbuja({ m, ultima, alt }: { m: MensajeChat; ultima: boolean; alt: string }) {
  const { c } = useTema();
  const vos = m.de === 'vos';
  const contenido = (
    <View
      accessibilityLiveRegion={ultima ? 'polite' : 'none'}
      style={[estilos.burbuja, vos ? [estilos.burbujaVos, { backgroundColor: c.accent }] : [estilos.burbujaAgente, superficie(c)]]}>
      {m.foto ? <Image source={{ uri: m.foto }} style={estilos.foto} contentFit="cover" accessibilityLabel={alt} accessible /> : null}
      {m.t ? (
        <Texto variante="cuerpo" color={vos ? 'sobreAccent' : 'fg'}>
          {m.t}
        </Texto>
      ) : null}
      {!vos && m.reco ? <TarjetaReconocimiento r={m.reco} /> : null}
    </View>
  );
  if (vos) return <View style={estilos.filaVos}>{contenido}</View>;
  return (
    <View style={estilos.filaAgente}>
      <Logo tamano={MEDIDAS.avatar} />
      {contenido}
    </View>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  cabeceraFoto: { paddingTop: 0, marginBottom: ESPACIO.md },
  botonesFoto: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.sm, marginBottom: ESPACIO.md },
  botonFoto: { flexGrow: 1, flexBasis: '45%', marginBottom: 0, paddingHorizontal: ESPACIO.md },
  botonFotoApilado: { flexGrow: 1, flexBasis: '100%', marginBottom: 0 },
  pista: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.sm },
  filaVos: { alignItems: 'flex-end', marginBottom: ESPACIO.md },
  filaAgente: { flexDirection: 'row', alignItems: 'flex-end', gap: ESPACIO.sm, marginBottom: ESPACIO.md },
  burbuja: { maxWidth: '86%', paddingVertical: ESPACIO.md, paddingHorizontal: ESPACIO.lg, borderRadius: RADIO.grande, gap: ESPACIO.sm },
  burbujaVos: { borderBottomRightRadius: RADIO.punta },
  burbujaAgente: { borderBottomLeftRadius: RADIO.punta, flexShrink: 1 },
  foto: { width: MEDIDAS.fotoChat, maxWidth: '100%', aspectRatio: 4 / 3, borderRadius: RADIO.control },
  campo: { marginTop: ESPACIO.sm },
  pie: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.sm, marginTop: ESPACIO.xs, padding: ESPACIO.md, borderRadius: RADIO.control },
  opciones: { marginLeft: MEDIDAS.avatar + ESPACIO.sm, marginBottom: ESPACIO.md },
  enlaceReporte: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACIO.xs,
    minHeight: MEDIDAS.toque,
    marginLeft: MEDIDAS.avatar + ESPACIO.sm,
    marginTop: -ESPACIO.sm,
    marginBottom: ESPACIO.xs,
    paddingRight: ESPACIO.md,
  },
  reporte: { marginLeft: MEDIDAS.avatar + ESPACIO.sm, marginBottom: ESPACIO.md },
  pendiente: { marginLeft: MEDIDAS.avatar + ESPACIO.sm, marginBottom: ESPACIO.md, gap: ESPACIO.xs },
  arriba: { marginTop: ESPACIO.sm },
  sinMargenAbajo: { marginBottom: 0 },
  reco: { borderTopWidth: TRAZO.fino, paddingTop: ESPACIO.sm, gap: ESPACIO.sm },
  recoCabecera: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: ESPACIO.xs },
  candidato: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.sm },
});
