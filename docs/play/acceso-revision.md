# Acceso para la revisión de Google Play (Contenido de la app > Detalles de acceso)

Brotivo no tiene inicio de sesión (la cuenta es anónima), pero Pro está detrás de una suscripción. Google pide que quien revisa la app pueda ver todo lo que hay detrás del pago «sin pagar», con datos reutilizables, válidos en cualquier país y escritos **en inglés** (D-60).

**Cómo**: un código de acceso. En la pestaña Plan, «¿Tenés un código de acceso?» abre un campo y el botón «Activar código». El servidor (función `codigo-revision`) compara el código con el secreto `CODIGO_REVISION` y le da a esa cuenta el entitlement `pro` de RevenueCat por 30 días, como una suscripción promocional: la app y el servidor la ven igual que una compra. Sirve en cualquier teléfono y las veces que haga falta.

**El código no está en el repositorio**: es el secreto `CODIGO_REVISION` de GitHub (Claude lo generó y se lo pasó al usuario). Para cambiarlo: `gh secret set CODIGO_REVISION --repo chsolis159-369-a/Brota`, `gh workflow run supabase.yml --repo chsolis159-369-a/Brota`, y actualizar el formulario.

**Antes de mandar a revisión**, el código tiene que funcionar:
1. En RevenueCat existe el entitlement **`pro`** (Product catalog > Entitlements). No hace falta que tenga productos.
2. La clave secreta **V1** de RevenueCat está en GitHub (`REVENUECAT_SECRET_KEY`) y se publicó el servidor (ver `monetizacion.md`, F5).
3. El build que se manda a revisión trae la pantalla del código (1.0.0 (3) o posterior; el 1.0.0 (2) no la tiene).
4. Probalo vos en tu teléfono con ese build: tiene que decir «Listo: Pro quedó activado por 30 días.».

## Texto para el formulario

En **Detalles de acceso**: «Sí, hay funciones restringidas». **Agregar instrucciones**:

- **Nombre de las instrucciones:** `Brotivo Pro (access code)`
- **Nombre de usuario / contraseña:** vacíos (no hay inicio de sesión). Si el formulario los exige, en usuario poné `not required` y en contraseña el código.
- **Otras instrucciones** (reemplazá `<CÓDIGO>` por el código):

```text
Brotivo has no sign-in: it creates an anonymous account automatically, so all free features work without credentials.

Pro subscription features can be reviewed without paying with this reusable access code. It works on any device, in any country, as many times as needed (an internet connection is required):

Code: <CÓDIGO>

1. Open the app and complete the 4-step welcome: tap "Siguiente" (Next) three times, choose any growing type, then tap "Empezar" (Start).
2. Open the "Plan" tab (bottom right) and scroll down.
3. Tap "¿Tenés un código de acceso?" (Do you have an access code?), type the code and tap "Activar código" (Activate code).
4. The message "Listo: Pro quedó activado por 30 días." (Done: Pro is active for 30 days) confirms it. Pro unlocks unlimited crops, the "Diagnóstico avanzado" (advanced diagnosis) module, the Final exam, exporting the crop log as text, more AI guide questions that use the crop history, and removes all ads.

The app starts in Spanish. To use it in English: tap the gear icon next to any tab title > "Idioma" > "English".

Note: the Final exam also requires passing the six previous exams first. That is in-app progression, not a paywall.
```
