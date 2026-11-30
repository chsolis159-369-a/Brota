---
name: Verde Noche
colors:
  surface: '#0d1511'
  surface-dim: '#0d1511'
  surface-bright: '#333b36'
  surface-container-lowest: '#08100c'
  surface-container-low: '#151d19'
  surface-container: '#19211d'
  surface-container-high: '#242c27'
  surface-container-highest: '#2e3732'
  on-surface: '#dce5de'
  on-surface-variant: '#c0c9c0'
  inverse-surface: '#dce5de'
  inverse-on-surface: '#2a322e'
  outline: '#8a938b'
  outline-variant: '#404942'
  surface-tint: '#95d4af'
  primary: '#a7e7c1'
  on-primary: '#003822'
  primary-container: '#8ccba6'
  on-primary-container: '#16573a'
  inverse-primary: '#2c6a4b'
  secondary: '#eac16e'
  on-secondary: '#402d00'
  secondary-container: '#6b4d01'
  on-secondary-container: '#eac06e'
  tertiary: '#a7e7c2'
  on-tertiary: '#003822'
  tertiary-container: '#8ccba7'
  on-tertiary-container: '#17573a'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#b0f1ca'
  primary-fixed-dim: '#95d4af'
  on-primary-fixed: '#002112'
  on-primary-fixed-variant: '#0e5135'
  secondary-fixed: '#ffdea2'
  secondary-fixed-dim: '#eac16e'
  on-secondary-fixed: '#261900'
  on-secondary-fixed-variant: '#5c4200'
  tertiary-fixed: '#b0f1ca'
  tertiary-fixed-dim: '#95d4af'
  on-tertiary-fixed: '#002112'
  on-tertiary-fixed-variant: '#0f5135'
  background: '#0d1511'
  on-background: '#dce5de'
  surface-variant: '#2e3732'
typography:
  headline-lg:
    fontFamily: Literata
    fontSize: 30px
    fontWeight: '600'
    lineHeight: 38px
  headline-md:
    fontFamily: Literata
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 31px
  headline-sm:
    fontFamily: Literata
    fontSize: 21px
    fontWeight: '600'
    lineHeight: 28px
  subtitle:
    fontFamily: Nunito Sans
    fontSize: 18px
    fontWeight: '700'
    lineHeight: 25px
  body-reading:
    fontFamily: Nunito Sans
    fontSize: 17px
    fontWeight: '400'
    lineHeight: 26px
  body-md:
    fontFamily: Nunito Sans
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 22px
  button:
    fontFamily: Nunito Sans
    fontSize: 17px
    fontWeight: '700'
    lineHeight: 24px
  label:
    fontFamily: Nunito Sans
    fontSize: 13px
    fontWeight: '700'
    lineHeight: 18px
  eyebrow:
    fontFamily: Nunito Sans
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.08em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 16px
  margin: 20px
  space-xs: 4px
  space-sm: 8px
  space-md: 16px
  space-lg: 20px
  space-xl: 24px
---

## Brand & Style

Este sistema de diseño está pensado para transmitir **seguridad, confort y calidez** desde una estética sobria y nocturna. Está dirigido a personas que buscan una experiencia de uso serena, legible y confiable, donde la interfaz acompaña sin abrumar ni encandilar.

El estilo combina **Minimalismo** con **Capas Tonales y Glassmorphism sutil**:
- **Jerarquía serena:** Superficies oscuras en tonos verdes profundos que reducen la fatiga visual y generan una atmósfera de refugio.
- **Calidez editorial:** La combinación de una tipografía serif clásica para los títulos con una sans-serif redondeada para la lectura y la interfaz aporta cercanía humana y claridad.
- **Claridad funcional:** Bordes sutiles, contraste cuidado y acentos en verde menta y dorado que guían la atención hacia las acciones clave y los logros, manteniendo siempre un tono amable y directo.

## Colors

La paleta parte de un modo oscuro profundo en verdes desaturados, con acentos luminosos pero suaves que garantizan legibilidad y confort.

### Superficies y estructura
- **Fondo principal:** `#121A16`
- **Tarjeta base:** `#16201B`
- **Tarjeta elevada:** `#1A2420`
- **Tarjeta alta / chip suave:** `#1F3329`
- **Borde sutil:** `#2C3B33` (usado para delimitar contenedores sin generar ruido visual)
- **Cabecera y barra inferior:** `#10201A` al 95% de opacidad con desenfoque de fondo (*backdrop blur*) y borde `#2C3B33`.

### Texto
- **Texto principal:** `#E7EDE9`
- **Texto secundario:** `#A6B2AA`

### Acentos y estados
- **Primario (verde menta):** `#8CCBA6` (variante para estados hover/activos: `#78B892`). El texto sobre primario debe ser `#10201A`.
- **Hero:** Degradé diagonal `#2D6A4C` → `#1B4332` → `#25573F`, con texto en `#E7EDE9` y acento en `#8CCBA6`.
- **Logros, XP e insignias (dorado):** Fondo `#352B18` con texto e íconos en `#E3BA68`.
- **Información:** Fondo `#E4EDF5` con texto `#2E5E83`.
- **Alerta:** Fondo `#FAE9E3` con texto `#A8452C`.

## Typography

La jerarquía tipográfica combina **Literata** (serif, peso `600`) para títulos con **Nunito Sans** para el cuerpo de texto y los elementos de interfaz.

- **Títulos (Literata, peso 600):**
  - Grande (`headline-lg`): `30px` / `38px`
  - Medio (`headline-md`): `24px` / `31px`
  - Chico (`headline-sm`): `21px` / `28px`
- **Cuerpo y UI (Nunito Sans):**
  - Subtítulo (`subtitle`): `18px` / `25px` en negrita (`700`)
  - Botón (`button`): `17px` / `24px` en negrita (`700`)
  - Lectura (`body-reading`): `17px` / `26px` para textos largos o artículos
  - Cuerpo estándar (`body-md`): `15px` / `22px` para la interfaz general
  - Etiqueta (`label`): `13px` / `18px` en negrita (`700`)
  - Antetítulos (`eyebrow`): `11px` a `12px`, siempre en mayúsculas, con *tracking* amplio (`0.08em`) y color `#8CCBA6`.

## Layout & Spacing

El sistema utiliza una **grilla fluida** pensada primero para dispositivos móviles, con márgenes laterales consistentes de `20px` y un *gutter* (espacio entre columnas) de `16px`.

- **Móvil:** Grilla de 4 columnas con margen de `20px` y *gutter* de `16px`. Las tarjetas ocupan el ancho completo o se dividen en 2 columnas para métricas compactas.
- **Tablet y Escritorio:** La grilla se expande a 8 o 12 columnas manteniendo el *gutter* de `16px`, centrando el contenido principal para preservar una longitud de línea cómoda en los bloques de lectura (`body-reading`).
- **Ritmo de espaciado:** Usá `space-xs` (`4px`) y `space-sm` (`8px`) para agrupar elementos relacionados dentro de una misma tarjeta; `space-md` (`16px`) y `space-lg` (`20px`) para el padding interno de tarjetas y separación entre bloques; y `space-xl` (`24px`) para separar secciones distintas.

## Elevation & Depth

En lugar de depender de sombras proyectadas pesadas, la profundidad se construye mediante **capas tonales** y **bordes sutiles**:

- **Capas tonales:** El fondo base (`#121A16`) sirve de lienzo. Las tarjetas reposan en `#16201B`, los elementos elevados en `#1A2420` y los chips o contenedores destacados en `#1F3329`.
- **Bordes sutiles:** Todas las superficies elevadas pueden apoyarse en un borde de `1px` en `#2C3B33` para definir sus límites con nitidez.
- **Glassmorphism funcional:** La cabecera superior y la barra de navegación inferior flotan sobre el contenido usando `#10201A` al 95% de opacidad con desenfoque de fondo (*backdrop blur*) y un borde divisorio en `#2C3B33`.

## Shapes

Las formas son suaves y orgánicas, acompañando la calidez de la tipografía:

- **Chips y píldoras:** `9999px` (completamente redondeados).
- **Botones y tarjetas estándar:** `12px`.
- **Hero y tarjetas grandes:** `16px`.
- **Elementos internos** (como miniaturas, íconos contenidos o campos internos): `8px`.

## Components

Todos los componentes deben utilizar **Material Symbols Outlined** para la iconografía. Los íconos se muestran en su versión *outlined* por defecto y pasan a su versión **rellena (*filled*)** en estados activos y en insignias de logros.

- **Botones:**
  - *Primario:* Fondo `#8CCBA6` (hover `#78B892`), texto `#10201A` con tipografía `button` (`17px` bold), radio de `12px`.
  - *Secundario / Fantasma:* Fondo `#1F3329` o transparente con borde `#2C3B33`, texto `#E7EDE9`, radio de `12px`.
- **Chips y píldoras:** Radio de `9999px`. En estado base usan fondo `#1F3329` con texto `#E7EDE9`; para logros o XP usan fondo `#352B18` con texto e ícono relleno en `#E3BA68`.
- **Tarjetas:** Fondo `#16201B` (o `#1A2420` si están elevadas), borde `1px solid #2C3B33`, padding interno de `16px` a `20px` y radio de `12px` (o `16px` para tarjetas grandes y bloques Hero).
- **Hero:** Contenedor con radio de `16px`, degradé diagonal `#2D6A4C` → `#1B4332` → `#25573F`, título en `Literata`, texto en `#E7EDE9` y antetítulo o acentos en `#8CCBA6`.
- **Listas:** Ítems separados por `space-sm` (`8px`) o divisores sutiles en `#2C3B33`, con texto principal `#E7EDE9` y secundario `#A6B2AA`.
- **Campos de entrada (Inputs):** Fondo `#16201B`, borde `1px solid #2C3B33` (en foco `#8CCBA6`), radio de `12px`, texto `#E7EDE9` y placeholder en `#A6B2AA`.
- **Checkboxes y Radio buttons:** Borde `#2C3B33` en reposo; al seleccionarse usan `#8CCBA6` con marca en `#10201A`.
- **Cabecera y barra inferior:** Fondo `#10201A` al 95% con *backdrop blur*, borde `#2C3B33` y los íconos activos de navegación en su variante rellena en `#8CCBA6`.

## Brand & Style

Este sistema de diseño está pensado para transmitir **seguridad, confort y calidez** desde una estética sobria y nocturna. Está dirigido a personas que buscan una experiencia de uso serena, legible y confiable, donde la interfaz acompaña sin abrumar ni encandilar.

El estilo combina **Minimalismo** con **Capas Tonales y Glassmorphism sutil**:
- **Jerarquía serena:** Superficies oscuras en tonos verdes profundos que reducen la fatiga visual y generan una atmósfera de refugio.
- **Calidez editorial:** La combinación de una tipografía serif clásica para los títulos con una sans-serif redondeada para la lectura y la interfaz aporta cercanía humana y claridad.
- **Claridad funcional:** Bordes sutiles, contraste cuidado y acentos en verde menta y dorado que guían la atención hacia las acciones clave y los logros, manteniendo siempre un tono amable y directo.

## Layout & Spacing

El sistema utiliza una **grilla fluida** pensada primero para dispositivos móviles, con márgenes laterales consistentes de `20px` y un *gutter* (espacio entre columnas) de `16px`.

- **Móvil:** Grilla de 4 columnas con margen de `20px` y *gutter* de `16px`. Las tarjetas ocupan el ancho completo o se dividen en 2 columnas para métricas compactas.
- **Tablet y Escritorio:** La grilla se expande a 8 o 12 columnas manteniendo el *gutter* de `16px`, centrando el contenido principal para preservar una longitud de línea cómoda en los bloques de lectura (`body-reading`).
- **Ritmo de espaciado:** Usá `space-xs` (`4px`) y `space-sm` (`8px`) para agrupar elementos relacionados dentro de una misma tarjeta; `space-md` (`16px`) y `space-lg` (`20px`) para el padding interno de tarjetas y separación entre bloques; y `space-xl` (`24px`) para separar secciones distintas.

## Elevation & Depth

En lugar de depender de sombras proyectadas pesadas, la profundidad se construye mediante **capas tonales** y **bordes sutiles**:

- **Capas tonales:** El fondo base (`#121A16`) sirve de lienzo. Las tarjetas reposan en `#16201B`, los elementos elevados en `#1A2420` y los chips o contenedores destacados en `#1F3329`.
- **Bordes sutiles:** Todas las superficies elevadas pueden apoyarse en un borde de `1px` en `#2C3B33` para definir sus límites con nitidez.
- **Glassmorphism funcional:** La cabecera superior y la barra de navegación inferior flotan sobre el contenido usando `#10201A` al 95% de opacidad con desenfoque de fondo (*backdrop blur*) y un borde divisorio en `#2C3B33`.

## Components

Todos los componentes deben utilizar **Material Symbols Outlined** para la iconografía. Los íconos se muestran en su versión *outlined* por defecto y pasan a su versión **rellena (*filled*)** en estados activos y en insignias de logros.

- **Botones:**
  - *Primario:* Fondo `#8CCBA6` (hover `#78B892`), texto `#10201A` con tipografía `button` (`17px` bold), radio de `12px`.
  - *Secundario / Fantasma:* Fondo `#1F3329` o transparente con borde `#2C3B33`, texto `#E7EDE9`, radio de `12px`.
- **Chips y píldoras:** Radio de `9999px`. En estado base usan fondo `#1F3329` con texto `#E7EDE9`; para logros o XP usan fondo `#352B18` con texto e ícono relleno en `#E3BA68`.
- **Tarjetas:** Fondo `#16201B` (o `#1A2420` si están elevadas), borde `1px solid #2C3B33`, padding interno de `16px` a `20px` y radio de `12px` (o `16px` para tarjetas grandes y bloques Hero).
- **Hero:** Contenedor con radio de `16px`, degradé diagonal `#2D6A4C` → `#1B4332` → `#25573F`, título en `Literata`, texto en `#E7EDE9` y antetítulo o acentos en `#8CCBA6`.
- **Listas:** Ítems separados por `space-sm` (`8px`) o divisores sutiles en `#2C3B33`, con texto principal `#E7EDE9` y secundario `#A6B2AA`.
- **Campos de entrada (Inputs):** Fondo `#16201B`, borde `1px solid #2C3B33` (en foco `#8CCBA6`), radio de `12px`, texto `#E7EDE9` y placeholder en `#A6B2AA`.
- **Checkboxes y Radio buttons:** Borde `#2C3B33` en reposo; al seleccionarse usan `#8CCBA6` con marca en `#10201A`.
- **Cabecera y barra inferior:** Fondo `#10201A` al 95% con *backdrop blur*, borde `#2C3B33` y los íconos activos de navegación en su variante rellena en `#8CCBA6`.
