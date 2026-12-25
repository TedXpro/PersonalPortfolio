import { createSlab } from "./slab.js";
import { createLeaf } from "./leaf.js";
import { pointer, lightTarget, whileVisible, follow, clamp, smooth, still } from "./light.js";
import "./contact.js";
import { pick } from "./pick.js";

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const small = matchMedia("(max-width: 860px)");

// How far a tall section has scrolled past, from 0 to 1.
const through = (el) => {
  const r = el.getBoundingClientRect();
  return clamp(-r.top / Math.max(r.height - innerHeight, 1));
};

/* Opening */
function carveName(ctx, w, h) {
  const phone = small.matches, size = phone ? w * 0.124 : Math.min(w * 0.102, h * 0.21), track = size * (phone ? 0.03 : 0.06);
  ctx.font = `600 ${size}px "Cinzel Variable"`;
  ctx.textBaseline = "alphabetic";
  ["YOHANNES", "WOLDEYES"].forEach((line, i) => {
    const widths = [...line].map((c) => ctx.measureText(c).width);
    let x = w / 2 - (widths.reduce((a, b) => a + b, 0) + track * (line.length - 1)) / 2;
    const y = h / 2 + (i - 0.5) * size * 1.08 + size * 0.35;
    [...line].forEach((c, n) => { ctx.fillText(c, x, y); x += widths[n] + track; });
  });
}

async function opening() {
  const hero = $(".hero"), stage = $(".stage", hero), sill = $(".sill"), statement = $(".statement");
  await document.fonts.load('600 100px "Cinzel Variable"', "YOHANNESWOLDEYES");
  const slab = await createSlab($(".marble", hero), { split: true, drawLetters: carveName });
  document.documentElement.classList.add("gl");
  const { state } = slab;
  let began = 0, p = through(hero);
  whileVisible(hero, (now, dt) => {
    began ||= now;
    p = still.matches ? through(hero) : follow(p, through(hero), dt, 8);
    const t = clamp((now - began) / 3400);
    state.grow = still.matches ? 1.05 : 1.05 * (1 - (1 - t) ** 2.4);
    const k = clamp((p - 0.03) / 0.52);
    const eased = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
    if (still.matches) state.fade = smooth(0.15, 0.3, p);
    else state.open = eased;
    state.blackGrow = still.matches ? 1.05 : 1.05 * smooth(0.12, 0.85, p);
    const [lx, ly] = lightTarget(now);
    state.light = [follow(state.light[0], lx, dt, 2.6), follow(state.light[1], ly, dt, 2.6)];
    if (!still.matches) state.drift += dt * 0.012;
    slab.draw();
    stage.style.setProperty("--leave", smooth(0, 0.12, p));
    stage.style.setProperty("--show", smooth(0.3, 0.5, p));
    sill.inert = p > 0.1;
    statement.inert = p < 0.4;
    const nextSurface = p > 0.28 ? "dark" : "slab";
    if (hero.dataset.surface !== nextSurface) {
      hero.dataset.surface = nextSurface;
      window.__syncHeaderTone?.();
    }
    if (p > 0.36 && !stage.classList.contains("open")) {
      stage.classList.add("open");
    }
  });
}
opening().catch((error) => {
  console.warn("Showing still marble instead:", error.message);
  document.documentElement.classList.add("no-gl");
  const hero = $(".hero"), stmt = $(".statement");
  hero.dataset.surface = "slab";
  const syncFallback = () => {
    const r = stmt.getBoundingClientRect();
    const headerEl = $(".site");
    const probeY = headerEl.getBoundingClientRect().top + headerEl.offsetHeight / 2;
    const next = r.top <= probeY && r.bottom >= probeY ? "dark" : "slab";
    if (hero.dataset.surface !== next) {
      hero.dataset.surface = next;
      window.__syncHeaderTone?.();
    }
  };
  addEventListener("scroll", syncFallback, { passive: true });
  addEventListener("resize", syncFallback);
  syncFallback();
});

/* Stories */
const stories = $(".stories"), leafCanvas = $(".stories canvas"), caption = $(".stories figcaption");
const leaf = createLeaf(leafCanvas);

// Two stories let the visitor choose, and the gold follows. The runner is one flake, so 299 stand for the 1,000 arenas.
const gold = { routing: (n) => n, pack: (n) => Math.round(n * 0.299) };
const choices = {};
$$(".sorter").forEach((box) => {
  const story = box.closest("article"), { scene } = story.dataset, chosen = () => $("input:checked", box);
  const slide = pick($(".options", box), () => chosen().parentElement);
  choices[scene] = () => gold[scene](Number(chosen().value));
  const say = () => {
    $(".score b", story).textContent = Number(chosen().value).toLocaleString("en");
    const more = $(".score span", story);
    if (more) more.textContent = chosen().dataset.more ?? "";
  };
  box.addEventListener("change", () => { slide(); say(); leaf.show(scene, choices[scene]()); });
  say();
});

let seen;
function watchStories() {
  seen?.disconnect();
  // On phones the text sits under the picture, so the line that picks the story is lower.
  seen = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    caption.textContent = target.dataset.caption;
    leafCanvas.setAttribute("aria-label", target.dataset.alt);
    leaf.show(target.dataset.scene, choices[target.dataset.scene]?.());
  }), { rootMargin: small.matches ? "-54% 0px -46% 0px" : "-50% 0px -50% 0px" });
  $$("[data-scene]").forEach((s) => seen.observe(s));
}
small.addEventListener("change", watchStories);
watchStories();

/* Scroll-linked details */
const tales = $$(".stories article"), segments = $$(".progress a");
let queued = false;
function onScroll() {
  queued = false;
  const s = through(stories);
  stories.style.setProperty("--through", s);
  leaf.setLight(s * 1.4 + pointer.x * 0.5);
  const line = innerHeight * (small.matches ? 0.52 : 0.5);
  tales.forEach((t, i) => {
    const r = t.getBoundingClientRect(), read = clamp((line - r.top) / r.height);
    segments[i].style.setProperty("--read", read.toFixed(3));
    if (read > 0 && read < 1) segments[i].setAttribute("aria-current", "true");
    else segments[i].removeAttribute("aria-current");
  });
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener("scroll", queue, { passive: true });
addEventListener("pointermove", queue, { passive: true });
addEventListener("resize", queue);
onScroll();
