import { createSlab } from "./slab.js";
import { lightTarget, whileVisible, follow, smooth, still } from "./light.js";

const $ = (s, root = document) => root.querySelector(s);

/* Contact */
async function ending() {
  const contact = $(".contact");
  const slab = await createSlab($(".marble", contact));
  const { state } = slab;
  whileVisible(contact, (now, dt) => {
    const r = contact.getBoundingClientRect();
    state.open = 1;
    state.blackGrow = still.matches ? 1.05 : follow(state.blackGrow, 1.05 * smooth(0.05, 0.8, 1 - r.top / innerHeight), dt, 3);
    const [lx, ly] = lightTarget(now);
    state.light = [follow(state.light[0], lx, dt, 2.6), follow(state.light[1], ly - r.top / innerHeight, dt, 2.6)];
    slab.draw();
  });
}
// Only build the second slab when the visitor is getting close to it.
new IntersectionObserver((entries, observer) => {
  if (!entries.some((e) => e.isIntersecting)) return;
  observer.disconnect();
  ending().catch(() => $(".contact .marble").remove());
}, { rootMargin: "120% 0px" }).observe($(".contact"));
