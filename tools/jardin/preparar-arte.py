"""Prepara las imágenes del jardín (D-70): de los originales a assets/jardin.

Uso: python3 tools/jardin/preparar-arte.py <carpeta con los PNG originales>

Los originales (1024 px, fondo transparente; los fondos, 960 x 2880) no se guardan en el repositorio porque pesan
más de 150 MB. Acá se recortan, se alinean a un mismo cuadro, se les suma la sombra y se derivan los estados
(amarilla, pasada, con hongo, con plaga, quemada), así cada estado sale de la misma planta sin otra imagen generada.
Necesita Pillow y numpy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ORIGEN = Path(sys.argv[1])
SALIDA = Path(__file__).resolve().parents[2] / 'assets' / 'jardin'
E = 3  # Píxeles por unidad del cuadro de una parcela, de 140 x 150 (ver src/componentes/arteJardin.ts).
PLANTA = 372  # Lado de la imagen de una planta. El pie va en el centro, a PIE del alto.
PIE = 0.95
CULTIVOS = ['lechuga', 'rabanito', 'albahaca', 'arveja', 'calendula', 'pepino', 'tomate', 'morron', 'limonero']
FONDOS = ['balcon', 'patio', 'cantero', 'tunel', 'invernadero']


def abrir(nombre):
    """El original, recortado a lo que se ve."""
    im = Image.open(ORIGEN / f'{nombre}.png').convert('RGBA')
    visible = im.getchannel('A').point(lambda a: 255 if a > 40 else 0)
    return im.crop(visible.getbbox())


def guardar(im, ruta, calidad=80):
    destino = SALIDA / f'{ruta}.webp'
    destino.parent.mkdir(parents=True, exist_ok=True)
    im.save(destino, 'WEBP', quality=calidad, alpha_quality=80, method=6)


def sombra(lienzo, caja, radio, fuerza):
    m = Image.new('L', lienzo.size, 0)
    ImageDraw.Draw(m).ellipse(caja, fill=fuerza)
    capa = Image.new('RGBA', lienzo.size, (22, 14, 8, 0))
    capa.putalpha(m.filter(ImageFilter.GaussianBlur(radio)))
    lienzo.alpha_composite(capa)


def recipiente(nombre, ruta, ancho, base, alto=None, cuadro=(140, 150), pie_sombra=0.8, rombo=0.0):
    """Un objeto apoyado: centrado, con el ancho y el borde de abajo pedidos, y su sombra en el piso."""
    im = abrir(nombre)
    w = round(ancho * E)
    h = round((alto or ancho * im.height / im.width) * E)
    im = im.resize((w, h), Image.LANCZOS)
    o = Image.new('RGBA', (cuadro[0] * E, cuadro[1] * E), (0, 0, 0, 0))
    cx, y1 = cuadro[0] * E / 2, base * E
    r = w * pie_sombra / 2
    if rombo:
        # La base de lo cuadrado es un rombo: la sombra sale hacia la derecha, pegada a los dos lados del frente.
        lado = y1 - h * (1 - rombo)
        poligono = [(cx - w / 2 + 4 * E, lado), (cx + 5 * E, y1 + 3 * E), (cx + w / 2 + 6 * E, lado + 1 * E), (cx, y1 - h * 0.7)]
        m = Image.new('L', o.size, 0)
        ImageDraw.Draw(m).polygon(poligono, fill=190)
        capa = Image.new('RGBA', o.size, (22, 14, 8, 0))
        capa.putalpha(m.filter(ImageFilter.GaussianBlur(2.6 * E)))
        o.alpha_composite(capa)
    else:
        sombra(o, (cx - r + 5 * E, y1 - 15 * E, cx + r + 9 * E, y1), 3 * E, 165)
    o.alpha_composite(im, (round(cx - w / 2), round(y1 - h)))
    guardar(o, ruta, 82)


def ruido(tamano, celda, semilla):
    """Manchas suaves, de 0 a 1."""
    g = np.random.default_rng(semilla)
    n = max(2, round(tamano / celda))
    chico = Image.fromarray((g.random((n, n)) * 255).astype('uint8'))
    return np.asarray(chico.resize((tamano, tamano), Image.BICUBIC), dtype=float) / 255


def planta(nombre, enterrar=0.0):
    im = abrir(nombre)
    if enterrar:
        # El rabanito asoma: la tierra le tapa la parte de abajo, con un borde irregular.
        w, h = im.size
        borde = h * (1 - enterrar) + (np.interp(np.arange(w), np.linspace(0, w, 40), np.random.default_rng(4).random(40)) - 0.5) * h * 0.035
        y = np.arange(h)[:, None]
        alfa = np.asarray(im.getchannel('A'), dtype=float) * np.clip((borde[None, :] - y) / 5, 0, 1)
        im.putalpha(Image.fromarray(alfa.astype('uint8')))
        im = im.crop(im.getbbox())
    util = PLANTA * PIE
    k = min(PLANTA / im.width, util / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    # El pie es el centro de lo que toca la tierra, no el centro del ancho.
    pie = np.asarray(im.getchannel('A'))[-max(4, im.height // 40):].max(axis=0) > 90
    xs = np.nonzero(pie)[0]
    cx = (xs.min() + xs.max()) / 2 if len(xs) else im.width / 2
    x = round(PLANTA / 2 - cx)
    x = max(min(x, 0), PLANTA - im.width) if im.width >= PLANTA else max(0, min(x, PLANTA - im.width))
    o = Image.new('RGBA', (PLANTA, PLANTA), (0, 0, 0, 0))
    o.alpha_composite(im, (x, round(util) - im.height))
    return o


def con_sombra(im, ancho):
    o = Image.new('RGBA', im.size, (0, 0, 0, 0))
    y = PLANTA * PIE
    r = PLANTA * ancho / 2
    sombra(o, (PLANTA / 2 - r, y - r * 0.26, PLANTA / 2 + r, y + r * 0.2), PLANTA * 0.018, 135)
    o.alpha_composite(im)
    return o


def verde(rgb):
    """Cuánto de hoja hay en cada píxel: así las flores y los frutos no cambian de color."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    return np.clip((g - np.maximum(r * 0.98, b)) / 22, 0, 1)


def virar(im, tono, fuerza, luz=1.0, solo_hoja=True):
    a = np.asarray(im, dtype=float)
    rgb = a[..., :3]
    brillo = (rgb @ [0.3, 0.59, 0.11])[..., None] / 255
    nuevo = np.clip(np.array(tono, dtype=float) * (0.25 + 1.5 * brillo) * luz, 0, 255)
    k = (verde(rgb) if solo_hoja else np.ones(rgb.shape[:2]))[..., None] * (fuerza[..., None] if isinstance(fuerza, np.ndarray) else fuerza)
    return Image.fromarray(np.dstack([rgb * (1 - k) + nuevo * k, a[..., 3]]).astype('uint8'), 'RGBA')


def amarilla(im, s):
    return virar(im, (214, 186, 74), 0.42 + 0.5 * ruido(PLANTA, 46, s))


def pasada(im, s):
    seca = virar(im, (168, 132, 72), 0.5 + 0.5 * ruido(PLANTA, 40, s), 0.95)
    return virar(seca, (128, 92, 58), 0.32, 0.85, solo_hoja=False)


def con_hongo(im, s):
    """Oídio: polvillo blanco, sobre las hojas."""
    a = np.asarray(amarilla(im, s), dtype=float)
    manchas = np.clip((ruido(PLANTA, 26, s + 1) - 0.52) * 5, 0, 1) * (0.55 + 0.45 * ruido(PLANTA, 3, s + 2))
    k = (manchas * verde(np.asarray(im, dtype=float)[..., :3]) * 0.78)[..., None]
    return Image.fromarray(np.dstack([a[..., :3] * (1 - k) + np.array([240, 241, 234.0]) * k, a[..., 3]]).astype('uint8'), 'RGBA')


def quemada(im, s):
    """Quemadura de sol: zonas blanqueadas con el borde tostado."""
    n = 0.75 * ruido(PLANTA, 30, s + 3) + 0.25 * ruido(PLANTA, 7, s + 4)
    tostada = virar(im, (150, 98, 48), np.clip((n - 0.5) * 6, 0, 1) * 0.85)
    # Con el brillo de la hoja, así se siguen viendo las nervaduras.
    return virar_sobre(im, tostada, (232, 214, 160), np.clip((n - 0.6) * 6, 0, 1) * 0.9)


def virar_sobre(original, im, tono, fuerza):
    a = np.asarray(im, dtype=float)
    o = np.asarray(original, dtype=float)[..., :3]
    brillo = (o @ [0.3, 0.59, 0.11])[..., None] / 255
    k = (verde(o) * fuerza)[..., None]
    nuevo = np.clip(np.array(tono, dtype=float) * (0.55 + 1.0 * brillo), 0, 255)
    return Image.fromarray(np.dstack([a[..., :3] * (1 - k) + nuevo * k, a[..., 3]]).astype('uint8'), 'RGBA')


def con_plaga(im, s):
    """Hojas comidas y colonias de pulgones."""
    g = np.random.default_rng(s + 5)
    base = virar(im, (214, 186, 74), 0.4 * ruido(PLANTA, 46, s))
    hoja = verde(np.asarray(im, dtype=float)[..., :3]) * (np.asarray(im)[..., 3] > 220)
    hoja[: int(PLANTA * 0.06)] = 0
    hoja[int(PLANTA * 0.86):] = 0
    ys, xs = np.nonzero(hoja > 0.8)
    q = 4
    agujeros = Image.new('L', (PLANTA * q, PLANTA * q), 0)
    d = ImageDraw.Draw(agujeros)
    for i in g.choice(len(ys), 34):
        x, y, r = xs[i] * q, ys[i] * q, g.uniform(3, 7.5) * q
        d.polygon([(x + np.cos(t) * r * g.uniform(0.7, 1.15), y + np.sin(t) * r * g.uniform(0.6, 1)) for t in np.linspace(0, 6.28, 11)[:-1]], fill=255)
    chico = agujeros.resize(im.size, Image.LANCZOS)
    borde = np.asarray(chico.filter(ImageFilter.MaxFilter(5)), dtype=float)[..., None] / 255 * 0.7
    a = np.asarray(base, dtype=float)
    o = Image.fromarray(np.dstack([a[..., :3] * (1 - borde) + np.array([112, 82, 40.0]) * borde, a[..., 3]]).astype('uint8'), 'RGBA')
    o.putalpha(ImageChops.multiply(o.getchannel('A'), ImageChops.invert(chico)))
    bichos = Image.new('RGBA', (PLANTA * q, PLANTA * q), (0, 0, 0, 0))
    d = ImageDraw.Draw(bichos)
    for i in g.choice(len(ys), 9):
        for _ in range(g.integers(5, 10)):
            x, y = (xs[i] + g.normal(0, 7)) * q, (ys[i] + g.normal(0, 7)) * q
            r = g.uniform(1.9, 2.9) * q
            d.ellipse((x - r, y - r * 0.72, x + r, y + r * 0.72), fill=(38, 34, 26, 255))
            d.ellipse((x - r * 0.45, y - r * 0.5, x + r * 0.1, y - r * 0.1), fill=(120, 118, 92, 255))
    o.alpha_composite(bichos.resize(im.size, Image.LANCZOS))
    return o


for f in FONDOS:
    im = Image.open(ORIGEN / f'fondo-{f}.png').convert('RGB').resize((828, 2484), Image.LANCZOS)
    guardar(im, f'niveles/{f}', 68)

for r, ancho, alto in (('maceta', 80, 82), ('cajon', 122, 104)):
    for estado in ('normal', 'seca', 'empapada'):
        recipiente(f'{r}-{estado}', f'recipientes/{r}-{estado}', ancho, 143 if r == 'maceta' else 146, alto, pie_sombra=0.72, rombo=0 if r == 'maceta' else 0.56)
recipiente('cercado', 'recipientes/cercado', 130, 145, rombo=0.58)
recipiente('futura', 'recipientes/futura', 130, 87, 82, cuadro=(140, 92), rombo=0.5)

guardar(con_sombra(planta('brote'), 0.3), 'cultivos/brote')
for s, c in enumerate(CULTIVOS):
    semilla = 100 + s * 17
    ancho = {'lechuga': 0.62, 'rabanito': 0.8, 'arveja': 0.5}.get(c, 0.34)
    joven = planta(f'{c}-joven')
    lista = planta(f'{c}-lista', 0.12 if c == 'rabanito' else 0)
    estados = {'joven': joven, 'lista': lista, 'pasada': pasada(lista, semilla), 'amarilla': amarilla(joven, semilla), 'hongo': con_hongo(joven, semilla), 'quemada': quemada(joven, semilla), 'plaga': con_plaga(joven, semilla)}
    if (ORIGEN / f'{c}-apical.png').exists():
        estados['apical'] = planta(f'{c}-apical')
    for e, im in estados.items():
        guardar(con_sombra(im, ancho), f'cultivos/{c}-{e}', 76)
