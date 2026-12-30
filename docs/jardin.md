# Jardín interactivo (D-67)

Un jardín de juego que crece solo y con lo que la persona anota en la bitácora. Se abre desde Hoy.

## Arquitectura

| Archivo | Qué hace |
|---|---|
| `src/game/crops.ts` | Catálogo: familia, compañeras, estaciones, tiempos y Brotes |
| `src/game/brotivoSimulation.ts` | Fórmulas puras: crecimiento, cosecha, combo, parcelas |
| `src/game/gardenReducer.ts` | Estado, acciones y migración del guardado. Puro: `now` y el azar llegan en la acción |
| `src/game/gardenStore.ts` | Carga, guardado con espera y avisos. Vive fuera de React: la bitácora registra con el jardín cerrado |
| `src/game/garden.ts` | El almacén de la app, los puentes con la bitácora y el guía, y las métricas |
| `src/game/useBrotivoGarden.ts` | Hook: reloj de 30 s solo en primer plano y guardado al salir |
| `src/app/jardin.tsx`, `src/componentes/jardin.tsx`, `dibujosJardin.tsx` | Pantalla y dibujos |

Puntos de contacto con lo que ya existía: una línea en `registrar` y otra en `borrarTodo` (`src/store/datos.ts`), una después de una foto ya analizada (`agente.tsx`) y una tarjeta en Hoy. No se tocaron la cámara, la IA ni las cuentas.

## Fases
1. Motor, reducer y pruebas. **Hecha.**
2. Almacén, hook y puentes. **Hecha.**
3. Pantalla en los cinco idiomas. **Hecha.**
4. Prueba en teléfonos con la lista de abajo, y ajuste de números con métricas reales. **Pendiente.**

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
- [ ] **Batería**: 15 minutos con el jardín abierto y 15 en segundo plano; en segundo plano no debe haber actividad de la app por el jardín.
- [ ] **Accesibilidad**: TalkBack lee parcela, cultivo, estado y avance; con letra muy grande no se corta nada; con «reducir movimiento» nada se achica.
- [ ] **Zonas seguras**: con muesca y con gestos, ni «Volver» ni «Cómo funciona» quedan tapados.
- [ ] Android gama baja: 12 parcelas y desplazamiento fluido.

## Métricas
Los eventos ya se emiten con `registrarEvento`, pero **todavía no llegan a ningún lado**: PostHog no está conectado.

| Métrica | De dónde sale |
|---|---|
| Tiempo hasta la próxima parcela | Tiempo entre eventos `jardin_parcela` (`parcela`) |
| Cosechas con combo de 2 o más | `jardin_cosecha` con `combo` ≥ 2 sobre el total |
| Retorno a las 48 h | `jardin_regreso` con `horas` hasta 48. Cuenta también volver a la app por la bitácora |

Referencia de una simulación (60 días, 40 partidas por fila, cultivos al azar, siempre regando y podando). No son datos de personas:

| Visitas | Parcela 3 | Parcela 4 | Parcela 7 | Parcela 10 | Combo ≥ 2 |
|---|---|---|---|---|---|
| 2 por día | día 1,5 | día 3,5 | día 8 | día 16 | 99 % |
| 1 por día | día 3 | día 5 | día 12 | día 25 | 79 % |
| Cada 48 h | día 6 | día 10 | día 24 | día 50 | 73 % |

El combo sale casi solo. Si las personas reales pasan del 80 %, conviene pedir 3 cultivos para el primer premio.

## Deudas
- **El hito se cumple una vez y vale para siempre**: «2 rotaciones o 1 registro real» es acumulado, así que las parcelas 7 y 10 en la práctica solo piden Brotes. Si se quiere que pidan algo nuevo, el hito tendría que contar desde la parcela anterior.
- **La experiencia no sirve todavía para nada**: el Sello la aumenta, pero no hay niveles del jardín.
- **La foto no se vincula con una parcela**: el guía no devuelve de qué cultivo es la foto.
- **Vínculo por nombre**: un cultivo real se reconoce por las palabras de su nombre o tipo («tomate», «albahaca»). Si hay dos parcelas iguales, se ayuda a la primera que está creciendo.
- **Nada evita adelantar el reloj del teléfono** para crecer más rápido. No hay ranking ni compras del jardín, así que solo afecta a quien lo hace.
- **Sin sincronización**: el jardín está solo en el teléfono; cambiar de equipo lo pierde.
- **Hemisferio sur fijo**, como dice «Cómo funciona».
- **Formato v0**: ninguna versión publicada lo usó; la migración cubre el formato supuesto de un prototipo.
- **Agronomía por confirmar con un profesional**: las compañeras, y las estaciones de la caléndula y del limonero. Una búsqueda atribuye parte al INTA (argentina.gob.ar, «02inta_planifica_tu_huerta.pdf» y «monte_frutal_familiar._cuidados_y_manejo.pdf»), pero esos documentos no se pudieron abrir para comprobarlo.
