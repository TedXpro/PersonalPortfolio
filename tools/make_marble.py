"""Generates the marble slabs used by the marble homepage. All artwork is original.

    python make_marble.py <output folder> <preview folder>

Each slab is saved as three images so the page can light the gold live:
  <name>.webp        the stone without any gold
  <name>-gold.webp   height of the gold leaf (black means no gold)
  <name>-order.webp  when each bit of gold appears as the crack spreads
"""
import json
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates

OUT, PREVIEW = sys.argv[1], sys.argv[2]


def hexa(s):
    return np.array([int(s[i : i + 2], 16) for i in (1, 3, 5)]) / 255


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def noise(shape, beta, seed, angle=0.0, stretch=1.0, low=1.0):
    """Cloud noise from filtered white noise, optionally stretched along an angle. Range 0 to 1."""
    h, w = shape
    rng = np.random.default_rng(seed)
    fy, fx = np.fft.fftfreq(h)[:, None] * h, np.fft.rfftfreq(w)[None] * h
    c, s = np.cos(angle), np.sin(angle)
    along, across = fx * c + fy * s, -fx * s + fy * c
    r = np.hypot(along * stretch, across)
    amp = np.where(r < low, 0, 1 / np.maximum(r, 1e-6) ** (beta / 2))
    f = np.fft.irfft2(np.fft.rfft2(rng.standard_normal(shape)) * amp, s=shape)
    f = (f - f.mean()) / f.std()
    return np.clip(0.5 + f / 6, 0, 1)


def warp(field, dx, dy):
    h, w = field.shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    return map_coordinates(field, [y + dy, x + dx], order=1, mode="wrap")


def stone_veins(shape, seed, angle, count, width, stretch=2.2):
    """Soft mineral veins: the contour lines of warped noise, fading in and out."""
    h = shape[0]
    total = np.zeros(shape)
    for i in range(count):
        f = noise(shape, 4.4, seed + i * 7, angle + (i % 3 - 1) * 0.2, stretch)
        wx, wy = noise(shape, 4.2, seed + i * 7 + 1) - 0.5, noise(shape, 4.2, seed + i * 7 + 2) - 0.5
        fx, fy = noise(shape, 3.2, seed + i * 7 + 5, low=8) - 0.5, noise(shape, 3.2, seed + i * 7 + 6, low=8) - 0.5
        f = warp(f, wx * h * 0.3 + fx * h * 0.035, wy * h * 0.3 + fy * h * 0.035)
        gy, gx = np.gradient(f)
        slope = gaussian_filter(np.hypot(gx, gy), 3) + 4e-5
        fade = smooth(0.42, 0.74, noise(shape, 4.0, seed + i * 7 + 3))
        wide = width * (0.4 + 2.2 * noise(shape, 3.8, seed + i * 7 + 4) ** 2)
        for level, weight in ((0.5, 1.0), (0.39, 0.6), (0.63, 0.5)):
            d = np.abs(f - level) / slope
            total = np.maximum(total, weight * fade * (0.8 * np.exp(-d / wide) + 0.3 * np.exp(-d / (wide * 10)) + 0.16 * np.exp(-d / (wide * 34))))
    return total


def fractal_line(p0, p1, rough, rng, depth=9):
    pts = [np.array(p0, float), np.array(p1, float)]
    for level in range(depth):
        out = [pts[0]]
        for a, b in zip(pts, pts[1:]):
            v = b - a
            n = np.array([-v[1], v[0]])
            out += [(a + b) / 2 + n * rng.normal(0, rough * (0.9**level)), b]
        pts = out
        if np.hypot(*(pts[1] - pts[0])) < 2:
            break
    return np.array(pts)


def branches(path, order, width, rng, size, level=0, spread=(0.35, 1.05), density=1.0):
    """Cracks fork, and every fork is thinner, shorter and later than its parent."""
    found = []
    length = np.hypot(*np.diff(path, axis=0).T).sum()
    for _ in range(rng.poisson(density * length / (size * 0.13))):
        i = rng.integers(len(path) // 20, len(path) - 2)
        j = min(i + 12, len(path) - 1)
        heading = np.arctan2(*(path[j] - path[i])[::-1]) + rng.choice([-1, 1]) * rng.uniform(*spread)
        reach = size * rng.uniform(0.08, 0.34) * 0.62**level
        end = path[i] + reach * np.array([np.cos(heading), np.sin(heading)])
        line = fractal_line(path[i], end, 0.13, rng)
        start = order[i]
        o = start + np.linspace(0, reach / (size * 1.5), len(line))
        w = width * rng.uniform(0.22, 0.5) * np.linspace(1, 0.12, len(line))
        found.append((line, o, w))
        if level < 2:
            found += branches(line, o, w.max(), rng, size, level + 1, spread, density * 0.8)
    return found


def draw_gold(shape, lines, seed, specks=900, rag=1.0):
    """Turns crack lines into raised gold leaf with torn edges, pools and loose flakes."""
    h, w = shape
    rng = np.random.default_rng(seed)
    seedmap = np.zeros(shape, bool)
    width, order = np.zeros(shape, np.float32), np.ones(shape, np.float32)
    for line, o, wd in lines:
        t = np.linspace(0, len(line) - 1, int(np.hypot(*np.diff(line, axis=0).T).sum() * 1.5) + 2)
        k = np.arange(len(line))
        x, y = np.interp(t, k, line[:, 0]), np.interp(t, k, line[:, 1])
        oo, ww = np.interp(t, k, o), np.interp(t, k, wd)
        ok = (x >= 0) & (x < w) & (y >= 0) & (y < h)
        yi, xi = y[ok].astype(int), x[ok].astype(int)
        better = ww[ok] > width[yi, xi]
        yi, xi = yi[better], xi[better]
        seedmap[yi, xi] = True
        width[yi, xi], order[yi, xi] = ww[ok][better], oo[ok][better]

    # Wide veins first, then narrow ones, so a hairline cannot cut into a wide vein.
    height, when, near = np.zeros(shape), np.ones(shape), np.full(shape, 1e9)
    pool = noise(shape, 3.2, seed + 1, low=3)
    tear, fine = noise(shape, 2.9, seed + 2, low=14), noise(shape, 2.2, seed + 3, low=70)
    folds = noise(shape, 3.0, seed + 4, angle=1.2, stretch=1.9, low=22)
    crinkle = np.clip(np.abs(folds - 0.5) * 3.4, 0, 1)
    for lo, hi in ((7, 1e9), (2.6, 7), (0, 2.6)):
        s = seedmap & (width >= lo) & (width < hi)
        if not s.any():
            continue
        d, (iy, ix) = distance_transform_edt(~s, return_indices=True)
        wd, o = width[iy, ix], order[iy, ix]
        wd = wd * (0.25 + 1.9 * smooth(0.3, 0.78, pool)) + 0.5
        d2 = d + ((tear - 0.5) * wd * 2.6 + (fine - 0.5) * 3) * rag * np.clip(wd / 4, 0.15, 1)
        cover = np.clip(wd - d2 + 0.5, 0, 1)
        dome = np.sqrt(np.clip(1 - np.clip(d2 / (wd + 1e-6), 0, 1) ** 2, 0, 1))
        z = cover * np.clip(0.3 + 0.3 * dome + 0.42 * crinkle * (0.35 + 0.65 * dome), 0.25, 1)
        take = z > height
        height, when = np.where(take, z, height), np.where(take, o, when)
        near = np.minimum(near, d / np.maximum(hi if hi < 1e8 else 14, 3))

    # Loose flakes gather near the larger veins.
    big = seedmap & (width >= 2.6)
    if specks and big.any():
        db, (iy, ix) = distance_transform_edt(~big, return_indices=True)
        n = 0
        while n < specks:
            x, y = rng.integers(0, w), rng.integers(0, h)
            if rng.random() > np.exp(-db[y, x] / (h * 0.055)) + 0.006:
                continue
            n += 1
            r = min(rng.lognormal(0.2, 0.62), 6.5)
            q = int(r * 2 + 3)
            y0, y1, x0, x1 = max(0, y - q), min(h, y + q), max(0, x - q), min(w, x + q)
            yy, xx = np.mgrid[y0:y1, x0:x1]
            a = rng.uniform(0, np.pi)
            u, v = (xx - x) * np.cos(a) + (yy - y) * np.sin(a), -(xx - x) * np.sin(a) + (yy - y) * np.cos(a)
            dd = np.hypot(u, v * rng.uniform(1, 2.2)) + (fine[y0:y1, x0:x1] - 0.5) * r * 2.4
            z = np.clip(r - dd + 0.5, 0, 1) * (0.45 + 0.5 * crinkle[y0:y1, x0:x1])
            box = np.s_[y0:y1, x0:x1]
            take = z > height[box]
            height[box] = np.where(take, z, height[box])
            when[box] = np.where(take, order[iy[y, x], ix[y, x]] + 0.04, when[box])
    return height, when, near


def light_gold(height, lx=-0.45, ly=-0.62):
    """The same lighting the page does live, for previews and the no-WebGL fallback."""
    z = gaussian_filter(height, 1.1) * 13
    gy, gx = np.gradient(z)
    n = np.dstack([-gx, -gy, np.ones_like(z)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    l = np.array([lx, ly, 0.64])
    l = l / np.linalg.norm(l)
    diff = (n * l).sum(2)
    r = 2 * n[..., 2:3] * n - np.array([0, 0, 1.0])
    spec = np.clip((r * l).sum(2), 0, 1)
    band = 0.5 + 0.5 * np.sin(r[..., 0] * 4.2 - r[..., 1] * 5.4 + lx * 3 + ly * 2 + height * 3.0)
    t = np.clip(0.04 + 0.46 * np.clip(diff, 0, 1) + 0.42 * band, 0, 1)[..., None]
    ramp = np.where(t < 0.55, hexa("#5b3d14") + (hexa("#C5A059") - hexa("#5b3d14")) * t / 0.55,
                    hexa("#C5A059") + (hexa("#F3DDA6") - hexa("#C5A059")) * (t - 0.55) / 0.45)
    return np.clip(ramp + (spec**18)[..., None] * 0.55, 0, 1)


def save(name, stone, height, when, quality=82, baked=True):
    h, w = height.shape
    Image.fromarray((np.clip(stone, 0, 1) * 255).astype(np.uint8)).save(f"{OUT}/{name}.webp", quality=quality, method=6)
    Image.fromarray((np.clip(height, 0, 1) * 255).astype(np.uint8)).save(f"{OUT}/{name}-gold.webp", quality=84, method=6)
    o = Image.fromarray((np.clip(when, 0, 1) * 255).astype(np.uint8)).resize((w // 3, h // 3), Image.BILINEAR)
    o.save(f"{OUT}/{name}-order.webp", quality=80, method=6)
    m = smooth(0.06, 0.2, height)[..., None]
    full = Image.fromarray((np.clip(stone * (1 - m) + light_gold(height) * m, 0, 1) * 255).astype(np.uint8))
    if baked:
        full.save(f"{OUT}/{name}-baked.webp", quality=80, method=6)
    full.save(f"{PREVIEW}/{name}.png")


def white_stone(shape, seed, angle, strength, near=None):
    """Polished white marble: nearly even, with smoky drifts and fine grey veins."""
    cloud = warp(noise(shape, 4.4, seed, angle, 2.0), (noise(shape, 4.4, seed + 5) - 0.5) * 500, (noise(shape, 4.4, seed + 6) - 0.5) * 500)
    haze = smooth(0.5, 0.86, cloud) * strength
    grey = stone_veins(shape, seed + 10, angle, 4, 1.5) * strength
    grain = noise(shape, 1.2, seed + 90, low=120)
    stone = hexa("#FCFBF9") - (haze * 0.10)[..., None] * np.array([1, 0.98, 0.93])
    stone -= (grey * 0.36)[..., None] * np.array([1.0, 0.98, 0.93])
    stone += (grain[..., None] - 0.5) * 0.008
    if near is not None:  # Warm staining beside the gold, as in real fractured stone.
        stain = (np.exp(-near * 2.6) * 0.8 + np.exp(-near * 0.7) * 0.22) * (0.3 + noise(shape, 3.6, seed + 77))
        stone -= stain[..., None] * np.array([0.11, 0.16, 0.25])
    return stone


def slab():
    """The opening slab. Its main crack runs top to bottom, because the page later splits along it."""
    h, w = 1600, 2560
    rng = np.random.default_rng(41)
    y = np.linspace(-0.02, 1.02, 900)
    x = np.interp(y, [-0.02, 0.16, 0.36, 0.55, 0.72, 0.88, 1.02], [0.585, 0.548, 0.566, 0.492, 0.505, 0.447, 0.43])
    for amp, freq in ((0.011, 5), (0.006, 13), (0.0034, 31), (0.0017, 70), (0.0008, 160)):
        knots = rng.normal(0, amp, freq + 2)
        x += np.interp(y, np.linspace(-0.02, 1.02, freq + 2), knots)
    main = np.column_stack([x * w, y * h])
    t = np.linspace(0, 1, 900)
    lines = [(main, t * 0.62, 11 + 7 * np.sin(t * 9 + 1) ** 2)]
    lines += branches(main, t * 0.62, 15, rng, h, spread=(0.45, 1.25), density=1.25)
    # Two more veins cross the slab so the composition is not a single line.
    for a, b, start, wd in (((1.02, 0.1), (0.56, 0.33), 0.3, 9), ((-0.02, 0.83), (0.49, 0.6), 0.36, 10), ((0.74, 1.03), (1.03, 0.66), 0.55, 7), ((0.0, 0.3), (0.2, -0.03), 0.5, 5)):
        p0, p1 = (b, a) if start < 0.5 else (a, b)
        line = fractal_line((p0[0] * w, p0[1] * h), (p1[0] * w, p1[1] * h), 0.07, rng)
        o = start + np.linspace(0, 0.38, len(line))
        lines.append((line, o, wd * (0.6 + 0.4 * np.sin(np.linspace(0, 8, len(line))) ** 2)))
        lines += branches(line, o, wd, rng, h, 1, density=0.9)
    height, when, near = draw_gold((h, w), lines, 5, specks=1500)
    stone = white_stone((h, w), 300, -0.62, 1.0, near)
    save("slab", stone, height, when / max(1.0, when[height > 0.1].max()))
    json.dump([round(float(v), 5) for v in np.interp(np.linspace(0, 1, 128), y, x)], open(f"{OUT}/crack.json", "w"))


def black():
    h, w = 1600, 2560
    shape = (h, w)
    rng = np.random.default_rng(77)
    lines = []
    for a, b, start, wd in (((-0.02, 0.52), (0.42, -0.03), 0.0, 13), ((1.03, 0.16), (0.62, 1.03), 0.1, 15), ((0.3, 1.03), (0.62, 0.36), 0.2, 6), ((0.62, 0.36), (0.83, -0.02), 0.45, 6), ((-0.02, 0.9), (0.2, 0.62), 0.3, 9)):
        line = fractal_line((a[0] * w, a[1] * h), (b[0] * w, b[1] * h), 0.085, rng)
        o = start + np.linspace(0, 0.5, len(line))
        lines.append((line, o, wd * (0.35 + 0.65 * np.sin(np.linspace(0, 10, len(line)) + wd) ** 2)))
        lines += branches(line, o, wd, rng, h, 0, density=0.9)
    height, when, near = draw_gold(shape, lines, 60, specks=1100)
    cloud = noise(shape, 3.7, 500, -0.7, 1.9)
    smoke = smooth(0.44, 0.9, warp(cloud, (noise(shape, 4.2, 501) - 0.5) * 520, (noise(shape, 4.2, 502) - 0.5) * 520))
    pale = stone_veins(shape, 520, -0.7, 3, 1.1) * 0.6
    grain = noise(shape, 0.8, 590, low=80)
    stone = hexa("#121214") + (smoke * 0.17)[..., None] * np.array([1, 1, 1.04]) + (pale * 0.36)[..., None]
    stone += (grain[..., None] - 0.5) * 0.016
    stone *= (1 - 0.45 * np.exp(-near * 1.3))[..., None]
    save("black", stone, height, when / max(1.0, when[height > 0.1].max()))


def wall():
    """A quiet wall with hairline gold, for areas that carry text and pictures."""
    h, w = 1500, 2400
    rng = np.random.default_rng(19)
    lines = []
    for a, b, start, wd in (((-0.02, 0.24), (0.62, 0.02), 0, 2.9), ((0.36, 0.1), (0.47, 0.62), 0.2, 2.2), ((0.47, 0.5), (1.03, 0.3), 0.3, 2.6), ((0.1, 1.03), (0.47, 0.56), 0.3, 2.4), ((0.7, 1.03), (1.03, 0.78), 0.5, 2.6)):
        line = fractal_line((a[0] * w, a[1] * h), (b[0] * w, b[1] * h), 0.075, rng)
        o = start + np.linspace(0, 0.4, len(line))
        lines.append((line, o, wd * (0.2 + 0.8 * np.sin(np.linspace(0, 12, len(line)) + wd * 3) ** 2)))
        lines += branches(line, o, wd, rng, h, 1, density=0.8)
    height, when, near = draw_gold((h, w), lines, 25, specks=120)
    stone = white_stone((h, w), 900, -0.5, 0.62, near * 2.2)
    stone = stone * hexa("#F8F7F4") / hexa("#FCFBF9")
    save("wall", stone, height, when)


if __name__ == "__main__":
    only = sys.argv[3:] or ["slab", "black", "wall"]
    for name in only:
        {"slab": slab, "black": black, "wall": wall}[name]()
        print("made", name)
