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
const contactEl = $(".contact");
const decode = (code) => atob(code || "");

/* Send email via Gmail Web Compose (works reliably without an OS mail handler) */
const sendBtn = contactEl?.querySelector(".send-email");
sendBtn?.addEventListener("click", () => {
  const addr = decode(sendBtn.dataset.code);
  const url = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(addr)}&su=${encodeURIComponent("Hello Yohannes")}`;
  window.open(url, "_blank", "noopener,noreferrer");
});

/* Desktop mail app fallback */
const mailAppBtn = contactEl?.querySelector(".mail-app-btn");
mailAppBtn?.addEventListener("click", () => {
  const addr = decode(mailAppBtn.dataset.code);
  window.location.href = `mailto:${addr}`;
});

/* Copy email silently & smooth back-to-top */
const copyBtn = contactEl?.querySelector(".copy-email");
if (copyBtn) {
  let resetTimer = 0;
  copyBtn.addEventListener("click", async () => {
    const address = decode(copyBtn.dataset.code);
    try {
      await navigator.clipboard.writeText(address);
    } catch {
      const tmp = document.createElement("textarea");
      tmp.value = address;
      tmp.setAttribute("readonly", "");
      tmp.style.position = "fixed";
      tmp.style.opacity = "0";
      document.body.appendChild(tmp);
      tmp.select();
      document.execCommand("copy");
      tmp.remove();
    }
    copyBtn.textContent = "Email copied";
    clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => {
      copyBtn.textContent = "Copy email";
    }, 2200);
  });
}

const topLink = contactEl?.querySelector(".to-top");
topLink?.addEventListener("click", (e) => {
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: still.matches ? "auto" : "smooth" });
});

// Only build the second slab when the visitor is getting close to it.
if (contactEl) {
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    observer.disconnect();
    ending().catch(() => contactEl.querySelector(".marble")?.remove());
  }, { rootMargin: "120% 0px" }).observe(contactEl);
}
