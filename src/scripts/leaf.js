// 300 flakes of gold leaf that lift off and settle into a picture for each story.
// Every flake is a spring, so a new scene can interrupt the last one at any moment.
import { weeks } from "../data/weeks.js";

const N = 300;
const SHAPES = 18;
const SPRITE = 72;

let seed = 23;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const noise = Array.from({ length: N }, () => [random(), random(), random()]);
const flake = (x, y, r, gold = 1) => ({ x, y, r, gold });
const fill = (points) => Array.from({ length: N }, (_, i) => points[i % points.length]);

// Torn leaf, drawn once in gold, once as dull stone, and once as a pale highlight.
function makeSprites() {
  const make = () => Object.assign(document.createElement("canvas"), { width: SPRITE, height: SPRITE });
  return Array.from({ length: SHAPES }, () => {
    const corners = 9 + Math.floor(random() * 4);
    const points = Array.from({ length: corners }, (_, i) => {
      const a = ((i + (random() - 0.5) * 0.7) / corners) * Math.PI * 2, r = SPRITE * (0.33 + random() * 0.14);
      return [SPRITE / 2 + Math.cos(a) * r, SPRITE / 2 + Math.sin(a) * r];
    });
    const folds = Array.from({ length: 4 }, () => [random() * SPRITE, random() * SPRITE, random() * Math.PI, 5 + random() * 12, random()]);
    const tilt = random() * Math.PI;
    const paint = (stops, light, dark) => {
      const c = make(), ctx = c.getContext("2d");
      ctx.beginPath();
      points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
      ctx.closePath();
      ctx.save();
      ctx.clip();
      const dx = Math.cos(tilt) * SPRITE * 0.5, dy = Math.sin(tilt) * SPRITE * 0.5;
      const g = ctx.createLinearGradient(SPRITE / 2 - dx, SPRITE / 2 - dy, SPRITE / 2 + dx, SPRITE / 2 + dy);
      stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, SPRITE, SPRITE);
      for (const [x, y, a, w, k] of folds) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.fillStyle = k > 0.45 ? light : dark;
        ctx.fillRect(-SPRITE, -w / 2, SPRITE * 2, w);
        ctx.restore();
      }
      ctx.restore();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = dark;
      ctx.stroke();
      return c;
    };
    return {
      gold: paint(["#9a7431", "#C5A059", "#ead08f", "#b98f43", "#8E6E3E"], "rgb(250 232 182 / .42)", "rgb(96 66 22 / .34)"),
      stone: paint(["#8d8880", "#aaa59b", "#98938a", "#7d7870"], "rgb(255 255 255 / .2)", "rgb(60 56 50 / .25)"),
      shine: paint(["#fff3cf", "#ffffff", "#f6dfa2"], "rgb(255 255 255 / .5)", "rgb(255 236 190 / .2)"),
    };
  });
}

function makeShadow() {
  const c = Object.assign(document.createElement("canvas"), { width: 64, height: 64 }), ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 6, 32, 32, 31);
  g.addColorStop(0, "rgb(70 50 20 / .5)");
  g.addColorStop(0.55, "rgb(70 50 20 / .22)");
  g.addColorStop(1, "rgb(70 50 20 / 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return c;
}

// Evenly spaced points along a drawn line.
function along(path, count, closed = false) {
  const pts = closed ? [...path, path[0]] : path;
  const gaps = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = gaps.reduce((a, b) => a + b, 0);
  return Array.from({ length: count }, (_, n) => {
    let d = (n / (closed ? count : count - 1)) * total, i = 0;
    while (i < gaps.length - 1 && d > gaps[i]) d -= gaps[i++];
    const k = gaps[i] ? Math.min(d / gaps[i], 1) : 0;
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
  });
}

const scenes = {
  // A padlock with a dark keyhole.
  lock(w, h) {
    const s = Math.min(w * 0.86, h * 0.9), u = s / 16.5, cx = w / 2, top = h / 2 - s * 0.06, points = [];
    for (let r = 0; r < 10; r++)
      for (let c = -6; c <= 6; c++) {
        const hole = Math.hypot(c, r - 3.6) < 1.75 || (Math.abs(c) < 1 && r > 4 && r < 8);
        if (!hole) points.push(flake(cx + c * u, top + r * u, u * 0.56));
      }
    for (const k of [-0.62, 0, 0.62]) {
      const a = (4 + k) * u, up = 3.1 * u;
      const arc = Array.from({ length: 24 }, (_, i) => [cx - a * Math.cos((i / 23) * Math.PI), top - up - a * Math.sin((i / 23) * Math.PI)]);
      along([[cx - a, top - u * 0.9], ...arc, [cx + a, top - u * 0.9]], 58).forEach(([x, y]) => points.push(flake(x, y, u * 0.36, 0.12)));
    }
    return fill(points.slice(0, N));
  },
  // One flake is 200 complaints, so the year is exactly 300 flakes.
  surge(w, h) {
    const total = weeks.reduce((sum, [, n]) => sum + n, 0);
    const share = weeks.map(([, n]) => (n / total) * N), counts = share.map(Math.floor);
    const spare = N - counts.reduce((a, b) => a + b, 0);
    share.map((s, i) => [s - counts[i], i]).sort((a, b) => b[0] - a[0]).slice(0, spare).forEach(([, i]) => counts[i]++);
    const peak = Math.max(...counts), px = (w * 0.82) / weeks.length, py = Math.min((h * 0.76) / peak, px * 1.1);
    const left = w / 2 - ((weeks.length - 1) / 2) * px, floor = h * 0.88, r = Math.max(Math.min(px, py * 1.5) * 0.62, 2.4);
    const points = [];
    counts.forEach((c, i) => {
      for (let k = 0; k < c; k++) points.push(flake(left + i * px, floor - k * py, c === peak ? r * 1.9 : r, c === peak ? 1 : 0.12));
    });
    return points;
  },

  routing(w, h, right) {
    const s = Math.min(w * 0.76, h * 0.7), gap = s / 18;
    const x0 = w / 2 - 8.5 * gap, top = h / 2 - 9 * gap;
    return Array.from({ length: N }, (_, i) =>
      i < right
        ? flake(x0 + (i % 18) * gap, top + Math.floor(i / 18) * gap, gap * 0.58)
        : flake(w / 2 + (noise[i][0] - 0.5) * s * 1.06, top + (14.6 + noise[i][1] * 4.2) * gap, gap * 0.42, 0)
    );
  },

  search(w, h) {
    const s = Math.min(w * 0.78, h * 0.74), big = s / 10, small = s / 25;
    const top = h / 2 - s * 0.49, left = w / 2 - s / 2;
    return Array.from({ length: N }, (_, i) =>
      i < 50
        ? flake(left + ((i % 10) + 0.5) * big, top + (Math.floor(i / 10) + 0.5) * big, big * 0.5, i < 39 ? 1 : 0)
        : flake(left + (((i - 50) % 25) + 0.5) * small, top + s * 0.58 + Math.floor((i - 50) / 25) * small, small * 0.24, 0)
    );
  },

  // Five papers, with the passage that holds the answer in gold.
  pages(w, h) {
    const s = Math.min(w * 0.84, h * 0.92), pw = s * 0.27, u = pw / 7, points = [];
    [[-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1]].forEach(([cx, row], paper) => {
      const x = w / 2 + cx * s * 0.335 - u * 2.5, y = h / 2 + (row ? s * 0.07 : -s * 0.43);
      for (let l = 0; l < 10; l++)
        for (let i = 0; i < (l === 9 ? 3 : l === 4 ? 5 : 6); i++) points.push(flake(x + i * u, y + l * u * 1.12, u * 0.5, paper === 3 && l > 2 && l < 6 ? 1 : 0.08));
    });
    return fill(points.slice(0, N));
  },

  // A reply bubble that passes its check.
  bubble(w, h) {
    const s = Math.min(w * 0.8, h * 0.8), cx = w / 2, cy = h / 2 - s * 0.05, a = s * 0.48, b = s * 0.36;
    const edge = Array.from({ length: 120 }, (_, i) => {
      const t = (i / 120) * 2 * Math.PI + Math.PI * 0.62, c = Math.cos(t), n = Math.sin(t);
      return [cx + a * Math.sign(c) * Math.abs(c) ** 0.55, cy + b * Math.sign(n) * Math.abs(n) ** 0.55];
    });
    const points = along([...edge, [cx - s * 0.34, cy + s * 0.55]], 124, true).map(([x, y]) => flake(x, y, s * 0.018, 0.15));
    for (let k = -2; k <= 2; k++)
      along([[cx - s * 0.2, cy + s * 0.01 + k * s * 0.022], [cx - s * 0.06, cy + s * 0.14 + k * s * 0.022], [cx + s * 0.23, cy - s * 0.15 + k * s * 0.022]], 34).forEach(([x, y]) => points.push(flake(x, y, s * 0.019)));
    return fill(points);
  },

  // Two shelves of books, the rare ones in gold.
  shelf(w, h) {
    const s = Math.min(w * 0.82, h * 0.86), u = s / 11, points = [];
    const rows = [[8, 9, 7, 9, 10, 8, 9, 7, 10, 8], [9, 7, 10, 8, 8, 10, 7, 9, 8, 9]], rare = [[4, 8], [2, 5]];
    rows.forEach((books, r) => {
      const floor = h / 2 + (r ? s * 0.46 : -s * 0.04);
      books.forEach((tall, i) => {
        for (let k = 0; k < tall; k++) points.push(flake(w / 2 + (i - 4.5) * u, floor - (k + 0.9) * u * 0.46, u * 0.42, rare[r].includes(i) ? 1 : 0.06));
      });
      for (let i = 0; i < 40; i++) points.push(flake(w / 2 + (i / 39 - 0.5) * s * 1.02, floor + u * 0.12, u * 0.2, 0.75));
    });
    return fill(points.slice(0, N));
  },

  // A drone sensing walls and mines along 32 rays, with gold cores to collect.
  arena(w, h) {
    const s = Math.min(w * 0.78, h * 0.74), l = w / 2 - s / 2, t = h / 2 - s / 2;
    const drone = [0.4, 0.56], mines = [[0.68, 0.36, 0.06], [0.2, 0.24, 0.05], [0.62, 0.84, 0.055]];
    const points = [flake(l + drone[0] * s, t + drone[1] * s, s * 0.04)];
    for (const [x, y] of [[0.86, 0.62], [0.36, 0.12], [0.12, 0.8]]) points.push(flake(l + x * s, t + y * s, s * 0.036));
    for (const [x, y, r] of mines)
      for (let i = 0; i < 9; i++) points.push(flake(l + (x + r * Math.cos((i / 9) * 2 * Math.PI)) * s, t + (y + r * Math.sin((i / 9) * 2 * Math.PI)) * s, s * 0.014, 0));
    for (let i = 0; i < 76; i++) {
      const side = Math.floor(i / 19), k = (i % 19) / 19;
      const [x, y] = [[k, 0], [1, k], [1 - k, 1], [0, 1 - k]][side];
      points.push(flake(l + x * s, t + y * s, s * 0.011, 0.6));
    }
    const rays = [];
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * 2 * Math.PI, dx = Math.cos(a), dy = Math.sin(a);
      for (let d = 0.075, step = 0; d < 1; d += 0.052, step++) {
        const x = drone[0] + dx * d, y = drone[1] + dy * d;
        if (x < 0.02 || x > 0.98 || y < 0.02 || y > 0.98 || mines.some(([mx, my, r]) => Math.hypot(x - mx, y - my) < r + 0.012)) break;
        rays.push([step, flake(l + x * s, t + y * s, s * 0.0092, 0.8)]);
      }
    }
    rays.sort((a, b) => a[0] - b[0]);
    return fill(points.concat(rays.map((r) => r[1])).slice(0, N));
  },

  // Three hunters close in on one runner, the big flake. The more often the pack wins, the longer their routes and the nearer they are.
  pack(w, h, caught = N - 1) {
    const s = Math.min(w * 0.9, h * 0.92), share = caught / (N - 1), cx = w / 2, cy = h / 2;
    const u = s * 0.0215, points = [flake(cx, cy, s * 0.05)];
    const head = [];
    for (let row = 0; row < 10; row++)
      for (let k = 0; k <= row; k++) if (row < 6 || Math.abs(k - row / 2) > (row - 5.4) * 0.62) head.push([row, (k - row / 2) * 1.04]);
    // Where each hunter comes from, and how far its route bends.
    const ways = [[-1.72, 0.95], [0.38, 0.8], [2.62, -0.85]], gap = s * (0.085 + (1 - share) * 0.1);
    for (let i = 1; i < N; i++) {
      const [a, bend] = ways[(i - 1) % 3], n = Math.floor((i - 1) / 3);
      if (i > caught) {
        const t = noise[i][0] * Math.PI * 2, d = s * (0.17 + 0.33 * Math.sqrt(noise[i][1]));
        points.push(flake(cx + Math.cos(t) * d, cy + Math.sin(t) * d, u * 0.46, 0));
      } else if (n < head.length) {
        const out = gap + head[n][0] * u, side = head[n][1] * u;
        points.push(flake(cx + Math.cos(a) * out - Math.sin(a) * side, cy + Math.sin(a) * out + Math.cos(a) * side, u * 0.64));
      } else {
        const k = (n - head.length) / (N / 3 - head.length), out = gap + (8.6 + k * 9.6) * u, turn = a + bend * k ** 1.5;
        points.push(flake(cx + Math.cos(turn) * out, cy + Math.sin(turn) * out, u * (0.4 - k * 0.22)));
      }
    }
    return points;
  },

  // A floor plan. Three dotted routes go around what the guard can see.
  routes(w, h) {
    const s = Math.min(w * 0.84, h * 0.84), l = w / 2 - s / 2, t = h / 2 - s / 2, points = [];
    const at = (x, y, r, g) => points.push(flake(l + x * s, t + y * s, s * r, g));
    along([[0, 0], [1, 0], [1, 1], [0, 1]], 72, true).forEach(([x, y]) => at(x, y, 0.0125, 0.1));
    for (const [x, y, c, r] of [[0.2, 0.2, 3, 3], [0.2, 0.62, 3, 4], [0.52, 0.72, 4, 3], [0.74, 0.1, 3, 2]])
      for (let i = 0; i < c * r; i++) at(x + (i % c) * 0.042, y + Math.floor(i / c) * 0.042, 0.021, 0.04);
    // The guard and the cone it sees.
    const guard = [0.86, 0.45];
    at(...guard, 0.04, 0);
    for (let ring = 1; ring < 8; ring++)
      for (let k = 0; k < ring + 1; k++) {
        const a = Math.PI + 0.08 + ((k - ring / 2) / ring) * 0.8, d = 0.05 + ring * 0.058;
        at(guard[0] + Math.cos(a) * d, guard[1] + Math.sin(a) * d, 0.009, 0);
      }
    const goals = [[0.82, 0.29], [0.95, 0.45], [0.84, 0.63]];
    const ways = [
      [[0.08, 0.42], [0.12, 0.12], [0.42, 0.09], [0.62, 0.26], goals[0]],
      [[0.08, 0.5], [0.37, 0.56], [0.46, 0.92], [0.9, 0.9], [0.95, 0.7], goals[1]],
      [[0.08, 0.58], [0.38, 0.52], [0.48, 0.64], [0.7, 0.66], goals[2]],
    ];
    ways.forEach((way) => {
      at(...way[0], 0.034, 1);
      along(way, 34).slice(2).forEach(([x, y], i, all) => at(x, y, i === all.length - 1 ? 0.02 : 0.0115, 1));
    });
    return fill(points.slice(0, N));
  },

  // Five by five squares, the walls in gold, and two pawns.
  board(w, h) {
    const s = Math.min(w * 0.82, h * 0.86), c = s / 5, l = w / 2 - s / 2, t = h / 2 - s / 2, points = [];
    const pawns = [[2, 1, 1], [1, 3, 0]];
    for (let i = 0; i < 25; i++) {
      const x = i % 5, y = Math.floor(i / 5), pawn = pawns.find((p) => p[0] === x && p[1] === y);
      if (pawn) points.push(flake(l + (x + 0.5) * c, t + (y + 0.5) * c, c * 0.32, pawn[2]));
      else for (let k = 0; k < 9; k++) points.push(flake(l + (x + 0.5 + ((k % 3) - 1) * 0.235) * c, t + (y + 0.5 + (Math.floor(k / 3) - 1) * 0.235) * c, c * 0.092, 0.04));
    }
    // Each wall closes two squares: where it starts, and which way it runs.
    for (const [x, y, flat] of [[1, 1, 1], [1, 1, 0], [3, 2, 1], [4, 2, 0], [2, 4, 1]])
      for (let k = 0; k < 14; k++) {
        const d = 0.1 + (k / 13) * 1.8;
        points.push(flake(l + (x + (flat ? d : 0)) * c, t + (y + (flat ? 0 : d)) * c, c * 0.088, 1));
      }
    return fill(points.slice(0, N));
  },

  // A notebook page: four people, four hours, sixteen statements. One of them is a lie.
  notebook(w, h) {
    const s = Math.min(w * 0.82, h * 0.86), c = s / 4, l = w / 2 - s / 2, t = h / 2 - s / 2, points = [];
    for (let i = 0; i < 16; i++) points.push(flake(l + ((i % 4) + 0.5) * c, t + (Math.floor(i / 4) + 0.5) * c, c * 0.25, i === 6 ? 0 : 1));
    for (let line = 0; line < 5; line++)
      for (let k = 0; k < 28; k++) {
        const d = (k / 27) * s;
        points.push(flake(l + d, t + line * c, s * 0.0085, 0.3), flake(l + line * c, t + d, s * 0.0085, 0.3));
      }
    return fill(points);
  },
};

let art;

export function createLeaf(canvas) {
  const ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  art ??= { sprites: makeSprites(), shadow: makeShadow() };
  const { sprites, shadow } = art;
  let w = 0, h = 0, scene = null, option, targets = null, slots = null, frame = 0, last = 0, light = 0.3;
  const flakes = noise.map(([a, b, c], i) => ({
    u: a, v: b, x: 0, y: 0, vx: 0, vy: 0, r: 0, gold: 1, wait: 0, flip: 0,
    k: 26 + c * 26, turn: random() * Math.PI * 2, spin: random() * 2 - 1, sprite: sprites[i % SHAPES],
  }));

  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      const lift = Math.min(Math.hypot(f.vx, f.vy) / 700, 1), s = f.r * (2.2 + lift * 5);
      ctx.globalAlpha = 0.8 - lift * 0.5;
      ctx.drawImage(shadow, f.x - s * 0.55 + f.r * (0.28 + lift * 3), f.y - s * 0.55 + f.r * (0.42 + lift * 5), s * 1.25, s * 1.25);
    }
    for (const f of flakes) {
      const s = f.r * 2.5, shine = Math.max(0, Math.cos(f.turn * 2 + (f.x / w) * 4 - (f.y / h) * 2 + light * 9 + f.flip)) ** 8;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.turn + f.flip * 0.35 * f.spin);
      ctx.scale(1, Math.max(Math.abs(Math.cos(f.flip)), 0.14));
      if (f.gold < 0.98) { ctx.globalAlpha = 1; ctx.drawImage(f.sprite.stone, -s / 2, -s / 2, s, s); }
      if (f.gold > 0.02) { ctx.globalAlpha = f.gold; ctx.drawImage(f.sprite.gold, -s / 2, -s / 2, s, s); }
      const glint = shine * f.gold * 0.85;
      if (glint > 0.03) { ctx.globalAlpha = glint; ctx.drawImage(f.sprite.shine, -s / 2, -s / 2, s, s); }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  const jump = () => {
    flakes.forEach((f, i) => {
      const t = targets[slots[i]];
      Object.assign(f, { x: t.x, y: t.y, vx: 0, vy: 0, r: t.r, gold: t.gold, wait: 0, flip: 0 });
    });
    draw();
  };

  function match() {
    const order = (list) => list.map((p, i) => [p.x + p.y * 0.35, i]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
    const from = order(flakes), to = order(targets);
    slots = new Array(N);
    from.forEach((f, i) => (slots[f] = to[i]));
  }

  function step(now) {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    let moving = false;
    flakes.forEach((f, i) => {
      if (f.wait > 0) { f.wait -= dt; moving = true; return; }
      const t = targets[slots[i]], c = 1.7 * Math.sqrt(f.k);
      for (let n = 0; n < 2; n++) {
        f.vx += ((t.x - f.x) * f.k - f.vx * c) * (dt / 2);
        f.vy += ((t.y - f.y) * f.k - f.vy * c) * (dt / 2);
        f.x += f.vx * (dt / 2);
        f.y += f.vy * (dt / 2);
      }
      // Flakes tumble while they travel and come to rest flat.
      const speed = Math.hypot(f.vx, f.vy);
      f.flip += Math.min(speed, 900) * 0.011 * dt * (0.6 + Math.abs(f.spin));
      if (speed < 120) f.flip += (Math.round(f.flip / Math.PI) * Math.PI - f.flip) * Math.min(1, dt * 7);
      const ease = 1 - Math.exp(-4.5 * dt);
      f.r += (t.r - f.r) * ease;
      f.gold += (t.gold - f.gold) * ease;
      if (Math.abs(t.x - f.x) + Math.abs(t.y - f.y) > 0.2 || speed > 2 || Math.abs(t.r - f.r) > 0.05) moving = true;
    });
    draw();
    frame = moving ? requestAnimationFrame(step) : 0;
  }
  const start = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); } };

  function show(name, value = option) {
    const changed = name !== scene;
    if (!changed && value === option) return;
    scene = name;
    option = value;
    if (!w) return;
    targets = scenes[name](w, h, value);
    if (changed || !slots) match();
    if (still.matches) return jump();
    flakes.forEach((f, i) => (f.wait = noise[i][1] * 0.3));
    start();
  }

  // Blow across the leaf: it lifts, tumbles and settles back into the same picture.
  function stir() {
    if (!w || !targets || still.matches) return;
    const push = Math.min(w, h) * 2.6;
    flakes.forEach((f, i) => {
      f.wait = 0;
      f.vx += (noise[i][0] - 0.5) * push;
      f.vy += (noise[i][2] - 0.72) * push;
    });
    start();
  }

  function setLight(value) {
    light = value;
    if (w && !frame && targets) draw();
  }

  new ResizeObserver(([entry]) => {
    const first = !w, { width, height } = entry.contentRect;
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    w = width; h = height;
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (first) flakes.forEach((f) => Object.assign(f, { x: f.u * w, y: f.v * h, r: 2 + f.u * 3 }));
    if (!scene) return draw();
    targets = scenes[scene](w, h, option);
    if (!slots) match();
    if (first && !still.matches) start();
    else if (!frame) jump();
  }).observe(canvas);

  return { show, setLight, stir };
}
