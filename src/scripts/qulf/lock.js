// Five phases side by side, like the pins of a lock. Turn one and the other four turn with it,
// until the part for the same line sits on the same gold thread in all of them.
// Nothing ever scrolls past its first or last row. Near the ends the thread bends to meet it instead.
import { clamp, follow, still } from "../light.js";
import { esc } from "./phases.js";

const between = (x, low, high) => Math.min(Math.max(x, low), Math.max(low, high));
const rough = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export function createLock(root, { onTurn }) {
  const narrow = matchMedia("(max-width: 900px)");
  const thread = root.querySelector(".thread");
  const pins = [...root.querySelectorAll(".pin")].map((el) => {
    const q = (s) => el.querySelector(s);
    return { el, name: el.dataset.phase, view: q(".view"), turn: q(".turn"), why: q(".why"), count: q(".count"), open: q(".open"), all: q(".all"), html: "", rows: [], places: new Map(), which: 0, at: 0, goal: 0, wait: 0 };
  });
  let line = 1, driver = null, stop = 5, awake = false, frame = 0, last = 0, labels, reasons = {}, gold = 100, queued = 0;

  // ---- what is where
  function measure() {
    gold = parseFloat(getComputedStyle(root).getPropertyValue("--gold-y"));
    for (const p of pins) {
      p.left = p.el.offsetLeft; p.width = p.el.offsetWidth; p.top = p.el.offsetTop + p.view.offsetTop;
      p.el.style.setProperty("--cap-height", `${p.view.offsetTop}px`);
      p.height = p.view.clientHeight; p.length = p.turn.offsetHeight;
      p.rows = []; p.places = new Map();
      let place, func;
      for (const el of p.turn.children) {
        if (el.classList.contains("func")) func = el;
        const n = +el.dataset.line;
        if (!n) { place = undefined; continue; }
        const row = { el, line: n, top: el.offsetTop };
        if (!el.hidden) p.rows.push(row);
        if (place?.line === n) place.els.push(el);
        else { place = { line: n, top: row.top, els: [el], func }; p.places.set(n, [...(p.places.get(n) ?? []), place]); }
      }
    }
  }
  const placesOf = (p) => p.places.get(line) ?? [];
  const placeOf = (p) => placesOf(p)[p.which];

  function mark() {
    for (const p of pins) {
      p.turn.querySelectorAll(".lit, .near").forEach((el) => { el.classList.remove("lit", "near", "begins-here"); el.ariaCurrent = null; });
      const places = placesOf(p);
      if (p.which >= places.length) p.which = 0;
      for (const { els, func } of places) { els.forEach((el) => el.classList.add("lit")); els[0].classList.add("begins-here"); els[0].ariaCurrent = "true"; func?.classList.add("near"); }
      p.why.textContent = places.length ? "" : (reasons[p.name] ?? "");
      p.count.hidden = places.length < 2;
      if (places.length > 1) { p.count.textContent = labels.places(places.length); p.count.title = labels.next; }
    }
  }

  // ---- turning
  function goalOf(p) {
    const place = placeOf(p), top = place?.top ?? (p.rows.find((r) => r.line > line) ?? p.rows.at(-1))?.top ?? 0;
    return p.length > p.height ? -between(top - gold, 0, p.length - p.height) : between(gold - top, 0, p.height - p.length);
  }
  function apply(p) {
    const scrolls = p.length > p.height;
    if (scrolls && p !== driver) p.view.scrollTop = -p.at;
    p.turn.style.transform = scrolls || !p.at ? "" : `translateY(${p.at.toFixed(1)}px)`;
    p.el.classList.toggle("roomy", !scrolls && p.goal > gold - 10);
    p.el.classList.toggle("more-up", scrolls && p.at < -3);
    p.el.classList.toggle("more-down", scrolls && p.at > p.height - p.length + 3);
  }
  function settle(spread = 0) {
    if (!awake || narrow.matches) return drawThread();
    pins.forEach((p, i) => { if (p === driver) return; p.goal = goalOf(p); p.wait = p.wait || i * spread; if (still.matches) { p.at = p.goal; p.wait = 0; apply(p); } });
    if (still.matches) return drawThread();
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }
  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.15);
    last = now;
    let moving = false;
    for (const p of pins) {
      if (p === driver || p.at === p.goal) { p.wait = 0; continue; }
      if (p.wait > 0) { p.wait -= dt; moving = true; continue; }
      p.at = follow(p.at, p.goal, dt, 11);
      if (Math.abs(p.at - p.goal) < 0.5) p.at = p.goal; else moving = true;
      apply(p);
    }
    drawThread();
    frame = moving ? requestAnimationFrame(tick) : 0;
  }

  // The row a turned phase is on. In the middle that is the row at the thread.
  // At the ends it slides up or down, so the first and last lines can be reached too.
  function rowAt(p) {
    const s = p.view.scrollTop, max = p.length - p.height, rest = max - s;
    const y = s + (max < p.height ? (s / max) * p.height : s < gold ? s : rest < p.height - gold ? p.height - rest : gold);
    let low = 0, high = p.rows.length - 1;
    while (low < high) { const mid = (low + high + 1) >> 1; if (p.rows[mid].top <= y + 1) low = mid; else high = mid - 1; }
    return p.rows[low];
  }
  for (const p of pins) {
    const take = () => { if (p.length > p.height && !narrow.matches) { driver = p; awake = true; } };
    p.view.addEventListener("wheel", take, { passive: true });
    p.view.addEventListener("touchstart", take, { passive: true });
    p.view.addEventListener("pointerdown", take);
    p.view.addEventListener("keydown", (e) => /^(Arrow|Page|Home|End| )/.test(e.key) && take());
    p.view.addEventListener("scroll", () => {
      if (driver !== p || queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (driver !== p) return;
        p.at = -p.view.scrollTop;
        apply(p);
        const row = rowAt(p);
        if (!row) return;
        const n = (p.places.get(row.line) ?? []).findIndex((x) => x.els.includes(row.el));
        if (row.line !== line) { p.which = Math.max(n, 0); onTurn(row.line, "turn"); }
        else if (n >= 0) p.which = n;
        drawThread();
      });
    }, { passive: true });
    p.turn.addEventListener("click", (e) => {
      const fold = e.target.closest(".fold"), row = e.target.closest("[data-line]");
      if (fold) return toggle(p, fold);
      if (!row || e.target.closest("summary") || String(getSelection())) return;
      const n = +row.dataset.line;
      p.which = Math.max((p.places.get(n) ?? []).findIndex((x) => x.els.includes(row)), 0);
      driver = null;
      onTurn(n, "click");
    });
    // Long ready-made code is only added when someone opens it.
    p.turn.addEventListener("toggle", (e) => { const pre = e.target.querySelector("pre"); if (e.target.open && !pre.textContent) pre.textContent = p.extra[e.target.dataset.extra]; }, true);
    p.count.addEventListener("click", () => { p.which = (p.which + 1) % placesOf(p).length; driver = null; settle(); });
    p.open.addEventListener("click", () => {
      const wide = p.open.ariaExpanded !== "true";
      pins.forEach((x) => { x.open.ariaExpanded = String(x === p && wide); x.el.classList.toggle("wide", x === p && wide); });
      root.style.setProperty("--columns", pins.map((x) => `minmax(0, ${wide ? (x === p ? 2.7 : 0.9) : 1}fr)`).join(" "));
      driver = null;
    });
    p.all.addEventListener("click", () => { p.el.classList.toggle("whole"); p.all.textContent = p.el.classList.contains("whole") ? labels.only : labels.all; });
  }
  function toggle(p, fold) {
    const row = fold.closest(".row"), depth = +row.dataset.depth, open = fold.ariaExpanded !== "true";
    fold.ariaExpanded = String(open);
    for (let r = row.nextElementSibling; r && +r.dataset.depth > depth; r = r.nextElementSibling) { r.hidden = !open; const f = r.querySelector(".fold"); if (open && f) f.ariaExpanded = "true"; }
    refresh();
  }

  // ---- the thread of gold
  function drawThread() {
    const [shade, line1, line2] = thread.children;
    let d = "";
    if (narrow.matches) {
      // On a phone the phases stand under each other, and a crack of gold runs down beside them.
      const ends = pins.slice(0, stop).map((p) => p.el.offsetTop + 30);
      d = crack(9, 0, 9, ends.at(-1) + 26, 1.8, 3);
      ends.forEach((y, i) => (d += crack(9, y - 9, 25, y, 1.4, 60 + i * 9)));
      for (const path of [shade, line1]) { path.setAttribute("d", d); path.setAttribute("class", "filled"); }
      return line2.setAttribute("d", "");
    }
    if (!pins[0].width) return;
    const y = pins.map((p) => { const place = placeOf(p); return p.top + (place ? between(place.top + p.at, 2, p.height - 3) : gold) + 2; });
    d = `M-120 ${y[0]}H${pins[0].left}`;
    for (let i = 1; i < stop; i++) {
      const from = pins[i - 1].left + pins[i - 1].width, to = pins[i].left, mid = (from + to) / 2;
      d += `M${from - 1} ${y[i - 1]}C${mid} ${y[i - 1]} ${mid} ${y[i]} ${to + 1} ${y[i]}`;
    }
    if (stop === 5) d += `M${pins[4].left + pins[4].width} ${y[4]}h400`;
    for (const path of [shade, line1, line2]) { path.setAttribute("d", d); path.setAttribute("class", ""); }
  }
  function crack(x0, y0, x1, y1, wide, seed) {
    const length = Math.hypot(x1 - x0, y1 - y0), n = Math.max(3, Math.round(length / 13)), nx = -(y1 - y0) / length, ny = (x1 - x0) / length, a = [], b = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n, inside = i > 0 && i < n, off = inside ? (rough(seed + i) - 0.5) * 5 : 0, w = wide * (0.45 + rough(seed + i * 3.7) * 0.9) * (i === n ? 0.25 : 1);
      const x = x0 + (x1 - x0) * k + nx * off, y = y0 + (y1 - y0) * k + ny * off;
      a.push([x + nx * w, y + ny * w]);
      b.unshift([x - nx * w, y - ny * w]);
    }
    return "M" + [...a, ...b].map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L") + "Z";
  }

  const refresh = () => { measure(); mark(); settle(); for (const p of pins) if (p !== driver && !frame) apply(p); };
  let waiting = 0;
  const later = () => { waiting ||= requestAnimationFrame(() => { waiting = 0; refresh(); }); };
  const sizes = new ResizeObserver(later);
  pins.forEach((p) => { sizes.observe(p.view); sizes.observe(p.turn); });
  narrow.addEventListener("change", () => { driver = null; pins.forEach((p) => { p.at = 0; p.turn.style.transform = ""; }); later(); });
  // The phases wait at their first row, and fall into place when someone first sees them.
  new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); awake = true; root.classList.add("awake"); measure(); settle(0.09); } }, { threshold: 0.35 }).observe(root);

  return {
    setLabels(t) { labels = t; pins.forEach((p) => { p.all.textContent = p.el.classList.contains("whole") ? t.only : t.all; }); },
    fill(rows, stoppedAt) {
      stop = stoppedAt ?? 5;
      for (const p of pins) {
        const list = rows[p.name];
        p.extra = (list ?? []).filter((r) => r.kind === "extra").map((r) => r.text);
        let extra = 0;
        const html = (list ?? []).map((r) => r.kind === "extra"
          ? `<details class="row extra" data-extra="${extra++}"><summary>${esc(r.html)}</summary><pre></pre></details>`
          : `<div class="row ${r.kind}"${r.line ? ` data-line="${r.line}"` : ""}${r.depth === undefined ? "" : ` data-depth="${r.depth}"`}>${r.html}</div>`).join("");
        p.el.classList.toggle("shut", !list);
        if (html !== p.html) p.turn.innerHTML = p.html = html;
      }
      measure();
    },
    follow(n, how, why) {
      line = n;
      reasons = why;
      if (how !== "turn") driver = null;
      mark();
      settle(how === "turn" ? 0 : 0.06);
    },
  };
}
