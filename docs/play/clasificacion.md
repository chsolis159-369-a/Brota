# Clasificación del contenido y público objetivo (Play Console)

Respuestas sugeridas para **Contenido de la app > Clasificación del contenido** (cuestionario de IARC) y **Público objetivo y contenido** (D-45). Las preguntas exactas cambian con el tiempo: respondé según lo que la app hace, con esto como guía.

## Cuestionario de clasificación (IARC)

| Tema | Respuesta | Por qué |
|---|---|---|
| Categoría | **Referencia, noticias o educación** (si no encaja, «Todas las demás apps») | Bitácora de cultivo con módulos, tests y exámenes |
| Violencia | No | |
| Miedo o terror | No | |
| Sexualidad o desnudez | No | |
| Lenguaje soez | No | |
| Humor vulgar | No | |
| **Sustancias controladas (drogas)** | **Sí: solo referencias a drogas** (decidido por el usuario, D-61). No: uso, consumo, incentivo ni venta | El logo es una plántula de cannabis (D-28, pedido del usuario). La app no muestra consumo, no da información de dosis ni de venta y el contenido de cannabis está apagado (`CANNABIS_HABILITADO = false`). Declararlo puede subir la clasificación (por ejemplo, a 16 o 18 años) |
| Alcohol o tabaco | No | |
| Juegos de azar (apuestas o simulación) | No | Los puntos y logros no se pueden canjear ni comprar |
| Discriminación | No | |
| Interacción entre usuarios (chat, contenido compartido) | No | El chat es con el guía con IA, no con otras personas |
| Compartir la ubicación con otros usuarios | No | La ubicación aproximada se usa solo para el clima |
| Compras digitales | **Sí** | Suscripción Pro con Google Play Billing |
| **Contenido generado con inteligencia artificial** | **Sí** | El guía responde con texto generado por Claude (Anthropic). Tiene reglas (solo cultivo; nunca dosis, consumo ni venta; derivar a un técnico) y un botón «Reportar» en cada respuesta (D-46) |
| Contenido generado por usuarios visible para otros | No | |
| Navegación web sin restricciones | No | Solo abre las páginas de privacidad, términos y gestión de la suscripción |

## Público objetivo y contenido

- **Edades del público objetivo:** **18 años o más** (solo esa franja).
- **¿La app podría atraer a niños sin querer?** No: es una herramienta de cultivo con textos para adultos, sin personajes ni estética infantil.
- **¿Contiene anuncios?** Sí (AdMob, solo en Gratis). Con público de 18 o más no aplica la política de Familias.

## Otras secciones de «Contenido de la app»

- **Detalles de acceso:** «Sí, hay funciones restringidas» (Pro está detrás de una suscripción): el texto para el formulario, con el código de acceso para la revisión, está en [`acceso-revision.md`](acceso-revision.md) (D-60).
- **Anuncios:** Sí.
- **ID de publicidad:** Sí (ver `seguridad-de-datos.md`).
- **App gubernamental:** No.
- **Funciones financieras:** No.
- **Salud:** No (la app no es de salud ni de medicina).
- **Política de privacidad:** `https://chsolis159-369-a.github.io/privacidad.html`.
