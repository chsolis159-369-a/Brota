import * as Clipboard from 'expo-clipboard';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';

import { Boton, Campo, Chip, Fila, Medalla, Mensaje, Subtitulo } from '@/componentes/controles';
import { Enlace } from '@/componentes/Enlace';
import { Etiqueta } from '@/componentes/Etiqueta';
import { LineasCargando } from '@/componentes/estados';
import { Icono } from '@/componentes/Icono';
import { Pantalla } from '@/componentes/Pantalla';
import { Tarjeta } from '@/componentes/Tarjeta';
import { Texto } from '@/componentes/Texto';
import { VERSION_APP } from '@/config/flags';
import { URL_PRIVACIDAD, URL_TERMINOS } from '@/config/legal';
import { MODULOS } from '@/contenido';
import { EXAMENES, moduloAprobado, modulosDelPlan } from '@/reglas/aprendizaje';
import { LIMITE_GRATIS, PREGUNTAS_AGENTE_GRATIS, type Plan } from '@/reglas/dominio';
import { hoyStr } from '@/reglas/fechas';
import { registrarEvento } from '@/servicios/analytics';
import { canjearCodigo, comprar, hayCompras, obtenerOfertas, restaurarCompras, URL_SUSCRIPCIONES_TIENDA, type Ciclo, type OfertaPro } from '@/servicios/compras';
import { abrirEnlace } from '@/servicios/enlaces';
import { erroresRecientes } from '@/servicios/errores';
import { useApp } from '@/store/app';
import { useDatos } from '@/store/datos';
import { TAMANO_ICONO } from '@/tema/iconos';
import { OPACIDAD } from '@/tema/movimiento';
import { ESPACIO, MEDIDAS, RADIO, superficie, TRAZO, useTema } from '@/tema/useTema';

type Aviso = { tipo: 'ok' | 'alerta'; texto: string } | null;

/**
 * Plan (planHTML del prototipo) y paywall (D-47): planes con el precio y el período que da la tienda, la prueba
 * gratis solo si la persona puede usarla, la renovación automática y cómo cancelar, «Restaurar compras» y los
 * enlaces a términos y privacidad. Con Pro, «Gestionar suscripción». Sin la clave de RevenueCat: en desarrollo
 * el plan se elige a mano (como en el prototipo) y en una versión publicada se avisa que el cobro no está.
 */
export default function PantallaPlan() {
  const { t } = useTranslation();
  const { origen } = useLocalSearchParams<{ origen?: string }>();
  const plan = useApp((s) => s.plan);
  const gestion = useApp((s) => s.gestion);
  const cobro = hayCompras();
  const simulado = !cobro && __DEV__;
  const [ofertas, setOfertas] = useState<OfertaPro[] | 'cargando' | 'error'>('cargando');
  const [intento, setIntento] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [codigoAbierto, setCodigoAbierto] = useState(false);
  const [codigo, setCodigo] = useState('');

  useFocusEffect(
    useCallback(() => {
      registrarEvento('paywall_visto', { origen: origen ?? 'plan', plan: useApp.getState().plan });
    }, [origen]),
  );

  // Precios de la tienda: se piden al abrir y con «Reintentar».
  useEffect(() => {
    if (!cobro) return;
    let vigente = true;
    void obtenerOfertas().then((o) => {
      if (vigente) setOfertas(o && o.length ? o : 'error');
    });
    return () => {
      vigente = false;
    };
  }, [cobro, intento]);
  const reintentar = () => {
    setOfertas('cargando');
    setIntento((n) => n + 1);
  };

  const elegirLocal = async (p: Plan, ciclo: Ciclo = 'mensual') => {
    useApp.getState().setCiclo(ciclo);
    await useDatos.getState().elegirPlanLocal(p);
  };

  const alComprar = async (o: OfertaPro) => {
    if (ocupado) return;
    setOcupado(true);
    setAviso(null);
    const r = await comprar(o);
    setOcupado(false);
    if (r.resultado === 'ok') {
      useApp.getState().setCiclo(o.ciclo);
      useApp.getState().setGestion(r.estado?.gestion ?? null);
      await useDatos.getState().aplicarPlanDeTienda('pro');
      registrarEvento('compra_ok', { ciclo: o.ciclo, prueba: o.pruebaDias !== null });
      if (o.pruebaDias !== null) registrarEvento('trial_iniciado', { ciclo: o.ciclo, dias: o.pruebaDias });
      setAviso({ tipo: 'ok', texto: t('planes.compra.ok') });
    } else if (r.resultado !== 'cancelada') {
      setAviso({ tipo: 'alerta', texto: t(`planes.compra.${r.resultado}`) });
    }
  };

  const alRestaurar = async () => {
    if (ocupado) return;
    setOcupado(true);
    setAviso(null);
    const r = await restaurarCompras();
    setOcupado(false);
    if (r.resultado === 'pro') {
      useApp.getState().setGestion(r.estado?.gestion ?? null);
      await useDatos.getState().aplicarPlanDeTienda('pro');
    }
    setAviso({ tipo: r.resultado === 'pro' ? 'ok' : 'alerta', texto: t(`planes.restaurado.${r.resultado}`) });
  };

  // Código de acceso para la revisión de las tiendas (D-60).
  const alCanjear = async () => {
    if (ocupado || codigo.trim() === '') return;
    setOcupado(true);
    setAviso(null);
    const r = await canjearCodigo(codigo);
    setOcupado(false);
    if (r.resultado === 'pro') {
      useApp.getState().setGestion(r.estado?.gestion ?? null);
      await useDatos.getState().aplicarPlanDeTienda('pro');
      setCodigo('');
      setCodigoAbierto(false);
    }
    setAviso({ tipo: r.resultado === 'pro' ? 'ok' : 'alerta', texto: t(`planes.codigo.${r.resultado}`, { dias: r.dias ?? 30 }) });
  };

  const itemsGratis = [
    t('planes.itemsGratis.cultivos', { n: LIMITE_GRATIS }),
    t('planes.itemsGratis.bitacora'),
    t('planes.itemsGratis.tareas'),
    t('planes.itemsGratis.modulos', { n: modulosDelPlan(MODULOS, 'gratis').length }),
    t('planes.itemsGratis.examenes', { n: EXAMENES.filter((x) => !x.pro).length }),
    t('planes.itemsGratis.agente', { n: PREGUNTAS_AGENTE_GRATIS }),
  ];
  const lista = Array.isArray(ofertas) ? ofertas : [];
  const mensual = lista.find((o) => o.ciclo === 'mensual');
  const anual = lista.find((o) => o.ciclo === 'anual');
  const porPeriodo = (o: OfertaPro) => t(o.ciclo === 'mensual' ? 'planes.porMes' : 'planes.porAnio', { precio: o.precio });
  const precioPro = simulado
    ? t('planes.precioPro')
    : mensual && anual
      ? t('planes.precioTienda', { mensual: porPeriodo(mensual), anual: porPeriodo(anual) })
      : lista[0]
        ? porPeriodo(lista[0])
        : '';
  const tienda = Platform.OS === 'ios' ? t('planes.tiendaIos') : t('planes.tiendaAndroid');

  return (
    <Pantalla titulo={t('titulos.plan')}>
      <CajaPlan nombre={t('planes.gratis')} precio={t('planes.precioGratis')} items={itemsGratis} activo={plan === 'gratis'}>
        {plan === 'gratis' ? (
          <Mensaje tipo="ok">{t('planes.actual')}</Mensaje>
        ) : simulado ? (
          <Boton texto={t('planes.elegir', { plan: t('planes.gratis') })} onPress={() => void elegirLocal('gratis')} />
        ) : null}
      </CajaPlan>
      <CajaPlan
        destacada
        nombre={t('planes.pro')}
        etiqueta={t('planes.recomendado')}
        precio={precioPro}
        items={t('planes.itemsPro', { returnObjects: true }) as string[]}
        activo={plan === 'pro'}>
        {plan === 'pro' ? (
          <>
            <Mensaje tipo="ok">{t('planes.actual')}</Mensaje>
            {cobro ? (
              <Boton
                texto={t('planes.gestionar')}
                variante="secundario"
                icono="ajustes"
                onPress={() => void abrirEnlace(gestion ?? URL_SUSCRIPCIONES_TIENDA)}
                style={estilos.arriba}
                testID="gestionar-suscripcion"
              />
            ) : null}
          </>
        ) : simulado ? (
          <>
            <Boton texto={t('planes.elegirMensual')} onPress={() => void elegirLocal('pro', 'mensual')} testID="elegir-pro-mensual" />
            <Boton texto={t('planes.elegirAnual')} variante="secundario" onPress={() => void elegirLocal('pro', 'anual')} />
          </>
        ) : !cobro ? (
          <Texto variante="secundario" color="fg" testID="sin-cobro">
            {t('planes.sinCobro')}
          </Texto>
        ) : ofertas === 'cargando' ? (
          <LineasCargando />
        ) : ofertas === 'error' ? (
          <>
            <Texto variante="secundario" color="fg">
              {t('planes.sinPrecios')}
            </Texto>
            <Boton texto={t('planes.reintentar')} variante="secundario" onPress={reintentar} style={estilos.arriba} />
          </>
        ) : (
          <>
            {lista.map((o, i) => (
              <Boton
                key={o.ciclo}
                texto={t(`planes.${o.pruebaDias !== null ? 'prueba' : 'comprar'}${o.ciclo === 'mensual' ? 'Mensual' : 'Anual'}`, { precio: o.precio, dias: o.pruebaDias })}
                variante={i === 0 ? 'primario' : 'secundario'}
                onPress={() => void alComprar(o)}
                disabled={ocupado}
                testID={`comprar-${o.ciclo}`}
              />
            ))}
            <Texto variante="secundario">{t('planes.renovacion', { tienda })}</Texto>
          </>
        )}
        {aviso ? (
          <View accessibilityLiveRegion="polite" style={estilos.arriba}>
            <Mensaje tipo={aviso.tipo}>{aviso.texto}</Mensaje>
          </View>
        ) : null}
        {cobro && plan !== 'pro' ? (
          <Boton texto={t('planes.restaurar')} variante="secundario" onPress={() => void alRestaurar()} disabled={ocupado} style={estilos.arriba} testID="restaurar-compras" />
        ) : null}
        {cobro && plan !== 'pro' ? (
          codigoAbierto ? (
            <View style={estilos.arriba}>
              <Campo
                etiqueta={t('planes.codigo.campo')}
                value={codigo}
                onChangeText={setCodigo}
                autoCapitalize="characters"
                autoCorrect={false}
                onSubmitEditing={() => void alCanjear()}
                testID="campo-codigo"
              />
              <Boton
                texto={t('planes.codigo.activar')}
                variante="secundario"
                onPress={() => void alCanjear()}
                disabled={ocupado || codigo.trim() === ''}
                testID="activar-codigo"
              />
            </View>
          ) : (
            <Enlace texto={t('planes.codigo.enlace')} onPress={() => setCodigoAbierto(true)} testID="abrir-codigo" />
          )
        ) : null}
        <View style={estilos.enlaces}>
          <Enlace texto={t('terminos.titulo')} onPress={() => void abrirEnlace(URL_TERMINOS)} />
          <Enlace texto={t('privacidad.titulo')} onPress={() => void abrirEnlace(URL_PRIVACIDAD)} />
        </View>
      </CajaPlan>

      {simulado ? (
        <Texto variante="secundario" style={estilos.nota}>
          {t('planes.cobroLocal')}
        </Texto>
      ) : null}
      <Opinion />
    </Pantalla>
  );
}

/**
 * Caja de un plan. Gratis y Pro con la misma tarjeta (D-32): precios claros, sin bloque destacado ni
 * colores de urgencia. D-42, como "Planes" de Stitch: Pro con su cuadro de ícono y la etiqueta a la derecha,
 * el precio en letra de título y el plan actual con el anillo primario de 2 px.
 */
function CajaPlan(p: { nombre: string; etiqueta?: string; precio: string; items: string[]; activo: boolean; destacada?: boolean; children: ReactNode }) {
  const { c } = useTema();
  const contenido = (
    <>
      <View style={estilos.cabecera}>
        {p.destacada ? <Medalla icono="pro" /> : null}
        <Texto variante="subtitulo" style={estilos.nombre}>
          {p.nombre}
        </Texto>
        {p.etiqueta ? <Etiqueta tono="ok">{p.etiqueta}</Etiqueta> : null}
      </View>
      {p.precio ? (
        <Texto variante="titulo" style={estilos.precio}>
          {p.precio}
        </Texto>
      ) : null}
      {p.items.map((item) => (
        <ItemPlan key={item} texto={item} />
      ))}
      <View style={estilos.arriba}>{p.children}</View>
    </>
  );
  return <View style={[estilos.caja, superficie(c), p.activo ? { borderWidth: TRAZO.anillo, borderColor: c.accent } : null]}>{contenido}</View>;
}

function ItemPlan({ texto }: { texto: string }) {
  const { c } = useTema();
  return (
    <View style={estilos.item}>
      <Icono nombre="tarea" color={c.accent} tamano={TAMANO_ICONO.chico} />
      <Texto variante="cuerpo" style={estilos.flex}>
        {texto}
      </Texto>
    </View>
  );
}

/** Opinión de la prueba (opinionHTML del prototipo): se copia y se pega donde se indique. */
function Opinion() {
  const { t } = useTranslation();
  const { c } = useTema();
  const plan = useApp((s) => s.plan);
  const ciclo = useApp((s) => s.ciclo);
  const { cultivos, progreso, examenes } = useDatos();
  const [estrellas, setEstrellas] = useState(0);
  const [comentario, setComentario] = useState('');
  const [copiada, setCopiada] = useState(false);

  const delPlan = modulosDelPlan(MODULOS, plan);
  const errores = erroresRecientes();
  const texto = [
    `Brotivo ${VERSION_APP} · ${hoyStr()}`,
    t('opinion.plan', { plan: plan === 'gratis' ? t('planes.gratis') : t('planes.pro') + t(`opinion.${ciclo}`) }),
    t('opinion.calificacion', { c: estrellas ? `${estrellas}/5` : t('opinion.sinCalificar') }),
    t('opinion.cultivos', { n: cultivos.filter((c) => !c.ejemplo).length }),
    t('opinion.modulos', { a: delPlan.filter((m) => moduloAprobado(progreso, m.id)).length, n: delPlan.length }),
    t('opinion.examenes', { a: EXAMENES.filter((x) => examenes[x.id]?.aprobado).length, n: EXAMENES.length }),
    t('opinion.errores', { e: errores.length ? errores.join(' | ') : t('opinion.ninguno') }),
    '',
    t('opinion.comentario'),
    comentario.trim() || t('opinion.sinComentario'),
  ].join('\n');

  return (
    <>
      <Subtitulo>{t('opinion.titulo')}</Subtitulo>
      <Tarjeta>
        <Texto variante="secundario" color="fg">
          {t('opinion.pregunta')}
        </Texto>
        <Fila>
          {[1, 2, 3, 4, 5].map((n) => (
            <Chip key={n} texto={String(n)} activo={estrellas === n} onPress={() => setEstrellas(n)} />
          ))}
        </Fila>
        <Campo etiqueta={t('opinion.placeholder')} value={comentario} onChangeText={setComentario} multiline numberOfLines={3} />
        <Boton
          texto={t('opinion.copiar')}
          onPress={() => {
            void Clipboard.setStringAsync(texto).then(() => setCopiada(true));
          }}
          icono="registros"
          testID="copiar-opinion"
        />
        <Texto variante="secundario">{t('opinion.aviso')}</Texto>
        <View style={[estilos.opinion, { backgroundColor: c.surfaceAlt }]}>
          <Texto variante="codigo" color="muted" selectable style={copiada ? estilos.copiada : null}>
            {texto}
          </Texto>
        </View>
      </Tarjeta>
    </>
  );
}

const estilos = StyleSheet.create({
  caja: { borderRadius: RADIO.grande, padding: MEDIDAS.rellenoTarjeta, marginBottom: MEDIDAS.separacion },
  cabecera: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: ESPACIO.md },
  nombre: { flexGrow: 1 },
  precio: { marginTop: ESPACIO.md, marginBottom: ESPACIO.md },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.md, marginBottom: ESPACIO.md },
  flex: { flex: 1 },
  arriba: { marginTop: ESPACIO.sm },
  nota: { textAlign: 'center', marginBottom: ESPACIO.sm },
  opinion: { marginTop: ESPACIO.md, padding: ESPACIO.md, borderRadius: RADIO.interno },
  copiada: { opacity: OPACIDAD.tocado },
  enlaces: { flexDirection: 'row', flexWrap: 'wrap', columnGap: ESPACIO.xl, marginTop: ESPACIO.xs },
});
