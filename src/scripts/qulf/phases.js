// Turns the compiler's results into rows to show. Every row knows which line of the program it came from.
import { lex } from "qulf/src/lexer/lexer.ts";
import { findBuiltin } from "qulf/src/language/vocabulary.ts";

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const span = (kind, text) => (kind ? `<span class="${kind}">${esc(text)}</span>` : esc(text));
// k: reserved word, s: a value, b: built in, p: sign, c: comment
const kindOf = (k) =>
  k.kind === "NAME" ? (findBuiltin(k.name) ? "b" : "")
  : /^(TEXT|WHOLE|DECIMAL|true|false)$/.test(k.kind) ? "s"
  : /^[a-z]/.test(k.kind) ? "k"
  : /^[A-Z]/.test(k.kind) ? "" : "p";

/** A program's text, its lines and the color of every letter. */
export class Source {
  constructor(text) {
    this.text = text;
    this.lines = text.split("\n");
    this.starts = [0];
    for (const l of this.lines) this.starts.push(this.starts.at(-1) + l.length + 1);
    this.starts.pop();
    this.colors = new Array(text.length).fill("");
    try { this.tokens = lex(text).tokens; } catch { this.tokens = []; }
    this.#color();
  }
  lineOf(at) {
    let low = 0, high = this.starts.length - 1;
    while (low < high) { const mid = (low + high + 1) >> 1; if (this.starts[mid] <= at) low = mid; else high = mid - 1; }
    return low + 1;
  }
  line(n) { return this.lines[n - 1] ?? ""; }
  isCode(n) { return /^\s*[^\s#]/.test(this.line(n)); }
  #color() {
    const put = ({ start, end }, kind) => this.colors.fill(kind, start, end);
    const each = (tokens) => tokens.forEach((k) => {
      put(k.span, kindOf(k));
      if (k.kind === "TEXT") k.parts.forEach((p) => { if (p.type === "code") { put(p.span, "p"); each(p.tokens); } });
    });
    each(this.tokens);
    // Comments are not tokens. They sit in the gaps between them.
    let from = 0;
    for (const k of [...this.tokens, { span: { start: this.text.length, end: this.text.length } }]) {
      for (const m of this.text.slice(from, Math.max(from, k.span.start)).matchAll(/#.*/g)) put({ start: from + m.index, end: from + m.index + m[0].length }, "c");
      from = Math.max(from, k.span.end);
    }
  }
  paint(start, end) {
    let html = "";
    for (let i = start; i < end; ) {
      let j = i;
      while (j < end && this.colors[j] === this.colors[i]) j++;
      html += span(this.colors[i], this.text.slice(i, j));
      i = j;
    }
    return html;
  }
  /** One line with notes under parts of it. Letters differ in width, so nothing is lined up by counting them. */
  noted(n, notes, kind, trim = true) {
    const start = this.starts[n - 1], end = start + this.line(n).length;
    let at = trim ? start + Math.max(this.line(n).search(/\S/), 0) : start, html = "";
    for (const note of [...notes].sort((a, b) => a.start - b.start)) {
      const from = Math.max(note.start, at), to = Math.min(note.end, end);
      if (to < from) continue;
      html += `${this.paint(at, from)}<span class="${kind}"><span>${this.paint(from, to) || " "}</span>${note.text ? `<small>${esc(note.text)}</small>` : ""}</span>`;
      at = to;
    }
    return html + this.paint(at, end);
  }
}

/** The parts of a mistake to underline: its labels if it has any, otherwise the whole of it. */
export const marksOf = (m) => (m.labels.length ? m.labels.map((l) => ({ ...l.span, text: l.text })) : [{ ...m.span }]);
export function mistakeCard(source, m, t, withLine = true) {
  const byLine = new Map();
  for (const mark of marksOf(m)) { const n = source.lineOf(mark.start); byLine.set(n, [...(byLine.get(n) ?? []), mark]); }
  const code = withLine ? [...byLine].map(([n, marks]) => `<p class="cited"><i>${n}</i><code>${source.noted(n, marks, "wrong")}</code></p>`).join("") : "";
  return `<div class="card${m.isHint ? " hint" : ""}">${code}<p class="problem">${esc(m.problem)}</p>${[m.help, m.note].filter(Boolean).map((s) => `<p>${esc(s)}</p>`).join("")}</div>`;
}

export function rowsOf(result, source, lang, t) {
  const rows = { words: words(source, t), tree: tree(result.program, source, t), meaning: meaning(result, source, lang, t), steps: listing(result.steps), assembly: assembly(result.assembly, t) };
  const wrong = result.mistakes.filter((m) => !m.isHint).map((m) => ({ line: m.line, kind: "said", html: mistakeCard(source, m, t) }));
  if (result.stoppedAt === 1) rows.words = merge(rows.words, wrong);
  if (result.stoppedAt === 2) rows.tree = wrong;
  if (result.stoppedAt === 3) rows.meaning = wrong;
  return rows;
}
const merge = (rows, more) => [...rows, ...more].sort((a, b) => a.line - b.line);

function words(source, t) {
  const chip = (k) => {
    if (k.kind === "NEWLINE" || k.kind === "EOF") return "";
    if (k.kind === "INDENT" || k.kind === "DEDENT") return `<span class="chip lay">${t[k.kind]}</span>`;
    if (k.kind === "TEXT" && k.parts.some((p) => p.type === "code"))
      return `<span class="chip joined">${k.parts.map((p) => (p.type === "plain" ? `<span class="chip">${span("s", p.value)}<small>${t.TEXT}</small></span>` : p.tokens.map(chip).join(""))).join("")}</span>`;
    const kind = kindOf(k), sign = kind === "p";
    return `<span class="chip${sign ? " sign" : ""}">${span(kind, source.text.slice(k.span.start, k.span.end))}${sign ? "" : `<small>${t[k.kind] ?? t.word}</small>`}</span>`;
  };
  const last = Math.max(source.text.trimEnd().length - 1, 0), lines = new Map();
  for (const k of source.tokens) {
    const html = chip(k), n = source.lineOf(Math.min(k.span.start, last));
    if (html) lines.set(n, (lines.get(n) ?? "") + html);
  }
  return [...lines].sort((a, b) => a[0] - b[0]).map(([line, html]) => ({ line, kind: "chips", html }));
}

// The labels and their order follow qulf/src/parser/format-tree.ts.
function tree(program, source, t) {
  if (!program) return null;
  const node = (kind, detail = "", kids = [], at) => ({ kind, detail, kids, line: at && source.lineOf(at.start) });
  const func = (f) => node("fn", `${f.name.name}(${f.parameters.map((p) => p.name).join(", ")})`, f.body.map(statement), f.name.span);
  function statement(s) {
    switch (s.type) {
      case "assign": return node("assign", `${s.operator ?? ""}=`, [value(s.target), value(s.value)], s.span);
      case "if": return node("if", "", [value(s.condition), node("then", "", s.then.map(statement)), ...(s.otherwise.length ? [node("else", "", s.otherwise.map(statement))] : [])], s.span);
      case "while": return node("while", "", [value(s.condition), node("do", "", s.body.map(statement))], s.span);
      case "for": return node("for", s.names.map((n) => n.name).join(", "), [value(s.source), ...(s.end ? [node("to", "", [value(s.end)])] : []), node("do", "", s.body.map(statement))], s.span);
      case "repeat": return node("repeat", "", [value(s.count), node("do", "", s.body.map(statement))], s.span);
      case "together": return node("together", "", s.body.map(statement), s.span);
      case "return": return node("return", "", s.value ? [value(s.value)] : [], s.span);
      case "expression": return value(s.value);
      default: return node(s.type, "", [], s.span);
    }
  }
  function value(e) {
    const at = e.span;
    switch (e.type) {
      case "name": return node("name", e.name, [], at);
      case "number": return node(e.isWhole ? "whole" : "decimal", e.value, [], at);
      case "bool": return node("bool", e.value, [], at);
      case "text": {
        const [only = ""] = e.parts;
        if (e.parts.length < 2 && typeof only === "string") return node("text", JSON.stringify(only), [], at);
        return node("text", "", e.parts.map((p) => (typeof p === "string" ? node("", JSON.stringify(p), [], at) : value(p))), at);
      }
      case "list": return node("list", "", e.items.map(value), at);
      case "dictionary": return node("dictionary", "", e.entries.map((i) => node("entry", "", [value(i.key), value(i.value)], i.key.span)), at);
      case "unary": return node(e.operator === "-" ? "negative" : "not", "", [value(e.operand)], at);
      case "call": return node("call", "", [e.callee, ...e.arguments].map(value), at);
      case "index": return node("item", "", [value(e.object), value(e.index)], at);
      case "member": return node(`member`, e.member.name, [value(e.object)], at);
      default: return node(e.operator, "", [value(e.left), value(e.right)], at);
    }
  }
  const top = [
    ...program.classes.map((c) => node("class", c.parent ? `${c.name.name} (${c.parent.name})` : c.name.name, [...c.fields.map((f) => node("field", f.name.name, f.value ? [value(f.value)] : [], f.name.span)), ...c.methods.map(func)], c.name.span)),
    ...program.functions.map(func),
    ...program.body.map(statement),
  ];
  const linesIn = (n) => n.kids.flatMap((k) => (k.line ? [k.line, ...linesIn(k)] : linesIn(k)));
  const rows = [];
  // Each row draws its own piece of the branches: "|" passes by, "+" turns off, "L" is the last one.
  const walk = (n, guides, last, parent) => {
    const line = n.line ?? parent, inside = n.line ? [] : linesIn(n), low = Math.min(...inside), high = Math.max(...inside);
    const branches = guides.map((g) => `<i class="${g ? "by" : ""}"></i>`).join("") + (last === undefined ? "" : `<i class="${last ? "end" : "off"}"></i>`);
    const fold = n.kids.length ? `<button type="button" class="fold" aria-expanded="true" aria-label="${esc(`${n.kind} ${n.detail}`.trim())}"></button>` : "";
    rows.push({ line, depth: guides.length + (last === undefined ? 0 : 1), kind: "twig", html: `${branches}${fold}<span class="c">${esc(n.kind)}</span> ${esc(n.detail)}${!n.line && low > parent ? ` <span class="c">${t.lines(low, high)}</span>` : ""}` });
    n.kids.forEach((k, i) => walk(k, last === undefined ? [] : [...guides, !last], i === n.kids.length - 1, line));
  };
  top.forEach((n) => walk(n, [], undefined));
  return rows;
}

function meaning({ kinds, mistakes, stoppedAt }, source, lang, t) {
  if (!kinds) return null;
  const lines = new Map();
  for (const k of kinds) { const n = source.lineOf(k.start); lines.set(n, [...(lines.get(n) ?? []), { ...k, text: k[lang] }]); }
  const rows = [...lines].map(([line, notes]) => ({ line, kind: "kinds", html: source.noted(line, notes, "named") }));
  return merge(rows, mistakes.filter((m) => m.isHint).map((m) => ({ line: m.line, kind: "said", html: mistakeCard(source, m, t) })));
}

// Steps and assembly: a comment such as "# 9: ..." begins the part for line 9.
function listing(text) {
  if (!text) return null;
  const rows = [];
  let line;
  for (const l of text.trimEnd().split("\n")) {
    if (!l.trim()) continue;
    // "main__then:" is a place to jump to. Anything else against the margin begins a function.
    if (/^\S/.test(l) && !/^\w+:$/.test(l)) { line = undefined; rows.push({ kind: "func", html: esc(l.replace(/^# |:$/g, "")) }); continue; }
    const begins = l.match(/^\s+# (\d+): (.*)/);
    if (begins) { line = +begins[1]; rows.push({ line, kind: "list begins", html: `<b>${line}</b> ${esc(begins[2])}` }); continue; }
    const [, code, note = ""] = l.match(/^(.*?)(\s{2,}#.*)?$/);
    rows.push({ line, kind: "list", html: code.split(/(\$\w+|"(?:\\.|[^"\\])*")/).map((p, i) => span(i % 2 ? (p[0] === "$" ? "b" : "s") : "", p)).join("") + (note && span("c", note)) });
  }
  return rows;
}
function assembly(text, t) {
  if (!text) return null;
  const [data, rest] = text.split(/^\.text$/m), cut = rest.search(/^# -+ the runtime$/m), count = (s) => s.trim().split("\n").length.toLocaleString("en");
  // The visitor's own code comes first. What the compiler adds around it stays folded.
  return [...listing(rest.slice(0, cut)), { kind: "extra", text: data.trim(), html: t.data(count(data)) }, { kind: "extra", text: rest.slice(cut).trim(), html: t.runtime(count(rest.slice(cut))) }];
}

/** Why a phase has nothing for this line. */
export function whyNot(phase, n, source, result, rows, t) {
  if (!rows[phase]) return t.stopped(t[["words", "tree", "meaning"][result.stoppedAt - 1]]);
  if (!source.isCode(n)) return t.comment;
  if (phase === "meaning") return t.unread;
  const first = source.tokens.find((k) => source.lineOf(k.span.start) === n && !/^(NEWLINE|INDENT|DEDENT|EOF)$/.test(k.kind));
  const isField = result.program?.classes.some((c) => c.fields.some((f) => source.lineOf(f.name.span.start) === n));
  return isField || ["class", "fn"].includes(first?.kind) ? t.describes : t.absent;
}
