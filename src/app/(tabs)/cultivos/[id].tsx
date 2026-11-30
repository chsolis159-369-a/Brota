import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Boton, BotonRapido, Campo, Chip, Estadisticas, Fila, ItemIcono, Medalla, Mensaje, PildoraVolver, Subtitulo } from '@/componentes/controles';
import { datosSalud, PildoraSalud, useTextoProximo } from '@/componentes/cultivo';
import { Etiqueta } from '@/componentes/Etiqueta';
import { Vacio } from '@/componentes/estados';
import { MedidorVPD, SparkPPFD } from '@/componentes/graficos';
import { Hero } from '@/componentes/Hero';
import { Pantalla } from '@/componentes/Pantalla';
import { Presionable } from '@/componentes/Presionable';
import { Tarjeta } from '@/componentes/Tarjeta';
import { Texto } from '@/componentes/Texto';
import { diasDeCultivo, proximoPaso, saludCultivo } from '@/reglas/cultivos';
import { ETAPAS, TIPOS_REGISTRO, TOPE_MED_DIA, TOPE_REG_DIA, type TipoRegistro } from '@/reglas/dominio';
import { diasDesde, hoyStr } from '@/reglas/fechas';
import { evaluarAltura, evaluarPPFD, vpd } from '@/reglas/mediciones';
import { elegirFoto } from '@/servicios/fotos';
import { useDatos, type CultivoCompleto, type FormMedicion } from '@/store/datos';
import { ESPACIO, MEDIDAS, RADIO, superficie, TRAZO, useTema } from '@/tema/useTema';

const CAMPOS: (keyof FormMedicion)[] = ['watts', 'altura', 'horas', 'ppfd', 'temp', 'humedad'];
const medicionVacia = (): FormMedicion => ({ watts: '', altura: '', horas: '', ppfd: '', temp: '', humedad: '' });

/**
 * Detalle de un cultivo (detalleHTML del prototipo). D-41: píldora para volver y salud arriba; el cultivo y su
 * próximo paso en el bloque destacado; las etapas como tarjetas de tono (la actual en el primario).
 */
export default function DetalleCultivo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const cultivo = useDatos((s) => s.cultivos.find((c) => c.id === id));
  if (!cultivo) return <Pantalla />;
  return <Detalle c={cultivo} />;
}

function Detalle({ c }: { c: CultivoCompleto }) {
  const { t } = useTranslation();
  const tema = useTema();
  const router = useRouter();
  const datos = useDatos();
  const textoProximo = useTextoProximo();
  const [nota, setNota] = useState('');
  const [med, setMed] = useState<FormMedicion>(medicionVacia);
  const [filtro, setFiltro] = useState<'Todas' | TipoRegistro>('Todas');
  const [confirmar, setConfirmar] = useState(false);
  const ahora = new Date();

  const salud = saludCultivo(datosSalud(c), ahora);
  const paso = proximoPaso(datosSalud(c), ahora);
  const idxEtapa = ETAPAS.indexOf(c.etapa);
  const riegos = c.bitacora.filter((r) => r.tipo === 'Riego').length;
  const ultDias = c.bitacora[0] ? diasDesde(c.bitacora[0].fecha, ahora) : null;
  const bitacora = filtro === 'Todas' ? c.bitacora : c.bitacora.filter((r) => r.tipo === filtro);
  const hoyDia = datos.ledger.dias[hoyStr(ahora)] ?? { r: 0, m: 0 };
  const interior = c.ubicacion === 'interior';

  const registrar = async (tipo: TipoRegistro) => {
    await datos.registrar(c.id, tipo, nota);
    setNota('');
  };
  const guardarMedicion = async () => {
    if (await datos.medir(c.id, med)) setMed({ ...med, ppfd: '', altura: '' });
  };
  const agregarFoto = async () => {
    const uri = await elegirFoto();
    if (uri) await datos.agregarFoto(c.id, uri);
  };
  const eliminar = async () => {
    router.back();
    await datos.eliminarCultivo(c.id);
  };

  return (
    <Pantalla>
      <View style={estilos.subnav}>
        <PildoraVolver texto={t('cultivo.volver')} onPress={() => router.back()} testID="volver-cultivos" />
        <PildoraSalud salud={salud} />
      </View>
      <Hero>
        <View style={estilos.titulo}>
          <Texto variante="titulo" style={estilos.encoger}>
            {c.nombre}
          </Texto>
          {c.ejemplo ? <Etiqueta>{t('comun.ejemplo')}</Etiqueta> : null}
        </View>
        <Texto variante="secundario">
          {t('cultivo.info', { tipo: c.tipo, ubicacion: t(`cultivos.ubicaciones.${c.ubicacion}`), dia: diasDeCultivo(c.fecha, ahora), fecha: c.fecha.slice(0, 10) })}
        </Texto>
        <View style={[estilos.proximo, { backgroundColor: tema.c.heroVelo }]}>
          <Texto variante="antetitulo">{t('cultivo.proximoPaso')}</Texto>
          <Texto variante="cuerpoFuerte">{textoProximo(paso)}</Texto>
          <Texto variante="secundario">{t(`cultivo.guia.${c.etapa}`)}</Texto>
        </View>
      </Hero>

      <Estadisticas
        items={[
          { valor: c.bitacora.length, etiqueta: t('cultivo.stats.registros'), icono: 'registros' },
          { valor: riegos, etiqueta: t('cultivo.stats.riegos'), icono: 'Riego' },
          {
            valor: ultDias === null ? '-' : ultDias === 0 ? t('cultivo.stats.hoy') : ultDias,
            etiqueta: ultDias === 1 ? t('cultivo.stats.diaDesde') : t('cultivo.stats.diasDesde'),
            icono: 'tiempo',
          },
        ]}
      />

      <Subtitulo>{t('cultivo.etapa')}</Subtitulo>
      <View style={estilos.etapas}>
        {ETAPAS.map((e, i) => {
          const actual = i === idxEtapa;
          const pasada = i < idxEtapa;
          return (
            <Presionable
              key={e}
              accessibilityRole="button"
              accessibilityState={{ selected: actual }}
              onPress={() => void datos.cambiarEtapa(c.id, e)}
              escala="tarjeta"
              style={[
                estilos.etapa,
                actual
                  ? { backgroundColor: tema.c.accent, borderColor: tema.c.accent, boxShadow: tema.c.sombraBoton }
                  : pasada
                    ? { backgroundColor: tema.c.accentSoft, borderColor: tema.c.accentSoft }
                    : superficie(tema.c),
              ]}>
              <Texto variante={actual ? 'cuerpoFuerte' : 'cuerpo'} color={actual ? 'sobreAccent' : pasada ? 'accent' : 'fg'} style={estilos.centro}>
                {(pasada ? '✓ ' : '') + t(`etapas.${e}`)}
              </Texto>
            </Presionable>
          );
        })}
      </View>

      <Subtitulo>{t('cultivo.registroRapido')}</Subtitulo>
      <Campo etiqueta={t('cultivo.detalle')} value={nota} onChangeText={setNota} multiline numberOfLines={2} testID="campo-nota" />
      <Fila>
        {TIPOS_REGISTRO.map((tipo) => (
          <BotonRapido key={tipo} texto={t(`tiposRegistro.${tipo}`)} icono={tipo} onPress={() => void registrar(tipo)} testID={`registro-${tipo}`} />
        ))}
      </Fila>
      <Texto variante="secundario">
        {t('cultivo.puntosRegistro', { r: hoyDia.r, tope: TOPE_REG_DIA }) + (interior ? t('cultivo.puntosMedicion', { m: hoyDia.m, tope: TOPE_MED_DIA }) : '')}
      </Texto>

      {interior ? (
        <LuzYAmbiente c={c} med={med} setMed={setMed} guardar={() => void guardarMedicion()} />
      ) : (
        <Tarjeta style={estilos.separado}>
          <ItemIcono icono="exterior" texto={t('cultivo.exterior')} />
        </Tarjeta>
      )}

      <Subtitulo>{t('cultivo.fotos.titulo')}</Subtitulo>
      <Tarjeta>
        <ItemIcono icono="camara" texto={t('cultivo.fotos.ayuda')} style={estilos.ayudaFotos} />
        <Boton texto={t('cultivo.fotos.agregar')} variante="secundario" icono="galeria" onPress={() => void agregarFoto()} style={estilos.botonFoto} />
        {c.fotos.length >= 2 ? (
          <View style={estilos.fotos}>
            <Figura uri={c.fotos[c.fotos.length - 1]!.uri} alt={t('cultivo.fotos.altPrimera')} pie={t('cultivo.fotos.primera', { fecha: c.fotos[c.fotos.length - 1]!.fecha })} />
            <Figura uri={c.fotos[0]!.uri} alt={t('cultivo.fotos.altUltima')} pie={t('cultivo.fotos.ultima', { fecha: c.fotos[0]!.fecha })} />
          </View>
        ) : null}
        <View style={estilos.fotos}>
          {c.fotos.map((f) => (
            <Figura key={f.id} uri={f.uri} alt={t('cultivo.fotos.alt')} pie={f.fecha} />
          ))}
        </View>
      </Tarjeta>

      <Subtitulo>{t('cultivo.bitacora')}</Subtitulo>
      <Fila>
        {(['Todas', ...TIPOS_REGISTRO] as const).map((tipo) => (
          <Chip key={tipo} texto={tipo === 'Todas' ? t('cultivo.todas') : t(`tiposRegistro.${tipo}`)} activo={filtro === tipo} onPress={() => setFiltro(tipo)} />
        ))}
      </Fila>
      {bitacora.length === 0 ? (
        <Vacio icono="registros">{t('cultivo.sinRegistros') + (filtro === 'Todas' ? t('cultivo.sinRegistrosTodas') : t('cultivo.sinRegistrosTipo'))}</Vacio>
      ) : (
        bitacora.map((r) => (
          <View key={r.id} style={[estilos.entrada, superficie(tema.c)]} accessible>
            <Medalla icono={r.tipo} tamano={MEDIDAS.cuadroIconoChico} />
            <View style={estilos.flex}>
              <Texto variante="secundario">{t('cultivo.entrada', { fecha: r.fecha, tipo: t(`tiposRegistro.${r.tipo}`) })}</Texto>
              <Texto variante="cuerpo">{r.nota}</Texto>
            </View>
          </View>
        ))
      )}

      <Subtitulo>{t('cultivo.zonaPeligro')}</Subtitulo>
      <Boton texto={confirmar ? t('comun.cancelar') : t('cultivo.eliminar')} variante={confirmar ? 'secundario' : 'peligro'} onPress={() => setConfirmar(!confirmar)} testID="eliminar-cultivo" />
      {confirmar ? <Boton texto={t('cultivo.confirmarEliminar')} variante="peligroLleno" onPress={() => void eliminar()} testID="confirmar-eliminar" /> : null}
    </Pantalla>
  );
}

function LuzYAmbiente({ c, med, setMed, guardar }: { c: CultivoCompleto; med: FormMedicion; setMed: (m: FormMedicion) => void; guardar: () => void }) {
  const { t } = useTranslation();
  const u = c.mediciones[0];
  const pp = u ? evaluarPPFD(c.etapa, u.ppfd) : null;
  const al = u ? evaluarAltura(u.alturaCm) : null;
  const v = u ? vpd(u.temp, u.humedad) : null;
  const ppfds = c.mediciones.map((m) => m.ppfd).filter((x): x is number => x !== null).reverse();
  return (
    <>
      <Subtitulo>{t('cultivo.luzYAmbiente')}</Subtitulo>
      <Tarjeta grande>
        <Texto variante="secundario" style={estilos.ayudaMedicion}>
          {t('cultivo.medicionAyuda')}
        </Texto>
        {CAMPOS.map((k) => (
          <Campo key={k} etiqueta={t(`cultivo.campos.${k}`)} value={med[k]} onChangeText={(x) => setMed({ ...med, [k]: x })} keyboardType="decimal-pad" testID={`medicion-${k}`} />
        ))}
        <Boton texto={t('cultivo.guardarMedicion')} onPress={guardar} testID="guardar-medicion" />
      </Tarjeta>
      {u ? (
        <Tarjeta style={estilos.medicion}>
          <Texto variante="subtitulo">{t('cultivo.ultimaMedicion')}</Texto>
          {pp ? <Mensaje tipo={pp.estado === 'ok' ? 'ok' : 'alerta'}>{t(`cultivo.ppfd.${pp.estado}`, { etapa: c.etapa.toLowerCase(), min: pp.min, max: pp.max })}</Mensaje> : null}
          {al ? <Mensaje tipo={al.ok ? 'ok' : 'alerta'}>{t(al.ok ? 'cultivo.altura.ok' : 'cultivo.altura.cerca')}</Mensaje> : null}
          {v !== null ? (
            <>
              <MedidorVPD valor={v} />
              <Texto variante="secundario">{t('cultivo.vpd', { v })}</Texto>
            </>
          ) : null}
          {ppfds.length >= 2 ? (
            <>
              <SparkPPFD valores={ppfds} etiqueta={t('cultivo.evolucionPPFD')} />
              <Texto variante="secundario">{t('cultivo.ppfdRegistrado', { valores: ppfds.join(' → ') })}</Texto>
            </>
          ) : null}
        </Tarjeta>
      ) : null}
    </>
  );
}

function Figura({ uri, alt, pie }: { uri: string; alt: string; pie: string }) {
  return (
    <View style={estilos.figura}>
      <Image source={{ uri }} style={estilos.imagen} contentFit="cover" accessibilityLabel={alt} accessible />
      <Texto variante="secundario">{pie}</Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  centro: { textAlign: 'center' },
  encoger: { flexShrink: 1 },
  subnav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACIO.sm, flexWrap: 'wrap', marginBottom: ESPACIO.sm },
  titulo: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', rowGap: ESPACIO.xs },
  proximo: { borderRadius: RADIO.control, padding: ESPACIO.md, marginTop: ESPACIO.md, gap: ESPACIO.xxs },
  etapas: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.sm, marginTop: ESPACIO.xs, marginBottom: ESPACIO.md },
  etapa: { flexGrow: 1, flexBasis: '45%', borderWidth: TRAZO.fino, borderRadius: RADIO.control, padding: ESPACIO.md, minHeight: MEDIDAS.botonPrincipal, justifyContent: 'center' },
  separado: { marginTop: ESPACIO.md },
  ayudaMedicion: { marginBottom: ESPACIO.sm },
  medicion: { gap: ESPACIO.xs },
  ayudaFotos: { paddingTop: 0 },
  botonFoto: { marginTop: ESPACIO.sm },
  fotos: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.sm, marginTop: ESPACIO.sm },
  figura: { width: '48.5%', gap: ESPACIO.xs },
  imagen: { width: '100%', aspectRatio: 1, borderRadius: RADIO.control },
  entrada: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.md, borderRadius: RADIO.tarjeta, padding: MEDIDAS.rellenoTarjeta, marginBottom: ESPACIO.md },
});
