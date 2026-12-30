# Jardín interactivo (D-67 a D-70)

Un jardín de juego que crece solo y con lo que la persona anota en la bitácora. Se abre desde Hoy.

## Arquitectura

| Archivo | Qué hace |
|---|---|
| `src/game/crops.ts` | Catálogo: familia, compañeras, estaciones, tiempos y Brotes |
| `src/game/brotivoSimulation.ts` | Fórmulas puras: crecimiento, cosecha, combo, parcelas |
| `src/game/levelProblems.ts` | Niveles y problemas: qué, por qué, acciones, freno y premio |
| `src/game/gardenTelemetry.ts` | Métricas, detrás de un adaptador |
| `src/game/gardenReducer.ts` | Estado, acciones y migración del guardado. Puro: `now` y el azar llegan en la acción |
| `src/game/gardenStore.ts` | Carga, guardado con espera y avisos. Vive fuera de React: la bitácora registra con el jardín cerrado |
| `src/game/garden.ts` | El almacén de la app, y los puentes con la bitácora y el guía |
| `src/game/useBrotivoGarden.ts` | Hook: reloj de 30 s solo en primer plano y guardado al salir |
| `src/app/jardin.tsx` | Pantalla: resumen, escena y un solo panel que sube desde abajo |
| `src/componentes/escenaJardin.tsx` | La huerta en perspectiva: parcelas en zigzag, carteles, lazos y parcela cercada |
| `src/componentes/fichaJardin.tsx` | Panel, diagnóstico (síntoma, por qué, cómo resolver) y vínculo de una foto |
| `src/componentes/jardin.tsx` | Resumen, cuidados, próxima parcela y tarjeta de Hoy |
| `src/componentes/arteJardin.ts` | Qué imagen va con cada nivel, tierra, cultivo y problema, y a qué tamaño |
| `src/componentes/dibujosJardin.tsx` | Capas: foto del nivel, recipiente, planta y, encima, marcas y lazos vectoriales |
| `tools/jardin/preparar-arte.py` | Prepara las imágenes de `assets/jardin/` a partir de los originales |

Puntos de contacto con lo que ya existía: una línea en `registrar` y otra en `borrarTodo` (`src/store/datos.ts`), una después de una foto ya analizada (`agente.tsx`) y una tarjeta en Hoy. No se tocaron la cámara, la IA ni las cuentas.

## Imágenes (D-70)
Imágenes realistas **generadas con IA**: no son fotos de cultivos reales ni sirven para diagnosticar. Los síntomas de hongo, sol, plaga, hoja amarilla y planta pasada se pintan sobre la misma planta con el script; la pudrición apical y las tierras seca y empapada son ediciones hechas también con IA.

| Carpeta | Contenido | Archivos | Peso |
|---|---|---|---|
| `assets/jardin/niveles/` | Un fondo por nivel (828 × 2484) | 5 | 1,36 MB |
| `assets/jardin/recipientes/` | Maceta y cajón con tierra normal, seca y empapada; cercado y parcela futura | 8 | 0,19 MB |
| `assets/jardin/cultivos/` | 9 cultivos en 7 estados, brote y pudrición apical (372 × 372) | 66 | 2,15 MB |

- **Descarga**: 3,7 MB más en la app. El código JS crece 14 KB (medido con `expo export` para Android, antes y después).
- **Memoria**: solo se decodifica lo que se dibuja. Por cálculo (ancho × alto × 4), un fondo ocupa 7,9 MB, cada recipiente 0,7 y cada planta 0,5: unos 18 MB con 12 parcelas distintas. En un emulador (Android 11, 720 × 1520, versión release) la app entera usó 198 MB con el jardín en nivel 1 y 245 MB en nivel 5 con 12 parcelas. A los 8 segundos de salir seguía en 245: las imágenes quedan en la memoria intermedia de `expo-image`. Falta medirlo en un teléfono.
- **Arranque**: solo se lee lo que se dibuja: el fondo del nivel activo y las plantas de la tarjeta de Hoy o del jardín. Los otros cuatro fondos no se cargan.
- **Paso del tiempo**: un `TICK` vuelve a dibujar solo las parcelas que cambiaron, no el fondo (hay una prueba).
- **Contraste**: cada texto va sobre un cartel casi opaco o un velo; las pruebas exigen 4,5:1 con blanco o negro puros detrás.
- **Movimiento**: las imágenes aparecen sin transición.
- **Para cambiarlas**: `python3 tools/jardin/preparar-arte.py <carpeta de originales>` (pide Pillow y numpy). Los originales no están en el repo.

## Niveles y problemas

| Nivel | XP | Problema que suma | Lo resuelve | Alivia a medias | Freno máx. | Premio |
|---|---|---|---|---|---|---|
| 1 Balcón inicial | 0 | Falta de agua | Regar | Media sombra | 4 h | 6 |
| 2 Macetas de patio (compostera: el compost baja de 10 a 5 Brotes) | 200 | Exceso de agua | Drenaje | — | 6 h | 8 |
| 3 Cantero elevado | 600 | Tierra cansada | Compost | Rotación | 8 h | 10 |
| 3 | | Pudrición apical (tomate y morrón) | Regar | Compost | 12 h | 12 |
| 4 Media sombra y túnel | 1200 | Exceso de sol (primavera y verano) | Media sombra | Regar | 8 h | 10 |
| 5 Invernadero | 2200 | Oídio | Podar | Drenaje | 10 h | 12 |
| 6 y más | cada 1500 | Los mismos | | | | |

La **plaga** (podar; a medias, rotación; 12 h; 12) no se sortea: llega de la bitácora o de una foto. «Podar y abonar» aplica los dos cuidados juntos y vale lo que el mejor de los dos.

- **Aparición**: uno por siembra como mucho. La falta de agua sale sola cuando la tierra se seca (regar a tiempo la evita); la tierra cansada, siempre que se repite la familia; el resto, con 50 % de probabilidad, al 35 % del crecimiento (la pudrición apical, al 60 %, porque es del fruto).
- **Acción correcta**: saca el problema, devuelve por lo menos el crecimiento perdido, da impulso y experiencia. **A medias**: el freno que queda dura la mitad. **Equivocada**: solo deja una pista. Nada mata ni achica la planta.
- **Bitácora**: anotar el riego, la poda o el fertilizante real también resuelve el problema de la parcela vinculada.
- **Foto del guía**: debajo de la respuesta hay un botón para practicarlo en el jardín. La persona elige un problema para practicar, o solo un impulso de 12 horas, y la parcela; el jardín no interpreta la respuesta de la IA.
- **Contenido**: sale de `content/modulos.json` (drenaje, acolchado, rotación, podredumbre apical, luz, oídio y plagas).

## Hitos y combo
Las parcelas 4, 7 y 10 piden **una** de tres cosas, contada desde la última parcela abierta:

| Parcela | Rotaciones | Registros reales o fotos | Familias distintas cosechadas |
|---|---|---|---|
| 4 | 2 | 1 | 3 |
| 7 | 4 | 2 | 5, y 1 problema resuelto |
| 10 | 6 | 3 | 7, y 2 problemas resueltos |

El estado guarda la marca de cada contador: `rotationsAtLastUnlock`, `realLogsAtLastUnlock`, `resolutionsAtLastUnlock` y `distinctFamiliesAtLastUnlock` (cosechas por familia).

**Combo**: familias distintas dentro de 12 horas, `1 + min(0,24, 0,08 × (k − 1))`. No llevan premio la primera cosecha del día, las familias repetidas ni lo que se cosecha con el combo ya completo (4 familias).

## Guardado
`schemaVersion: 2`, en la misma clave de siempre. Antes de migrar se copia el original a `…:before_migration`; si no se puede copiar, no se escribe encima. De la versión 1: con 3 parcelas o menos se conserva lo hecho para el hito; con más, se empieza a contar.

## Fases
1. Motor, reducer y pruebas. **Hecha.**
2. Almacén, hook y puentes. **Hecha.**
3. Pantalla en los cinco idiomas. **Hecha.**
4. Niveles, problemas, ficha y balance (D-68). **Hecha.**
5. Escena en perspectiva, cultivos nuevos e hitos por parcela (D-69). **Hecha.**
6. Escena realista por nivel y por estado (D-70). **Hecha.**
7. Prueba en teléfonos con la lista de abajo, y ajuste de números con métricas reales. **Pendiente.**

## Lista de comprobación en el teléfono
- [ ] **Arranque sin red**: modo avión, cerrar la app del todo y abrir: el jardín carga y se puede jugar.
- [ ] **Cierre forzado**: plantar, salir con el botón de inicio, cerrar desde recientes y abrir: la planta sigue.
- [ ] **48 horas**: plantar, volver a los dos días: lista o creciendo, nunca muerta ni «Pasada».
- [ ] **Reloj hacia atrás** una hora: no cambia nada y los botones andan. Con un año adelantado y corregido: vuelve a crecer.
- [ ] **Huso horario**: anotar, pasar a un huso con la fecha de ayer y anotar otra vez: no hay un segundo Sello.
- [ ] **Bitácora**: regar un tomate propio humedece la parcela de tomate. En un cultivo de ejemplo no pasa nada.
- [ ] **Foto con el guía**: después de la respuesta aparece el Sello. Si la foto falla, no.
- [ ] **Guardado dañado** (build de desarrollo, escribir `{` en `@brotivo:garden_save_v1`): avisa, empieza de nuevo y queda la copia en `…:backup`.
- [ ] **Borrar cuenta y datos**: el jardín vuelve a cero.
- [ ] **Escena**: tocar una parcela lista la cosecha; vacía, creciendo o cercada abre el panel. Ningún cartel tapa a otro, tampoco con letra grande.
- [ ] **Tarjeta de Hoy**: muestra las plantas y avisa si hay algo para cosechar o un problema.
- [ ] **«¿Te pasa en casa?»**: cierra el panel y lleva a Cultivos.
- [ ] **Diagnóstico**: se abre al tocar la parcela, «atrás» la cierra sin salir del jardín, y con muesca y barra de gestos los botones quedan a la vista.
- [ ] **Después de una foto**: el botón debajo de la respuesta lleva al jardín, y la misma foto no se puede llevar dos veces.
- [ ] **Actualización desde la versión anterior** del jardín: conserva plantas, Brotes y parcelas.
- [ ] **Batería**: 15 minutos con el jardín abierto y 15 en segundo plano; en segundo plano no debe haber actividad de la app por el jardín.
- [ ] **Accesibilidad**: TalkBack lee parcela, cultivo, estado y avance; con letra muy grande no se corta nada; con «reducir movimiento» nada se achica.
- [ ] **Zonas seguras**: con muesca y con gestos, ni «Volver» ni «Cómo funciona» quedan tapados.
- [ ] Android gama baja: 12 parcelas y desplazamiento fluido.
- [ ] **Imágenes, Android**: en los 5 niveles el fondo llega a los bordes, sin franjas ni parpadeo al entrar. Con 12 parcelas, anotar cuánto sube la memoria (Android Studio, Profiler) y si entrar y salir varias veces la hace crecer sin parar.
- [ ] **Imágenes, iOS**: lo mismo en un iPhone con muesca y en uno chico (Instruments, Allocations). Los bordes de las plantas no muestran halo claro.
- [ ] **Estados**: tierra seca, empapada, hongo, sol, plaga, pudrición apical y «Pasada» se distinguen a brillo bajo y al sol.
- [ ] **Subir de nivel** con el jardín abierto: cambian el fondo y los recipientes sin cerrar la pantalla.
- [ ] **Tiempo de arranque** en frío, antes y después: sin diferencia que se note.

## Métricas
Salen de `gardenTelemetry.ts`, solo de acciones que cambiaron el estado (AppState no manda eventos). **Todavía no llegan a ningún lado**: PostHog no está conectado. Cuando esté, alcanza con escuchar el registro común de la app (`escucharEventos`) o con pasar `postHogTelemetry(cliente)`; uno de los dos, no ambos.

| Métrica | De dónde sale |
|---|---|
| Tiempo hasta la próxima parcela | Tiempo entre eventos `jardin_parcela` (`parcela`) |
| Cosechas con combo de 2 o más | `jardin_cosecha` con `combo` ≥ 2 sobre el total |
| Retorno a las 48 h | `jardin_regreso` con `horas` hasta 48. Cuenta también volver a la app por la bitácora |
| Problemas entendidos | `jardin_resolucion` por `resultado` (`solved`, `partial`, `wrong`) y `problema` |
| Avance de nivel | `jardin_nivel` |

Referencia de una simulación (`__tests__/ayudas/simular-jardin.ts`: 60 días, 40 partidas por fila, cultivos al azar, siempre regando y podando). No son datos de personas:

| Visitas | Parcela 4 | Parcela 7 | Parcela 10 | Nivel 3 | Nivel 5 | Con combo | D-68 | D-67 |
|---|---|---|---|---|---|---|---|---|
| 2 por día | día 3,5 | día 9 | día 19 | día 6,5 | día 14 | 45,1 % | 44 % | 99 % |
| 1 por día | día 4 | día 12 | día 26 | día 9 | día 20 | 39,5 % | 41 % | 79 % |
| 1 por día, sin bitácora | día 5 | día 12 | día 26 | día 10 | día 22 | 39,3 % | 41 % | 79 % |
| 1 por día, sin bitácora ni resolver problemas | día 5 | día 13 | día 27 | día 11 | día 25 | 41,2 % | 43 % | — |
| Cada 48 h | día 10 | día 24 | día 52 | día 18 | día 40 | 44,7 % | 42 % | 73 % |

La ventana de 12 horas y la primera cosecha sin premio no alcanzan para bajar el combo. Con siete familias, además, daba 47 a 50 %; vuelve a la banda buscada (35 a 45 %) porque con el combo completo tampoco hay premio.

## Deudas
- **Las imágenes no las revisó un agrónomo**: los síntomas son una representación de juego.
- **La planta no cambia de forma de a poco**: pasa de brote a joven, se agranda y al final muestra el fruto.
- **El hito casi no frena a quien rota**: en la simulación solo la parcela 4 hizo esperar alguna vez (unas 15 de cada 100 partidas sin bitácora). Ordena el juego, pero no obliga a usar la bitácora.
- **La ficha muestra la respuesta**: se aprende leyendo, no adivinando. Las pistas aparecen solo al usar «Probar otra cosa».
- **Desde el nivel 6 no hay contenido nuevo**, solo números.
- **Repetir familia trae siempre «Tierra cansada»** desde el nivel 3, aunque en una huerta real no pase en todas las siembras.
- **La foto se vincula a mano**: el jardín no usa la respuesta del guía para elegir el problema ni la parcela.
- **Vínculo por nombre**: un cultivo real se reconoce por las palabras de su nombre o tipo («tomate», «albahaca»). Si hay dos parcelas iguales, se ayuda a la primera que está creciendo.
- **Nada evita adelantar el reloj del teléfono** para crecer más rápido. No hay ranking ni compras del jardín, así que solo afecta a quien lo hace.
- **Sin sincronización**: el jardín está solo en el teléfono; cambiar de equipo lo pierde.
- **Hemisferio sur fijo**, como dice «Cómo funciona».
- **Formato v0**: ninguna versión publicada lo usó; la migración cubre el formato supuesto de un prototipo.
- **Las pestañas no se ven dentro del jardín**: es una pantalla aparte, como Configuración. Mostrarlas pide mover Hoy a un grupo de rutas propio.
- **Agronomía por confirmar con un profesional**: las compañeras, y las estaciones de la caléndula, el limonero, el rabanito y el morrón. Una búsqueda atribuye parte al INTA (argentina.gob.ar, «02inta_planifica_tu_huerta.pdf» y «monte_frutal_familiar._cuidados_y_manejo.pdf»), pero esos documentos no se pudieron abrir para comprobarlo.
