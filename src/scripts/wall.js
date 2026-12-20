// Window light on the inner pages shifts a little as you scroll or move the pointer.
import { pointer, still } from "./light.js";

const walls = [...document.querySelectorAll(".wall")];
let queued = false;
function drift() {
  queued = false;
  const shift = (scrollY / innerHeight) * 7 + (pointer.x - 0.5) * 2.5;
  walls.forEach((w) => w.style.setProperty("--drift", `${Math.max(-10, Math.min(10, shift)).toFixed(2)}%`));
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(drift); } };
if (walls.length && !still.matches) {
  addEventListener("scroll", queue, { passive: true });
  addEventListener("pointermove", queue, { passive: true });
  drift();
}
