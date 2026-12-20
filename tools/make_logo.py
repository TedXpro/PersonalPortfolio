"""Redraws the J as one clean pen stroke and inlays it in marble.

The stroke follows the original logo: left arm, loop, stem and hooked tail.

    python tools/make_logo.py [preview.png]
"""
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import distance_transform_edt, gaussian_filter

# Centre line traced from the original, as x, y, pen width. Thin going up, full coming down.
STROKE = np.array([
    (300, 462, 30), (286, 466, 31), (262, 458, 22), (224, 434, 34), (190, 396, 47), (170, 346, 56), (168, 296, 55), (186, 244, 46),
    (222, 202, 35), (272, 172, 26), (330, 152, 20), (388, 136, 16), (440, 112, 15), (482, 78, 17), (504, 46, 21), (500, 25, 21),
    (478, 30, 18), (448, 62, 16), (420, 106, 22), (400, 160, 35), (386, 230, 50), (381, 310, 60), (384, 400, 61), (392, 490, 58),
    (396, 575, 51), (388, 655, 42), (362, 730, 33), (316, 784, 25), (256, 808, 21), (196, 797, 22), (150, 758, 28), (128, 712, 37), (126, 702, 38),
], float)


def outline(weight=1.0, samples=360):
    """The swept stroke as a closed outline in a box of height 100."""
    p, w = STROKE[:, :2], STROKE[:, 2]
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T) ** 0.5)]
    curve, pen = CubicSpline(t, p), PchipInterpolator(t, w)
    u = np.linspace(0, t[-1], samples)
    c, d = curve(u), curve(u, 1)
    n = np.column_stack([-d[:, 1], d[:, 0]]) / np.linalg.norm(d, axis=1, keepdims=True)
    r = (pen(u) + (weight - 1) * 34)[:, None] / 2
    left, right = c + n * r, c - n * r

    def cap(centre, start, radius, turn):
        a = np.arctan2(*(start - centre)[::-1]) + turn * np.linspace(0, np.pi, 16)[1:-1]
        return centre + radius * np.column_stack([np.cos(a), np.sin(a)])

    pts = np.vstack([left, cap(c[-1], left[-1], r[-1, 0], -1), right[::-1], cap(c[0], right[0], r[0, 0], -1)])
    lo, hi = pts.min(0), pts.max(0)
    return (pts - lo) * 100 / (hi - lo)[1], (hi - lo)[0] * 100 / (hi - lo)[1]


def svg_path(pts, step=5):
    """Smooth cubic curves through every fifth point."""
    q = pts[::step]
    out = [f"M{q[0][0]:.1f} {q[0][1]:.1f}"]
    for i in range(len(q)):
        a, b, c, d = q[i - 1], q[i], q[(i + 1) % len(q)], q[(i + 2) % len(q)]
        c1, c2 = b + (c - a) / 6, c - (d - b) / 6
        out.append(f"C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {c[0]:.1f} {c[1]:.1f}")
    return "".join(out) + "Z"


def mask(size, height, centre, weight=1.0):
    """The J as an anti-aliased mask. Drawn in short overlapping pieces so the loop stays open."""
    k = 4
    pts, width = outline(weight, 900)
    n = 900
    left, right = pts[:n], pts[n + 14 : 2 * n + 14][::-1]
    s = height / 100 * k
    off = np.array([centre[0] * k - width * s / 2, centre[1] * k - 50 * s])
    img = Image.new("L", (size[0] * k, size[1] * k), 0)
    d = ImageDraw.Draw(img)
    for i in range(n - 1):
        d.polygon([tuple(v * s + off) for v in (left[i], left[i + 1], right[i + 1], right[i])], fill=255)
    for a, b in ((left[0], right[0]), (left[-1], right[-1])):
        m, r = (a + b) / 2 * s + off, np.linalg.norm(a - b) / 2 * s
        d.ellipse((*(m - r), *(m + r)), fill=255)
    return np.asarray(img.resize(size, Image.LANCZOS), float) / 255


def hexa(s):
    return np.array([int(s[i : i + 2], 16) for i in (1, 3, 5)]) / 255


def inlay(stone, m, light=(-0.5, -0.62, 0.6), dark=False):
    """Set the shape into the stone as polished gold, with a fine groove around it."""
    h = m.shape[0]
    depth = gaussian_filter(distance_transform_edt(m > 0.5), h / 190)
    z = gaussian_filter(np.sqrt(np.clip(depth / (h * 0.045), 0, 1)), h / 130) * h * 0.055
    gy, gx = np.gradient(z)
    n = np.dstack([-gx, -gy, np.ones_like(z)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    l = np.array(light) / np.linalg.norm(light)
    r = 2 * n[..., 2:3] * n - np.array([0, 0, 1.0])
    y, x = np.mgrid[0:h, 0 : m.shape[1]] / h
    band = 0.5 + 0.5 * np.sin(r[..., 0] * 3.1 - r[..., 1] * 3.8 + (x * 0.9 + y * 1.5) * 5.2 + 0.6)
    t = np.clip(0.10 + 0.50 * np.clip((n * l).sum(2), 0, 1) + 0.36 * band, 0, 1)[..., None]
    low, mid, high = (hexa("#6b4a1c"), hexa("#c5a059"), hexa("#f7e6b8")) if dark else (hexa("#4f3512"), hexa("#b98f43"), hexa("#f0d898"))
    gold = np.where(t < 0.58, low + (mid - low) * t / 0.58, mid + (high - mid) * (t - 0.58) / 0.42)
    gold += (np.clip((r * l).sum(2), 0, 1) ** 22)[..., None] * 0.45
    px = h / 512
    around = np.clip(gaussian_filter(m, 5 * px) * 1.5 - m, 0, 1)[..., None]
    shadow = np.clip(np.roll(gaussian_filter(m, 7 * px), (int(7 * px), int(5 * px)), (0, 1)) - m, 0, 1)[..., None]
    out = stone * (1 - around * (0.5 if dark else 0.42)) * (1 - shadow * 0.28)
    return np.clip(out * (1 - m[..., None]) + gold * m[..., None], 0, 1)


def arch(size, inset, line):
    """An arch that matches the frame around the portrait: its area, and its gold edge."""
    w, h = size
    k = 4

    def shape(i):
        img = Image.new("L", (w * k, h * k), 0)
        d = ImageDraw.Draw(img)
        r = (w / 2 - i) * k
        d.ellipse((i * k, i * k, i * k + 2 * r, i * k + 2 * r), fill=255)
        d.rectangle((i * k, i * k + r, (w - i) * k, (h - i) * k), fill=255)
        return np.asarray(img.resize(size, Image.LANCZOS), float) / 255

    outer, inner = shape(inset), shape(inset + line)
    return outer, np.clip(outer - inner, 0, 1)


def stone(name, box, size):
    return np.asarray(Image.open(f"public/img/{name}.webp").convert("RGB").crop(box).resize(size, Image.LANCZOS), float) / 255


def seal(size=(384, 480), dark=False, weight=1.0, rim_width=8, fill=0.72):
    """White or black marble in an arch, with the gold J inlaid. Drawn at double size for smooth gold."""
    final, size = size, (size[0] * 2, size[1] * 2)
    w, h = size
    base = stone("black", (700, 900, 1180, 1500), size) if dark else stone("slab", (420, 330, 900, 930), size)
    if not dark:
        base = np.clip(base * 1.01, 0, 1)
    m = mask(size, int(h * fill), (w * 0.5, h * 0.53), weight)
    img = inlay(base, m, dark=dark)
    area, edge = arch(size, 2, rim_width * 2)
    y = np.mgrid[0:h, 0:w][0] / h
    rim = hexa("#8e6e3e") + (hexa("#ecd08c") - hexa("#8e6e3e")) * (0.5 + 0.5 * np.sin(y * 9 + 0.4))[..., None]
    img = img * (1 - edge[..., None]) + rim * edge[..., None]
    return Image.fromarray((np.dstack([img, area]) * 255).astype(np.uint8), "RGBA").resize(final, Image.LANCZOS)


def transparent_glyph(px, weight=1.0, fill=0.84, light=(-0.5, -0.62, 0.6)):
    """Sculpted metallic gold J on a 100% transparent RGBA background."""
    n = max(px * 4, 256) if px < 128 else 1024
    m = mask((n, n), int(n * fill), (n / 2, n / 2), weight)
    depth = gaussian_filter(distance_transform_edt(m > 0.5), n / 180)
    z = gaussian_filter(np.sqrt(np.clip(depth / (n * 0.048), 0, 1)), n / 130) * n * 0.06
    gy, gx = np.gradient(z)
    nrm = np.dstack([-gx, -gy, np.ones_like(z)])
    nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
    l = np.array(light) / np.linalg.norm(light)
    r = 2 * nrm[..., 2:3] * nrm - np.array([0, 0, 1.0])
    y, x = np.mgrid[0:n, 0:n] / n
    band = 0.5 + 0.5 * np.sin(r[..., 0] * 3.1 - r[..., 1] * 3.8 + (x * 0.9 + y * 1.5) * 5.2 + 0.6)
    t = np.clip(0.14 + 0.50 * np.clip((nrm * l).sum(2), 0, 1) + 0.34 * band, 0, 1)[..., None]
    low, mid, high = hexa("#78551f"), hexa("#cfa652"), hexa("#f7e5b4")
    gold = np.where(t < 0.56, low + (mid - low) * t / 0.56, mid + (high - mid) * (t - 0.56) / 0.44)
    gold += (np.clip((r * l).sum(2), 0, 1) ** 22)[..., None] * 0.42
    # Subtle bronze edge contour so the transparent gold J reads cleanly on both light and dark tabs.
    rim = np.clip((m - np.clip(depth / max(n * 0.012, 1.0), 0, 1)) * 1.35, 0, 1)[..., None]
    gold = np.clip(gold * (1 - rim * 0.36) + hexa("#5e4115") * rim * 0.36, 0, 1)
    rgba = np.dstack([gold, np.clip(m, 0, 1)])
    return Image.fromarray((rgba * 255).astype(np.uint8), "RGBA").resize((px, px), Image.LANCZOS)


def tile(px, dark=True, weight=1.0, border=True, fill=0.72):
    n = 1024
    base = stone("black", (700, 900, 1180, 1380), (n, n)) if dark else stone("slab", (420, 330, 900, 810), (n, n))
    img = inlay(base, mask((n, n), int(n * fill), (n / 2, n / 2), weight), dark=dark)
    if border:
        b = np.ones((n, n))
        b[34:-34, 34:-34] = 0
        b[:18], b[-18:], b[:, :18], b[:, -18:] = 0, 0, 0, 0
        img = img * (1 - b[..., None]) + hexa("#c5a059") * b[..., None]
    return Image.fromarray((img * 255).astype(np.uint8)).resize((px, px), Image.LANCZOS)


if __name__ == "__main__" and len(sys.argv) > 1:
    W, H = 1500, 900
    sheet = Image.new("RGB", (W, H), "#f8f7f4")
    d = ImageDraw.Draw(sheet)
    d.rectangle((0, 640, W // 2, H), fill="#f8f7f4")
    d.rectangle((W // 2, 560, W, H), fill="#121214")
    for x, dk in ((30, False), (440, True)):
        s = seal(dark=dk)
        sheet.paste(s, (x, 40), s)
    pts, width = outline(samples=900)
    m = Image.fromarray((mask((330, 500), 460, (165, 250)) * 255).astype(np.uint8))
    sheet.paste(Image.new("RGB", m.size, "#1c1c1e"), (860, 30), m)
    sheet.paste(tile(260), (1210, 40))
    for i, dk in enumerate((False, True)):
        for j, (h, wt) in enumerate(((144, 1.15), (88, 1.3), (48, 1.45))):
            t = seal(dark=dk, weight=wt, rim_width=11, fill=0.76).resize((int(h * 0.8), h), Image.LANCZOS)
            sheet.paste(t, (60 + j * 150 + i * 750, 640), t)
    for k, (px, wt) in enumerate(((48, 1.25), (32, 1.5), (16, 1.9))):
        sheet.paste(tile(px, weight=wt, border=False, fill=0.86), (540 + k * 70, 660))
        sheet.paste(tile(px, weight=wt, border=False, fill=0.86), (1290 + k * 70, 660))
    sheet.save(sys.argv[1])
