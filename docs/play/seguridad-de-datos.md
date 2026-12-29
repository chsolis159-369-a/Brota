# Seguridad de los datos (Play Console)

Respuestas para **Play Console > Política y programas > Contenido de la app > Seguridad de los datos**. Salen del código de la app (D-45) y de lo que declaran los SDK que usa:

- Google Mobile Ads (AdMob): [declaración de datos para Google Play](https://developers.google.com/admob/android/privacy/play-data-disclosure). Recopila y comparte, para publicidad, estadísticas y prevención de fraude: la dirección IP (con la que estima la ubicación aproximada), las interacciones con los anuncios, datos de diagnóstico y los identificadores del dispositivo (ID de publicidad y app set ID).
- RevenueCat: su guía para este formulario no se pudo leer (la página dio error 404). Al completarlo, revisá en la documentación de RevenueCat qué declara su SDK; abajo figura lo que se sabe por cómo se usa en Brotivo.

Si cambia algo de lo que hace la app (por ejemplo, el inicio de sesión de H6 o métricas con PostHog), hay que actualizar estas respuestas.

## Preguntas generales

| Pregunta | Respuesta |
|---|---|
| ¿La app recopila o comparte alguno de los tipos de datos del usuario requeridos? | **Sí** |
| ¿Todos los datos del usuario que recopila la app están encriptados en tránsito? | **Sí** (HTTPS/TLS en todas las conexiones: Supabase, Anthropic a través del servidor, Kindwise, AdMob, RevenueCat y el servicio de clima) |
| ¿La app permite crear una cuenta? | **No**: la app crea sola una cuenta anónima, sin registro ni inicio de sesión (D-27). Si se suma el inicio de sesión (H6), cambiar esta respuesta |
| ¿Cómo pueden pedir los usuarios que se borren sus datos? | Desde la app: **Configuración > Perfil > «Borrar mi cuenta y todos los datos»** (borra el teléfono y el servidor, D-46). Página web: `https://chsolis159-369-a.github.io/borrar-datos.html` |
| ¿La app cumple la política de Familias? | No corresponde: la app no está dirigida a menores (público objetivo: 18 años o más) |
| ¿Revisión de seguridad independiente? | No |

## Tipos de datos

«Compartido» en Google Play significa que se transfiere a un tercero. Los proveedores que procesan datos por cuenta de Brotivo (Supabase, Anthropic, Kindwise, RevenueCat y el servicio de clima) no cuentan como «compartido». AdMob sí, porque usa los datos para sus propios fines de publicidad.

| Categoría > tipo | Recopilado | Compartido | Efímero | Obligatorio u opcional | Finalidades | De dónde sale |
|---|---|---|---|---|---|---|
| Ubicación > Ubicación aproximada | Sí | Sí (AdMob) | No | Obligatorio en Gratis (AdMob la estima por la IP); la del clima es opcional (permiso) | Funcionalidad de la app; Publicidad o marketing; Estadísticas; Prevención de fraudes, seguridad y cumplimiento | Clima (D-51): la app manda latitud y longitud aproximadas, redondeadas a cerca de 1 km, a nuestro servidor (función `clima`), que pide el pronóstico a Open-Meteo sin datos de la persona; no se guardan ni se asocian a la cuenta (el servidor recuerda cada pronóstico 30 minutos en memoria). AdMob: estima la zona por la IP |
| Información personal > IDs de usuario | Sí | No | No | Obligatorio (al usar el guía, un examen o comprar) | Funcionalidad de la app; Administración de la cuenta | ID anónimo de Supabase, que también es el ID de usuario de RevenueCat |
| Información financiera > Historial de compras | Sí | No | No | Opcional (solo si comprás Pro) | Funcionalidad de la app | RevenueCat recibe de la tienda los datos de la suscripción para saber si tenés Pro |
| Mensajes > Otros mensajes en la app | Sí | No | **Sí** | Opcional | Funcionalidad de la app | Preguntas y conversación con el guía: viajan al servidor y a Anthropic para responder y no se guardan |
| Fotos y videos > Fotos | Sí | No | **Sí** | Opcional | Funcionalidad de la app | Fotos que mandás al guía: van a Anthropic (y en Pro a Kindwise) para analizarlas y no se guardan. Las fotos de tus cultivos quedan solo en el teléfono (no cuentan) |
| Actividad en la app > Interacciones con la app | Sí | Sí (AdMob) | No | Obligatorio | Funcionalidad de la app; Publicidad o marketing; Estadísticas; Prevención de fraudes, seguridad y cumplimiento | Uso diario del guía (preguntas, fotos y anuncios vistos, para los límites). AdMob: interacciones con los anuncios |
| Actividad en la app > Otro contenido generado por el usuario | Sí | No | No | Opcional | Funcionalidad de la app | Reportes de respuestas del guía (texto, motivo y comentario) y los datos de tus cultivos que acompañan cada pregunta (estos últimos, de forma efímera) |
| Actividad en la app > Otras acciones | Sí | No | No | Opcional | Funcionalidad de la app | Exámenes: intentos, respuestas, resultado y constancia (sin el nombre) |
| Información y rendimiento de la app > Registros de fallas y Otros datos de diagnóstico | Sí | Sí (AdMob) | No | Obligatorio en Gratis | Publicidad o marketing; Estadísticas; Prevención de fraudes, seguridad y cumplimiento | Lo recopila el SDK de AdMob. Brotivo no usa servicios de errores ni métricas |
| Dispositivo u otros IDs | Sí | Sí (AdMob) | No | Obligatorio en Gratis (el usuario puede borrar o desactivar el ID de publicidad en el teléfono) | Publicidad o marketing; Estadísticas; Prevención de fraudes, seguridad y cumplimiento | ID de publicidad de Android y app set ID (AdMob) |

**No se recopilan:** nombre, correo, dirección, teléfono, otros datos personales, ubicación precisa (bloqueada, D-45), datos de salud o fitness, contactos, calendario, mensajes SMS o correos, audio, videos, archivos, historial web ni apps instaladas.

## Otras declaraciones relacionadas

- **ID de publicidad** (Contenido de la app > ID de publicidad): **Sí, la app usa un ID de publicidad**, para Publicidad o marketing, Estadísticas y Prevención de fraudes (AdMob). El manifest final tiene `com.google.android.gms.permission.AD_ID`.
- **Anuncios** (Contenido de la app > Anuncios): **Sí, la app contiene anuncios**.
- **Política de privacidad**: `https://chsolis159-369-a.github.io/privacidad.html`.
