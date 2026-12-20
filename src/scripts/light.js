// Shared by every marble surface: where the light is, and when to draw.
export const still = matchMedia("(prefers-reduced-motion: reduce)");
export const clamp = (x) => Math.min(1, Math.max(0, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* The light follows the pointer, and wanders slowly when there isn't one. */
export const pointer = { x: 0.3, y: 0.25, at: -1e9 };
addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch") return;
  Object.assign(pointer, { x: e.clientX / innerWidth, y: e.clientY / innerHeight, at: performance.now() });
}, { passive: true });
export function lightTarget(now) {
  if (still.matches) return [0.3, 0.2];
  if (now - pointer.at < 3500) return [pointer.x, pointer.y];
  const t = now / 1000;
  return [0.5 + 0.42 * Math.cos(t * 0.23), 0.42 + 0.34 * Math.sin(t * 0.31)];
}

// Runs a frame callback only while an element is on screen.
export function whileVisible(el, tick) {
  let frame = 0, last = 0;
  const loop = (now) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    tick(now, dt);
    frame = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !frame) { last = performance.now(); frame = requestAnimationFrame(loop); }
    if (!e.isIntersecting && frame) { cancelAnimationFrame(frame); frame = 0; }
  }).observe(el);
}
export const follow = (from, to, dt, speed) => from + (to - from) * (1 - Math.exp(-speed * dt));
