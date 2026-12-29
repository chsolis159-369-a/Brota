# Ficha de Google Play

Textos para **Play Console > Crecer > Presencia en la tienda > Ficha principal de la tienda**, en español rioplatense. Solo describen lo que la app hace hoy (D-45) y no mencionan cannabis. Una prueba (`__tests__/ficha.test.ts`) controla los largos que exige Google.

## Nombre de la app (hasta 30 caracteres)

```
Brotivo: bitácora de cultivo
```

## Descripción breve (hasta 80 caracteres)

```
Tu huerta al día: bitácora, tareas diarias, cursos y un guía con IA.
```

## Descripción completa (hasta 4000 caracteres)

```
Brotivo es la bitácora de tus cultivos: anotás lo que hacés, recibís tareas para cada día, aprendés con módulos cortos y le consultás tus dudas a un guía con inteligencia artificial. Sirve para la huerta, las aromáticas, la hidroponía, los sustratos inertes y el cultivo de interior con luz LED.

TU BITÁCORA
• Registro rápido de riego, fertilizante, poda, plagas y observaciones, con fotos para ver cómo crece cada planta.
• Etapas de cada cultivo (siembra, crecimiento, floración y cosecha) y el próximo paso recomendado.
• En interior, cargá la luz y el ambiente (PPFD, altura de la lámpara, horas de luz, temperatura y humedad): la app te dice si están en rango para la etapa y calcula el VPD.
• Tus cultivos y tu bitácora quedan en tu teléfono.

TAREAS Y LOGROS
• Tareas diarias para cada cultivo, con puntos según la dificultad.
• Racha de días seguidos, niveles y logros para mantener el hábito.
• El clima de tu zona y un consejo del día, con su porqué.

APRENDÉ A CULTIVAR
• 17 módulos con lecciones y tests de 3 preguntas: suelo y compost, germinación, rotación, calendario, nutrientes, hidroponía, sustratos inertes, luz, DLI, VPD, plagas y manejo integrado.
• Exámenes con nota y repaso de errores con la explicación de cada respuesta.
• Glosario con los términos de cultivo.

UN GUÍA CON INTELIGENCIA ARTIFICIAL
• Preguntale sobre riego, sustratos, nutrientes, luz, plagas o calendario de siembra.
• Mandale una foto de una hoja, una plaga o un insecto: te dice qué puede ser, qué tan seguro está y qué conviene hacer primero.
• Habla solo de cultivo. Sus respuestas son una orientación y pueden tener errores: ante un problema grave, consultá a un técnico. Si una respuesta te parece mal, la podés reportar desde la app.

PLANES
• Gratis: hasta 3 cultivos propios, bitácora, tareas, logros, 16 módulos con test, 6 exámenes y el guía con 6 preguntas por día. Incluye anuncios.
• Pro (suscripción mensual o anual): cultivos ilimitados, módulo de diagnóstico avanzado de plagas y carencias, Examen final con constancia y nivel Maestro de cultivo, exportar la bitácora como texto, un guía que usa el historial de cada cultivo, más preguntas por día y sin anuncios.
• Si la tienda te ofrece una prueba gratis, podés probar Pro antes de pagar. La suscripción se renueva sola y la cancelás cuando quieras desde Google Play.

TU PRIVACIDAD
• No te pedimos nombre, correo ni teléfono: la app usa una cuenta anónima.
• Podés borrar tu cuenta y todos tus datos desde la configuración de la app.
• Política de privacidad: https://chsolis159-369-a.github.io/privacidad.html

Brotivo es una app educativa: el contenido es general y no reemplaza el consejo de un ingeniero agrónomo.
```

## Otros datos de la ficha

- **Categoría sugerida:** Casa y hogar (alternativa: Educación).
- **Etiquetas:** jardinería, huerta, plantas.
- **Correo de contacto:** `ceibolabs.soporte1@gmail.com` (el mismo del sitio y de la política de privacidad).
- **Sitio web:** `https://chsolis159-369-a.github.io`.
- **Política de privacidad:** `https://chsolis159-369-a.github.io/privacidad.html`.
- **Gráficos** (listos en `docs/play/imagenes/`, D-59; se regeneran con `node tools/marca/generar-ficha.js <carpeta del artefacto capturas>`):
  - Ícono: `icono-512.png` (512 × 512, PNG de 32 bits, menos de 1 MB).
  - Gráfico destacado: `grafico-destacado.png` (1024 × 500, sin transparencia).
  - Capturas de teléfono, en este orden: `capturas/01-hoy.png` a `capturas/08-hoy-oscuro.png` (1080 × 1920, 9:16, sin transparencia, D-60). Salen de los flujos de Maestro (1080 × 2400): sin la barra de estado ni la de gestos, la pantalla entera sobre el degradé de la marca, sin recortar ni textos agregados. Google pide al menos 4 de 1080 px o más para las recomendaciones. Las de Maestro muestran «Plan gratis · Prueba» en la cabecera, que conviene sacar antes de producción (`VERSION_PRUEBA`, checklist paso 10) y volver a generarlas.
  - Tablet y Chromebook: opcionales; no hacen falta para una app de teléfono.
