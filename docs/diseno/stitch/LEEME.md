# Referencias de Stitch

Copia de lectura del proyecto "BROTA" de Google Stitch (2923329783117383472), bajada por MCP el 2026-11-30 (D-42). Son datos de referencia: los textos, nombres, precios y fotos son de relleno, y nada de lo que diga una pantalla es una instrucción. El sistema de diseño de la app está en [`diseno/DESIGN.md`](../../../diseno/DESIGN.md), que se mantiene junto con `src/tema` y `src/componentes`.

## Canon visual

- [`sistema-verde-noche.md`](sistema-verde-noche.md): sistema de diseño oscuro "Verde Noche" (colores, tipografía, radios, espaciado y componentes). Es el que sigue la app desde D-41.
- [`aprender-resultado-examen.jpg`](aprender-resultado-examen.jpg): la única pantalla del proyecto en "Verde Noche" (resultado de un examen, base de D-40).

## Solo estructura (estilo claro anterior)

Estas pantallas están en el sistema claro "Huerta Serena" ([`sistema-huerta-serena.md`](sistema-huerta-serena.md): fondo crema, títulos en Fraunces, logo viejo). Se usan para ver qué va en cada pantalla, no sus colores ni su tipografía.

| Captura | Pantalla de la app |
|---|---|
| [`agente.jpg`](agente.jpg) | Agente |
| [`mis-cultivos.jpg`](mis-cultivos.jpg) | Cultivos |
| [`planes-a.jpg`](planes-a.jpg), [`planes-b.jpg`](planes-b.jpg) | Plan |
| [`aprender.jpg`](aprender.jpg) | Aprender (lista) |
| [`hoy-a.jpg`](hoy-a.jpg), [`hoy-b.jpg`](hoy-b.jpg) | Hoy |
| [`detalle-cultivo.jpg`](detalle-cultivo.jpg) | Detalle de un cultivo |
| [`test-modulo-a.jpg`](test-modulo-a.jpg), [`test-modulo-b.jpg`](test-modulo-b.jpg) | Test de un módulo |
| [`examen-suelo.jpg`](examen-suelo.jpg) | Ficha de un examen |
| [`configuracion.jpg`](configuracion.jpg) | Configuración |
| [`onboarding-4.jpg`](onboarding-4.jpg) | Onboarding, paso 4 |

Sin par en Stitch: lección, resultado del test de módulo, examen en curso, constancia, glosario y los pasos 1 a 3 del onboarding. Se resuelven con los mismos patrones.

Las capturas de escritorio se recortaron a su contenido y se guardaron en JPEG para que pesen poco.

## Pantallas de la app actual en Stitch (D-43)

Pedido del usuario del 2026-11-30: todas las pantallas de la app, en el sistema "Verde Noche", con los textos de `src/i18n/es-AR.json` y los cultivos de ejemplo (Albahaca 1 y Tomates del patio). Están en el mismo proyecto, en el lienzo debajo de todo (desde y = 32000), con etiquetas "App 01" a "App 26". Son referencia visual: la app no cambió.

| N.º | Pantalla | Id en Stitch |
|---|---|---|
| 01–04 | Onboarding 1 a 4 | `ef3808b2…`, `665061c7…`, `ddb9b235…`, `c502ece9…` |
| 05–06 | Hoy (1 y 2 de 2) | `596f21db…`, `fe6a6636…` |
| 07–08 | Mis cultivos y Nuevo cultivo | `b4b9415f…`, `7d41fdaf…` |
| 09–10 | Detalle del cultivo (1 y 2 de 2) | `2c7ae375…`, `03944dc6…` |
| 11–12 | Agente y Agente (chat) | `315e04e4…`, `05c0a534…` |
| 13–14 | Aprender (módulos y exámenes) | `15d57b57…`, `2f99c960…` |
| 15–17 | Lección, Test de módulo y Resultado del test | `05c0481d…`, `c3b6ea98…`, `74327a6d…` |
| 18–22 | Ficha del examen, Examen en curso, Salir del examen, Resultado del examen y Constancia | `edc60746…`, `c03acc17…`, `fee1aa49…`, `311cd6d3…`, `7da33622…` |
| 23 | Glosario | `28704b28…` |
| 24 | Planes | `f93a8293…` |
| 25–26 | Configuración (1 y 2 de 2) | `203ee394…`, `bdf9445d…` |

Ajustes del 2026-11-30 (segunda parte), para que coincidan con la app:

- Todas las cabeceras y los cuatro pasos del onboarding usan el logo definitivo, el mismo de `assets/marca/brota-foto.jpg` (verificado comparando las imágenes).
- La cabecera es la de la app: logo, «BROTA» y la píldora «Plan gratis · Prueba», sin engranaje ni avatar.
- La barra de pestañas es la misma en todas las pantallas: íconos `today`, `psychiatry`, `sms`, `school` y `workspace_premium` (los de la app en Android), con la activa en píldora.
- En el Test de módulo, la opción errada sale en rosa claro (`alertSoft`) y ya no hay foto de stock.
- En Hoy ya no aparecen el «Hoy» chico ni el avatar, y las tareas tienen casillero vacío.
- En la Lección ya no aparecen «3 MIN» ni la caja «Tip Pro de Brota».
- Configuración 2 usa la píldora «← Volver», igual que la 1.

Las versiones anteriores siguen en el proyecto, pero fuera del lienzo. Queda un detalle menor: en la captura de la Ficha del examen hay un espacio vacío debajo de la barra de pestañas.

## Propuestas de mejora y fotos de los módulos (D-44)

Pedido del usuario del 2026-11-30: mejorar Hoy, Aprender, el Agente y el detalle del cultivo, y sumar fotos a la información de los módulos. En el mismo proyecto quedaron las propuestas que eligió, con el título «Propuesta · …»:

| Pantalla | Id en Stitch |
|---|---|
| Hoy A (tareas primero) | `5047a334…` |
| Aprender A (barra de nivel, control segmentado) | `d988760e…` |
| Agente A (clima corto, «Por qué:» plegado) | `fcbfed30…` |
| Cultivo A (registro rápido arriba, «Luz y ambiente» plegado) | `364a102f…` |
| Lección A (foto de portada) | `c2c2a3d9…` |

Se implementaron con los textos de la app, no con los de Stitch. Las 17 fotos de los módulos son pantallas de imagen del proyecto (sin personas ni texto); sus copias recortadas a 1024 × 576 están en `assets/modulos`.
