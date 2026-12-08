#!/usr/bin/env python3
"""Original pixel-art asset generator for DECODIFY: THE LAST FERRY.

Every image the game ships with is drawn here, programmatically, so the whole
art direction (palette, outlines, dithering, light direction) stays consistent
and 100% license-clean. Run from the repo root:

    python3 scripts/generate_assets.py

Output goes to public/assets/ (loaded by PreloadScene).
Style: chunky pixel art. Backgrounds are painted at half resolution and
upscaled 2x with nearest-neighbour for a deliberate chunky look; sprites are
painted 1:1.
"""

from PIL import Image, ImageDraw
import math
import os
import random

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "assets")
os.makedirs(OUT, exist_ok=True)

# ---------------------------------------------------------------- palette
RIVER_BLUE = (16, 42, 56)      # #102A38 deep river blue
MANGROVE = (35, 76, 64)        # #234C40 mangrove green
FOG = (145, 181, 177)          # #91B5B1 winter fog
PADDY = (115, 150, 77)         # #73964D paddy green
SUNLIGHT = (245, 196, 126)     # #F5C47E warm sunlight
LANTERN = (232, 185, 130)      # #E8B982 lantern gold
PAPER = (248, 233, 204)        # #F8E9CC warm paper
TERRA = (166, 84, 60)          # #A6543C terracotta
CORAL = (211, 107, 90)         # #D36B5A hazard coral
NIGHT = (40, 40, 66)           # #282842 night purple

INK = (24, 20, 18)            # outline ink
SKIN = (222, 172, 124)         # warm skin
SKIN_D = (178, 122, 82)        # skin shade
WHITE = (255, 253, 246)


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def shade(c, f):
    """f<1 darkens, f>1 lightens (clamped)."""
    if f <= 1:
        return tuple(int(round(v * f)) for v in c)
    return tuple(int(round(255 - (255 - v) * (2 - f))) for v in c)


BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
]


def vgrad(draw, w, h, y0, y1, top, bottom, step=2):
    """Vertical dithered gradient band from y0 to y1 (pixel-art banding)."""
    span = max(1, y1 - y0)
    for y in range(y0, y1, step):
        t = (y - y0) / span
        base = lerp(top, bottom, t)
        for x in range(0, w, 2):
            d = BAYER[(y // step) % 4][(x // 2) % 4] / 16.0
            col = lerp(top, bottom, min(1.0, max(0.0, t - 0.06 + d * 0.12)))
            draw.rectangle([x, y, x + 1, y + step - 1, ], fill=col)
        _ = base  # kept for clarity


def px(draw, x, y, c):
    draw.point((x, y), fill=c)


def rect(d, x, y, w, h, c):
    d.rectangle([x, y, x + w - 1, y + h - 1], fill=c)


def orect(d, x, y, w, h, c, o=INK):
    """Filled rect with 1px outline."""
    d.rectangle([x, y, x + w - 1, y + h - 1], fill=c, outline=o)


def ell(d, cx, cy, rx, ry, c):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=c)


def oell(d, cx, cy, rx, ry, c, o=INK):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=c, outline=o)


def poly(d, pts, c):
    d.polygon(pts, fill=c)


def bird(d, x, y, c, s=1):
    d.line([(x - 3 * s, y), (x - 1, y - 2 * s)], fill=c)
    d.line([(x - 1, y - 2 * s), (x + 1, y - s // 2)], fill=c)
    d.line([(x + 1, y - s // 2), (x + 3 * s, y)], fill=c)


def dither_band(d, x, y, w, h, c1, c2, t=0.5):
    """Checker blend between two colors."""
    for j in range(h):
        for i in range(w):
            if (i + j) % 2 == 0:
                d.point((x + i, y + j), fill=lerp(c1, c2, t))


def grain(L, seed=1, strength=0.06, y0=0):
    """Sprinkle 1px pixel-art noise over a layer so flat areas stop looking vector."""
    rng = random.Random(seed)
    d = L.d
    for i in range(L.w * L.h // 14):
        x, y = rng.randrange(L.w), rng.randrange(y0, L.h)
        c = L.img.getpixel((x, y))
        if len(c) < 3:
            continue
        f = 1 + strength if rng.random() < 0.5 else 1 - strength
        d.point((x, y), fill=(int(c[0]*f), int(c[1]*f), int(c[2]*f), 255))


# ------------------------------------------------- seamless layer helpers
class Layer:
    """A half-res layer canvas that wraps horizontally (seamless tiling)."""

    def __init__(self, w=480, h=270):
        self.w, self.h = w, h
        self.img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)

    def wrap(self, fn, x):
        """Run fn(draw, x) at x and its wrapped copies."""
        fn(self.d, x)
        if x < 160:
            fn(self.d, x + self.w)
        if x > self.w - 160:
            fn(self.d, x - self.w)

    def save(self, name, scale=2):
        img = self.img
        if scale != 1:
            img = img.resize((self.w * scale, self.h * scale), Image.NEAREST)
        img.save(os.path.join(OUT, name))
        print("wrote", name, img.size)

    def save_1x(self, name):
        self.img.save(os.path.join(OUT, name))
        print("wrote", name, self.img.size)


# ============================================================ VILLAGE (1-1)
def village_far():
    L = Layer()
    d = L.d
    vgrad(d, L.w, L.h, 0, 150, lerp(SUNLIGHT, (250, 224, 168), 0.5), FOG)
    vgrad(d, L.w, L.h, 150, 210, FOG, lerp(FOG, PADDY, 0.55))
    # morning sun upper-left with halo
    ell(d, 84, 52, 26, 26, lerp(SUNLIGHT, PAPER, 0.45))
    ell(d, 84, 52, 18, 18, PAPER)
    for r in (34, 42):
        for a in range(0, 360, 6):
            x = 84 + r * math.cos(math.radians(a))
            y = 52 + r * math.sin(math.radians(a))
            if 0 <= x < L.w and 0 <= y < L.h:
                px(d, x, y, lerp(SUNLIGHT, FOG, 0.35))
    # distant tree line silhouette in fog
    far_trees = lerp(FOG, MANGROVE, 0.45)
    for x in range(-10, L.w + 20, 26):
        def tree(dd, xx):
            ell(dd, xx, 168, 16, 20, far_trees)
            if xx % 52 < 26:
                dd.rectangle([xx - 1, 168, xx + 1, 190], fill=far_trees)
        L.wrap(tree, x)
    # distant paddy shimmer + footpath band
    rect(d, 0, 190, L.w, 20, lerp(FOG, PADDY, 0.72))
    rect(d, 0, 210, L.w, 60, lerp(PADDY, FOG, 0.18))
    for x in range(0, L.w, 7):
        for y in range(192, 246, 5):
            if (x // 7 + y // 5) % 4 == 0:
                px(d, x, y, lerp(PADDY, SUNLIGHT, 0.5))
    # birds
    for bx, by in [(210, 60), (232, 70), (262, 56), (330, 66), (352, 74)]:
        bird(d, bx, by, lerp(INK, FOG, 0.4))
    L.save("bg-village-far.png")
    return L


def village_mid():
    L = Layer()
    d = L.d
    # paddy fields with young green
    rect(d, 0, 0, L.w, 40, shade(PADDY, 0.92))
    for y in range(40, 70, 2):
        rect(d, 0, y, L.w, 2, lerp(PADDY, shade(PADDY, 1.15), (y - 40) / 30.0))
    # paddy rows (perspective-ish horizontal dashes)
    for y in range(46, 70, 6):
        for x in range((y * 3) % 10, L.w, 10):
            d.point((x, y), fill=shade(PADDY, 1.25))
            d.point((x + 1, y + 1), fill=shade(PADDY, 0.8))
    # ground band
    rect(d, 0, 70, L.w, L.h - 70, shade(PADDY, 0.75))
    # dirt footpath
    rect(d, 0, 150, L.w, 18, lerp(TERRA, SUNLIGHT, 0.25))
    rect(d, 0, 150, L.w, 2, shade(TERRA, 1.3))
    for x in range(0, L.w, 13):
        for y in range(153, 166, 3):
            if (x + y) % 2:
                px(d, x, y, TERRA)

    rng = random.Random(11)

    def house(dd, x, big=True):
        w, h = (46, 26) if big else (34, 20)
        y = 128 if big else 134
        # bamboo-post base
        rect(dd, x, y + h, w, 3, shade(TERRA, 0.6))
        # walls: warm mud plaster + jali window
        orect(dd, x, y, w, h, lerp(PAPER, TERRA, 0.35))
        rect(dd, x + 6, y + 8, 10, 9, shade(INK, 3))
        rect(dd, x + 6, y + 8, 10, 2, LANTERN)
        # corrugated tin roof (slightly overhanging, ridged)
        roof = lerp(PAPER, FOG, 0.35)
        roof_d = shade(roof, 0.72)
        poly(dd, [(x - 5, y), (x + w // 2, y - 12), (x + w + 5, y)], roof)
        for i in range(-4, w + 5, 4):
            dline = [(x + i, y - 1), (x + i + 2, y - 11 - (0 if i < w // 2 else 0))]
            dd.line(dline, fill=roof_d)
        dd.polygon([(x - 5, y), (x + w // 2, y - 12), (x + w + 5, y)], outline=INK)
        # door
        rect(dd, x + w - 18, y + 10, 9, h - 10, shade(TERRA, 0.55))

    def palm(dd, x, y, s=1):
        trunk = shade(TERRA, 0.75)
        for i in range(9):
            dd.rectangle([x - 1 + (i // 3), y - i * 3, x + (i // 3), y - i * 3 + 3], fill=trunk)
        cx, cy = x, y - 28
        for a in range(-150, -30, 24):
            ex = cx + 16 * math.cos(math.radians(a)) * s
            ey = cy + 9 * math.sin(math.radians(a)) * s
            dd.line([(cx, cy), (ex, ey)], fill=shade(PADDY, 1.1), width=2)
            dd.line([(ex, ey), (ex + 2, ey + 4)], fill=PADDY)

    def banana(dd, x, y, s=1):
        for a in range(50, 132, 18):
            ex = x + 14 * math.cos(math.radians(a)) * s
            ey = y - 16 * math.sin(math.radians(a)) * s
            dd.ellipse([min(x, ex) - 3, min(y - 8, ey) - 2, max(x, ex) + 2, max(y, ey) + 3],
                       fill=lerp(PADDY, MANGROVE, 0.25))

    for x in [30, 150, 262, 386, 630 - 480]:
        L.wrap(lambda dd, xx: house(dd, xx, big=(xx % 90 < 45)), x)
    for x in [90, 205, 330, 445]:
        L.wrap(lambda dd, xx: palm(dd, xx, 150, 1.0 if xx % 120 else 0.8), x)
    for x in [60, 120, 240, 300, 420, 470]:
        L.wrap(lambda dd, xx: banana(dd, xx, 158), x)
    L.save("bg-village-mid.png")
    return L


def village_near():
    L = Layer()
    d = L.d
    base = shade(PADDY, 0.68)
    rect(d, 0, 0, L.w, L.h, base)
    # grass texture
    rng = random.Random(5)
    for i in range(900):
        x, y = rng.randrange(L.w), rng.randrange(L.h)
        px(d, x, y, shade(PADDY, 0.85 if (x + y) % 3 else 1.05))
    # pond with reflection
    def pond(dd, x):
        poly(dd, [(x, 208), (x + 70, 200), (x + 100, 220), (x + 60, 240), (x + 14, 236)], lerp(RIVER_BLUE, FOG, 0.45))
        for i in range(6):
            yy = 210 + i * 5
            dd.line([(x + 18 + i, yy), (x + 50 - i, yy)], fill=lerp(SUNLIGHT, RIVER_BLUE, 0.4))
    L.wrap(pond, 120)
    L.wrap(pond, 330)

    # bamboo fence
    def fence(dd, x):
        for i in range(6):
            rect(dd, x + i * 9, 176, 3, 26, lerp(LANTERN, TERRA, 0.45))
            px(dd, x + i * 9, 178, shade(LANTERN, 1.2))
        dd.line([(x, 182), (x + 52, 182)], fill=lerp(LANTERN, TERRA, 0.6), width=2)
        dd.line([(x, 194), (x + 52, 194)], fill=lerp(LANTERN, TERRA, 0.6), width=2)
    for x in range(0, L.w + 60, 60):
        L.wrap(fence, x)

    # household props: pots + clothesline with laundry
    def pots(dd, x):
        oell(dd, x, 226, 7, 5, TERRA)
        oell(dd, x + 16, 230, 5, 4, shade(TERRA, 1.25))
    L.wrap(pots, 210)

    def clothes(dd, x):
        dd.line([(x, 150), (x + 64, 150)], fill=INK, width=1)
        for i, c in enumerate([CORAL, PAPER, FOG, lerp(RIVER_BLUE, FOG, 0.4)]):
            poly(dd, [(x + 8 + i * 14, 151), (x + 17 + i * 14, 151), (x + 14 + i * 14, 168)], c)
    L.wrap(clothes, 30)
    L.wrap(clothes, 270)

    # banana near
    def banana_big(dd, x):
        for a in range(40, 140, 14):
            ex = x + 20 * math.cos(math.radians(a))
            ey = 60 - 24 * math.sin(math.radians(a))
            dd.ellipse([min(x, ex) - 5, min(60, ey) - 3, max(x, ex) + 4, max(60, ey) + 5],
                       fill=lerp(PADDY, MANGROVE, 0.18))
            dd.ellipse([min(x, ex) - 3, min(60, ey) - 2, max(x, ex) + 2, max(60, ey) + 3],
                       fill=shade(PADDY, 1.12))
    L.wrap(banana_big, 420)
    # grass tufts + wildflowers over the field
    rng2 = random.Random(17)
    for i in range(150):
        x, y = rng2.randrange(L.w), rng2.randrange(40, L.h)
        if rng2.random() < 0.55:
            d.line([(x, y), (x, y - 3)], fill=shade(PADDY, 1.18))
            d.line([(x, y), (x - 2, y - 2)], fill=shade(PADDY, 0.9))
        elif rng2.random() < 0.5:
            px(d, x, y, [CORAL, PAPER, SUNLIGHT][rng2.randrange(3)])
    # ducks on the pond
    def duck(dd, x, y):
        ell(dd, x, y, 5, 3, PAPER)
        oell(dd, x + 5, y - 3, 3, 2, PAPER)
        px(dd, x + 6, y - 3, INK); px(dd, x + 7, y - 4, CORAL)
        dd.line([(x - 5, y + 1), (x - 8, y + 3)], fill=CORAL, width=1)
    L.wrap(lambda dd, xx: duck(dd, xx, 224), 150)
    L.wrap(lambda dd, xx: duck(dd, xx, 232), 368)
    # hay bundles
    def hay(dd, x):
        oell(dd, x, 238, 7, 5, LANTERN)
        dd.line([(x - 5, 236), (x + 5, 240)], fill=shade(TERRA, 0.8))
        dd.line([(x - 5, 240), (x + 5, 236)], fill=shade(TERRA, 0.8))
    for x in [70, 250, 420]:
        L.wrap(hay, x)
    grain(L, seed=23, strength=0.05)
    L.save("bg-village-near.png")
    return L


# ============================================================= BAZAAR (1-2)
def bazaar_far():
    L = Layer()
    d = L.d
    vgrad(d, L.w, L.h, 0, 120, lerp(PAPER, SUNLIGHT, 0.35), SUNLIGHT)
    vgrad(d, L.w, L.h, 120, 180, SUNLIGHT, lerp(SUNLIGHT, CORAL, 0.35))
    # afternoon sun
    ell(d, 368, 66, 22, 22, lerp(SUNLIGHT, PAPER, 0.4))
    ell(d, 368, 66, 15, 15, PAPER)
    # Khulna town silhouette: blocks + mosque dome + minaret + water tanks
    town = lerp(RIVER_BLUE, FOG, 0.35)
    rect(d, 0, 150, L.w, 60, town)
    for x in range(10, L.w, 42):
        h = 18 + (x * 7 % 26)
        rect(d, x, 150 - h, 30, h, shade(town, 1.1))
        for wx in range(x + 5, x + 26, 8):
            if (wx // 8 + x) % 3:
                rect(d, wx, 150 - h + 5, 3, 4, lerp(SUNLIGHT, town, 0.5))
    def mosque(dd, x):
        ell(dd, x, 140, 20, 14, shade(town, 1.15))
        rect(dd, x - 14, 140, 28, 12, shade(town, 1.15))
        dd.line([(x - 26, 156), (x - 26, 118)], fill=shade(town, 1.15), width=3)
        ell(dd, x - 26, 116, 2, 3, shade(town, 1.15))
        dd.line([(x + 26, 156), (x + 26, 122)], fill=shade(town, 1.15), width=3)
        ell(dd, x + 26, 120, 2, 3, shade(town, 1.15))
    L.wrap(mosque, 140)
    for x, y in [(90, 56), (120, 68), (300, 62), (326, 74)]:
        bird(d, x, y, lerp(INK, TOWN := town, 0.5))
    # warm haze band + ground
    dither_band(d, 0, 176, L.w, 10, town, lerp(CORAL, TERRA, 0.5), 0.5)
    rect(d, 0, 186, L.w, L.h - 186, lerp(TERRA, SUNLIGHT, 0.2))
    L.save("bg-bazaar-far.png")
    return L


def bazaar_mid():
    L = Layer()
    d = L.d
    rect(d, 0, 0, L.w, L.h, lerp(TERRA, SUNLIGHT, 0.2))
    # dusty ground
    rng = random.Random(7)
    for i in range(700):
        x, y = rng.randrange(L.w), rng.randrange(60, L.h)
        px(d, x, y, lerp(TERRA, SUNLIGHT, rng.random() * 0.5))

    AWNINGS = [CORAL, LANTERN, lerp(RIVER_BLUE, FOG, 0.5), shade(PADDY, 1.2)]

    def stall(dd, x, variant):
        w, h = 58, 40
        y = 96
        # counter
        orect(dd, x, y + 14, w, 22, shade(TERRA, 0.85))
        rect(dd, x + 2, y + 14, w - 4, 4, shade(TERRA, 1.2))
        # striped awning
        c1, c2 = AWNINGS[variant % 4], PAPER
        for i in range(7):
            cc = c1 if i % 2 == 0 else c2
            poly(dd, [(x - 6 + i * 10, y - 8), (x + 4 + i * 10, y - 8), (x + 6 + i * 10, y + 6), (x - 4 + i * 10, y + 6)], cc)
        dd.line([(x - 6, y - 8), (x + 64, y - 8)], fill=INK)
        dd.line([(x - 6, y + 6), (x + 64, y + 6)], fill=INK)
        # posts
        rect(dd, x + 1, y + 6, 2, 10, shade(TERRA, 0.6))
        rect(dd, x + w - 3, y + 6, 2, 10, shade(TERRA, 0.6))
        # goods on the counter: baskets
        for b in range(3):
            bx = x + 8 + b * 16
            oell(dd, bx, y + 12, 6, 3, lerp(LANTERN, TERRA, 0.4))
            for g in range(3):
                px(dd, bx - 3 + g * 3, y + 9, shade(PADDY, 1.15) if b else CORAL)
        # hanging signboard (text rendered at runtime)
        orect(dd, x + 16, y + 18, 26, 8, PAPER)

    def rickshaw(dd, x):
        y = 150
        # hooded cycle rickshaw silhouette-ish, decorated
        oell(dd, x + 8, y + 14, 7, 7, INK)      # wheel
        oell(dd, x + 8, y + 14, 3, 3, shade(INK, 3))
        oell(dd, x + 30, y + 14, 7, 7, INK)
        poly(dd, [(x, y + 2), (x + 16, y - 8), (x + 28, y), (x + 24, y + 6), (x + 4, y + 8)], CORAL)
        for i in range(3):
            dd.line([(x + 2, y + 4 + i), (x + 22, y + 3 + i)], fill=shade(CORAL, 1.2))
        dd.line([(x + 30, y + 10), (x + 38, y + 6)], fill=INK)
        ell(dd, x + 40, y + 5, 2, 2, LANTERN)

    for i, x in enumerate([16, 118, 224, 330, 436]):
        L.wrap(lambda dd, xx, v=i: stall(dd, xx, v), x)
    L.wrap(rickshaw, 70)
    L.wrap(rickshaw, 300)
    # pennant strings across the top
    def pennants(dd, x):
        dd.line([(x, 10), (x + 60, 10)], fill=INK)
        for i in range(6):
            c = [CORAL, PAPER, shade(PADDY, 1.25), LANTERN][i % 4]
            poly(dd, [(x + 6 + i * 10, 10), (x + 11 + i * 10, 10), (x + 8 + i * 10, 17)], c)
    for x in range(0, L.w + 60, 60):
        L.wrap(pennants, x)
    L.save("bg-bazaar-mid.png")
    return L


def bazaar_near():
    L = Layer()
    d = L.d
    rect(d, 0, 0, L.w, L.h, lerp(TERRA, SUNLIGHT, 0.12))
    rng = random.Random(3)
    for i in range(800):
        x, y = rng.randrange(L.w), rng.randrange(L.h)
        px(d, x, y, lerp(TERRA, PAPER, rng.random() * 0.4))

    def bench(dd, x):
        y = 190
        orect(dd, x, y, 44, 5, lerp(LANTERN, TERRA, 0.3))
        rect(dd, x + 2, y + 5, 3, 12, shade(TERRA, 0.7))
        rect(dd, x + 39, y + 5, 3, 12, shade(TERRA, 0.7))
    L.wrap(bench, 40)
    L.wrap(bench, 300)

    def baskets(dd, x):
        for i in range(3):
            oell(dd, x + i * 18, 214, 8, 5, lerp(LANTERN, TERRA, 0.35))
            for j in range(4):
                px(dd, x + i * 18 - 4 + j * 3, 210, shade(PADDY, 1.2) if i % 2 else CORAL)
    L.wrap(baskets, 150)
    L.wrap(baskets, 380)

    def tea_stall(dd, x):
        # Cha Mama's corner stall: kettle + glass pyramid + hanging scale
        y = 96
        orect(dd, x, y, 52, 46, shade(TERRA, 0.9))
        rect(dd, x + 3, y + 3, 46, 4, shade(TERRA, 1.25))
        # kettle
        oell(dd, x + 14, y + 24, 7, 6, PAPER)
        dd.line([(x + 20, y + 22), (x + 26, y + 16)], fill=PAPER, width=2)
        ell(dd, x + 9, y + 26, 2, 2, PAPER)
        # steam
        for i in range(3):
            dd.line([(x + 12 + i * 2, y + 12 - i * 3), (x + 13 + i * 2, y + 9 - i * 3)], fill=FOG)
        # glass pyramid
        for r in range(3):
            for c in range(3 - r):
                oell(dd, x + 32 + r * 5 + c * 5 - r * 2, y + 38 - r * 6, 2, 3, lerp(FOG, PAPER, 0.3))
        # hanging scale
        dd.line([(x + 44, y + 4), (x + 44, y + 12)], fill=INK)
        dd.line([(x + 38, y + 12), (x + 50, y + 12)], fill=INK)
        oell(dd, x + 38, y + 15, 3, 2, INK)
        oell(dd, x + 50, y + 15, 3, 2, INK)
    L.wrap(tea_stall, 200)

    def plants(dd, x):
        orect(dd, x, 226, 10, 10, TERRA)
        for i in range(5):
            dd.line([(x + 5, 226), (x + 5 - 6 + i * 3, 212 - (i % 2) * 4)], fill=shade(PADDY, 1.2), width=2)
    for x in [90, 264, 450]:
        L.wrap(plants, x)

    def crates(dd, x):
        orect(dd, x, 216, 18, 14, lerp(LANTERN, TERRA, 0.4))
        dd.line([(x, 223), (x + 18, 223)], fill=shade(TERRA, 0.7))
        dd.line([(x + 9, 216), (x + 9, 230)], fill=shade(TERRA, 0.7))
    L.wrap(crates, 106)
    L.wrap(crates, 342)

    def sacks(dd, x):
        oell(dd, x, 226, 8, 8, lerp(PADDY, LANTERN, 0.35))
        oell(dd, x + 10, 229, 7, 6, lerp(CORAL, TERRA, 0.3))
        px(dd, x - 3, 220, TERRA); px(dd, x + 12, 224, TERRA)
    L.wrap(sacks, 60)
    L.wrap(sacks, 234)
    L.wrap(sacks, 412)

    def bulbs(dd, x):
        dd.line([(x, 40), (x + 40, 40)], fill=INK)
        for i in range(4):
            oell(dd, x + 6 + i * 10, 44, 2, 2, PAPER if i % 2 else LANTERN)
            ell(dd, x + 6 + i * 10, 47, 4, 3, lerp(LANTERN, (200, 120, 60), 0.5))
    L.wrap(bulbs, 30)
    L.wrap(bulbs, 190)
    grain(L, seed=41, strength=0.05, y0=30)
    L.save("bg-bazaar-near.png")
    return L


# ======================================================= RIVER / RUPSHA (1-3)
def river_far():
    L = Layer()
    d = L.d
    # sunset to blue-hour sky
    vgrad(d, L.w, L.h, 0, 90, RIVER_BLUE, lerp(NIGHT, RIVER_BLUE, 0.4))
    vgrad(d, L.w, L.h, 90, 140, lerp(NIGHT, RIVER_BLUE, 0.4), TERRA)
    vgrad(d, L.w, L.h, 140, 178, TERRA, SUNLIGHT)
    # low sun
    ell(d, 150, 170, 30, 20, lerp(SUNLIGHT, PAPER, 0.5))
    ell(d, 150, 170, 20, 13, PAPER)
    for a in range(0, 360, 5):
        x = 150 + 38 * math.cos(math.radians(a))
        y = 170 + 26 * math.sin(math.radians(a))
        if 0 <= x < L.w:
            px(d, x, y, lerp(SUNLIGHT, CORAL, 0.4))
    # opposite bank silhouette with tiny lights
    bank = lerp(RIVER_BLUE, INK, 0.25)
    rect(d, 0, 178, L.w, 16, bank)
    for x in range(0, L.w, 9):
        h = 2 + (x * 13 % 7)
        rect(d, x, 178 - h, 9, h, bank)
        if x % 27 < 9:
            px(d, x + 3, 176, LANTERN)
            px(d, x + 4, 177, LANTERN)
    # water below the far bank so the whole layer reads on its own
    water = lerp(RIVER_BLUE, CORAL, 0.18)
    rect(d, 0, 194, L.w, L.h - 194, water)
    for y in range(196, L.h, 4):
        for x in range((y % 8), L.w, 8):
            px(d, x, y, lerp(RIVER_BLUE, SUNLIGHT, 0.35 if (x + y) % 3 else 0.55))
    # boats with sails
    def boat(dd, x, y, s):
        poly(dd, [(x, y), (x + 14 * s, y), (x + 10 * s, y + 4 * s), (x + 3 * s, y + 4 * s)], INK)
        poly(dd, [(x + 5 * s, y), (x + 5 * s, y - 10 * s), (x + 12 * s, y)], lerp(FOG, PAPER, 0.4))
    L.wrap(lambda dd, xx: boat(dd, xx, 190, 1.0), 60)
    L.wrap(lambda dd, xx: boat(dd, xx, 200, 0.7), 210)
    # birds
    for x, y in [(90, 60), (110, 70), (330, 56), (352, 66)]:
        bird(d, x, y, INK)
    L.save("bg-river-far.png")
    return L


def river_mid():
    L = Layer()
    d = L.d
    # broad water with sunset reflection column
    rect(d, 0, 0, L.w, L.h, lerp(RIVER_BLUE, FOG, 0.18))
    for y in range(0, L.h, 3):
        t = y / L.h
        base = lerp(lerp(RIVER_BLUE, FOG, 0.05), lerp(RIVER_BLUE, CORAL, 0.35), t)
        for x in range(0, L.w, 3):
            d.point((x, y), fill=base)
    # shimmer bands
    rng = random.Random(21)
    for i in range(90):
        y = rng.randrange(L.h)
        x = rng.randrange(L.w)
        w = rng.randrange(8, 26)
        c = lerp(SUNLIGHT, FOG, rng.random() * 0.8)
        d.line([(x, y), (min(x + w, L.w), y)], fill=c)
    # sun reflection column
    for y in range(0, L.h, 2):
        for x in range(150 - 26, 150 + 26, 3):
            if (x + y) % 5 < 2:
                px(d, x, y, lerp(SUNLIGHT, PAPER, 0.5))
    # moored country boats near the far bank
    def moored(dd, x):
        y = 30
        poly(dd, [(x, y), (x + 26, y), (x + 21, y + 6), (x + 4, y + 6)], shade(INK, 2))
        poly(dd, [(x + 10, y), (x + 10, y - 12), (x + 20, y)], lerp(FOG, PAPER, 0.3))
        dd.line([(x + 4, y + 6), (x + 21, y + 6)], fill=LANTERN)
    L.wrap(moored, 80)
    L.wrap(moored, 330)
    L.save("bg-river-mid.png")
    return L


def river_near():
    L = Layer()
    d = L.d
    rect(d, 0, 0, L.w, L.h, lerp(RIVER_BLUE, FOG, 0.3))
    rng = random.Random(9)
    for i in range(500):
        x, y = rng.randrange(L.w), rng.randrange(L.h)
        d.line([(x, y), (x + rng.randrange(4, 14), y)], fill=lerp(FOG, RIVER_BLUE, rng.random() * 0.6))

    def post(dd, x):
        """Weathered mooring post with rope + lantern."""
        y = 60
        orect(dd, x, y, 8, 88, shade(TERRA, 0.7))
        rect(dd, x + 1, y + 2, 2, 84, shade(TERRA, 1.05))
        # rope arc to the left
        for i in range(14):
            px(dd, x - 4 - i * 3, y + 8 + int(8 * math.sin(i / 13.0 * math.pi)), shade(LANTERN, 0.8))
        # lantern on the post
        orect(dd, x - 2, y - 14, 12, 14, INK)
        rect(dd, x, y - 12, 8, 10, LANTERN)
        rect(dd, x + 2, y - 10, 4, 6, PAPER)
        ell(dd, x + 4, y - 16, 6, 6, lerp(LANTERN, SUNLIGHT, 0.4))
        px(dd, x + 4, y - 22, PAPER)
    L.wrap(post, 40)
    L.wrap(post, 200)
    L.wrap(post, 360)

    def reeds(dd, x):
        for i in range(5):
            xx = x + i * 5
            dd.line([(xx, L.h), (xx + (i - 2), 200)], fill=lerp(PADDY, MANGROVE, 0.4), width=2)
            ell(dd, xx + (i - 2), 198, 2, 5, shade(PADDY, 1.1))
    for x in [0, 44, 120, 168, 300, 344, 440]:
        L.wrap(reeds, x)

    def barrel(dd, x):
        orect(dd, x, 214, 14, 16, shade(TERRA, 0.85))
        dd.line([(x, 218), (x + 14, 218)], fill=shade(TERRA, 0.6))
        dd.line([(x, 226), (x + 14, 226)], fill=shade(TERRA, 0.6))
        ell(dd, x + 7, 214, 6, 2, lerp(FOG, PAPER, 0.4))
    L.wrap(barrel, 250)

    def net(dd, x):
        for i in range(4):
            dd.line([(x, 196), (x + 30, 204 + i * 8)], fill=shade(LANTERN, 0.75))
        for j in range(4):
            dd.line([(x + j * 8, 199 + j * 2), (x + j * 8 + 8, 232)], fill=shade(LANTERN, 0.6))
    L.wrap(net, 176)
    grain(L, seed=51, strength=0.05)
    L.save("bg-river-near.png")
    return L


# ============================================= FOREST / SUNDARBANS (1-4)
def forest_far():
    L = Layer()
    d = L.d
    vgrad(d, L.w, L.h, 0, 130, NIGHT, lerp(NIGHT, RIVER_BLUE, 0.5))
    vgrad(d, L.w, L.h, 130, 200, lerp(NIGHT, RIVER_BLUE, 0.5), lerp(MANGROVE, RIVER_BLUE, 0.35))
    # stars
    rng = random.Random(31)
    for i in range(150):
        x, y = rng.randrange(L.w), rng.randrange(0, 128)
        c = PAPER if rng.random() < 0.2 else lerp(PAPER, FOG, 0.4)
        px(d, x, y, c)
        if rng.random() < 0.18:
            px(d, x + 1, y, c); px(d, x - 1, y, c); px(d, x, y + 1, c); px(d, x, y - 1, c)
    # moon
    oell(d, 392, 44, 14, 14, PAPER)
    ell(d, 398, 42, 4, 4, lerp(FOG, PAPER, 0.5))
    ell(d, 386, 50, 3, 3, lerp(FOG, PAPER, 0.5))
    ell(d, 400, 44, 22, 22, lerp(FOG, NIGHT, 0.45))
    # distant mangrove wall silhouette layers
    sil0 = lerp(lerp(MANGROVE, NIGHT, 0.55), FOG, 0.12)
    for x in range(0, L.w, 30):
        ell(d, x, 190, 24, 20, sil0)
    sil1 = lerp(MANGROVE, NIGHT, 0.45)
    for x in range(0, L.w, 22):
        ell(d, x, 200, 20, 24, sil1)
        d.rectangle([x - 2, 200, x + 2, 216], fill=sil1)
    rect(d, 0, 208, L.w, L.h - 208, sil1)
    # river channel glint
    for y in range(216, 232):
        for x in range((y * 7) % 11, L.w, 11):
            px(d, x, y, lerp(FOG, RIVER_BLUE, 0.35))
    # firefly specks in the far distance
    for i in range(10):
        x, y = (i * 53) % L.w, 180 + (i * 29) % 40
        px(d, x, y, lerp(LANTERN, SUNLIGHT, 0.4))
    L.save("bg-forest-far.png")
    return L


def forest_mid():
    L = Layer()
    d = L.d
    rect(d, 0, 0, L.w, L.h, lerp(MANGROVE, RIVER_BLUE, 0.3))
    # channel at the top of this layer
    rect(d, 0, 0, L.w, 26, lerp(RIVER_BLUE, NIGHT, 0.3))
    for x in range(0, L.w, 9):
        px(d, x, 12 + (x // 9) % 3, lerp(FOG, RIVER_BLUE, 0.3))
        px(d, x + 3, 18 + (x // 9) % 2, lerp(FOG, RIVER_BLUE, 0.3))

    def mangrove(dd, x, s=1.0):
        """Arching trunk with exposed stilt roots and canopy blob."""
        trunk = shade(MANGROVE, 0.72)
        root = shade(MANGROVE, 0.6)
        base = 232
        top = base - int(88 * s)
        cx = x + int(14 * s)
        dd.line([(x, base), (cx, top + 14), (cx + 8, top)], fill=trunk, width=max(3, int(4 * s)))
        # stilt roots
        for i, rx in enumerate(range(-2, 3)):
            dd.line([(cx, top + 30), (x + rx * int(16 * s), base)], fill=root, width=2)
        # canopy: layered blobs
        for i, (ox, oy, r) in enumerate([(-16, 0, 16), (6, -8, 18), (24, 2, 14), (-30, 8, 12)]):
            ell(dd, cx + int(ox * s), top + int(oy * s), int(r * s), int(r * s * 0.66),
                lerp(MANGROVE, PADDY, 0.10 + i * 0.04))
        # hanging vine
        dd.line([(cx - 10, top + 8), (cx - 10, top + 30)], fill=shade(MANGROVE, 0.5), width=1)

    for i, x in enumerate([30, 120, 215, 305, 400, 470]):
        s = 0.8 + ((i * 37) % 40) / 100.0
        L.wrap(lambda dd, xx, ss=s: mangrove(dd, xx, ss), x)
    # fireflies (static glow dots; runtime adds particles)
    rng = random.Random(4)
    for i in range(16):
        x, y = rng.randrange(L.w), rng.randrange(60, 220)
        ell(d, x, y, 1, 1, PAPER)
        ell(d, x, y, 2, 2, lerp(LANTERN, NIGHT, 0.55))
    L.save("bg-forest-mid.png")
    return L


def forest_near():
    L = Layer()
    d = L.d
    rect(d, 0, 0, L.w, L.h, shade(MANGROVE, 0.55))
    rng = random.Random(8)
    for i in range(600):
        x, y = rng.randrange(L.w), rng.randrange(L.h)
        px(d, x, y, shade(MANGROVE, 0.75 if rng.random() < 0.5 else 0.4))

    def root_arch(dd, x):
        for i, (dx, dy) in enumerate([(-26, 0), (-10, -8), (8, -9), (24, -1)]):
            dd.line([(x, 236), (x + dx, 236 - 26 + dy), (x + dx + 10, 236)], fill=shade(MANGROVE, 0.68), width=3)
        ell(dd, x, 232, 20, 8, shade(MANGROVE, 0.5))
    for x in [60, 150, 250, 340, 430]:
        L.wrap(root_arch, x)

    def lantern(dd, x):
        y = 96
        dd.line([(x, 60), (x, y - 10)], fill=shade(TERRA, 0.6), width=2)
        orect(dd, x - 6, y - 10, 12, 14, INK)
        rect(dd, x - 4, y - 8, 8, 10, LANTERN)
        rect(dd, x - 2, y - 6, 4, 6, PAPER)
        # warm glow pool
        ell(dd, x, y + 4, 16, 8, lerp(LANTERN, shade(MANGROVE, 0.4), 0.55))
        ell(dd, x, y + 4, 8, 4, lerp(LANTERN, shade(MANGROVE, 0.4), 0.25))
    for x in [80, 210, 330, 440]:
        L.wrap(lantern, x)

    def mushrooms(dd, x):
        for i in range(3):
            xx = x + i * 9
            orect(dd, xx, 232, 2, 4, PAPER)
            oell(dd, xx + 1, 231, 3, 2, CORAL if i % 2 else LANTERN)
            px(dd, xx, 230, PAPER)
    for x in [120, 290, 400]:
        L.wrap(mushrooms, x)

    # glow moss on the trunks
    rng3 = random.Random(19)
    for i in range(40):
        x, y = rng3.randrange(L.w), rng3.randrange(180, 230)
        px(d, x, y, lerp(MANGROVE, LANTERN, 0.55))
        px(d, x + 1, y, lerp(MANGROVE, LANTERN, 0.3))

    # boardwalk edge at the bottom
    rect(d, 0, 236, L.w, 34, shade(TERRA, 0.62))
    for x in range(0, L.w, 22):
        rect(d, x, 238, 18, 3, shade(TERRA, 0.8))
        rect(d, x, 244, 18, 3, shade(TERRA, 0.55))
    for x in range(0, L.w, 88):
        rect(d, x, 252, 6, 18, shade(TERRA, 0.45))
    grain(L, seed=61, strength=0.07, y0=30)
    L.save("bg-forest-near.png")
    return L


# ============================================================ TITLE ARTWORK
def title_art():
    """Cinematic 960x540 title illustration (drawn 480x270, upscaled)."""
    L = Layer()
    d = L.d
    # deep sunset sky
    vgrad(d, L.w, L.h, 0, 70, RIVER_BLUE, lerp(NIGHT, RIVER_BLUE, 0.45))
    vgrad(d, L.w, L.h, 70, 120, lerp(NIGHT, RIVER_BLUE, 0.45), lerp(CORAL, TERRA, 0.4))
    vgrad(d, L.w, L.h, 120, 158, lerp(CORAL, TERRA, 0.4), SUNLIGHT)
    ell(d, 150, 150, 34, 22, lerp(SUNLIGHT, PAPER, 0.5))
    ell(d, 150, 150, 22, 14, PAPER)
    for a in range(0, 360, 4):
        x, y = 150 + 44 * math.cos(math.radians(a)), 150 + 30 * math.sin(math.radians(a))
        if 0 <= x < L.w:
            px(d, x, y, lerp(SUNLIGHT, CORAL, 0.35))
    # water body first, so the ferry and banks layer on top
    rect(d, 0, 168, L.w, 102, lerp(RIVER_BLUE, CORAL, 0.25))
    for y in range(170, 266, 3):
        for x in range((y % 6), L.w, 6):
            px(d, x, y, lerp(RIVER_BLUE, SUNLIGHT, 0.3 if (x + y) % 4 else 0.5))
    # sun reflection column on water
    for y in range(172, 264, 2):
        for x in range(150 - 30, 150 + 30, 4):
            if (x + y) % 6 < 2:
                px(d, x, y, lerp(SUNLIGHT, PAPER, 0.45))
    # village silhouette on the left bank with lit windows
    bank = lerp(RIVER_BLUE, INK, 0.3)
    rect(d, 0, 168, 128, 40, bank)
    for i, (x, h) in enumerate([(14, 22), (44, 16), (72, 26), (102, 18)]):
        rect(d, x, 168 - h, 24, h, bank)
        poly(d, [(x - 3, 168 - h), (x + 12, 168 - h - 9), (x + 27, 168 - h)], bank)
        for w in range(2):
            rect(d, x + 5 + w * 9, 168 - h + 6, 4, 5, LANTERN if (i + w) % 2 else PAPER)
    # the ferry crossing, mid-river, lit up
    fx, fy = 268, 186
    orect(d, fx, fy, 78, 14, INK)
    rect(d, fx + 4, fy - 1, 70, 3, LANTERN)
    orect(d, fx + 22, fy - 16, 30, 16, shade(INK, 1.6))
    for i in range(3):
        rect(d, fx + 26 + i * 9, fy - 12, 5, 6, PAPER if i % 2 else LANTERN)
    ell(d, fx + 8, fy + 2, 3, 2, CORAL)
    ell(d, fx + 70, fy + 2, 3, 2, CORAL)
    # mast + pennant
    d.line([(fx + 60, fy - 16), (fx + 60, fy - 34)], fill=INK, width=2)
    poly(d, [(fx + 60, fy - 34), (fx + 72, fy - 31), (fx + 60, fy - 28)], CORAL)
    # ripple + reflection under ferry
    for i in range(5):
        y = fy + 16 + i * 4
        d.line([(fx + 18 - i * 2, y), (fx + 60 + i * 2, y)], fill=lerp(LANTERN, RIVER_BLUE, 0.3 + i * 0.12))
    # right bank: the ghat with lantern posts and hero
    rect(d, 352, 176, 128, 92, lerp(RIVER_BLUE, INK, 0.25))
    # warm path up the bank
    poly(d, [(352, 268), (480, 268), (480, 236), (352, 210)], lerp(TERRA, SUNLIGHT, 0.2))
    # jetty planks sticking into the river
    rect(d, 300, 196, 60, 8, shade(TERRA, 0.55))
    for i in range(5):
        rect(d, 302 + i * 12, 204, 3, 10, shade(TERRA, 0.4))
    # lantern posts
    for lx in [318, 356]:
        orect(d, lx - 2, 150, 5, 48, shade(TERRA, 0.6))
        orect(d, lx - 6, 136, 13, 15, INK)
        rect(d, lx - 4, 138, 9, 11, LANTERN)
        rect(d, lx - 2, 140, 5, 7, PAPER)
        ell(d, lx, 152, 14, 7, lerp(LANTERN, RIVER_BLUE, 0.5))
    # hero seen from behind on the jetty, backpack + mishti bag
    hx, hy = 330, 182
    oell(d, hx, hy - 8, 4, 4, shade(INK, 4))          # head (silhouette-ish)
    orect(d, hx - 4, hy - 5, 9, 12, shade(INK, 3.5))   # body
    orect(d, hx - 8, hy - 4, 5, 9, CORAL)               # backpack
    orect(d, hx - 7, hy - 9, 4, 4, lerp(CORAL, PAPER, 0.4))  # mishti box on top
    rect(d, hx - 2, hy + 7, 3, 4, shade(INK, 4))        # legs
    rect(d, hx + 1, hy + 7, 3, 4, shade(INK, 4))
    # scarf fluttering
    d.line([(hx - 3, hy - 2), (hx - 9, hy + 1)], fill=lerp(FOG, RIVER_BLUE, 0.2), width=2)
    # foreground reeds bottom-right corner
    for i in range(7):
        rx = 400 + i * 12
        d.line([(rx, 270), (rx + 4, 236 - i * 2)], fill=lerp(PADDY, MANGROVE, 0.35), width=2)
        ell(d, rx + 4, 234 - i * 2, 2, 5, shade(PADDY, 1.05))
    # birds
    for x, y in [(96, 66), (116, 76), (206, 58), (226, 68)]:
        bird(d, x, y, INK)
    L.save("title-art.png")
    return L


# ================================================================ SPRITES
def hero_sheet():
    """8 frames of 32x32: 0 idle | 1-4 run | 5 jump | 6 fall | 7 hurt.
    Same layout as the starter hero so PLAYER_SPEC keeps working."""
    W = 32 * 8
    img = Image.new("RGBA", (W, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    hair, hair_d = INK, (40, 32, 26)
    shirt = (63, 121, 109)        # scarf-teal shirt
    shirt_d = shade(shirt, 0.7)
    pants = (58, 58, 84)          # night-purple jeans
    pants_d = shade(pants, 0.7)
    bag = (36, 78, 85)            # backpack
    scarf = CORAL
    shoe = (30, 26, 34)

    def frame(i, legs, arms, bob=0, tilt=0):
        ox = i * 32
        cx = ox + 16
        top = 4 + bob
        # ---- legs (pants) ----
        for (lx, ly, lw, lh) in legs:
            orect(d, cx + lx, top + 18 + ly, lw, lh, pants)
        for (lx, ly, lw, lh) in legs:
            rect(d, cx + lx, top + 18 + ly + lh - 2, lw, 2, pants_d)
        # ---- shoes ----
        for (lx, ly, lw, lh) in legs:
            orect(d, cx + lx - 1, top + 19 + ly + lh, lw + 2, 3, shoe)
        # ---- torso: shirt ----
        orect(d, cx - 6, top + 6, 12, 14, shirt)
        rect(d, cx - 4, top + 7, 8, 3, shade(shirt, 1.25))      # highlight
        rect(d, cx - 6, top + 17, 12, 3, shirt_d)
        # ---- scarf ----
        rect(d, cx - 6, top + 10, 12, 3, scarf)
        rect(d, cx + 4, top + 12, 6, 3, scarf)                  # tail
        # ---- backpack behind (left side) ----
        orect(d, cx - 12, top + 8, 7, 10, bag)
        rect(d, cx - 11, top + 10, 5, 2, shade(bag, 1.3))
        # mishti box tied on top of the bag
        orect(d, cx - 11, top + 3, 6, 5, lerp(CORAL, PAPER, 0.35))
        d.line([(cx - 9, top + 3), (cx - 9, top + 8)], fill=CORAL)
        # strap across chest
        d.line([(cx - 6, top + 8), (cx + 3, top + 13)], fill=shade(bag, 0.8), width=2)
        # ---- head ----
        oell(d, cx, top + 1, 6, 6, SKIN)
        rect(d, cx - 6, top + 3, 12, 4, hair)                   # hair cap
        rect(d, cx - 7, top + 1, 3, 6, hair)                    # fringe side
        rect(d, cx + 4, top + 1, 3, 6, hair)
        rect(d, cx - 6, top - 2, 12, 4, hair_d)                 # hair top
        # ears
        px(d, cx - 6, top + 4, SKIN_D); px(d, cx + 5, top + 4, SKIN_D)
        # eyes
        if i == 7:  # hurt: X eyes
            for ex in (-3, 3):
                d.line([(cx + ex - 1, top), (cx + ex + 1, top + 2)], fill=INK)
                d.line([(cx + ex + 1, top), (cx + ex - 1, top + 2)], fill=INK)
            # open mouth
            rect(d, cx - 1, top + 5, 3, 2, (120, 48, 44))
        else:
            rect(d, cx - 4, top + 1, 2, 3, INK)
            rect(d, cx + 2, top + 1, 2, 3, INK)
            # brows for jump/fall
            if i in (5, 6):
                d.line([(cx - 5, top), (cx - 2, top - 1)], fill=INK)
                d.line([(cx + 2, top - 1), (cx + 5, top)], fill=INK)
        # ---- arms ----
        for (ax, ay, aw, ah) in arms:
            orect(d, cx + ax, top + ay, aw, ah, shirt)
            orect(d, cx + ax, top + ay + ah - 2, aw, 3, SKIN)   # hands
        return ox

    # idle: legs together, arms down
    frame(0, [(-5, 0, 5, 12), (1, 0, 5, 12)], [(-8, 9, 4, 8), (5, 9, 4, 8)])
    # run frames: exaggerated stride — wide, pass, opposite wide, pass
    run_legs = [
        [(-8, 0, 6, 12), (3, -2, 6, 11)],      # stride open, back foot lifting
        [(-1, -1, 5, 11), (1, -1, 5, 11)],     # passing pose, both tucked
        [(-5, -2, 6, 11), (5, 0, 6, 12)],      # opposite stride, front knee up
        [(-1, 0, 5, 12), (1, -1, 5, 11)],      # passing pose
    ]
    run_arms = [
        [(-9, 6, 4, 10), (6, 11, 4, 8)],       # opposite arm swing
        [(-8, 10, 4, 8), (5, 10, 4, 8)],
        [(-8, 11, 4, 8), (6, 6, 4, 10)],
        [(-8, 10, 4, 8), (5, 10, 4, 8)],
    ]
    for i in range(4):
        frame(1 + i, run_legs[i], run_arms[i], bob=(1 if i % 2 else 0))
    # jump: tucked legs, arm up
    frame(5, [(-6, -3, 5, 10), (2, -2, 5, 9)], [(-9, 4, 4, 8), (5, 9, 4, 8)], bob=-1)
    # fall: legs spread
    frame(6, [(-7, 0, 5, 11), (3, -1, 5, 10)], [(-9, 6, 4, 9), (5, 6, 4, 9)], bob=0)
    # hurt
    frame(7, [(-7, 1, 5, 11), (3, 1, 5, 11)], [(-10, 5, 4, 8), (7, 5, 4, 8)], bob=1)

    img.save(os.path.join(OUT, "hero.png"))
    print("wrote hero.png", img.size)


def npc_didi():
    """Mishti Didi: friendly shopkeeper with a tray of sweets."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    sari = (38, 120, 110)
    sari_d = shade(sari, 0.7)
    blouse = CORAL
    # legs / feet
    orect(d, 12, 27, 3, 3, shade(INK, 3))
    orect(d, 17, 27, 3, 3, shade(INK, 3))
    # sari skirt with border
    poly(d, [(10, 16), (22, 16), (25, 28), (7, 28)], sari)
    d.line([(7, 28), (25, 28)], fill=LANTERN, width=2)
    rect(d, 11, 22, 10, 1, sari_d)
    # torso blouse
    orect(d, 11, 9, 10, 8, blouse)
    # sari drape over shoulder
    d.line([(14, 9), (20, 16)], fill=sari, width=3)
    # head
    oell(d, 16, 5, 5, 5, SKIN)
    # bun + flowers
    ell(d, 11, 3, 3, 3, INK)
    px(d, 10, 2, CORAL); px(d, 12, 1, PAPER)
    rect(d, 11, 0, 10, 3, INK)
    rect(d, 10, 1, 2, 6, INK)
    # bindi + smile + eyes
    px(d, 16, 2, CORAL)
    rect(d, 14, 4, 2, 2, INK); rect(d, 18, 4, 2, 2, INK)
    d.line([(14, 7), (18, 7)], fill=(150, 66, 58))
    # arm holding tray
    orect(d, 20, 12, 4, 6, SKIN)
    # tray of mishti
    orect(d, 21, 10, 9, 3, LANTERN)
    for i in range(3):
        oell(d, 23 + i * 3, 9, 2, 2, PAPER if i % 2 else lerp(CORAL, PAPER, 0.5))
    img.save(os.path.join(OUT, "npc-didi.png"))
    print("wrote npc-didi.png", img.size)


def npc_cha():
    """Cha Mama: tea-stall keeper with kettle motif."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    shirt = PAPER
    lungi = (74, 112, 78)
    lungi_c = shade(lungi, 0.7)
    # feet
    orect(d, 12, 28, 4, 3, shade(INK, 3))
    orect(d, 17, 28, 4, 3, shade(INK, 3))
    # checked lungi
    orect(d, 10, 18, 13, 11, lungi)
    for i in range(-2, 5):
        d.line([(10 + i * 3, 18), (10 + i * 3 + 3, 29)], fill=lungi_c)
    # shirt
    orect(d, 10, 8, 12, 11, shirt)
    rect(d, 12, 10, 8, 2, shade(shirt, 0.85))
    # gamcha over shoulder
    d.line([(12, 9), (18, 14)], fill=CORAL, width=3)
    px(d, 13, 10, PAPER); px(d, 15, 12, PAPER)
    # head + friendly face
    oell(d, 16, 4, 5, 5, SKIN)
    rect(d, 11, 0, 10, 3, INK)
    rect(d, 10, 1, 2, 5, INK)
    rect(d, 20, 1, 2, 5, INK)
    rect(d, 13, 3, 2, 2, INK); rect(d, 17, 3, 2, 2, INK)
    d.line([(13, 6), (19, 6)], fill=(150, 66, 58))
    d.line([(13, 5), (19, 5)], fill=INK, width=1)  # mustache
    # arm holding a tea glass
    orect(d, 21, 10, 4, 7, shirt)
    orect(d, 24, 8, 4, 5, SKIN)
    orect(d, 24, 4, 4, 6, lerp(FOG, PAPER, 0.4))   # glass
    rect(d, 25, 4, 2, 1, shade(TEA := (150, 92, 44), 1.0))
    img.save(os.path.join(OUT, "npc-cha.png"))
    print("wrote npc-cha.png", img.size)


def npc_majhi():
    """Majhi Mama: river boatman with gamcha and oar."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    vest = (86, 74, 120)
    vest_d = shade(vest, 0.72)
    shirt = lerp(FOG, PAPER, 0.2)
    # feet
    orect(d, 12, 28, 4, 3, shade(INK, 3))
    orect(d, 17, 28, 4, 3, shade(INK, 3))
    # rolled-up trousers
    orect(d, 11, 18, 5, 11, (64, 84, 110))
    orect(d, 17, 18, 5, 11, (64, 84, 110))
    rect(d, 11, 25, 5, 2, shade((64, 84, 110), 1.25))
    rect(d, 17, 25, 5, 2, shade((64, 84, 110), 1.25))
    # shirt + vest
    orect(d, 10, 8, 13, 11, shirt)
    orect(d, 10, 8, 4, 11, vest)
    orect(d, 19, 8, 4, 11, vest)
    rect(d, 12, 10, 9, 2, shade(shirt, 0.85))
    # head
    oell(d, 16, 4, 5, 5, SKIN)
    rect(d, 11, 0, 10, 3, INK)
    rect(d, 10, 1, 2, 5, INK)
    rect(d, 20, 1, 2, 5, INK)
    rect(d, 13, 3, 2, 2, INK); rect(d, 17, 3, 2, 2, INK)
    d.line([(13, 6), (19, 6)], fill=(150, 66, 58))
    # gamcha on head
    d.line([(11, 1), (21, 1)], fill=CORAL, width=2)
    px(d, 13, 1, PAPER); px(d, 17, 1, PAPER)
    # strong arms
    orect(d, 8, 9, 4, 9, shirt)
    orect(d, 22, 9, 4, 9, shirt)
    orect(d, 9, 17, 3, 3, SKIN)
    orect(d, 23, 17, 3, 3, SKIN)
    # oar held diagonally
    d.line([(26, 6), (23, 26)], fill=shade(TERRA, 0.9), width=2)
    oell(d, 25, 5, 2, 3, shade(TERRA, 1.1))
    img.save(os.path.join(OUT, "npc-majhi.png"))
    print("wrote npc-majhi.png", img.size)


def npc_ma():
    """Ma: waiting at home with a small diya lamp."""
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    sari = CORAL
    sari_d = shade(sari, 0.72)
    border = LANTERN
    # feet
    orect(d, 13, 28, 3, 3, shade(INK, 3))
    orect(d, 17, 28, 3, 3, shade(INK, 3))
    # sari
    poly(d, [(11, 16), (21, 16), (24, 28), (8, 28)], sari)
    d.line([(8, 28), (24, 28)], fill=border, width=2)
    rect(d, 12, 21, 8, 1, sari_d)
    # torso with shawl
    orect(d, 11, 9, 10, 8, lerp(CORAL, TERRA, 0.3))
    d.line([(12, 9), (20, 16)], fill=border, width=2)
    # head
    oell(d, 16, 5, 5, 5, SKIN)
    rect(d, 11, 0, 10, 3, INK)
    rect(d, 10, 1, 2, 7, INK)      # hair bun side
    rect(d, 13, 4, 2, 2, INK); rect(d, 17, 4, 2, 2, INK)
    # bindi + warm smile
    px(d, 16, 2, TERRA)
    d.arc([13, 5, 19, 9], 20, 160, fill=(150, 66, 58))
    # arms + diya lamp
    orect(d, 9, 11, 3, 6, SKIN)
    orect(d, 21, 11, 3, 6, SKIN)
    oell(d, 24, 17, 3, 2, TERRA)          # diya
    ell(d, 24, 15, 2, 3, lerp(SUNLIGHT, PAPER, 0.4))  # flame
    ell(d, 24, 15, 4, 4, lerp(LANTERN, (255, 200, 120), 0.3))  # glow
    img.save(os.path.join(OUT, "npc-ma.png"))
    print("wrote npc-ma.png", img.size)


def ferry_sprite():
    """The Jowar ferry, same 96x24 layout as the starter (collision body kept)."""
    img = Image.new("RGBA", (96, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    hull = (74, 52, 38)
    hull_d = shade(hull, 0.7)
    # hull with raked bow
    poly(d, [(0, 6), (96, 6), (86, 22), (12, 22)], hull)
    d.line([(0, 6), (96, 6)], fill=shade(hull, 1.35), width=2)
    # planks
    for i, y in enumerate(range(9, 21, 3)):
        d.line([(3 + i, y), (92 - i, y)], fill=hull_d if i % 2 else shade(hull, 0.85))
    # coral waterline stripe
    d.line([(11, 21), (87, 21)], fill=CORAL)
    # gunwale gold rail
    rect(d, 2, 4, 92, 3, LANTERN)
    rect(d, 2, 6, 92, 1, shade(LANTERN, 0.7))
    # small cabin with lit windows
    orect(d, 28, 6, 34, 9, shade(hull, 1.2))
    rect(d, 30, 8, 30, 2, shade(hull, 1.45))
    for i, wx in enumerate([32, 42, 52]):
        rect(d, wx, 9, 6, 4, PAPER if i % 2 else LANTERN)
    # roof/awning stripes over cabin
    for i in range(6):
        c = CORAL if i % 2 == 0 else PAPER
        poly(d, [(26 + i * 7, 6), (33 + i * 7, 6), (33 + i * 7, 3), (26 + i * 7, 3)], c)
    # bow + stern lanterns
    orect(d, 8, 8, 5, 6, INK)
    rect(d, 9, 9, 3, 4, LANTERN)
    orect(d, 82, 8, 5, 6, INK)
    rect(d, 83, 9, 3, 4, LANTERN)
    # mooring rope coil
    oell(d, 70, 12, 5, 3, shade(LANTERN, 0.8))
    # small flag
    d.line([(48, 3), (48, 0)], fill=INK)
    poly(d, [(48, 0), (54, 1), (48, 3)], CORAL)
    img.save(os.path.join(OUT, "ferry.png"))
    print("wrote ferry.png", img.size)


def mishti_sprite():
    """The mishti box collectible: a box of roshogolla sweets."""
    img = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # box
    orect(d, 4, 8, 16, 12, lerp(CORAL, PAPER, 0.25))
    rect(d, 6, 10, 12, 3, lerp(CORAL, PAPER, 0.45))
    # cellophane window with sweets
    rect(d, 6, 13, 12, 5, shade(INK, 2))
    for i, (sx, c) in enumerate([(8, PAPER), (12, lerp(CORAL, PAPER, 0.4)), (16, PAPER)]):
        oell(d, sx, 16, 2, 2, c)
    # gold ribbon
    rect(d, 11, 8, 2, 12, LANTERN)
    rect(d, 4, 12, 16, 2, LANTERN)
    # bow on top
    oell(d, 10, 6, 3, 2, CORAL)
    oell(d, 15, 6, 3, 2, CORAL)
    px(d, 12, 6, LANTERN)
    # sparkles
    px(d, 20, 5, PAPER); px(d, 3, 7, PAPER); px(d, 21, 14, lerp(PAPER, SUNLIGHT, 0.4))
    img.save(os.path.join(OUT, "mishti.png"))
    print("wrote mishti.png", img.size)


def home_sprite():
    """The warm homecoming cottage (decorative, placed near the 1-4 goal)."""
    W, H = 72, 64
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # raised plinth
    orect(d, 6, 48, 60, 12, shade(TERRA, 0.75))
    rect(d, 8, 50, 56, 3, shade(TERRA, 0.95))
    # walls
    orect(d, 12, 24, 48, 26, lerp(PAPER, TERRA, 0.3))
    rect(d, 14, 26, 44, 3, lerp(PAPER, SUNLIGHT, 0.4))
    # corrugated tin roof
    roof = lerp(PAPER, FOG, 0.3)
    poly(d, [(6, 26), (36, 10), (66, 26)], roof)
    for i in range(-6, 62, 5):
        d.line([(6 + i, 25), (36 + i // 2, 12)], fill=shade(roof, 0.75))
    d.line([(6, 26), (36, 10), (66, 26)], fill=INK)
    # warm lit windows + door
    for wx in (20, 46):
        orect(d, wx, 32, 10, 10, shade(INK, 2))
        rect(d, wx + 1, 33, 8, 8, lerp(SUNLIGHT, PAPER, 0.35))
        d.line([(wx + 5, 33), (wx + 5, 40)], fill=shade(INK, 1.5))
        d.line([(wx + 1, 37), (wx + 9, 37)], fill=shade(INK, 1.5))
    orect(d, 32, 32, 10, 16, shade(TERRA, 0.55))
    ell(d, 40, 40, 2, 2, LANTERN)
    # veranda posts + string lights
    rect(d, 8, 40, 3, 10, shade(TERRA, 0.6))
    rect(d, 62, 40, 3, 10, shade(TERRA, 0.6))
    for i, x in enumerate(range(10, 64, 7)):
        y = 42 + (2 if i % 2 else 0)
        d.line([(x - 7, 44 - (2 if (i - 1) % 2 else 0)), (x, y)], fill=shade(INK, 2))
        oell(d, x, y + 1, 1, 2, LANTERN if i % 2 else PAPER)
    # pot plants + cooking smoke
    oell(d, 16, 52, 3, 3, TERRA)
    d.line([(16, 49), (16, 45)], fill=shade(PADDY, 1.1), width=2)
    oell(d, 58, 52, 3, 3, TERRA)
    d.line([(58, 49), (58, 45)], fill=shade(PADDY, 1.1), width=2)
    for i, (sx, sy) in enumerate([(37, 6), (39, 3), (36, 0)]):
        d.arc([sx, sy, sx + 4, sy + 4], 0, 180, fill=lerp(FOG, PAPER, 0.4))
    img.save(os.path.join(OUT, "home.png"))
    print("wrote home.png", img.size)


# ============================================================== CARDS
def make_card(name, painter):
    img = Image.new("RGBA", (190, 96), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    painter(d, img)
    img.save(os.path.join(OUT, f"card-{name}.png"))
    print(f"wrote card-{name}.png", img.size)


def card_village(d, img):
    vgrad(d, 190, 96, 0, 40, lerp(SUNLIGHT, PAPER, 0.4), FOG)
    ell(d, 34, 22, 9, 9, PAPER)
    ell(d, 34, 22, 12, 12, lerp(SUNLIGHT, FOG, 0.4))
    rect(d, 0, 40, 190, 22, lerp(FOG, PADDY, 0.6))
    rect(d, 0, 58, 190, 38, shade(PADDY, 0.8))
    # house
    orect(d, 62, 42, 40, 22, lerp(PAPER, TERRA, 0.35))
    poly(d, [(56, 44), (82, 30), (108, 44)], lerp(PAPER, FOG, 0.35))
    rect(d, 70, 50, 7, 6, LANTERN); rect(d, 88, 50, 7, 6, LANTERN)
    # paddy dashes
    for y in range(64, 92, 4):
        for x in range((y % 8), 190, 8):
            px(d, x, y, shade(PADDY, 1.2))
    # banana + bird
    for a in range(60, 130, 20):
        ex = 130 + 10 * math.cos(math.radians(a)); ey = 66 - 9 * math.sin(math.radians(a))
        d.ellipse([min(130, ex) - 2, min(66, ey) - 2, max(130, ex) + 2, max(66, ey) + 2], fill=lerp(PADDY, MANGROVE, 0.3))
    bird(d, 150, 20, INK)


def card_bazaar(d, img):
    vgrad(d, 190, 96, 0, 34, lerp(PAPER, SUNLIGHT, 0.4), SUNLIGHT)
    rect(d, 0, 34, 190, 62, lerp(TERRA, SUNLIGHT, 0.25))
    # stalls
    for i, x in enumerate([10, 70, 130]):
        c1 = [CORAL, LANTERN, lerp(RIVER_BLUE, FOG, 0.5)][i]
        orect(d, x, 44, 48, 30, shade(TERRA, 0.85))
        for s in range(6):
            cc = c1 if s % 2 == 0 else PAPER
            poly(d, [(x - 3 + s * 9, 40), (x + 6 + s * 9, 40), (x + 7 + s * 9, 46), (x - 2 + s * 9, 46)], cc)
        for b in range(3):
            oell(d, x + 10 + b * 12, 52, 4, 2, LANTERN)
    # pennants
    for i, x in enumerate(range(6, 184, 14)):
        poly(d, [(x, 8), (x + 9, 8), (x + 4, 15)], [CORAL, PAPER, shade(PADDY, 1.25), LANTERN][i % 4])
    d.line([(0, 8), (190, 8)], fill=INK)


def card_river(d, img):
    vgrad(d, 190, 96, 0, 30, RIVER_BLUE, lerp(NIGHT, RIVER_BLUE, 0.4))
    vgrad(d, 190, 96, 30, 46, lerp(NIGHT, RIVER_BLUE, 0.4), TERRA)
    vgrad(d, 190, 96, 46, 56, TERRA, SUNLIGHT)
    ell(d, 130, 50, 14, 9, PAPER)
    # bright reflective water
    water = lerp(RIVER_BLUE, SUNLIGHT, 0.5)
    rect(d, 0, 56, 190, 40, water)
    for y in range(58, 94, 3):
        for x in range((y % 6), 190, 6):
            px(d, x, y, lerp(water, PAPER, 0.35 if (x + y) % 4 else 0.6))
    for y in range(58, 92, 4):
        d.line([(116, y), (146, y)], fill=PAPER)
    # ferry silhouette, bigger and clearly lit
    orect(d, 36, 58, 52, 10, INK)
    rect(d, 40, 57, 44, 3, LANTERN)
    orect(d, 48, 48, 26, 11, shade(INK, 1.5))
    rect(d, 52, 51, 5, 5, PAPER); rect(d, 60, 51, 5, 5, LANTERN)
    rect(d, 68, 51, 4, 4, CORAL)
    # jetty + lantern post with glow
    rect(d, 8, 62, 26, 5, shade(TERRA, 0.7))
    orect(d, 26, 40, 4, 26, shade(TERRA, 0.8))
    orect(d, 22, 32, 10, 11, INK); rect(d, 24, 34, 6, 7, LANTERN)
    ell(d, 27, 44, 12, 6, lerp(LANTERN, water, 0.55))


def card_forest(d, img):
    vgrad(d, 190, 96, 0, 40, lerp(NIGHT, RIVER_BLUE, 0.35), lerp(MANGROVE, FOG, 0.25))
    for i in range(30):
        px(d, (i * 37) % 190, (i * 23) % 36, PAPER if i % 5 else lerp(PAPER, FOG, 0.4))
    ell(d, 156, 18, 7, 7, PAPER)
    ell(d, 156, 18, 12, 12, lerp(FOG, NIGHT, 0.5))
    rect(d, 0, 40, 190, 56, lerp(MANGROVE, RIVER_BLUE, 0.45))
    for x in range(6, 190, 34):
        d.line([(x, 92), (x + 8, 46)], fill=lerp(MANGROVE, NIGHT, 0.35), width=3)
        for i, (ox, oy, r) in enumerate([(-12, 2, 12), (6, -6, 14), (20, 4, 10)]):
            ell(d, x + 8 + ox, 46 + oy, r, r * 0.6, lerp(MANGROVE, PADDY, 0.2 + i * 0.06))
    # warm home, brighter windows
    orect(d, 78, 58, 30, 20, lerp(PAPER, TERRA, 0.35))
    poly(d, [(72, 60), (93, 46), (114, 60)], lerp(PAPER, FOG, 0.35))
    rect(d, 84, 66, 7, 7, lerp(SUNLIGHT, PAPER, 0.3))
    rect(d, 96, 66, 7, 7, PAPER)
    # window glow halo
    ell(d, 87, 70, 10, 6, lerp(LANTERN, (200, 120, 60), 0.4))
    # fireflies
    for x, y in [(28, 66), (150, 74), (44, 80), (164, 60), (60, 52)]:
        ell(d, x, y, 1, 1, PAPER)
        ell(d, x, y, 3, 3, lerp(LANTERN, NIGHT, 0.5))


def card_tea(d, img):
    vgrad(d, 190, 96, 0, 60, lerp(PAPER, SUNLIGHT, 0.35), SUNLIGHT)
    rect(d, 0, 60, 190, 36, lerp(TERRA, SUNLIGHT, 0.2))
    # big steaming tea glass
    glass = lerp(FOG, PAPER, 0.35)
    poly(d, [(72, 34), (118, 34), (112, 68), (78, 68)], glass)
    rect(d, 76, 40, 38, 26, (150, 92, 44))          # tea
    rect(d, 76, 38, 38, 4, (196, 138, 76))          # froth
    poly(d, [(72, 34), (118, 34), (112, 30), (78, 30)], PAPER)
    for i in range(3):
        x0 = 82 + i * 12
        d.arc([x0, 8, x0 + 12, 26], 200, 340, fill=lerp(FOG, PAPER, 0.5))
    # saucer + biscuits
    oell(d, 95, 72, 34, 6, LANTERN)
    oell(d, 95, 70, 26, 4, PAPER)
    oell(d, 146, 78, 7, 3, shade(TERRA, 1.1))
    oell(d, 160, 82, 7, 3, shade(TERRA, 1.2))


# ================================================================= MAIN
def main():
    # layered stage backgrounds
    village_far(); village_mid(); village_near()
    bazaar_far(); bazaar_mid(); bazaar_near()
    river_far(); river_mid(); river_near()
    forest_far(); forest_mid(); forest_near()
    # hero + special art
    title_art(); hero_sheet()
    # humans of the Khulna adventure
    npc_didi(); npc_cha(); npc_majhi(); npc_ma()
    ferry_sprite(); mishti_sprite(); home_sprite()
    # level select cards
    make_card("1-1", card_village)
    make_card("1-2", card_bazaar)
    make_card("1-3", card_river)
    make_card("1-4", card_forest)
    make_card("tea", card_tea)
    print("ALL ASSETS DONE")


if __name__ == "__main__":
    main()
