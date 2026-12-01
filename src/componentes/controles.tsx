import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, TextInput, useWindowDimensions, View, type TextInputProps, type ViewStyle } from 'react-native';

import type { Colores } from '@/tema/colores';
import { TAMANO_ICONO, type NombreIcono } from '@/tema/iconos';
import { FUENTES, TEXTO } from '@/tema/tipografia';
import { useEscalaLetra } from '@/store/preferencias';
import { ESPACIO, MEDIDAS, RADIO, superficie, TRAZO, useTema } from '@/tema/useTema';

import { Etiqueta } from './Etiqueta';
import { useEnHero } from './Hero';
import { Icono } from './Icono';
import { Presionable } from './Presionable';
import { Texto } from './Texto';

export type VarianteBoton = 'primario' | 'secundario' | 'peligro' | 'peligroLleno';

type BotonProps = {
  texto: string;
  onPress: () => void;
  variante?: VarianteBoton;
  /** Ícono a la izquierda del texto. */
  icono?: NombreIcono;
  /** Flecha a la derecha: el botón principal que lleva al paso siguiente (D-41). */
  flecha?: boolean;
  disabled?: boolean;
  testID?: string;
  style?: ViewStyle;
  accessibilityLabel?: string;
};

/**
 * Botón de ancho completo (.btn, .btn.ghost, .btn.danger del prototipo), D-41:
 * - primario: fondo primario, texto oscuro, 52 px de alto y sombra media; dentro de un bloque destacado, claro;
 * - secundario: fondo de chip suave y texto principal, sin borde (la profundidad sale del tono);
 * - peligro y peligroLleno (borrar): texto terracota sobre la tarjeta, o chip de alerta; nunca rojo lleno.
 * Al tocarlo se achica un poco. El texto puede pasar a dos líneas con letra grande: nunca se corta.
 */
export function Boton({ texto, onPress, variante = 'primario', icono, flecha = false, disabled, testID, style, accessibilityLabel }: BotonProps) {
  const { c } = useTema();
  const enHero = useEnHero();
  let caja: ViewStyle;
  let color: keyof Colores;
  if (enHero && (variante === 'primario' || variante === 'secundario')) {
    const lleno = variante === 'primario';
    caja = lleno ? { backgroundColor: c.botonHero, minHeight: MEDIDAS.botonPrincipal } : { backgroundColor: c.heroVelo };
    color = lleno ? 'heroHasta' : 'sobreHero';
  } else if (variante === 'primario') {
    caja = { backgroundColor: c.accent, minHeight: MEDIDAS.botonPrincipal, boxShadow: c.sombraBoton };
    color = 'sobreAccent';
  } else if (variante === 'peligroLleno') {
    caja = { backgroundColor: c.alertSoft };
    color = 'sobreAlertSoft';
  } else if (variante === 'peligro') {
    caja = superficie(c);
    color = 'alert';
  } else {
    caja = { backgroundColor: c.accentSoft };
    color = 'fg';
  }
  // Sobre el bloque destacado Texto ya usa sobreHero: el ícono acompaña al texto.
  const colorIcono = enHero ? (variante === 'primario' ? c.heroHasta : c.sobreHero) : c[color];
  return (
    <Presionable
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      style={[estilos.boton, caja, style]}>
      <View style={estilos.contenidoBoton}>
        {icono ? <Icono nombre={icono} color={colorIcono} /> : null}
        <Texto variante="boton" color={color} style={estilos.textoBoton}>
          {texto}
        </Texto>
        {flecha ? <Icono nombre="flecha" color={colorIcono} /> : null}
      </View>
    </Presionable>
  );
}

type ChipProps = { texto: string; activo?: boolean; onPress: () => void; testID?: string };

/**
 * Chip seleccionable (.chip con aria-pressed), en píldora de 48 px de alto: inactivo sobre el tono del chip
 * suave; activo en el primario, en negrita y con un tilde (el estado no depende solo del color).
 */
export function Chip({ texto, activo = false, onPress, testID }: ChipProps) {
  const { c } = useTema();
  return (
    <Presionable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected: activo }}
      style={[estilos.chip, { backgroundColor: activo ? c.accent : c.accentSoft }]}>
      {activo ? <Icono nombre="check" color={c.sobreAccent} tamano={TAMANO_ICONO.chico} /> : null}
      <Texto variante={activo ? 'cuerpoFuerte' : 'cuerpo'} color={activo ? 'sobreAccent' : 'fg'} style={estilos.textoChip}>
        {texto}
      </Texto>
    </Presionable>
  );
}

/**
 * Píldora para volver, arriba de cada pantalla interna (D-41): fondo de chip suave y texto primario. El
 * texto es el del prototipo ("← Exámenes", "← Módulos").
 */
export function PildoraVolver({ texto, onPress, testID }: { texto: string; onPress: () => void; testID?: string }) {
  const { c } = useTema();
  return (
    <Presionable onPress={onPress} testID={testID} accessibilityRole="button" style={[estilos.volver, { backgroundColor: c.accentSoft }]}>
      <Texto variante="cuerpoFuerte" color="accent">
        {texto}
      </Texto>
    </Presionable>
  );
}

type BotonRapidoProps = {
  texto: string;
  onPress: () => void;
  testID?: string;
  icono?: NombreIcono;
  /**
   * Dentro de una fila deslizable (D-44): toma el ancho de su texto en lugar de repartirse la fila. Con
   * `apilado`, el ícono va arriba del texto (los tipos de registro del cultivo).
   */
  enFila?: boolean;
  apilado?: boolean;
};

/** Botón de acción rápida (.quick del prototipo): tarjeta de chip suave con ícono y texto en el primario. */
export function BotonRapido({ texto, onPress, testID, icono, enFila = false, apilado = false }: BotonRapidoProps) {
  const { c } = useTema();
  return (
    <Presionable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      escala="tarjeta"
      style={[estilos.rapido, enFila || apilado ? estilos.rapidoEnFila : null, apilado ? estilos.rapidoApilado : null, { backgroundColor: c.accentSoft }]}>
      {icono ? <Icono nombre={icono} color={c.accent} tamano={apilado ? TAMANO_ICONO.normal : TAMANO_ICONO.chico} /> : null}
      <Texto variante="cuerpoFuerte" color="accent" style={estilos.centro}>
        {texto}
      </Texto>
    </Presionable>
  );
}

/**
 * Fila que se desliza de costado (D-44): chips o botones rápidos en una sola línea que llega hasta el borde de
 * la pantalla, para que se note que sigue. Con letra grande no se apila: se sigue deslizando.
 */
export function FilaDeslizable({ children, testID }: { children: ReactNode; testID?: string }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      testID={testID}
      style={estilos.deslizable}
      contentContainerStyle={estilos.deslizableContenido}>
      {children}
    </ScrollView>
  );
}

type OpcionSegmentada<T extends string> = { valor: T; texto: string; testID?: string };

/**
 * Control segmentado (D-44): opciones del mismo ancho dentro de una píldora con el borde sutil. La elegida va en
 * el primario, en negrita y con tilde (el estado no depende solo del color). Módulos y Exámenes en Aprender.
 */
export function Segmentado<T extends string>({ opciones, valor, onCambio }: { opciones: OpcionSegmentada<T>[]; valor: T; onCambio: (v: T) => void }) {
  const { c } = useTema();
  return (
    <View accessibilityRole="tablist" style={[estilos.segmentado, { backgroundColor: c.surfaceAlt, borderColor: c.border }]}>
      {opciones.map((o) => {
        const activo = o.valor === valor;
        return (
          <Presionable
            key={o.valor}
            onPress={() => onCambio(o.valor)}
            testID={o.testID}
            accessibilityRole="tab"
            accessibilityState={{ selected: activo }}
            style={[estilos.opcionSegmentada, activo ? { backgroundColor: c.accent } : null]}>
            {activo ? <Icono nombre="check" color={c.sobreAccent} tamano={TAMANO_ICONO.chico} /> : null}
            <Texto variante={activo ? 'cuerpoFuerte' : 'cuerpo'} color={activo ? 'sobreAccent' : 'fg'} style={estilos.textoChip}>
              {o.texto}
            </Texto>
          </Presionable>
        );
      })}
    </View>
  );
}

type DesplegableProps = {
  /** Lo que se ve siempre, a la izquierda de la flecha (título y resumen). */
  cabecera: ReactNode;
  children: ReactNode;
  /** Empieza abierto. */
  abierto?: boolean;
  testID?: string;
};

/**
 * Bloque que se abre y se cierra (D-44): cabecera tocable con una flecha (abajo cerrado, arriba abierto) y el
 * contenido debajo. El lector de pantalla anuncia si está abierto. Lo usan "Luz y ambiente" en el cultivo y el
 * "Por qué:" del consejo del día en el Agente.
 */
export function Desplegable({ cabecera, children, abierto: inicial = false, testID }: DesplegableProps) {
  const { c } = useTema();
  const [abierto, setAbierto] = useState(inicial);
  return (
    <>
      <Presionable
        onPress={() => setAbierto(!abierto)}
        testID={testID}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
        style={estilos.desplegable}>
        <View style={estilos.flex}>{cabecera}</View>
        <Icono nombre={abierto ? 'plegar' : 'desplegar'} color={c.accent} />
      </Presionable>
      {abierto ? children : null}
    </>
  );
}

type OpcionProps = {
  texto: string;
  onPress: () => void;
  /** Elegida: anillo primario de 2 px, fondo primario al 10 % y la etiqueta (por ejemplo "Seleccionada"). */
  seleccionada?: boolean;
  etiquetaSeleccionada?: string;
  /** Después de responder un test: la correcta y la elegida si estuvo mal, con ícono (no solo color). */
  resultado?: 'correcta' | 'incorrecta';
  /** Texto apagado ("No lo sé"). */
  apagada?: boolean;
  disabled?: boolean;
  testID?: string;
};

/** Opción de una pregunta como tarjeta seleccionable (D-41). */
export function Opcion({ texto, onPress, seleccionada = false, etiquetaSeleccionada, resultado, apagada = false, disabled, testID }: OpcionProps) {
  const { c } = useTema();
  const fondo = resultado === 'correcta' ? c.accentSoft : resultado === 'incorrecta' ? c.alertSoft : seleccionada ? c.accentVelo : c.surface;
  // Sin elegir, el borde sutil de toda tarjeta (D-42); el anillo mide siempre 2 px para que nada se mueva.
  const anillo = resultado === 'correcta' ? c.ok : resultado === 'incorrecta' ? c.alert : seleccionada ? c.accent : c.border;
  const colorTexto: keyof Colores = resultado === 'incorrecta' ? 'sobreAlertSoft' : apagada ? 'muted' : 'fg';
  return (
    <Presionable
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      escala="tarjeta"
      atenuar={false}
      accessibilityRole="button"
      accessibilityState={{ selected: seleccionada, disabled: !!disabled }}
      style={[estilos.opcion, { backgroundColor: fondo, borderColor: anillo, boxShadow: c.sombra }]}>
      <Texto variante={seleccionada ? 'cuerpoFuerte' : 'cuerpo'} color={colorTexto} style={estilos.flex}>
        {texto}
      </Texto>
      {resultado === 'correcta' ? <Icono nombre="tarea" color={c.ok} relleno /> : null}
      {resultado === 'incorrecta' ? <Icono nombre="alerta" color={c.sobreAlertSoft} relleno /> : null}
      {seleccionada && !resultado && etiquetaSeleccionada ? (
        <Etiqueta tono="ok" icono="check" style={estilos.sinMargen}>
          {etiquetaSeleccionada}
        </Etiqueta>
      ) : null}
    </Presionable>
  );
}

/** Fila que se ajusta en varias líneas (.row). */
export function Fila({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[estilos.fila, style]}>{children}</View>;
}

type CampoProps = TextInputProps & { etiqueta: string };

/**
 * Campo de texto (.input), D-32: la etiqueta queda siempre a la vista arriba del campo (antes era el
 * texto de ayuda, que desaparecía al escribir), borde bordeCampo (3:1) y foco visible (primario, 2 px).
 * La etiqueta es también el nombre accesible del campo, así que el lector de pantalla no la repite.
 */
export function Campo({ etiqueta, style, multiline, onFocus, onBlur, ...resto }: CampoProps) {
  const { c } = useTema();
  const escala = useEscalaLetra();
  const [foco, setFoco] = useState(false);
  return (
    <View style={estilos.campoCaja}>
      <Texto variante="secundario" color="fg" style={estilos.etiquetaCampo} accessibilityElementsHidden importantForAccessibility="no">
        {etiqueta}
      </Texto>
      <TextInput
        accessibilityLabel={etiqueta}
        placeholderTextColor={c.muted}
        multiline={multiline}
        onFocus={(e) => {
          setFoco(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFoco(false);
          onBlur?.(e);
        }}
        style={[
          estilos.campo,
          {
            borderColor: foco ? c.accent : c.bordeCampo,
            borderWidth: foco ? TRAZO.anillo : TRAZO.control,
            backgroundColor: c.surface,
            color: c.fg,
            fontSize: TEXTO.lectura.fontSize * escala,
            minHeight: multiline ? MEDIDAS.campoMultilinea : MEDIDAS.botonPrincipal,
            // Con el borde más grueso, el texto no se mueve.
            paddingHorizontal: ESPACIO.md - (foco ? TRAZO.anillo - TRAZO.control : 0),
          },
          style,
        ]}
        {...resto}
      />
    </View>
  );
}

export type Tono = 'accent' | 'gold' | 'alert' | 'info' | 'neutro';

/** Colores de un tono: el del ícono o texto y su fondo suave. */
export function colorTono(c: Colores, tono: Tono): { fuerte: string; suave: string } {
  switch (tono) {
    case 'gold':
      return { fuerte: c.gold, suave: c.goldSoft };
    case 'alert':
      return { fuerte: c.sobreAlertSoft, suave: c.alertSoft };
    case 'info':
      return { fuerte: c.sobreInfoSoft, suave: c.infoSoft };
    case 'neutro':
      return { fuerte: c.muted, suave: c.border };
    default:
      return { fuerte: c.accent, suave: c.accentSoft };
  }
}

/**
 * Cuadro de ícono (D-33, D-41): cuadrado de 40 px con esquinas de 8, sobre el fondo suave de su tono, con el
 * ícono en el color fuerte. Por defecto en el primario sobre el chip suave; con color propio solo el clima
 * (información) y la salud del cultivo (bien, atención o problema). `relleno` para logros.
 */
export function Medalla({ icono, tono = 'accent', tamano = MEDIDAS.cuadroIcono, relleno = false }: { icono: NombreIcono; tono?: Tono; tamano?: number; relleno?: boolean }) {
  const { c } = useTema();
  const { fuerte, suave } = colorTono(c, tono);
  return (
    <View style={[estilos.medalla, { width: tamano, height: tamano, backgroundColor: suave }]}>
      <Icono nombre={icono} color={fuerte} tamano={TAMANO_ICONO.normal} relleno={relleno} />
    </View>
  );
}

type ItemIconoProps = {
  icono: NombreIcono;
  titulo?: string;
  texto?: string;
  tono?: Tono;
  relleno?: boolean;
  children?: ReactNode;
  style?: ViewStyle;
};

/**
 * Fila con un cuadro de ícono de 40 px a la izquierda, un título opcional y su descripción (D-41): reglas de un
 * examen, beneficios de un plan, opciones de Configuración.
 */
export function ItemIcono({ icono, titulo, texto, tono, relleno, children, style }: ItemIconoProps) {
  return (
    <View style={[estilos.itemIcono, style]}>
      <Medalla icono={icono} tono={tono} relleno={relleno} />
      <View style={[estilos.flex, estilos.itemTextos]}>
        {titulo ? <Texto variante="cuerpoFuerte">{titulo}</Texto> : null}
        {texto ? <Texto variante={titulo ? 'secundario' : 'cuerpo'}>{texto}</Texto> : null}
        {children}
      </View>
    </View>
  );
}

type ItemEstadistica = { valor: string | number; etiqueta: string; texto?: boolean; icono?: NombreIcono; tono?: Tono };

/** Ancho mínimo de un recuadro de la grilla de datos con la letra del sistema normal. */
export const ANCHO_MINIMO_DATO = 104;

/**
 * Grilla de datos (.stats). El ancho mínimo de cada recuadro crece con la letra del sistema: con letra
 * grande, los recuadros pasan a la línea siguiente en lugar de partir las palabras ("cultivo-s").
 * `compacta` (D-44, detalle del cultivo): sin cuadro de ícono y centrada, para que ocupe menos alto.
 */
export function Estadisticas({ items, compacta = false }: { items: ItemEstadistica[]; compacta?: boolean }) {
  const { c } = useTema();
  const { fontScale } = useWindowDimensions();
  const minWidth = ANCHO_MINIMO_DATO * Math.max(1, fontScale || 1);
  return (
    <View style={estilos.stats}>
      {items.map((it) => (
        <View key={it.etiqueta} style={[estilos.stat, compacta ? estilos.statCompacta : null, { minWidth }, superficie(c)]} accessible>
          {it.icono && !compacta ? <Medalla icono={it.icono} tono={it.tono} tamano={MEDIDAS.cuadroIconoChico} /> : null}
          <Texto variante={it.texto ? 'cuerpoFuerte' : 'numero'} color="fg" style={compacta ? estilos.centro : estilos.valor}>
            {String(it.valor)}
          </Texto>
          <Texto variante="secundario" style={compacta ? estilos.centro : null}>
            {it.etiqueta}
          </Texto>
        </View>
      ))}
    </View>
  );
}

/** Subtítulo de sección (h3), con un antetítulo opcional arriba. */
export function Subtitulo({ children, antetitulo }: { children: string; antetitulo?: string }) {
  return (
    <View style={estilos.h3}>
      {antetitulo ? <Texto variante="antetitulo">{antetitulo}</Texto> : null}
      <Texto variante="seccion">{children}</Texto>
    </View>
  );
}

/** Mensaje en verde (.okmsg) o de alerta (.alert): chip suave con ícono, nunca rojo lleno. */
export function Mensaje({ children, tipo }: { children: string; tipo: 'ok' | 'alerta' }) {
  const { c } = useTema();
  const enHero = useEnHero();
  const ok = tipo === 'ok';
  const fondo = enHero ? c.heroVelo : ok ? c.accentSoft : c.alertSoft;
  const colorIcono = enHero ? c.lima : ok ? c.ok : c.sobreAlertSoft;
  return (
    <View style={[estilos.mensaje, { backgroundColor: fondo }]}>
      <Icono nombre={ok ? 'tarea' : 'alerta'} color={colorIcono} tamano={TAMANO_ICONO.chico} relleno />
      <Texto variante="cuerpoFuerte" color={ok ? 'ok' : 'sobreAlertSoft'} style={estilos.flex}>
        {children}
      </Texto>
    </View>
  );
}

/** Recuadro de explicación (.expl) sobre el chip suave, con un ícono opcional a la izquierda. */
export function Explicacion({ children, icono }: { children: ReactNode; icono?: NombreIcono }) {
  const { c } = useTema();
  return (
    <View style={[estilos.expl, { backgroundColor: c.accentSoft }]}>
      {icono ? <Icono nombre={icono} color={c.accent} /> : null}
      <View style={estilos.flex}>{children}</View>
    </View>
  );
}

const estilos = StyleSheet.create({
  centro: { textAlign: 'center' },
  flex: { flex: 1 },
  sinMargen: { marginLeft: 0 },
  boton: {
    minHeight: MEDIDAS.toque,
    borderRadius: RADIO.control,
    paddingVertical: ESPACIO.md,
    paddingHorizontal: ESPACIO.xl,
    justifyContent: 'center',
    marginBottom: ESPACIO.md,
  },
  contenidoBoton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: ESPACIO.sm },
  textoBoton: { textAlign: 'center', flexShrink: 1 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ESPACIO.xs,
    borderRadius: RADIO.pildora,
    paddingVertical: ESPACIO.sm,
    paddingHorizontal: ESPACIO.lg,
    minHeight: MEDIDAS.toque,
    maxWidth: '100%',
  },
  textoChip: { textAlign: 'center', flexShrink: 1 },
  volver: { alignSelf: 'flex-start', justifyContent: 'center', borderRadius: RADIO.pildora, paddingHorizontal: ESPACIO.lg, minHeight: MEDIDAS.toque },
  rapido: {
    flexGrow: 1,
    flexBasis: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ESPACIO.sm,
    borderRadius: RADIO.control,
    paddingVertical: ESPACIO.md,
    paddingHorizontal: ESPACIO.md,
    minHeight: MEDIDAS.toque,
  },
  rapidoEnFila: { flexGrow: 0, flexBasis: 'auto' },
  rapidoApilado: { flexDirection: 'column', gap: ESPACIO.xs, minWidth: MEDIDAS.botonApilado, paddingHorizontal: ESPACIO.sm },
  deslizable: { flexGrow: 0, marginHorizontal: -MEDIDAS.margen, marginTop: ESPACIO.xs, marginBottom: MEDIDAS.separacion },
  deslizableContenido: { flexDirection: 'row', gap: ESPACIO.sm, paddingHorizontal: MEDIDAS.margen },
  segmentado: {
    flexDirection: 'row',
    gap: ESPACIO.xs,
    padding: ESPACIO.xs,
    borderWidth: TRAZO.fino,
    borderRadius: RADIO.pildora,
    marginTop: ESPACIO.xs,
    marginBottom: MEDIDAS.separacion,
  },
  opcionSegmentada: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ESPACIO.xs,
    borderRadius: RADIO.pildora,
    paddingVertical: ESPACIO.xs,
    paddingHorizontal: ESPACIO.md,
    minHeight: MEDIDAS.toque,
  },
  desplegable: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.md, minHeight: MEDIDAS.toque },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACIO.md,
    borderWidth: TRAZO.anillo,
    borderRadius: RADIO.control,
    paddingVertical: ESPACIO.md,
    paddingHorizontal: ESPACIO.lg,
    marginBottom: ESPACIO.md,
    minHeight: MEDIDAS.botonPrincipal,
  },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.sm, marginTop: ESPACIO.xs, marginBottom: MEDIDAS.separacion },
  campoCaja: { marginBottom: MEDIDAS.separacion, gap: ESPACIO.xs },
  etiquetaCampo: { fontFamily: FUENTES.textoSemi },
  campo: {
    borderRadius: RADIO.control,
    paddingVertical: ESPACIO.md,
    fontFamily: FUENTES.texto,
  },
  medalla: { alignItems: 'center', justifyContent: 'center', borderRadius: RADIO.interno },
  itemIcono: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.md, paddingVertical: ESPACIO.sm },
  itemTextos: { gap: ESPACIO.xxs },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.md, marginVertical: MEDIDAS.separacion },
  stat: { flexGrow: 1, flexBasis: '28%', borderRadius: RADIO.tarjeta, padding: ESPACIO.md, gap: ESPACIO.xs },
  statCompacta: { paddingVertical: ESPACIO.sm, gap: 0, alignItems: 'center', justifyContent: 'center' },
  valor: { marginTop: ESPACIO.xs },
  h3: { marginTop: ESPACIO.xxl, marginBottom: ESPACIO.md, gap: ESPACIO.xxs },
  mensaje: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACIO.sm,
    borderRadius: RADIO.control,
    paddingVertical: ESPACIO.sm,
    paddingHorizontal: ESPACIO.md,
    marginVertical: ESPACIO.xs,
  },
  expl: {
    flexDirection: 'row',
    gap: ESPACIO.md,
    borderRadius: RADIO.control,
    paddingVertical: ESPACIO.md,
    paddingHorizontal: ESPACIO.lg,
    marginTop: ESPACIO.sm,
    marginBottom: MEDIDAS.separacion,
  },
});
