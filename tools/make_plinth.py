"""Ray-traces a product screen standing on a marble plinth in window light.

    python make_plinth.py <screen image> <output.webp> <marble preview folder> [width]
"""
import sys

import numpy as np
from PIL import Image

SCREEN, OUT, STONE = sys.argv[1:4]
WIDTH = int(sys.argv[4]) if len(sys.argv) > 4 else 2560
HEIGHT = WIDTH * 5 // 8
rng = np.random.default_rng(3)


def load(path):
    return (np.asarray(Image.open(path).convert("RGB"), np.float32) / 255) ** 2.2


def sample(img, u, v):
    h, w = img.shape[:2]
    x, y = np.mod(u, 1) * (w - 1), np.mod(v, 1) * (h - 1)
    x0, y0 = x.astype(int), y.astype(int)
    x1, y1 = np.minimum(x0 + 1, w - 1), np.minimum(y0 + 1, h - 1)
    fx, fy = (x - x0)[:, None], (y - y0)[:, None]
    return (img[y0, x0] * (1 - fx) + img[y0, x1] * fx) * (1 - fy) + (img[y1, x0] * (1 - fx) + img[y1, x1] * fx) * fy


def unit(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


wall_tex, floor_tex, screen = load(f"{STONE}/wall.png"), load(f"{STONE}/slab.png"), load(SCREEN)
GOLD = np.array([0.77, 0.56, 0.25]) ** 1.5
CX, RADIUS, TOP, WALL = 1.0, 1.42, 0.34, -2.3
PW = 2.1
PH = PW * screen.shape[0] / screen.shape[1]
YAW = np.deg2rad(13)
PC = np.array([CX, TOP + PH / 2 + 0.03, 0.05])
HALF = np.array([PW / 2 + 0.035, PH / 2 + 0.035, 0.035])
SUN = unit(np.array([-0.80, 0.92, 0.80]))
ACROSS = unit(np.cross(SUN, np.array([0.5, 1.0, 0.1])))
FAR = 1e6


def turn(v, a):
    c, s = np.cos(a), np.sin(a)
    return np.stack([v[..., 0] * c - v[..., 2] * s, v[..., 1], v[..., 0] * s + v[..., 2] * c], -1)


def hit_plinth(o, d):
    ox, oz = o[:, 0] - CX, o[:, 2]
    a = d[:, 0] ** 2 + d[:, 2] ** 2 + 1e-12
    b = ox * d[:, 0] + oz * d[:, 2]
    c = ox**2 + oz**2 - RADIUS**2
    disc = b * b - a * c
    t1 = np.where(disc > 0, (-b - np.sqrt(np.maximum(disc, 0))) / a, FAR)
    y = o[:, 1] + t1 * d[:, 1]
    t1 = np.where((t1 > 1e-3) & (y > 0) & (y < TOP), t1, FAR)
    t2 = (TOP - o[:, 1]) / np.where(np.abs(d[:, 1]) < 1e-9, 1e-9, d[:, 1])
    r = np.hypot(ox + t2 * d[:, 0], oz + t2 * d[:, 2])
    t2 = np.where((t2 > 1e-3) & (r < RADIUS), t2, FAR)
    return np.minimum(t1, t2), t2 < t1


def hit_panel(o, d):
    lo, ld = turn(o - PC, YAW), turn(d, YAW)
    inv = 1 / np.where(np.abs(ld) < 1e-9, 1e-9, ld)
    a, b = (-HALF - lo) * inv, (HALF - lo) * inv
    near, far = np.minimum(a, b).max(1), np.maximum(a, b).min(1)
    return np.where((near < far) & (near > 1e-3), near, FAR), lo, ld


def blocked(o, d):
    return (hit_plinth(o, d)[0] < FAR) | (hit_panel(o, d)[0] < FAR)


def sunlight(p, n, spp):
    """Sun through tall window openings, with soft edges."""
    facing = np.clip((n * SUN).sum(1), 0, 1)
    total = np.zeros(len(p))
    for _ in range(spp):
        d = unit(SUN + rng.normal(0, 0.014, (len(p), 3)))
        u = (p * ACROSS).sum(1) + rng.normal(0, 0.035, len(p))
        lit = np.zeros(len(p), bool)
        for a, b in ((-3.6, -2.7), (-2.35, -0.95), (-0.62, 0.98), (1.3, 1.62), (2.1, 3.4)):
            lit |= (u > a) & (u < b)
        total += lit & ~blocked(p + n * 2e-3, d)
    return facing * total / spp


def ambient(p, n, spp):
    total = np.zeros(len(p))
    for _ in range(spp):
        d = unit(n + unit(rng.normal(0, 1, (len(p), 3))) * 0.98)
        total += ~blocked(p + n * 2e-3, d)
    a = total / spp
    a *= 1 - 0.30 * np.exp(-np.maximum(p[:, 2] - WALL, 0) / 0.5) * (n[:, 1] > 0.5)
    a *= 1 - 0.30 * np.exp(-np.maximum(p[:, 1], 0) / 0.5) * (n[:, 2] > 0.5)
    return 0.35 + 0.65 * a


def trace(o, d, depth, spp):
    n_rays = len(o)
    t_wall = np.where(d[:, 2] < -1e-6, (WALL - o[:, 2]) / np.where(d[:, 2] < -1e-6, d[:, 2], -1), FAR)
    t_floor = np.where(d[:, 1] < -1e-6, -o[:, 1] / np.where(d[:, 1] < -1e-6, d[:, 1], -1), FAR)
    t_pl, on_top = hit_plinth(o, d)
    t_pa, lo, ld = hit_panel(o, d)
    ts = np.stack([t_wall, t_floor, t_pl, t_pa], 1)
    which, t = ts.argmin(1), ts.min(1)
    p = o + d * t[:, None]
    n, albedo, gloss = np.zeros((n_rays, 3)), np.zeros((n_rays, 3)), np.zeros(n_rays)
    metal, glow = np.zeros(n_rays, bool), np.zeros((n_rays, 3))

    m = which == 0
    n[m] = [0, 0, 1]
    albedo[m] = sample(wall_tex, 0.40 + p[m, 0] / 8.8, 0.82 - p[m, 1] / 5.5)
    m = which == 1
    n[m] = [0, 1, 0]
    albedo[m] = sample(wall_tex, 0.1 + p[m, 0] / 9, 0.3 + p[m, 2] / 6)
    gloss[m] = 0.10
    m = which == 2
    top, side = m & on_top, m & ~on_top
    n[top] = [0, 1, 0]
    albedo[top] = sample(floor_tex, 0.60 + (p[top, 0] - CX) / 7, 0.62 + p[top, 2] / 4.4)
    rim = np.hypot(p[:, 0] - CX, p[:, 2])
    n[side] = np.stack([(p[side, 0] - CX) / RADIUS, 0 * p[side, 0], p[side, 2] / RADIUS], 1)
    albedo[side] = sample(floor_tex, 0.5 + np.arctan2(p[side, 0] - CX, p[side, 2]) / 5, 0.2 + p[side, 1] / 4.4)
    edge = top & (rim > RADIUS - 0.02)
    n[edge] = unit(np.stack([(p[edge, 0] - CX) / RADIUS, 0 * p[edge, 0] + 0.8, p[edge, 2] / RADIUS], 1))
    band = side & (np.abs(p[:, 1] - 0.07) < 0.018)
    metal |= band
    gloss[m] = 0.05
    m = which == 3
    if m.any():
        q = lo[m] + ld[m] * t[m, None]
        rel = np.abs(q) / HALF
        axis = rel.argmax(1)
        ln = np.zeros((m.sum(), 3))
        ln[np.arange(len(q)), axis] = np.sign(q[np.arange(len(q)), axis])
        n[m] = turn(ln, -YAW)
        front = (axis == 2) & (q[:, 2] > 0)
        inside = front & (np.abs(q[:, 0]) < PW / 2) & (np.abs(q[:, 1]) < PH / 2)
        colour = sample(screen, np.clip(q[:, 0] / PW + 0.5, 0, 0.9999), np.clip(0.5 - q[:, 1] / PH, 0, 0.9999))
        idx = np.where(m)[0]
        albedo[idx[inside]] = colour[inside] * 0.72
        glow[idx[inside]] = colour[inside] * 0.42
        metal[idx[~inside]] = True
        gloss[idx[inside]] = 0.03
    albedo[metal] = GOLD

    sun, sky = sunlight(p, n, spp), ambient(p, n, spp)
    light = sun[:, None] * np.array([1.0, 0.91, 0.76]) * 1.42 + sky[:, None] * np.array([0.93, 0.86, 0.77]) * 0.64
    out = albedo * light + glow
    if metal.any():
        half = unit(SUN - d)
        s = np.clip((n * half).sum(1), 0, 1) ** 24
        out[metal] = GOLD * (light[metal] * 0.9 + 0.35) + (s * 1.4)[metal, None] * np.array([1, 0.85, 0.55])
    if depth:
        m = (gloss > 0) & ~metal
        if m.any():
            r = d[m] - 2 * (d[m] * n[m]).sum(1, keepdims=True) * n[m]
            r = unit(r + rng.normal(0, 0.006, r.shape))
            facing = 1 - np.clip(-(d[m] * n[m]).sum(1), 0, 1)
            k = (gloss[m] + (1 - gloss[m]) * 0.75 * facing**5)[:, None]
            out[m] = out[m] * (1 - k) + trace(p[m] + n[m] * 2e-3, r, 0, 2) * k
    return out


eye, target = np.array([0.0, 1.35, 7.2]), np.array([0.0, 1.02, 0.0])
fwd = unit(target - eye)
right = unit(np.cross(fwd, [0, 1, 0]))
up = np.cross(right, fwd)
tan = np.tan(np.deg2rad(16.5))
rows = []
for y0 in range(0, HEIGHT, 100):
    yy, xx = np.mgrid[y0 : min(y0 + 100, HEIGHT), 0:WIDTH]
    sx = ((xx.ravel() + 0.5) / WIDTH * 2 - 1) * tan * 1.6
    sy = (1 - (yy.ravel() + 0.5) / HEIGHT * 2) * tan
    d = unit(fwd + sx[:, None] * right + sy[:, None] * up)
    rows.append(trace(np.broadcast_to(eye, d.shape).copy(), d, 1, 12).reshape(yy.shape + (3,)))
img = np.concatenate(rows)
img = 1 - np.exp(-1.45 * img)
img = np.clip(img * 1.06, 0, 1) ** (1 / 2.2)
final = Image.fromarray((img * 255).astype(np.uint8)).resize((min(WIDTH, 1920), min(WIDTH, 1920) * 5 // 8), Image.LANCZOS)
final.save(OUT, quality=86, method=6)
print("rendered", OUT, final.size)
