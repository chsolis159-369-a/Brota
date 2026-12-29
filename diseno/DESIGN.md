# Brotivo · Sistema de diseño

Fuente de verdad: el código de `src/tema` y `src/componentes`. Este documento los describe y se actualiza junto con ellos; `__tests__/disenoDoc.test.ts` falla si los colores y las sombras de acá no coinciden con `src/tema/colores.ts`. Decisiones de origen: D-28 (logo), D-29 (rediseño), D-32 (confianza y confort), D-33 (íconos), D-41 (rediseño a partir de la referencia gráfica) y D-42 (Stitch como referencia), en `DECISIONS.md`.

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
| `surfaceAlt` | #F2EFE7 | #16201B | Tarjeta base (también la de lo bloqueado) y zonas internas de una tarjeta |
| `fg` | #1C2620 | #E7EDE9 | Texto principal |
| `muted` | #56615A | #A6B2AA | Texto secundario |
| `accent` | #2D6A4C | #8CCBA6 | Primario: botón principal, estado activo, antetítulos, íconos de marca |
| `accentSoft` | #E5EFE8 | #1F3329 | Chip suave y tarjeta alta: píldora para volver, cuadros de ícono, botón secundario, consejos, mensajes "ok" |
| `accentVelo` | #2D6A4C1A | #8CCBA61A | Primario al 10 %: fondo de la opción elegida |
| `border` | #E3DED3 | #2C3B33 | Borde sutil: separadores y borde de la cabecera y la barra inferior; fondo del cuadro de ícono neutro |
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
| `cabecera` | #FFFFFF | #10201A | Cabecera y barra inferior fijas (opacas: no queda contenido debajo) |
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
| `marca` | Literata SemiBold | 21/28, espaciado 1,2 | "BROTIVO" en la cabecera |
| `marcaGrande` | Literata SemiBold | 26/32, espaciado 3 | "BROTIVO" debajo del logo del onboarding |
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
| `antetitulo` | Nunito Sans Bold | 11/16, mayúsculas, espaciado 0,08 em | Antetítulos (color `accent`; sobre el bloque destacado, `sobreHero`) |
| `pestana` | Nunito Sans Regular | 13/18 | Pestañas |
| `codigo` | Monoespaciada del sistema (Menlo en iOS) | 13/18 | Textos para copiar (opinión de la prueba) |

El texto crece con la letra del sistema y con el tamaño elegido en Configuración: Normal ×1, Grande ×1,15, Muy grande ×1,3 (D-35). Con la letra grande (×1,5 o más entre el sistema y Configuración), las filas que no entran se apilan: la píldora de puntos de una tarea baja debajo del texto y los botones de foto del Agente van uno debajo del otro (D-44).

## Medidas

De `src/tema/medidas.ts` (D-41):

- **Espaciado** (`ESPACIO`): 2, 4, 8, 14, 16, 20 y 32 px. Margen de pantalla 20; separación entre columnas y tarjetas 16.
- **Radios** (`RADIO`): píldora (999) para chips y etiquetas; 12 para botones, campos y tarjetas; 16 para el bloque destacado, las tarjetas grandes y las burbujas del chat; 8 para lo interno; 4 para la punta de una burbuja.
- **Trazos** (`TRAZO`): 1 (separadores), 1,5 (campos) y 2 (anillo de la opción elegida y foco).
- **Alturas** (`MEDIDAS`): objetivo táctil 48; botón principal 52; cabecera fija 64; cuadro de ícono 40; barras de progreso 8; emblema del resultado 128 (112 en el test de módulo); sello de la constancia 56; anillo de tareas 84; casilla de una tarea 28; logo 36 en la cabecera, 28 en el chat y 104 en el onboarding; foto de un módulo de 190 de alto en la lección y de 72 × 72 en la lista (D-44); ancho mínimo de una etapa del cultivo 80 y de un botón rápido apilado 88; imagen o video de una tarjeta de anuncio 160 de alto (D-50).
- Columna centrada de hasta 640 px de ancho. Relleno de tarjeta 16. Aire al final de cada pantalla: 40.

## Referencia de Stitch

El canon visual es el sistema "Verde Noche" del proyecto "BROTA" de Stitch y su pantalla de resultado de examen (D-42). Las demás pantallas de Stitch están en el estilo claro anterior y sirven solo como guía de estructura. Copias e índice en [`docs/diseno/stitch/`](../docs/diseno/stitch/LEEME.md). De "Verde Noche" se toman los colores, la tipografía, los radios y el borde sutil de las superficies; no se toman el borde de los campos (no llega a 3:1), el espaciado de 24, el desenfoque ni el hover.

## Componentes

De `src/componentes`:

- **Pantalla**: cabecera fija de 64 px arriba (`cabecera`, con un borde sutil abajo) con el logo, "BROTIVO" y la píldora del plan sobre `accentSoft` con la etiqueta "Prueba"; debajo, la columna de hasta 640 px que se desplaza, con el título grande y, a su derecha, el botón redondo de Configuración (48 px, sobre `accentSoft`, ícono de engranaje). En las pantallas internas, la cabecera lleva la píldora para volver.
- **Presionable**: base de todo lo que se toca. Al presionar se achica (0,97 los botones y chips, 0,99 las tarjetas) en 150 ms, sin rebote; con "reducir movimiento" no se mueve y se aclara (opacidad 0,82). Deshabilitado, a media opacidad (salvo las opciones de una pregunta, que tienen sus propios estados).
- **Tarjeta**: `surface` (elevada), radio 12, relleno 16, `sombra` suave en los dos modos y borde sutil de 1 px en `border` (D-42, sistema "Verde Noche" de Stitch). Toda superficie (`superficie()`) lleva ese borde. Tonos: `base` (`surfaceAlt`) y `alta` (`accentSoft`); la grande lleva radio 16. **TarjetaToque**: la misma tarjeta, presionable (módulos, exámenes, cultivos).
- **Hero (bloque destacado)**: uno por pantalla como máximo; degradé diagonal (135°) de `heroDesde` a `heroMedio` y `heroHasta`, radio 16, `sombraHero`; texto `sobreHero`, píldoras y avisos sobre `heroVelo`. Hoy (tareas del día), Aprender (nivel), la lección (módulo y avance) y la ficha de un examen.
  - **Píldora de estado**: píldora sobre `heroVelo` (o `accentSoft` fuera del bloque) con ícono relleno en `heroAcento` y texto `etiqueta`.
  - **Métricas**: fila de ícono + texto (`secundario`) separados por puntitos; con letra grande se parten en líneas.
- **Botón**: radio 12, relleno 14 × 20, texto `boton`, ícono opcional a la izquierda y flecha opcional a la derecha (el que lleva al paso siguiente).
  - Principal: fondo `accent`, texto `sobreAccent`, 52 px de alto y `sombraBoton`. Dentro del bloque destacado, fondo `botonHero` con texto `heroHasta`.
  - Secundario: fondo `accentSoft`, texto `fg`, 48 px, sin borde. Dentro del bloque destacado, sobre `heroVelo`.
  - Peligro: tarjeta con texto `alert`. Peligro lleno: chip `alertSoft` con texto `sobreAlertSoft`. Nunca rojo lleno.
- **Chip**: píldora de 48 px, relleno 8 × 16; inactivo sobre `accentSoft` con texto `fg`; activo en `accent` con texto `sobreAccent` en negrita y un tilde.
- **Píldora para volver**: arriba de cada pantalla interna, píldora de 48 px sobre `accentSoft` con el texto del prototipo ("← Exámenes") en `accent`. Junto a ella, el **chip de nivel**: etiqueta dorada con el ícono de medalla relleno y el nombre del nivel.
- **Opción** (preguntas): tarjeta seleccionable de 52 px, radio 12, con anillo de 2 px (sin elegir, en `border`). Elegida: anillo `accent`, fondo `accentVelo`, texto en negrita y la etiqueta "Seleccionada" con tilde. Después de responder un test: la correcta con anillo `ok`, fondo `accentSoft` y tilde relleno; la incorrecta con anillo `alert`, fondo `alertSoft`, texto `sobreAlertSoft` y alerta rellena.
- **Botón rápido**: dos por fila, tarjeta `accentSoft` de radio 12 con ícono y texto en `accent`. En una fila deslizable (D-44) toma el ancho de su texto; apilado (tipos de registro del cultivo), el ícono de 22 va arriba del texto y mide al menos 88 de ancho.
- **Fila deslizable** (D-44): chips o botones rápidos en una sola línea que se desliza de costado y llega hasta el borde de la pantalla (temas de Aprender, preguntas rápidas del Agente, tipos de registro y filtros de la bitácora). Con letra grande no se apila.
- **Control segmentado** (D-44): opciones del mismo ancho dentro de una píldora `surfaceAlt` con borde sutil y 4 de relleno; la elegida en `accent` con texto `sobreAccent` en negrita y tilde. Módulos y Exámenes en Aprender.
- **Desplegable** (D-44): cabecera tocable de al menos 48 px con la flecha en `accent` (abajo cerrado, arriba abierto) y el contenido debajo; el lector de pantalla anuncia si está abierto. "Luz y ambiente" en el cultivo (plegado muestra el resultado de la última medición) y el "Por qué:" del consejo en el Agente.
- **Campo**: etiqueta siempre visible arriba (`secundario` en `fg`), radio 12, borde 1,5 en `bordeCampo`, texto de 17; con foco, borde 2 en `accent`; sin placeholder.
- **Medalla (cuadro de ícono)**: cuadrado de 40 px (36 en las estadísticas) con esquinas de 8, sobre el fondo suave de su tono, con el ícono de 22 px en el color fuerte (relleno en los logros). Por defecto en `accent` sobre `accentSoft`; el neutro (bloqueado, vacío) en `muted` sobre `border`, para que se vea también sobre la tarjeta base; con color propio solo el clima (`infoSoft` con `sobreInfoSoft`) y la salud del cultivo (bien, atención o problema).
- **Ítem con ícono**: fila con el cuadro de ícono de 40 px, un título opcional (`cuerpoFuerte`) y su texto; para listas de reglas, beneficios u opciones.
- **Estadísticas**: recuadros en fila (tarjeta de radio 12, relleno 14) con cuadro de ícono de 36, número y etiqueta; con letra grande bajan de línea. La compacta (detalle del cultivo, D-44) va sin cuadro de ícono y centrada.
- **Etiqueta**: píldora chica sin borde (relleno 2 × 8, texto `etiqueta`) sobre `accentSoft` (tonos `muted` y `ok`) o `goldSoft` (tono `gold`, con ícono relleno), con ícono opcional. En los resultados, como pastillas centradas con el conteo y los puntos (D-40).
- **Enlace**: texto `secundario` en `accent`, subrayado, con al menos 48 px de alto y rol de enlace. Términos y privacidad en Plan y, debajo del pronóstico (en Hoy y en el clima en corto del Agente), el crédito «Datos del clima: Open-Meteo.com», que pide la licencia de esos datos (D-51).
- **Mensaje**: chip suave (`accentSoft` con texto `ok`, o `alertSoft` con texto `sobreAlertSoft`), radio 12, con ícono relleno.
- **Explicación / consejo**: fondo `accentSoft`, radio 12, ícono de lamparita.
- **Subtítulo de sección**: `seccion` en Literata, con un antetítulo opcional arriba.
- **Estados**: cargando = bloques grises suaves en `border`; vacío = medalla neutra y el texto existente; error = recuadro suave con ícono.
- **Gráficos**: anillo de progreso y barras con `lima` sobre `heroRiel` en el bloque destacado; barras de progreso de 8 px en píldora.
- **Barra segmentada** (tests, exámenes y lecciones): un segmento de 8 px por pregunta o lección, los resueltos en `accent` (`lima` sobre `heroRiel` en el bloque destacado) con un tilde debajo (hasta 12 segmentos). Para los lectores de pantalla es una barra de progreso con su valor.
- **Emblema (resultado)**: círculo de 128 px (112 en el test de módulo) con anillo punteado de 2,5 en `gold` y destellos `gold` y `accent` si se aprobó, interior `goldSoft` y centro `heroDesde` con el ícono de logro relleno de 36 px en `sobreHero`; sin aprobar, anillo `bordeCampo`, interior `surfaceAlt` y el ícono de examen en `muted`. Entra con una escala de 0,85 a 1 en 400 ms (D-40).
- **Resumen de nivel**: nivel en Literata, puntos, barra con el nivel actual y el siguiente debajo ("Inexperto · 0" y "Aprendiz · 60", D-44), una línea sutil y lo que falta; en el bloque destacado de Aprender y en una tarjeta debajo del resultado de un examen.
- **Foto del módulo** (D-44): en la lección, a todo el ancho entre el bloque destacado y el título, 190 de alto, radio 16 y borde sutil; en la lista de Aprender, miniatura de 72 × 72 con radio 12 en lugar del cuadro de ícono (bloqueado: atenuada a 0,5 con un candado en un círculo `surface`). Son decorativas: los lectores de pantalla las saltean.
- **Repaso de preguntas**: tarjeta con un cuadro de ícono de 36 px a la izquierda: `accentSoft` con tilde `accent` si estuvo bien, `alertSoft` con alerta `sobreAlertSoft` si no.
- **Recompensa**: tarjeta `goldSoft` de radio 12 con el cuadro de ícono dorado (estrella rellena) y los puntos en `gold` negrita (resultado del test).
- **Reloj del examen**: píldora de 48 px sobre `accentSoft` con el ícono de reloj; en el último minuto pasa a `alertSoft` con texto `sobreAlertSoft` y el ícono relleno.
- **Certificado** (constancia): tarjeta de radio 16 con degradé de `certificadoDesde` a `certificadoHasta`, `sombraHero`, sello redondo de 56 px (borde 2 en `gold`, fondo `goldSoft`, ícono relleno) y el texto en `sobreHero`.
- **Píldora de salud** (cultivos): chip suave del tono de la salud (`accentSoft` con `ok`, `goldSoft` con `gold`, `alertSoft` con `sobreAlertSoft`), ícono relleno y el texto del estado.
- **Burbujas del chat**: radio 16 con la punta en 4; las tuyas en `accent` con `sobreAccent`, las del guía en tarjeta con el logo de 28 px al lado.
- **Tareas del día** (D-44): todas en una tarjeta, una por fila de al menos 52 px separadas por una línea sutil, con una casilla redonda de 28 (borde 2 en `accent`; hecha, llena con tilde), el texto (tachado y en `muted` si está hecha) y una píldora con los puntos y la dificultad en `etiqueta` `accent`.
- **Logros**: dos por fila; los obtenidos sobre `goldSoft` con el trofeo relleno en `gold`, los que faltan en el tono base con candado.
- **Recomendación** (Hoy): una sola tarjeta con la etiqueta en `accent`, el módulo en `subtitulo`, su descripción y el botón con flecha. Si el recomendado para tu forma de cultivar está bloqueado y hay otro módulo libre, el libre va arriba y el recomendado en una línea con candado debajo, separada por una línea sutil (D-44); si no hay otro, un panel interno `surfaceAlt` con candado y el motivo.
- **Tarjeta de anuncio** (D-50, solo en Gratis): se distingue del contenido de Brotivo. Fondo `surfaceAlt`, borde punteado de 1,5 en `bordeCampo`, radio 12, relleno 16 y 20 de aire arriba y abajo para no tocarla sin querer junto a un botón. Arriba, la **Etiqueta** «Anuncio» (la lee el lector de pantalla); después el ícono del anunciante (40 px, radio 8), el título (`cuerpoFuerte`), el anunciante y el texto (`secundario`), la imagen o video (160 de alto, radio 8) y el botón del anuncio (texto `boton` en `accent` sobre `accentSoft`, al menos 48 de alto). Los textos crecen con el tamaño de letra elegido. Si no hay anuncio, no ocupa lugar. Una por pantalla: al final de Hoy, después del tercer módulo de la lista, al final de cada lección y después del décimo término del glosario.
- **Plan**: tarjeta de radio 16 por plan; Pro con su cuadro de ícono y "Recomendado" a la derecha; precio en `titulo`; beneficios con tilde de círculo; el plan actual con el anillo de 2 px en `accent`. La opinión de la prueba va en un panel interno `surfaceAlt` con letra `codigo`.

## Íconos

De `src/tema/iconos.ts` (D-33):

- Un solo estilo: de línea, con el mismo grosor en toda la app. Material Symbols (grosor normal) en Android y SF Symbols (solo hasta la versión 4.2, iOS 16.4) en iOS, con la misma idea en las dos plataformas.
- Versión rellena (D-41) solo para estados activos y logros: en Android, la fuente Material Symbols rellena; en iOS, el símbolo `.fill` cuando existe en SF Symbols 4.2 (si no, queda de línea).
- Dos tamaños fijos: 18 px (chico) y 22 px (normal), más uno de 36 px solo para el emblema de un resultado (D-40). Son decorativos: los lectores de pantalla los saltean.
- Flecha de un desplegable: `chevron.down` / `expand_more` cerrado y `chevron.up` / `expand_less` abierto (D-44).
- Pestañas: Hoy (calendario), Cultivos (plántula), Agente (globo de conversación), Aprender (birrete), Plan (insignia de Pro). Barra inferior en `cabecera`; la activa va en `accent`, con la etiqueta en negrita y, en iOS, el ícono relleno cuando existe. En Android la barra nativa dibuja los íconos de línea y marca la activa con su píldora (`accentSoft`).

## Movimiento

Transiciones de pantalla en fundido de 200 ms, sin rebotes. Al tocar, botones, chips y tarjetas se achican apenas (150 ms). El emblema de un resultado entra con una escala suave de 400 ms. Con "reducir movimiento" activado en el sistema, sin animaciones: lo que se toca se aclara en lugar de achicarse (`src/tema/movimiento.ts`).
