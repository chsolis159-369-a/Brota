/**
 * Imágenes de la ficha de Google Play (D-59), en docs/play/imagenes/:
 * - icono-512.png: la foto de la marca (D-37), 512 × 512 (PNG de 32 bits, menos de 1 MB).
 * - grafico-destacado.png: 1024 × 500, sin transparencia (PNG de 24 bits), con el logo, «BROTIVO» en Literata y
 *   «Tu bitácora de cultivo» en Nunito Sans sobre el degradé del bloque destacado (colores de src/tema/colores.ts).
 * - capturas/: las capturas de pantalla elegidas, de las que saca Maestro en GitHub Actions (artefacto
 *   «capturas», 1080 × 2400, sin transparencia). Play acepta hasta 2,3 veces más alto que ancho.
 *
 * Uso: node tools/marca/generar-ficha.js [carpeta del artefacto «capturas»]
 * Sin carpeta, solo regenera el ícono y el gráfico destacado.
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { Resvg } = require('@resvg/resvg-js');

const RAIZ = path.join(__dirname, '..', '..');
const SALIDA = path.join(RAIZ, 'docs', 'play', 'imagenes');

/** Capturas para la ficha, en orden: [archivo del artefacto, nombre en la ficha]. */
const CAPTURAS = [
  ['claro-1-hoy.png', '01-hoy.png'],
  ['claro-4-cultivo.png', '02-cultivo.png'],
  ['claro-3-cultivos.png', '03-mis-cultivos.png'],
  ['claro-5-agente.png', '04-guia.png'],
  ['claro-8-aprender-modulos.png', '05-modulos.png'],
  ['claro-12-leccion.png', '06-leccion.png'],
  ['claro-13-test.png', '07-test.png'],
  ['oscuro-1-hoy.png', '08-hoy-oscuro.png'],
];

// Colores del bloque destacado, tal como están en el tema (modo claro).
const tema = fs.readFileSync(path.join(RAIZ, 'src', 'tema', 'colores.ts'), 'utf8');
const color = (nombre) => {
  const m = tema.match(new RegExp(`${nombre}: '(#[0-9A-Fa-f]{6})'`));
  if (!m) throw new Error(`Falta el color ${nombre} en src/tema/colores.ts`);
  return m[1];
};

const FOTO = `data:image/jpeg;base64,${fs.readFileSync(path.join(RAIZ, 'assets', 'marca', 'brota-foto.jpg')).toString('base64')}`;
const FUENTES = [
  path.join(RAIZ, 'node_modules', '@expo-google-fonts', 'literata', '700Bold', 'Literata_700Bold.ttf'),
  path.join(RAIZ, 'node_modules', '@expo-google-fonts', 'nunito-sans', '600SemiBold', 'NunitoSans_600SemiBold.ttf'),
];

const render = (svg, ancho) =>
  new Resvg(svg, { fitTo: { mode: 'width', value: ancho }, font: { fontFiles: FUENTES, loadSystemFonts: false, defaultFontFamily: 'Nunito Sans' } }).render();

// PNG de 24 bits (RGB, sin canal alfa), que es lo que pide Play para el gráfico destacado.
const TABLA_CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = TABLA_CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const trozo = (tipo, datos) => {
  const largo = Buffer.alloc(4);
  largo.writeUInt32BE(datos.length);
  const cuerpo = Buffer.concat([Buffer.from(tipo, 'ascii'), datos]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(cuerpo));
  return Buffer.concat([largo, cuerpo, crc]);
};
function pngSinAlfa(rgba, ancho, alto) {
  const fila = 1 + ancho * 3;
  const crudo = Buffer.alloc(alto * fila);
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const i = (y * ancho + x) * 4;
      const j = y * fila + 1 + x * 3;
      crudo[j] = rgba[i];
      crudo[j + 1] = rgba[i + 1];
      crudo[j + 2] = rgba[i + 2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(ancho, 0);
  ihdr.writeUInt32BE(alto, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    trozo('IHDR', ihdr),
    trozo('IDAT', zlib.deflateSync(crudo, { level: 9 })),
    trozo('IEND', Buffer.alloc(0)),
  ]);
}

/** Ancho, alto y tipo de color (2 = RGB, 6 = RGBA) de un PNG. */
const datosPng = (buf) => ({ ancho: buf.readUInt32BE(16), alto: buf.readUInt32BE(20), tipo: buf[25] });

fs.mkdirSync(SALIDA, { recursive: true });

// Ícono: la foto entera (Play le pone su máscara redondeada).
const icono = render(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><image width="1024" height="1024" preserveAspectRatio="xMidYMid slice" href="${FOTO}"/></svg>`, 512).asPng();
fs.writeFileSync(path.join(SALIDA, 'icono-512.png'), icono);

// Gráfico destacado: el logo con las esquinas de siempre (radio 230/1024) y el nombre, centrados en el alto.
const LADO_LOGO = 280;
const Y_LOGO = (500 - LADO_LOGO) / 2;
// «BROTIVO» a 104 px mide 511: el bloque entero (logo, 52 de aire y nombre) queda centrado en los 1024.
const X_LOGO = 90;
const X_TEXTO = X_LOGO + LADO_LOGO + 52;
const destacado = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">
  <defs>
    <linearGradient id="fondo" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${color('heroDesde')}"/>
      <stop offset="0.55" stop-color="${color('heroMedio')}"/>
      <stop offset="1" stop-color="${color('heroHasta')}"/>
    </linearGradient>
    <clipPath id="esquinas"><rect x="${X_LOGO}" y="${Y_LOGO}" width="${LADO_LOGO}" height="${LADO_LOGO}" rx="${Math.round((LADO_LOGO * 230) / 1024)}"/></clipPath>
  </defs>
  <rect width="1024" height="500" fill="url(#fondo)"/>
  <image x="${X_LOGO}" y="${Y_LOGO}" width="${LADO_LOGO}" height="${LADO_LOGO}" preserveAspectRatio="xMidYMid slice" href="${FOTO}" clip-path="url(#esquinas)"/>
  <text x="${X_TEXTO}" y="244" font-family="Literata" font-weight="700" font-size="104" fill="${color('sobreHero')}">BROTIVO</text>
  <rect x="${X_TEXTO + 4}" y="272" width="72" height="6" rx="3" fill="${color('lima')}"/>
  <text x="${X_TEXTO + 4}" y="334" font-family="Nunito Sans" font-weight="600" font-size="40" fill="${color('sobreHeroSuave')}">Tu bitácora de cultivo</text>
</svg>`;
const imagen = render(destacado, 1024);
fs.writeFileSync(path.join(SALIDA, 'grafico-destacado.png'), pngSinAlfa(imagen.pixels, imagen.width, imagen.height));

// Capturas en 9:16 (1080 × 1920, D-60): Play Console pide 16:9 o 9:16 y las de Maestro son de 1080 × 2400. Se
// saca la barra de estado y la de gestos del sistema, y la pantalla entra entera, sin recortar ni deformar, sobre el
// degradé del bloque destacado, con las esquinas redondeadas y una sombra suave. Sin textos agregados.
const CAPTURA = { ancho: 1080, alto: 1920, barraEstado: 128, barraGestos: 70, margen: 90, radio: 40 };
function enMarco(buf) {
  const { ancho: anchoFuente, alto: altoFuente } = datosPng(buf);
  if (anchoFuente !== 1080 || altoFuente !== 2400) throw new Error(`se esperaba 1080 × 2400 y es ${anchoFuente} × ${altoFuente}`);
  const visible = altoFuente - CAPTURA.barraEstado - CAPTURA.barraGestos;
  const alto = CAPTURA.alto - 2 * CAPTURA.margen;
  const ancho = Math.round((anchoFuente * alto) / visible);
  const x = Math.round((CAPTURA.ancho - ancho) / 2);
  const y = CAPTURA.margen;
  const href = `data:image/png;base64,${buf.toString('base64')}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CAPTURA.ancho}" height="${CAPTURA.alto}" viewBox="0 0 ${CAPTURA.ancho} ${CAPTURA.alto}">
  <defs>
    <linearGradient id="fondo" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${color('heroDesde')}"/>
      <stop offset="0.55" stop-color="${color('heroMedio')}"/>
      <stop offset="1" stop-color="${color('heroHasta')}"/>
    </linearGradient>
    <filter id="sombra" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="22"/></filter>
    <clipPath id="pantalla"><rect x="${x}" y="${y}" width="${ancho}" height="${alto}" rx="${CAPTURA.radio}"/></clipPath>
  </defs>
  <rect width="${CAPTURA.ancho}" height="${CAPTURA.alto}" fill="url(#fondo)"/>
  <rect x="${x}" y="${y + 14}" width="${ancho}" height="${alto}" rx="${CAPTURA.radio}" fill="#000" opacity="0.35" filter="url(#sombra)"/>
  <g clip-path="url(#pantalla)">
    <svg x="${x}" y="${y}" width="${ancho}" height="${alto}" viewBox="0 ${CAPTURA.barraEstado} ${anchoFuente} ${visible}" preserveAspectRatio="none">
      <image width="${anchoFuente}" height="${altoFuente}" href="${href}"/>
    </svg>
  </g>
</svg>`;
}

const origen = process.argv[2];
if (origen) {
  const destino = path.join(SALIDA, 'capturas');
  fs.mkdirSync(destino, { recursive: true });
  for (const [archivo, nombre] of CAPTURAS) {
    const imagen = render(enMarco(fs.readFileSync(path.join(origen, archivo))), CAPTURA.ancho);
    fs.writeFileSync(path.join(destino, nombre), pngSinAlfa(imagen.pixels, imagen.width, imagen.height));
  }
}

for (const f of ['icono-512.png', 'grafico-destacado.png', ...(origen ? CAPTURAS.map(([, n]) => path.join('capturas', n)) : [])]) {
  const buf = fs.readFileSync(path.join(SALIDA, f));
  const { ancho, alto, tipo } = datosPng(buf);
  console.log(`${f}: ${ancho} × ${alto}, ${tipo === 2 ? 'sin' : 'con'} transparencia, ${Math.round(buf.length / 1024)} KB`);
}
