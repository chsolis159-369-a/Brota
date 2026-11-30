import * as Clipboard from 'expo-clipboard';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Boton, Campo, Chip, Fila, Medalla, Mensaje, Subtitulo } from '@/componentes/controles';
import { Etiqueta } from '@/componentes/Etiqueta';
import { Icono } from '@/componentes/Icono';
import { Pantalla } from '@/componentes/Pantalla';
import { Tarjeta } from '@/componentes/Tarjeta';
import { Texto } from '@/componentes/Texto';
import { VERSION_APP } from '@/config/flags';
import { MODULOS } from '@/contenido';
import { EXAMENES, moduloAprobado, modulosDelPlan } from '@/reglas/aprendizaje';
import { LIMITE_GRATIS, PREGUNTAS_AGENTE_GRATIS, type Plan } from '@/reglas/dominio';
import { hoyStr } from '@/reglas/fechas';
import { erroresRecientes } from '@/servicios/errores';
import { useApp } from '@/store/app';
import { useDatos } from '@/store/datos';
import { TAMANO_ICONO } from '@/tema/iconos';
import { OPACIDAD } from '@/tema/movimiento';
import { ESPACIO, MEDIDAS, RADIO, superficie, TRAZO, useTema } from '@/tema/useTema';

/**
 * Plan (planHTML del prototipo): planes y opinión de la prueba. La privacidad y el borrado de la cuenta
 * pasaron a Configuración > Perfil (D-35).
 */
export default function PantallaPlan() {
  const { t } = useTranslation();
  const plan = useApp((s) => s.plan);

  const elegir = async (p: Plan, ciclo: 'mensual' | 'anual' = 'mensual') => {
    useApp.getState().setCiclo(ciclo);
    await useDatos.getState().elegirPlanLocal(p);
  };
  const itemsGratis = [
    t('planes.itemsGratis.cultivos', { n: LIMITE_GRATIS }),
    t('planes.itemsGratis.bitacora'),
    t('planes.itemsGratis.tareas'),
    t('planes.itemsGratis.modulos', { n: modulosDelPlan(MODULOS, 'gratis').length }),
    t('planes.itemsGratis.examenes', { n: EXAMENES.filter((x) => !x.pro).length }),
    t('planes.itemsGratis.agente', { n: PREGUNTAS_AGENTE_GRATIS }),
  ];

  return (
    <Pantalla titulo={t('titulos.plan')}>
      <CajaPlan nombre={t('planes.gratis')} precio={t('planes.precioGratis')} items={itemsGratis} activo={plan === 'gratis'}>
        {plan === 'gratis' ? (
          <Mensaje tipo="ok">{t('planes.actual')}</Mensaje>
        ) : (
          <Boton texto={t('planes.elegir', { plan: t('planes.gratis') })} onPress={() => void elegir('gratis')} />
        )}
      </CajaPlan>
      <CajaPlan
        destacada
        nombre={t('planes.pro')}
        etiqueta={t('planes.recomendado')}
        precio={t('planes.precioPro')}
        items={t('planes.itemsPro', { returnObjects: true }) as string[]}
        activo={plan === 'pro'}>
        {plan === 'pro' ? (
          <Mensaje tipo="ok">{t('planes.actual')}</Mensaje>
        ) : (
          <>
            <Boton texto={t('planes.elegirMensual')} onPress={() => void elegir('pro', 'mensual')} testID="elegir-pro-mensual" />
            <Boton texto={t('planes.elegirAnual')} variante="secundario" onPress={() => void elegir('pro', 'anual')} />
          </>
        )}
      </CajaPlan>

      <Texto variante="secundario" style={estilos.nota}>
        {t('planes.cobroLocal')}
      </Texto>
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
      <Texto variante="titulo" style={estilos.precio}>
        {p.precio}
      </Texto>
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
    `BROTA ${VERSION_APP} · ${hoyStr()}`,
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
});
