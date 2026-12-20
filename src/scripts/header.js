// The gold line under the menu slides to the section being read.
const nav = document.querySelector(".site nav");
const marker = nav.querySelector(".marker");
const links = [...nav.querySelectorAll("[data-link]")];
// On the Work and project pages the menu already has a current item. Sections only borrow the marker.
const home = links.find((l) => l.hasAttribute("aria-current"))?.dataset.link;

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
      links.forEach((l) => (l.dataset.link === now ? l.setAttribute("aria-current", now === home ? "page" : "true") : l.removeAttribute("aria-current")));
      place();
    },
    { rootMargin: "-45% 0px -55% 0px" }
  );
  sections.forEach((s) => watch.observe(s));
}

place();
document.fonts.ready.then(place);
addEventListener("resize", place);
