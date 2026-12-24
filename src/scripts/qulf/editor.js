// The program: a plain text box with colored text behind it, line numbers and a small map of the whole file.
import { clamp, follow, still } from "../light.js";
import { Source, esc, marksOf } from "./phases.js";

const ROW = 24; // the height of a line, as in playground.css
const PAD = 12;
const INDENT = "    ";

export function createEditor(root, { onEdit, onLine, onRun }) {
  const $ = (s) => root.querySelector(s);
  const scroll = $(".lines"), area = $("textarea"), pre = $("pre"), nums = $(".nums"), band = $(".band"), map = $(".map"), whole = $(".whole"), ruler = $(".ruler");
  let source = new Source(area.value), line = 1, marks = [], failed = 0, leaving = false, labels, goal = null, frame = 0, last = 0, colors = {};

  function draw() {
    const wrong = new Map();
    for (const m of marks) for (const k of marksOf(m)) { const n = source.lineOf(k.start); wrong.set(n, [...(wrong.get(n) ?? []), k]); }
    pre.innerHTML = source.lines.map((l, i) => {
      const n = i + 1, start = source.starts[i], here = wrong.get(n);
      if (!here) return source.paint(start, start + l.length);
      // The short notes go under the code if the next line is free, and after it if not.
      const free = !source.line(n + 1).trim(), notes = here.filter((k) => k.text);
      return source.noted(n, free ? here : here.map((k) => ({ ...k, text: "" })), "wrong", false) + (free ? "" : notes.map((k) => `<small class="tail">${esc(k.text)}</small>`).join(""));
    }).join("\n") + "\n";
    nums.innerHTML = source.lines.map((_, i) => `<li${wrong.has(i + 1) || failed === i + 1 ? ' class="bad"' : ""}>${i + 1}</li>`).join("");
    root.style.setProperty("--rows", source.lines.length);
    if (labels) whole.textContent = root.classList.contains("tall") ? labels.less : labels.whole(source.lines.length);
    look();
  }

  // ---- scrolling, and the map beside it
  function look() {
    const view = scroll.clientHeight, all = scroll.scrollHeight, isLong = source.lines.length * ROW + PAD * 2 > view + 2;
    root.classList.toggle("long", isLong);
    root.classList.toggle("more-up", scroll.scrollTop > 3);
    root.classList.toggle("more-down", scroll.scrollTop + view < all - 3);
    whole.hidden = !isLong && !root.classList.contains("tall");
    if (isLong && map.clientWidth) drawMap(view);
  }
  const unit = () => Math.min(4, (map.clientHeight - PAD * 2) / source.lines.length);
  function drawMap(view) {
    const w = map.clientWidth, h = map.clientHeight, scale = Math.min(devicePixelRatio || 1, 2), ctx = map.getContext("2d"), u = unit();
    if (map.width !== Math.round(w * scale) || map.height !== Math.round(h * scale)) { map.width = Math.round(w * scale); map.height = Math.round(h * scale); }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = colors.view;
    ctx.fillRect(0, PAD + ((scroll.scrollTop - PAD) / ROW) * u, w, (view / ROW) * u);
    ctx.fillStyle = colors.gold;
    ctx.fillRect(0, PAD + (line - 1) * u - 0.5, w, Math.max(u, 3));
    source.lines.forEach((l, i) => {
      const start = source.starts[i];
      for (let at = 0; at < Math.min(l.length, w - 14); ) {
        let end = at + 1;
        while (end < l.length && source.colors[start + end] === source.colors[start + at] && (l[end] === " ") === (l[at] === " ")) end++;
        if (l[at] !== " ") { ctx.fillStyle = colors[source.colors[start + at] || "ink"]; ctx.fillRect(7 + at, PAD + i * u + u * 0.2, Math.min(end, w - 14) - at, Math.max(u * 0.55, 1)); }
        at = end;
      }
    });
  }
  function readColors() {
    const css = getComputedStyle(root), of = (n) => css.getPropertyValue(n).trim();
    colors = { ink: of("--text"), k: of("--k"), b: of("--b"), s: of("--s"), p: of("--p"), c: of("--c"), gold: of("--lit"), view: of("--chip-line") };
    look();
  }
  function step(now) {
    const dt = Math.min((now - last) / 1000, 0.15);
    last = now;
    const at = follow(scroll.scrollTop, goal, dt, 13);
    scroll.scrollTop = Math.abs(goal - at) < 1 ? goal : at;
    frame = Math.abs(goal - at) < 1 ? 0 : requestAnimationFrame(step);
  }
  function glide(to) {
    goal = Math.round(clamp(to / Math.max(1, scroll.scrollHeight - scroll.clientHeight)) * (scroll.scrollHeight - scroll.clientHeight));
    if (still.matches) { scroll.scrollTop = goal; return; }
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); }
  }
  const letGo = () => { cancelAnimationFrame(frame); frame = 0; };
  scroll.addEventListener("scroll", look, { passive: true });
  scroll.addEventListener("wheel", letGo, { passive: true });
  scroll.addEventListener("touchstart", letGo, { passive: true });
  const drag = (e) => { letGo(); scroll.scrollTop = ((e.offsetY - PAD) / unit()) * ROW - scroll.clientHeight / 2; };
  map.addEventListener("pointerdown", (e) => { map.setPointerCapture(e.pointerId); drag(e); });
  map.addEventListener("pointermove", (e) => map.hasPointerCapture(e.pointerId) && drag(e));
  whole.addEventListener("click", () => { root.classList.toggle("tall"); draw(); if (!root.classList.contains("tall")) show(); });
  new ResizeObserver(look).observe(scroll);

  function show() {
    const top = PAD + (line - 1) * ROW, view = scroll.clientHeight;
    if (top < scroll.scrollTop + ROW || top > scroll.scrollTop + view - ROW * 2.5) glide(top - view * 0.4);
  }

  // Typing and arrow keys move the text just enough to keep the caret in sight.
  function keepCaret() {
    const top = PAD + (line - 1) * ROW, view = scroll.clientHeight, from = frame ? goal : scroll.scrollTop;
    if (top < from + ROW) glide(top - ROW);
    else if (top > from + view - ROW * 3) glide(top - view + ROW * 3);
    const at = area.selectionDirection === "backward" ? area.selectionStart : area.selectionEnd, column = at - source.starts[line - 1];
    ruler.textContent = source.line(line).slice(0, column);
    const x = ruler.offsetWidth, room = scroll.clientWidth - nums.offsetWidth - 40;
    if (x < scroll.scrollLeft) scroll.scrollLeft = Math.max(0, x - 40);
    else if (x > scroll.scrollLeft + room) scroll.scrollLeft = x - room;
  }

  // ---- typing
  const insert = (text) => { if (!document.execCommand("insertText", false, text)) { area.setRangeText(text, area.selectionStart, area.selectionEnd, "end"); area.dispatchEvent(new Event("input", { bubbles: true })); } };
  function indent(back) {
    const { selectionStart: from, selectionEnd: to, value } = area;
    if (from === to && !back) return insert(INDENT);
    const begin = value.lastIndexOf("\n", from - 1) + 1, end = to > begin && value[to - 1] === "\n" ? to - 1 : to;
    const old = value.slice(begin, end), fresh = old.split("\n").map((l) => (back ? l.replace(/^ {1,4}/, "") : l && INDENT + l)).join("\n");
    if (fresh === old) return;
    area.setSelectionRange(begin, end);
    insert(fresh);
    if (from === to) area.setSelectionRange(Math.max(begin, from + fresh.length - old.length), Math.max(begin, from + fresh.length - old.length));
    else area.setSelectionRange(begin, begin + fresh.length);
  }
  area.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    const { selectionStart: from, selectionEnd: to, value } = area, before = value.slice(value.lastIndexOf("\n", from - 1) + 1, from);
    if (e.key === "Escape") { leaving = true; return; }
    if (e.key === "Tab" && !leaving && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); indent(e.shiftKey); }
    else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onRun(); }
    else if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); insert("\n" + before.match(/^\s*/)[0] + (/:\s*$/.test(before) ? INDENT : "")); }
    else if (e.key === "Backspace" && from === to && before && /^( {4})+$/.test(before)) { e.preventDefault(); area.setSelectionRange(from - 4, from); document.execCommand("delete"); }
    if (!["Shift", "Control", "Alt", "Meta"].includes(e.key)) leaving = false;
  });
  area.addEventListener("input", () => {
    source = new Source(area.value);
    marks = [];
    failed = 0;
    draw();
    caret();
    onEdit(area.value);
  });
  // The line the caret is on is the line being followed.
  function caret() {
    if (document.activeElement !== area) return;
    const n = source.lineOf(area.selectionDirection === "backward" ? area.selectionStart : area.selectionEnd);
    if (n !== line) onLine(n);
    keepCaret();
  }
  document.addEventListener("selectionchange", caret);
  for (const type of ["click", "keyup", "selectionchange"]) area.addEventListener(type, caret);
  nums.addEventListener("click", (e) => { const n = [...nums.children].indexOf(e.target) + 1; if (n) onLine(n); });

  return {
    get source() { return source; },
    setText(text) { area.value = text; source = new Source(text); marks = []; failed = 0; root.classList.remove("tall"); scroll.scrollTo(0, 0); draw(); },
    // Goes through the browser's own typing, so Ctrl and Z can bring the old text back.
    replace(text) { area.focus({ preventScroll: true }); area.select(); insert(text); area.setSelectionRange(0, 0); },
    setMarks(list) { marks = list; draw(); },
    setFailed(n) { failed = n; draw(); },
    setLabels(t) { labels = t; draw(); },
    follow(n, move) { line = n; band.style.transform = `translateY(${(n - 1) * ROW}px)`; if (move) show(); look(); },
    readColors,
    focus: () => area.focus({ preventScroll: true }),
  };
}
