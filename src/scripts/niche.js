// Draws each niche when it comes near the screen, and stirs its gold when someone reaches for it.
import { createLeaf } from "./leaf.js";

const leaves = new Map();
function fill(canvas) {
  if (leaves.has(canvas)) return;
  const leaf = createLeaf(canvas);
  leaves.set(canvas, leaf);
  leaf.show(canvas.dataset.leaf);
}

// Niches marked to wait are opened by the page, as the black marble is revealed.
export function openNiches(root) {
  // Spaced out, so the leaf never gathers in every niche at once while the stone is still moving.
  root.querySelectorAll("[data-wait]").forEach((c, i) => setTimeout(fill, i * 420, c));
}

const near = new IntersectionObserver(
  (entries) => entries.forEach((e) => { if (e.isIntersecting) { near.unobserve(e.target); fill(e.target); } }),
  { threshold: 0.3 }
);
document.querySelectorAll("canvas[data-leaf]:not([data-wait])").forEach((c) => near.observe(c));

document.querySelectorAll(".niche, .next").forEach((niche) => {
  const stir = () => leaves.get(niche.querySelector("canvas"))?.stir();
  niche.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && stir());
  (niche.matches("a") ? niche : niche.querySelector("a")).addEventListener("focus", (e) => e.target.matches(":focus-visible") && stir());
});
