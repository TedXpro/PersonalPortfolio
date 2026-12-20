// Adaptive frosted-glass header toning, sliding nav marker, and mobile <dialog> menu.
const header = document.querySelector(".site");
const nav = header.querySelector(".nav");
const marker = nav.querySelector(".marker");
const links = [...nav.querySelectorAll("[data-link]")];
const sheet = document.getElementById("mobile-menu");
const sheetLinks = sheet ? [...sheet.querySelectorAll(".sheet-nav [data-link]")] : [];
const menuBtn = header.querySelector(".menu-btn");
const closeBtn = sheet?.querySelector(".sheet-close");
// On the Work and project pages the menu already has a current item. Sections only borrow the marker.
const home = links.find((l) => l.hasAttribute("aria-current"))?.dataset.link;

function syncTone() {
  const rect = header.getBoundingClientRect();
  const probeY = rect.top + rect.height / 2;
  const surfaces = [...document.querySelectorAll("[data-surface]")];
  const hit = surfaces.find((el) => {
    const r = el.getBoundingClientRect();
    return r.top <= probeY && r.bottom >= probeY;
  });
  const surface = hit?.dataset.surface;
  const tone = surface === "dark" ? "dark" : surface === "slab" ? "slab" : "page";
  if (header.dataset.tone !== tone) header.dataset.tone = tone;
  if (sheet && !sheet.open && sheet.dataset.tone !== tone) sheet.dataset.tone = tone;
}
window.__syncHeaderTone = syncTone;

function place() {
  const link = links.find((l) => l.hasAttribute("aria-current"));
  marker.style.opacity = link ? 1 : 0;
  if (!link) return;
  marker.style.setProperty("--x", `${link.offsetLeft}px`);
  marker.style.setProperty("--w", link.offsetWidth);
}

const sections = [...document.querySelectorAll("[data-section]")];
if (sections.length) {
  const visible = new Set();
  const watch = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
      const now = sections.find((s) => visible.has(s))?.dataset.section ?? home;
      const syncAria = (list) =>
        list.forEach((l) =>
          l.dataset.link === now
            ? l.setAttribute("aria-current", now === home ? "page" : "true")
            : l.removeAttribute("aria-current")
        );
      syncAria(links);
      syncAria(sheetLinks);
      place();
    },
    { rootMargin: "-45% 0px -55% 0px" }
  );
  sections.forEach((s) => watch.observe(s));
}

if (sheet && menuBtn) {
  const openMenu = () => {
    syncTone();
    sheet.dataset.tone = header.dataset.tone;
    sheet.showModal();
    menuBtn.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("menu-open");
  };
  const closeMenu = () => {
    if (sheet.open) sheet.close();
  };
  menuBtn.addEventListener("click", () => (sheet.open ? closeMenu() : openMenu()));
  closeBtn?.addEventListener("click", closeMenu);
  sheet.addEventListener("click", (e) => {
    if (e.target === sheet || e.target.closest("a")) closeMenu();
  });
  const sheetEmail = sheet.querySelector(".sheet-email-btn");
  sheetEmail?.addEventListener("click", () => {
    const addr = atob(sheetEmail.dataset.code || "");
    closeMenu();
    window.open(
      `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(addr)}&su=${encodeURIComponent("Hello Yohannes")}`,
      "_blank",
      "noopener,noreferrer"
    );
  });
  sheet.addEventListener("close", () => {
    menuBtn.setAttribute("aria-expanded", "false");
    document.documentElement.classList.remove("menu-open");
  });
}

let toneQueued = false;
const queueTone = () => {
  if (!toneQueued) {
    toneQueued = true;
    requestAnimationFrame(() => {
      toneQueued = false;
      syncTone();
    });
  }
};

addEventListener("scroll", queueTone, { passive: true });
addEventListener("resize", () => {
  queueTone();
  place();
});
syncTone();
place();
document.fonts.ready.then(place);
