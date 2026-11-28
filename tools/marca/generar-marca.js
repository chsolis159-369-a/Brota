#!/usr/bin/env node
/**
 * Marca de BROTA: una plántula de cannabis de costado saliendo de la tierra.
 * - D-28: el diseño se dibuja con código (geometria.js y dibujo.js).
 * - D-37: la versión más realista que eligió el usuario, hecha en Google Stitch a partir de ese dibujo,
 *   es una foto (assets/marca/brota-foto.jpg) y es la fuente del logo, los íconos y la pantalla de carga.
 *   El ícono monocromático de Android necesita una silueta de un solo color: sale del dibujo, que tiene
 *   la misma forma.
 * Genera:
 *  - assets/marca/*.svg          originales vectoriales del dibujo (ícono y plántula sola)
 *  - assets/images/logo.png      logo de la app (encabezado, bienvenida y avatar del guía)
 *  - assets/images/*.png         ícono de la app, ícono adaptable de Android (fondo, frente y
 *                                monocromático) y la imagen de la pantalla de carga
 *
 * Uso: node tools/marca/generar-marca.js                  escribe todo
 *      node tools/marca/generar-marca.js --check          falla si los SVG generados quedaron desactualizados
 *      node tools/marca/generar-marca.js --vista <dir>    solo PNG de vista previa en otra carpeta
 */
const fs = require('node:fs');
const path = require('node:path');
const { Resvg } = require('@resvg/resvg-js');

const { plantula, ubicar } = require('./geometria');
const { COLORES, LADO, svg } = require('./dibujo');

const RAIZ = path.join(__dirname, '..', '..');

/** Ícono completo (iOS, Android viejo y logo de la app): hojas desde y = 200 y tierra en y = 795. */
const SUELO_ICONO = 795;
const enIcono = ubicar(plantula(), 512, 200, SUELO_ICONO);
/**
 * Ícono adaptable de Android y pantalla de carga (Android 12+ recorta ambos en un círculo de 2/3 del
 * lado; la zona segura es un círculo de 66/108 del lado): la plántula entra en esa zona. La tierra va en
 * la capa de fondo, a la misma altura.
 */
const SUELO_ADAPTABLE = 745;
const enAdaptable = ubicar(plantula(), 512, 315, SUELO_ADAPTABLE);
/** Original vectorial de la plántula sola, ocupando casi todo el lienzo. */
const enGrande = ubicar(plantula(), 512, 70, 960);

const SVGS = {
  'assets/marca/brota-icono.svg': svg(enIcono, { suelo: SUELO_ICONO }),
  'assets/marca/brota-plantula.svg': svg(enGrande),
};

/** Foto de la marca (D-37), 1024 × 1024. */
const FOTO = path.join(RAIZ, 'assets', 'marca', 'brota-foto.jpg');
const href = `data:image/jpeg;base64,${fs.readFileSync(FOTO).toString('base64')}`;
const lienzo = (contenido) => `<svg xmlns="http://www.w3.org/2000/svg" width="${LADO}" height="${LADO}" viewBox="0 0 ${LADO} ${LADO}">${contenido}</svg>`;
const foto = (x = 0, y = 0, lado = LADO, extra = '') => `<image x="${x}" y="${y}" width="${lado}" height="${lado}" preserveAspectRatio="xMidYMid slice" href="${href}"${extra}/>`;
/**
 * Lo que se ve de un ícono adaptable de Android son los 72 dp del centro de sus 108 dp (2/3 del lado; el
 * resto es para el movimiento de los lanzadores): la foto entera entra justo en ese centro.
 */
const VISIBLE = Math.round((LADO * 2) / 3);
const BORDE = (LADO - VISIBLE) / 2;

/** [svg, ancho en px] de cada PNG. */
const PNGS = {
  // iOS y Android viejo: la foto entera (cada sistema le pone su máscara).
  'assets/images/icon.png': [lienzo(foto()), LADO],
  // Logo de la app: la foto con las esquinas redondeadas de siempre.
  'assets/images/logo.png': [lienzo(`<defs><clipPath id="esquinas"><rect width="${LADO}" height="${LADO}" rx="230"/></clipPath></defs>${foto(0, 0, LADO, ' clip-path="url(#esquinas)"')}`), 512],
  // Fondo: la foto en el centro visible y, alrededor, la misma foto ampliada y difuminada.
  'assets/images/android-icon-background.png': [
    lienzo(`<defs><filter id="difuso" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="28"/></filter></defs>${foto(-128, -128, LADO + 256, ' filter="url(#difuso)"')}${foto(BORDE, BORDE, VISIBLE)}`),
    LADO,
  ],
  // Frente vacío: toda la imagen va en el fondo.
  'assets/images/android-icon-foreground.png': [lienzo(''), LADO],
  'assets/images/android-icon-monochrome.png': [svg(enAdaptable, { mono: true }), LADO],
  // Pantalla de carga: la foto en un círculo de 2/3 del lado (el que deja ver Android 12+).
  'assets/images/splash-icon.png': [
    lienzo(`<defs><clipPath id="circulo"><circle cx="${LADO / 2}" cy="${LADO / 2}" r="${VISIBLE / 2}"/></clipPath></defs>${foto(BORDE, BORDE, VISIBLE, ' clip-path="url(#circulo)"')}`),
    LADO,
  ],
};

function png(svgTexto, ancho) {
  return new Resvg(svgTexto, { fitTo: { mode: 'width', value: ancho }, font: { loadSystemFonts: false } }).render().asPng();
}

// Vista previa sin tocar el proyecto (los transparentes van sobre un fondo para poder verlos).
const iVista = process.argv.indexOf('--vista');
if (iVista > 0) {
  const dir = process.argv[iVista + 1];
  fs.mkdirSync(dir, { recursive: true });
  for (const [rel, [svgTexto, ancho]] of Object.entries(PNGS)) {
    const nombre = path.basename(rel);
    const fondoVista = nombre.includes('monochrome') ? '#3A4A40' : nombre.includes('foreground') || nombre.includes('splash') ? COLORES.fondoHasta : null;
    const conFondo = fondoVista ? svgTexto.replace('<defs>', `<rect width="${LADO}" height="${LADO}" fill="${fondoVista}"/><defs>`) : svgTexto;
    fs.writeFileSync(path.join(dir, nombre), png(conFondo, ancho));
  }
  console.log(`Vista previa en ${dir}`);
  process.exit(0);
}

const check = process.argv.includes('--check');
let desactualizados = 0;
for (const [rel, contenido] of Object.entries(SVGS)) {
  const destino = path.join(RAIZ, rel);
  const actual = fs.existsSync(destino) ? fs.readFileSync(destino, 'utf8') : null;
  if (actual === contenido) continue;
  if (check) {
    console.error(`Desactualizado: ${rel}`);
    desactualizados++;
    continue;
  }
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, contenido);
  console.log(`Escrito: ${rel}`);
}
if (check) {
  for (const rel of Object.keys(PNGS)) {
    if (!fs.existsSync(path.join(RAIZ, rel))) {
      console.error(`Falta: ${rel}`);
      desactualizados++;
    }
  }
  if (desactualizados) {
    console.error('Corré: node tools/marca/generar-marca.js');
    process.exit(1);
  }
  console.log('Marca al día.');
} else {
  for (const [rel, [svgTexto, ancho]] of Object.entries(PNGS)) {
    fs.writeFileSync(path.join(RAIZ, rel), png(svgTexto, ancho));
    console.log(`Escrito: ${rel}`);
  }
}
