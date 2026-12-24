// The playground: the program, its output, the commands to try, and the lock of five phases that follows one line.
import { COMMANDS, GROUPS, GUIDES } from "./commands.js";
import { createEditor } from "./editor.js";
import { EXAMPLES, LABELS, PHASES, START } from "./labels.js";
import { createLock } from "./lock.js";
import { esc, mistakeCard, rowsOf, Source, whyNot } from "./phases.js";

const files = import.meta.glob("/node_modules/qulf/examples/*/*.qulf", { query: "?raw", import: "default", eager: true });
const original = (lang, name) => COMMANDS[name]?.code[lang] ?? files[`/node_modules/qulf/examples/${lang}/${name}.qulf`].trimEnd();
const keep = (store, key, value) => { try { value === undefined ? store.removeItem(key) : store.setItem(key, value); } catch {} };
const kept = (store, key) => { try { return store.getItem(key); } catch { return null; } };

const root = document.querySelector("[data-play]");
const $ = (s) => root.querySelector(s);
const ui = $(".ui"), go = $(".go"), reset = $(".reset"), choose = $("select"), colors = $(".colors"), verdict = $(".verdict");
const out = $(".out"), cards = $(".cards"), log = $(".printout"), note = $(".remark"), clock = $(".clock"), ask = $(".ask"), answer = $(".ask input");
const tabs = [...root.querySelectorAll("[role=tab]")], guide = $(".guide"), onward = $(".onward"), order = Object.keys(COMMANDS);

let lang = "en", name = "students", line = START.students, t = LABELS.en;
let result, rows, compiler, compileId = 0, typing = 0;
let runner, runId = 0, running = false, startedAt = 0, ticking = 0, trouble = "";

const place = () => `qulf-${lang}-${name}`;
const isChanged = () => editor.source.text !== original(lang, name);
const editor = createEditor($(".editor"), { onEdit, onLine: (n) => follow(n, "caret"), onRun: () => running || start() });
const lock = createLock($(".pins"), { onTurn: follow });

// ---- the compiler
function broken(reason) {
  verdict.textContent = "";
  cards.innerHTML = `<div class="card"><p class="problem">${esc(t.broken)}</p><p>${esc(reason)}</p></div>`;
}
function wake() {
  if (compiler) return;
  compiler = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
  compiler.onmessage = ({ data }) => {
    if (data.id !== compileId) return;
    if (data.type === "broken") return broken(data.reason);
    result = data;
    show();
  };
  compiler.onerror = (e) => broken(e.message || "The compiler could not be loaded.");
  runner ??= newRunner();
}
function compile() {
  clearTimeout(typing);
  typing = 0;
  wake();
  compiler.postMessage({ type: "compile", id: ++compileId, name: `${name}.qulf`, text: editor.source.text });
}
function onEdit(text) {
  keep(sessionStorage, place(), isChanged() ? text : undefined);
  reset.hidden = !isChanged();
  clearTimeout(typing);
  typing = setTimeout(compile, 300);
}
// Says something under the output, and leaves a message alone that is already there.
const remark = (text) => { if (note.dataset.kept) return; note.textContent = text; };
function show() {
  const { source } = editor, wrong = result.mistakes.filter((m) => !m.isHint).length, hints = result.mistakes.length - wrong;
  rows = rowsOf(result, source, lang, t);
  lock.fill(rows, result.stoppedAt);
  editor.setMarks(result.mistakes);
  const said = [wrong && t.mistakes(wrong), hints && t.hints(hints)].filter(Boolean).join(", ") || t.fine;
  if (verdict.textContent !== said) verdict.textContent = said;
  verdict.classList.toggle("bad", wrong > 0);
  if (!out.classList.contains("ran")) remark(wrong ? "" : t.ready);
  const html = result.mistakes.map((m) => mistakeCard(source, m, t)).join("");
  if (cards.dataset.html !== html) { cards.innerHTML = cards.dataset.html = html; cards.lang = result.language; }
  follow(line, "compile");
}

// ---- following one line
function follow(n, how) {
  const { source } = editor;
  line = Math.min(Math.max(n, 1), source.lines.length);
  editor.follow(line, how !== "caret" && how !== "compile");
  $(".at").textContent = t.line(line);
  $(".now").innerHTML = source.line(line).trim() ? source.paint(source.starts[line - 1] + source.line(line).search(/\S/), source.starts[line - 1] + source.line(line).length) : `<i>${esc(t.empty)}</i>`;
  $(".before").disabled = !next(-1);
  $(".after").disabled = !next(1);
  if (rows) lock.follow(line, how, Object.fromEntries(PHASES.map((p) => [p, whyNot(p, line, source, result, rows, t)])));
}
/** The closest line with code on it. Empty lines and comments have nothing to follow. */
function next(way) {
  for (let n = line + way; n >= 1 && n <= editor.source.lines.length; n += way) if (editor.source.isCode(n)) return n;
}
$(".before").addEventListener("click", () => follow(next(-1) ?? line, "step"));
$(".after").addEventListener("click", () => follow(next(1) ?? line, "step"));

// ---- running
const newRunner = () => {
  const worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
  worker.onmessage = ({ data }) => worker === runner && data.id === runId && heard(data);
  worker.onerror = (e) => { if (worker === runner && running) { end(""); broken(e.message || "The compiler could not be loaded."); } };
  return worker;
};
function print(kind, text) {
  const last = log.lastElementChild;
  if (last?.className === kind && kind !== "typed") last.append(text);
  else log.insertAdjacentHTML("beforeend", `<span class="${kind}">${esc(text)}</span>`);
  log.scrollTop = log.scrollHeight;
}
function heard(data) {
  if (data.type === "output") for (const p of data.parts) p.stream === "output" ? print("printed", p.text) : (trouble += p.text);
  if (data.type === "asks") { ask.hidden = false; answer.value = ""; if (root.contains(document.activeElement)) answer.focus({ preventScroll: true }); }
  if (data.type === "full") { drop(); end(t.full); }
  if (data.type === "broken") { end(""); broken(data.reason); }
  if (data.type === "finished") {
    const seconds = (performance.now() - startedAt) / 1000, count = data.steps.toLocaleString("en");
    if (trouble) explain(trouble);
    end(data.exitCode === 0 ? t.finished(seconds.toFixed(1), count) : data.steps ? t.failed(count) : t.notrun);
  }
}
/** A failure while running is plain text with a row of ^ under the code. The row becomes a highlight on the code above it. */
function explain(text) {
  const lines = text.split("\n"), row = lines.findIndex((l) => /^\s*\^+\s*$/.test(l));
  if (row < 1) return print("trouble", text);
  const code = lines[row - 1], from = lines[row].indexOf("^"), to = lines[row].lastIndexOf("^") + 1, start = code.search(/\S/), n = +(lines.slice(0, row - 1).join(" ").match(/(\d+)\s*$/)?.[1] ?? 0);
  const [problem, ...help] = lines.slice(row + 1).filter((l) => l.trim());
  log.insertAdjacentHTML("beforeend", `<div class="card" lang="${result?.language ?? lang}"><p class="cited"><i>${n || ""}</i><code>${esc(code.slice(start, from))}<span class="wrong"><span>${esc(code.slice(from, to))}</span></span>${esc(code.slice(to))}</code></p><p class="problem">${esc(problem ?? "")}</p>${help.map((l) => `<p>${esc(l)}</p>`).join("")}</div>`);
  log.scrollTop = log.scrollHeight;
  if (n) { editor.setFailed(n); follow(n, "failed"); }
}
function start() {
  turnTo("output");
  runner ??= newRunner();
  if (typing || !compiler) compile();
  log.textContent = trouble = note.textContent = "";
  editor.setFailed(0);
  running = true;
  startedAt = performance.now();
  go.textContent = t.stop;
  go.classList.add("busy");
  out.classList.add("ran");
  runner.postMessage({ type: "run", id: ++runId, name: `${name}.qulf`, text: editor.source.text });
  ticking = setInterval(() => {
    const seconds = (performance.now() - startedAt) / 1000;
    if (seconds > 0.4) clock.textContent = t.running(seconds.toFixed(1));
    if (seconds > 8 && ask.hidden && !note.textContent) note.textContent = t.still;
  }, 100);
}
function end(message) {
  running = false;
  clearInterval(ticking);
  clock.textContent = "";
  ask.hidden = true;
  if (ask.contains(document.activeElement)) go.focus({ preventScroll: true });
  go.textContent = t.run;
  go.classList.remove("busy");
  note.textContent = message;
}
const drop = () => { runner?.terminate(); runner = undefined; };
function stop(message) { if (!running) return; drop(); runId++; end(message); }
go.addEventListener("click", () => (running ? stop(t.stoppedRun) : start()));
ask.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!running || ask.hidden) return;
  print("typed", `${answer.value}\n`);
  ask.hidden = true;
  runner.postMessage({ type: "input", text: answer.value });
});

// ---- choosing a program and a language. What a visitor changed is kept, and comes back with the program.
function open() {
  stop("");
  clearTimeout(typing);
  result = rows = undefined;
  line = START[name] ?? COMMANDS[name].line ?? 1;
  editor.setText(kept(sessionStorage, place()) ?? original(lang, name));
  reset.hidden = !isChanged();
  point();
  $(".file").textContent = `${name}.qulf`;
  log.textContent = "";
  cards.textContent = cards.dataset.html = "";
  out.classList.remove("ran");
  delete note.dataset.kept;
  note.textContent = "";
  verdict.textContent = t.loading;
  verdict.classList.remove("bad");
  if (compiler) compile();
  follow(line, "open");
}
choose.addEventListener("change", () => { name = choose.value; open(); });
reset.addEventListener("click", () => { editor.replace(original(lang, name)); compile(); });

function speak(to) {
  if (to === lang) return;
  const from = lang, wasChanged = isChanged();
  lang = to;
  t = LABELS[lang];
  ui.lang = lang;
  label();
  open();
  if (wasChanged) { note.innerHTML = `<span lang="${from}">${esc(LABELS[from].kept)}</span>`; note.dataset.kept = "yes"; }
}
function label() {
  root.querySelectorAll("[data-t]").forEach((el) => (el.textContent = t[el.dataset.t]));
  root.querySelectorAll("[data-name]").forEach((el) => el.setAttribute("aria-label", t[el.dataset.name]));
  root.querySelectorAll("[data-tongue]").forEach((el) => el.setAttribute("aria-pressed", String(el.dataset.tongue === lang)));
  go.textContent = running ? t.stop : t.run;
  paint(root.dataset.colors);
  for (const g of GROUPS) $(`[data-group="${g.id}"]`).textContent = g[lang];
  root.querySelectorAll("[data-guide]").forEach((el) => (el.textContent = GUIDES[el.dataset.guide][lang]));
  root.querySelectorAll("[data-command]").forEach((el) => {
    const c = COMMANDS[el.dataset.command], shown = new Source(c.show[lang]);
    el.querySelector(".does").textContent = c[lang];
    el.querySelector("code").innerHTML = shown.paint(0, shown.text.length);
  });
  editor.setLabels(t);
  lock.setLabels(t);
}
root.querySelectorAll("[data-tongue]").forEach((el) => el.addEventListener("click", () => speak(el.dataset.tongue)));

// ---- commands to try. Each is a program like the examples, so what a visitor changed in the last one is kept.
function turnTo(id) {
  for (const tab of tabs) {
    const on = tab.id === `qulf-tab-${id}`;
    tab.setAttribute("aria-selected", String(on));
    tab.tabIndex = on ? 0 : -1;
    $(`#${tab.getAttribute("aria-controls")}`).hidden = !on;
  }
}
/** Shows which program is open: in the list of programs, in the guide, and as the next command to try. */
function point() {
  choose.querySelector("[data-extra]")?.remove();
  if (COMMANDS[name]) choose.insertAdjacentHTML("afterbegin", `<option value="${name}" data-extra>${esc(COMMANDS[name][lang])}</option>`);
  choose.value = name;
  root.querySelectorAll("[data-command]").forEach((el) => (el.dataset.command === name ? el.setAttribute("aria-current", "true") : el.removeAttribute("aria-current")));
  const next = COMMANDS[order[order.indexOf(name) + 1]];
  onward.hidden = !COMMANDS[name] || !next;
  if (!onward.hidden) { onward.dataset.to = next.id; onward.textContent = t.onward(next[lang]); }
}
function tryOut(id) { name = id; open(); start(); }
guide.addEventListener("click", (e) => { const el = e.target.closest("[data-command]"); if (el) { tryOut(el.dataset.command); if (ask.hidden) tabs[0].focus({ preventScroll: true }); } });
onward.addEventListener("click", () => tryOut(onward.dataset.to));
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => turnTo(tab.id.slice(9)));
  tab.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const other = tabs[1 - i];
    turnTo(other.id.slice(9));
    other.focus();
  });
});
/** A link such as /work/qulf/#together opens that program and runs it. */
function fromLink() {
  const id = location.hash.slice(1);
  if (!COMMANDS[id] && !EXAMPLES.includes(id)) return;
  ui.scrollIntoView();
  tryOut(id);
}
addEventListener("hashchange", fromLink);

// ---- light and dark
function paint(to) {
  root.dataset.colors = to;
  colors.querySelector("span").textContent = to === "light" ? t.dark : t.light;
  editor.readColors();
}
colors.addEventListener("click", () => { const to = root.dataset.colors === "light" ? "dark" : "light"; keep(localStorage, "qulf-colors", to); paint(to); });

root.classList.add("ready");
label();
open();
fromLink();
// The compiler loads when someone comes near.
new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); compile(); } }, { rootMargin: "500px" }).observe(ui);
addEventListener("pagehide", () => stop(t.stoppedRun));
document.fonts.ready.then(() => editor.readColors());
