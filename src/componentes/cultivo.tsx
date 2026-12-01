import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { diasDeCultivo, proximoPaso, saludCultivo, type ProximoPaso, type Salud } from '@/reglas/cultivos';
import type { CultivoCompleto } from '@/store/datos';
import type { Colores } from '@/tema/colores';
import { TAMANO_ICONO, type NombreIcono } from '@/tema/iconos';
import { ESPACIO, RADIO, useTema } from '@/tema/useTema';

import { Medalla } from './controles';
import { Etiqueta } from './Etiqueta';
import { Icono } from './Icono';
import { Punto, SegmentosEtapa } from './graficos';
import { TarjetaToque } from './Tarjeta';
import { Texto } from './Texto';

/** Texto del estado de un cultivo. */
export function useTextoSalud() {
  const { t } = useTranslation();
  return (s: Salud) => (s.motivo === 'diasSinRegistro' ? t('cultivos.salud.diasSinRegistro', { dias: s.dias }) : t(`cultivos.salud.${s.motivo}`));
}

/** Texto del próximo paso de un cultivo. */
export function useTextoProximo() {
  const { t } = useTranslation();
  const salud = useTextoSalud();
  return (p: ProximoPaso) => (p.tipo === 'alerta' ? salud(p.salud) : t(`cultivos.proximo.${p.tipo}`));
}

/** Tono de cada nivel de salud: fondo suave, color del texto e ícono (el estado no depende solo del color). */
const TONO_SALUD: Record<Salud['nivel'], { fondo: keyof Colores; color: keyof Colores; icono: NombreIcono }> = {
  ok: { fondo: 'accentSoft', color: 'ok', icono: 'tarea' },
  aviso: { fondo: 'goldSoft', color: 'gold', icono: 'duda' },
  alerta: { fondo: 'alertSoft', color: 'sobreAlertSoft', icono: 'alerta' },
};

/** Píldora con la salud de un cultivo (D-41): chip suave de su tono, ícono relleno y el texto del estado. */
export function PildoraSalud({ salud }: { salud: Salud }) {
  const { c } = useTema();
  const textoSalud = useTextoSalud();
  const tono = TONO_SALUD[salud.nivel];
  return (
    <View style={[estilos.pildora, { backgroundColor: c[tono.fondo] }]}>
      <Icono nombre={tono.icono} color={c[tono.color]} tamano={TAMANO_ICONO.chico} relleno />
      <Texto variante="etiqueta" color={tono.color} style={estilos.encoger}>
        {textoSalud(salud)}
      </Texto>
    </View>
  );
}

export const datosSalud = (c: CultivoCompleto) => ({
  ubicacion: c.ubicacion,
  etapa: c.etapa,
  ultimaMedicion: c.mediciones[0] ?? null,
  bitacora: c.bitacora,
});

/**
 * Tarjeta de un cultivo (tarjetaCultivo del prototipo), D-41: tarjeta que se toca, con el cuadro de ícono en el
 * tono de su salud (y el ícono de alerta si hay un problema), días y etapa en etiquetas, el avance por etapas y
 * el próximo paso.
 */
export function TarjetaCultivo({ c, onPress, ahora }: { c: CultivoCompleto; onPress: () => void; ahora: Date }) {
  const { t } = useTranslation();
  const textoProximo = useTextoProximo();
  const paso = proximoPaso(datosSalud(c), ahora);
  const nivel = saludCultivo(datosSalud(c), ahora).nivel;
  const ultimo = c.bitacora[0];
  return (
    <TarjetaToque onPress={onPress} testID={`cultivo-${c.nombre}`}>
      <View style={estilos.cabecera}>
        <Medalla icono={nivel === 'alerta' ? 'alerta' : 'cultivo'} tono={nivel === 'ok' ? 'accent' : nivel === 'alerta' ? 'alert' : 'gold'} relleno={nivel === 'alerta'} />
        <View style={estilos.flex}>
          <View style={estilos.nombreFila}>
            <Texto variante="subtitulo" style={estilos.nombre}>
              {c.nombre}
            </Texto>
            <Etiqueta tono="ok">{t('cultivos.dia', { n: diasDeCultivo(c.fecha, ahora) })}</Etiqueta>
            {c.ejemplo ? <Etiqueta>{t('comun.ejemplo')}</Etiqueta> : null}
          </View>
          <Texto variante="secundario">{t('cultivos.linea', { tipo: c.tipo, ubicacion: t(`cultivos.ubicaciones.${c.ubicacion}`), etapa: t(`etapas.${c.etapa}`) })}</Texto>
        </View>
      </View>
      <SegmentosEtapa etapa={c.etapa} />
      <View style={estilos.prox}>
        <Punto nivel={nivel} />
        <Texto variante="cuerpoFuerte" style={estilos.flex}>
          {textoProximo(paso)}
        </Texto>
      </View>
      <Texto variante="secundario" style={estilos.ultimo}>
        {ultimo ? t('cultivos.ultimo', { nota: ultimo.nota }) : t('cultivos.sinRegistros')}
      </Texto>
    </TarjetaToque>
  );
}

const estilos = StyleSheet.create({
  pildora: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACIO.xs,
    borderRadius: RADIO.pildora,
    paddingVertical: ESPACIO.xs,
    paddingHorizontal: ESPACIO.md,
    flexShrink: 1,
  },
  encoger: { flexShrink: 1 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.md, marginBottom: ESPACIO.xs },
  nombreFila: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', rowGap: ESPACIO.xs },
  nombre: { flexShrink: 1, marginRight: 'auto' },
  prox: { flexDirection: 'row', alignItems: 'center', marginTop: ESPACIO.xs },
  flex: { flex: 1 },
  ultimo: { marginTop: ESPACIO.xs },
});

/** Texto de la bitácora para copiar (textoExport del prototipo). */
export function textoExportar(c: CultivoCompleto, t: TFunction): string {
  const v = (x: number | null) => (x ?? '-') as string | number;
  return [
    t('cultivo.exportar.cabecera', { nombre: c.nombre, tipo: c.tipo, ubicacion: t(`cultivos.ubicaciones.${c.ubicacion}`) }),
    t('cultivo.exportar.etapa', { etapa: t(`etapas.${c.etapa}`), fecha: c.fecha.slice(0, 10) }),
    '',
    t('cultivo.exportar.bitacora'),
    ...(c.bitacora.length
      ? c.bitacora.map((r) => t('cultivo.exportar.registro', { fecha: r.fecha, tipo: t(`tiposRegistro.${r.tipo}`), nota: r.nota }))
      : [t('cultivo.exportar.sinRegistros')]),
    '',
    t('cultivo.exportar.mediciones'),
    ...(c.mediciones.length
      ? c.mediciones.map((m) => t('cultivo.exportar.medicion', { fecha: m.fecha, ppfd: v(m.ppfd), altura: v(m.alturaCm), temp: v(m.temp), hr: v(m.humedad) }))
      : [t('cultivo.exportar.sinMediciones')]),
  ].join('\n');
}
