// Runs the Qulf compiler and its MIPS simulator away from the page, so the page never freezes.
import { Runtime } from "qulf/src/codegen/link.ts";
import { compile, understand } from "qulf/src/compiler.ts";
import { WARNINGS } from "qulf/src/diagnostics/messages.ts";
import { formatIr } from "qulf/src/ir/format-ir.ts";
import { lex } from "qulf/src/lexer/lexer.ts";
import { describe } from "qulf/src/semantics/kinds.ts";
import { assemble } from "qulf/src/simulator/assemble.ts";
import { execute } from "qulf/src/simulator/execute.ts";

// The compiler's own loader reads files from disk, so the page brings the runtime along instead.
const parts = import.meta.glob("/node_modules/qulf/src/runtime/*.asm", { query: "?raw", import: "default", eager: true });
const runtime = new Runtime(Object.keys(parts).sort().map((path) => parts[path]).join("\n"));

const MOST_OUTPUT = 200_000; // characters
const MEMORY = 64 << 20; // bytes

let giveInput; // set while the program waits for the visitor to type

self.onmessage = async ({ data }) => {
  try {
    if (data.type === "compile") postMessage({ type: "compiled", id: data.id, ...phases(data.name, data.text) });
    if (data.type === "run") await run(data);
    if (data.type === "input") giveInput?.(new TextEncoder().encode(`${data.text}\n`));
  } catch (error) {
    postMessage({ type: "broken", id: data.id, reason: String(error) }); // a bug in Qulf, not in the program
  }
};

function phases(name, text) {
  const understood = understand(name, text);
  const { source, language, tokens, program, checked } = understood;
  const result = {
    language, // "en" or "am": the one most of the program is written in
    stoppedAt: !tokens ? 1 : !program ? 2 : !checked ? 3 : undefined, // the phase that found mistakes
    tokens: lex(text).tokens, // always there, also for coloring a program with mistakes
    program, // the syntax tree, unless stopped at 1 or 2
    kinds: checked && kindsOf(checked),
    mistakes: understood.diagnostics.map(({ id, span, message, labels = [], note }) => ({
      isHint: WARNINGS.has(id),
      line: source.lineAt(span.start),
      span,
      labels: labels.map((label) => ({ span: label.span, text: label.text[language] })),
      ...message[language], // problem, help
      note: note?.[language],
    })),
  };
  if (!checked) return result;
  const { ir, assembly } = compile(understood, runtime);
  return { ...result, steps: formatIr(ir, source), assembly };
}

/** What each name in the program can hold where it is written: { start, end, en: "Whole or Text", am }. */
function kindsOf(checked) {
  const kinds = new Map();
  for (const { facts } of new Set([checked.main, ...checked.instances])) {
    for (const [expression, type] of facts.types) {
      if (expression.type !== "name") continue;
      const { start, end } = expression.span;
      const known = kinds.get(start) ?? { start, end, en: new Set(), am: new Set() };
      const { en, am } = describe(type);
      if (en) known.en.add(en), known.am.add(am);
      kinds.set(start, known);
    }
  }
  return [...kinds.values()]
    .filter(({ en }) => en.size > 0)
    .sort((a, b) => a.start - b.start)
    .map(({ start, end, en, am }) => ({ start, end, en: [...en].join(" / "), am: [...am].join(" / ") }));
}

async function run({ id, name, text }) {
  const understood = understand(name, text);
  if (!understood.checked) return postMessage({ type: "finished", id, exitCode: 1, steps: 0 });

  // Letters take several bytes, and the program may write them one byte at a time.
  const decoders = { output: new TextDecoder(), mistakes: new TextDecoder() };
  let waiting = [];
  let size = 0;
  let isFull = false;
  const flush = () => {
    if (waiting.length > 0) postMessage({ type: "output", id, parts: waiting });
    waiting = [];
  };
  const host = {
    write(stream, bytes) {
      const text = decoders[stream].decode(bytes, { stream: true });
      if (text === "" || isFull) return;
      size += text.length;
      const last = waiting.at(-1);
      if (last?.stream === stream) last.text += text;
      else waiting.push({ stream, text });
      if (size > MOST_OUTPUT) {
        isFull = true;
        flush();
        postMessage({ type: "full", id }); // the page should stop this worker
      }
    },
    now: () => Date.now(),
    wait(milliseconds) {
      flush();
      return new Promise((resolve) => setTimeout(resolve, milliseconds));
    },
    read() {
      flush();
      postMessage({ type: "asks", id });
      return new Promise((resolve) => (giveInput = resolve));
    },
  };
  const { assembly } = compile(understood, runtime);
  const { exitCode, steps } = await execute(assemble(assembly), host, { memory: MEMORY });
  flush();
  postMessage({ type: "finished", id, exitCode, steps });
}
