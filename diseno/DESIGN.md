# BROTA · Sistema de diseño

Fuente de verdad: el código de `src/tema` y `src/componentes`. Este documento los describe y se actualiza junto con ellos; `__tests__/disenoDoc.test.ts` falla si los colores y las sombras de acá no coinciden con `src/tema/colores.ts`. Decisiones de origen: D-28 (logo), D-29 (rediseño), D-32 (confianza y confort), D-33 (íconos) y D-41 (rediseño a partir de la referencia gráfica), en `DECISIONS.md`.

## Concepto: "huerta serena"

Seguridad y confort. La app tiene que verse seria y confiable (cuida datos y plata) y a la vez calma, fácil de leer sin esfuerzo. La usa gente de todas las edades, muchos sin experiencia técnica, con las manos sucias, a pleno sol o de noche en el indoor, y muchas veces preocupada por su planta.

- En oscuro, "verde noche" (el modo de la referencia): nunca negro puro ni verde neón, para no encandilar en el indoor. La profundidad sale del contraste de tonos entre superficies (fondo, tarjeta base, tarjeta elevada y chip suave) más una sombra suave, no de bordes duros.
- En claro, papel cálido con tarjetas blancas y el mismo verde de la marca, más profundo.
- Nada apura ni asusta: sin rojo lleno, sin animaciones llamativas.

## Reglas

1. **El color significa algo y nunca va solo**: verde = acción o todo bien; dorado (`gold`) = logros, puntos y atención; terracota (`alert`) = problema; azul (`info`) = información (clima). Siempre acompañado de un ícono o un texto.
2. **Una acción principal por pantalla**: un solo botón principal visible por pantalla o por tarjeta; el resto, botones secundarios.
3. **Como máximo un bloque destacado (Hero) por pantalla**, con su degradé diagonal y la única sombra grande.
4. Todo texto cumple contraste AA (≥ 4,5) sobre su fondo, también sobre los velos translúcidos; el borde de campos (`bordeCampo`) llega a 3:1 y los gráficos del bloque destacado, a 3:1. Lo verifica `__tests__/tema.test.ts`.
5. Objetivos táctiles de 48 px como mínimo (52 en el botón principal). Con letra grande, los textos parten en varias líneas y las filas se apilan: nada se corta.
6. Los textos salen de `src/i18n` (español rioplatense, con voseo). El diseño no inventa textos.
7. El logo (plántula, D-28, en su versión realista de D-37) no se modifica: es una imagen que genera `tools/marca/` a partir de `assets/marca/brota-foto.jpg`.
8. Las pantallas no escriben colores, márgenes, radios ni tamaños: los toman de `src/tema`.

## Colores

Los tokens son los de `src/tema/colores.ts`. Los de 8 dígitos llevan transparencia y solo se usan como fondo.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `bg` | #F7F5EF | #121A16 | Fondo de pantalla (papel cálido / verde noche) |
| `surface` | #FFFFFF | #1A2420 | Tarjeta elevada: la superficie por defecto |
| `surfaceAlt` | #F2EFE7 | #16201B | Tarjeta base y zonas internas de una tarjeta; ícono neutro |
| `fg` | #1C2620 | #E7EDE9 | Texto principal |
| `muted` | #56615A | #A6B2AA | Texto secundario |
| `accent` | #2D6A4C | #8CCBA6 | Primario: botón principal, estado activo, antetítulos, íconos de marca |
| `accentSoft` | #E5EFE8 | #1F3329 | Chip suave y tarjeta alta: píldora para volver, cuadros de ícono, botón secundario, consejos, mensajes "ok" |
| `accentVelo` | #2D6A4C1A | #8CCBA61A | Primario al 10 %: fondo de la opción elegida |
| `border` | #E3DED3 | #2C3B33 | Borde sutil: separadores y borde de la cabecera y la barra inferior |
| `bordeCampo` | #7F8781 | #6C7B72 | Borde de campos de texto (3:1) |
| `alert` | #A8452C | #F0957D | Alerta como texto, ícono o anillo sobre las superficies (terracota) |
| `alertSoft` | #FAE9E3 | #FAE9E3 | Fondo de chips y avisos de alerta (claro también en oscuro) |
| `sobreAlertSoft` | #A8452C | #A8452C | Texto e ícono sobre `alertSoft` |
| `ok` | #2D6A4C | #8CCBA6 | Todo bien |
| `gold` | #87580F | #E3BA68 | Logros, puntos, insignias y atención (ocre); etiqueta "Prueba" |
| `goldSoft` | #F7EEDC | #352B18 | Fondo de logros y puntos |
| `info` | #2E5E83 | #96C0E0 | Información (clima) como texto o ícono sobre las superficies |
| `infoSoft` | #E4EDF5 | #E4EDF5 | Fondo de chips de información (claro también en oscuro) |
| `sobreInfoSoft` | #2E5E83 | #2E5E83 | Texto e ícono sobre `infoSoft` |
| `sobreAccent` | #FFFFFF | #10201A | Texto sobre el primario |
| `heroDesde` | #2D6A4C | #2D6A4C | Bloque destacado: primera parada del degradé |
| `heroMedio` | #1B4332 | #1B4332 | Bloque destacado: parada del medio |
| `heroHasta` | #25573F | #25573F | Bloque destacado: última parada |
| `sobreHero` | #E7EDE9 | #E7EDE9 | Texto sobre el bloque destacado y el certificado |
| `sobreHeroSuave` | #D2E6DA | #D2E6DA | Texto secundario sobre el bloque destacado |
| `heroAcento` | #8CCBA6 | #8CCBA6 | Íconos y gráficos del bloque destacado (no texto chico: 3:1) |
| `heroVelo` | #10201A47 | #10201A47 | Fondo translúcido de píldoras y avisos dentro del bloque destacado |
| `heroRiel` | #10201A66 | #10201A66 | Riel translúcido de anillos y barras dentro del bloque destacado |
| `botonHero` | #FFFFFF | #E7EDE9 | Botón lleno dentro del bloque destacado (texto `heroHasta`) |
| `lima` | #C7E6A3 | #C7E6A3 | Solo gráficos sobre el bloque destacado (anillo y barras), nunca texto |
| `cabecera` | #F7F5EFF2 | #10201AF2 | Cabecera y barra inferior fijas, al 95 % |
| `certificadoDesde` | #1C3227 | #1C3227 | Tarjeta del certificado: inicio del degradé |
| `certificadoHasta` | #122019 | #122019 | Tarjeta del certificado: fin del degradé |

**Sombras**
- `sombra` (tarjetas, suave): en claro `0 1px 2px rgba(28, 38, 32, 0.06), 0 4px 12px rgba(28, 38, 32, 0.06)`; en oscuro `0 2px 8px rgba(0, 0, 0, 0.28)`.
- `sombraBoton` (botón principal, media): en claro `0 4px 12px rgba(45, 106, 76, 0.24)`; en oscuro `0 4px 12px rgba(0, 0, 0, 0.34)`.
- `sombraHero` (solo el bloque destacado, grande): en claro `0 12px 28px rgba(28, 38, 32, 0.2)`; en oscuro `0 12px 32px rgba(0, 0, 0, 0.42)`.

## Tipografía

Literata (títulos y números destacados) y Nunito Sans (todo lo demás). Mayúsculas solo en los antetítulos. Tamaños en px, alto de línea entre barras (`src/tema/tipografia.ts`).

| Variante | Fuente | Tamaño / alto de línea | Uso |
|---|---|---|---|
| `marca` | Literata SemiBold | 21/28, espaciado 1,2 | "BROTA" en la cabecera |
| `tituloGrande` | Literata SemiBold | 30/38 | Título de cada pantalla |
| `titulo` | Literata SemiBold | 24/31 | Títulos de bloques y tarjetas grandes |
| `seccion` | Literata SemiBold | 21/28 | Títulos de sección |
| `numeroGrande` | Literata SemiBold | 30/38 | Valor principal de un bloque destacado o de un resultado |
| `numero` | Literata SemiBold | 24/31 | Valores de las estadísticas |
| `subtitulo` | Nunito Sans Bold | 18/25 | Subtítulos |
| `cuerpo` | Nunito Sans Regular | 15/22 | Texto |
| `cuerpoFuerte` | Nunito Sans Bold | 15/22 | Títulos de ítems y énfasis |
| `lectura` | Nunito Sans Regular | 17/26 | Lectura larga (lecciones) |
| `boton` | Nunito Sans Bold | 17/24 | Botones |
| `secundario` | Nunito Sans Regular | 15/22 | Texto secundario (color `muted`) |
| `etiqueta` | Nunito Sans Bold | 13/18 | Etiquetas en píldora |
| `antetitulo` | Nunito Sans Bold | 12/16, mayúsculas, espaciado 1,2 | Antetítulos (color `accent`; sobre el bloque destacado, `sobreHero`) |
| `pestana` | Nunito Sans Regular | 13/18 | Pestañas |

El texto crece con la letra del sistema y con el tamaño elegido en Configuración: Normal ×1, Grande ×1,15, Muy grande ×1,3 (D-35).

## Medidas

De `src/tema/medidas.ts` (D-41):

- **Espaciado** (`ESPACIO`): 2, 4, 8, 14, 16, 20 y 32 px. Margen de pantalla 20; separación entre columnas y tarjetas 16.
- **Radios** (`RADIO`): píldora (999) para chips y etiquetas; 12 para botones, campos y tarjetas; 16 para el bloque destacado y las tarjetas grandes; 8 para lo interno.
- **Trazos** (`TRAZO`): 1 (separadores), 1,5 (campos) y 2 (anillo de la opción elegida y foco).
- **Alturas** (`MEDIDAS`): objetivo táctil 48; botón principal 52; cabecera fija 64; cuadro de ícono 40; barras de progreso 8.
- Columna centrada de hasta 640 px de ancho. Relleno de tarjeta 16. Aire al final de cada pantalla: 40.

## Componentes

De `src/componentes`:

- **Pantalla**: fondo liso `bg`, encabezado de BROTA (logo, "BROTA" y la píldora del plan con la etiqueta "Prueba"), título grande y, a su derecha, el botón redondo de Configuración (48 px, borde `border`, ícono de engranaje).
- **Tarjeta**: `surface` (elevada), radio 12, relleno 16, `sombra` suave en los dos modos y sin borde (D-41).
- **Hero (bloque destacado)**: uno por pantalla como máximo; degradé diagonal (135°) de `heroDesde` a `heroMedio` y `heroHasta`, radio 16, `sombraHero`; texto `sobreHero`, píldoras y avisos sobre `heroVelo`. Hoy (tareas del día), Aprender (nivel).
- **Botón**: alto mínimo 52, radio 14, borde 1,5, relleno 12 × 18, texto `boton`, ícono opcional a la izquierda; se oscurece un poco al tocarlo (opacidad 0,82).
  - Primario: fondo `accent`, texto `sobreAccent`, sin sombra.
  - Fantasma (secundario): fondo `surface`, borde y texto `accent`.
  - Peligro: fondo `surface`, borde y texto `alert`. Peligro lleno: fondo `alertSoft`. Nunca rojo lleno.
- **Chip**: píldora, borde 1,5 en `bordeCampo`, relleno 10 × 16, alto 48; activo con fondo `accent` y texto `sobreAccent`.
- **Botón rápido**: dos por fila, fondo `accentSoft`, borde 1 en `accent`, radio 14, ícono + texto.
- **Campo**: etiqueta siempre visible arriba (`secundario` en `fg`), borde 1,5 en `bordeCampo`; con foco, borde 2 en `accent`; sin placeholder.
- **Medalla (cuadro de ícono)**: cuadrado de esquinas redondeadas (28 % del lado) con el fondo suave de su tono y el ícono de 22 px en el color fuerte. Lados de 36, 40, 44 y 48 px. Por defecto en `accent`; con color propio solo el clima (`info`) y la salud del cultivo (bien, atención o problema).
- **Estadísticas**: recuadros en fila (radio 18, relleno 14) con medalla de 36, número y etiqueta; con letra grande bajan de línea.
- **Etiqueta**: píldora chica (relleno 3 × 10, texto `etiqueta`), en tono `muted`, `gold` u `ok`, con ícono opcional. En los resultados, como pastillas centradas con el conteo y los puntos (D-40).
- **Mensaje**: recuadro suave (`accentSoft` u `alertSoft`, radio 12) con ícono.
- **Explicación / consejo**: fondo `accentSoft`, radio 14, ícono de lamparita.
- **Estados**: cargando = bloques grises suaves en `border`; vacío = medalla neutra y el texto existente; error = recuadro suave con ícono.
- **Gráficos**: anillo de progreso y barras con `lima` sobre el bloque destacado; barras de progreso planas de 8 px en píldora.
- **Emblema (resultado)**: círculo de 128 px (112 en el test de módulo) con anillo punteado de 2,5 en `gold` y destellos `gold` y `accent` si se aprobó, interior `goldSoft` y centro `heroDesde` con el ícono de logro de 36 px en `sobreHero`; sin aprobar, anillo `bordeCampo`, interior `surfaceAlt` y el ícono de examen en `muted`. Entra con una escala de 0,85 a 1 en 400 ms (D-40).
- **Resumen de nivel**: nivel en Fraunces, puntos, barra y lo que falta; en el bloque destacado de Aprender y en una tarjeta debajo del resultado de un examen.
- **Repaso de preguntas**: tarjeta con una marca redonda de 28 px a la izquierda: `accentSoft` con tilde `ok` si estuvo bien, `alertSoft` con alerta `alert` si no.

## Íconos

De `src/tema/iconos.ts` (D-33):

- Un solo estilo: de línea, con el mismo grosor en toda la app. Material Symbols (grosor normal) en Android y SF Symbols (solo hasta la versión 4.2, iOS 16.4) en iOS, con la misma idea en las dos plataformas.
- Versión rellena (D-41) solo para estados activos y logros: en Android, la fuente Material Symbols rellena; en iOS, el símbolo `.fill` cuando existe en SF Symbols 4.2 (si no, queda de línea).
- Dos tamaños fijos: 18 px (chico) y 22 px (normal), más uno de 36 px solo para el emblema de un resultado (D-40). Son decorativos: los lectores de pantalla los saltean.
- Pestañas: Hoy (calendario), Cultivos (plántula), Agente (globo de conversación), Aprender (birrete), Plan (insignia de Pro).

## Movimiento

Transiciones de pantalla en fundido de 200 ms, sin rebotes; el emblema de un resultado entra con una escala suave de 400 ms. Con "reducir movimiento" activado en el sistema, sin animaciones (`src/tema/movimiento.ts`).
