// A gold inlay that slides to the chosen option, like the marker in the header.
export function pick(box, chosen) {
  const inlay = document.createElement("i");
  inlay.className = "pick";
  inlay.setAttribute("aria-hidden", "true");
  box.prepend(inlay);
  box.classList.add("picking");
  const place = () => {
    const el = chosen();
    if (!el?.offsetWidth) return;
    inlay.style.transform = `translate(${el.offsetLeft}px, ${el.offsetTop}px) scale(${el.offsetWidth / 100}, ${el.offsetHeight / 100})`;
  };
  place();
  // The first placement is instant. Only later changes slide.
  requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add("sliding")));
  new ResizeObserver(place).observe(box);
  return place;
}
