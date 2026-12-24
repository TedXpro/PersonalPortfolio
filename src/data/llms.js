// The site as plain text for AI assistants, following https://llmstxt.org. Built from the same files as the pages,
// so a new project appears here by itself.
import { getCollection } from "astro:content";
import { GROUPS } from "../scripts/qulf/commands.js";
import { groups, name, profiles, resume, role } from "./site.js";

export async function llms(site, full) {
  const at = (path) => new URL(path, site).href;
  const projects = (await getCollection("projects")).sort((a, b) => a.data.order - b.data.order);
  const short = (p) => `- [${p.data.title}](${at(`/work/${p.id}/`)}): ${p.data.summary} In short: ${p.data.proof}.`;
  const long = ({ id, data, body }) => [
    `### ${data.title}`,
    data.summary,
    [
      `- Page: ${at(`/work/${id}/`)}`,
      `- My part: ${data.part}`,
      `- When: ${data.when}`,
      `- Built with: ${data.built.join(", ")}`,
      `- In short: ${data.proof}`,
      ...data.links.map((l) => `- ${l.label}: ${l.url}`),
    ].join("\n"),
    data.compare && [`${data.compare.title}. ${data.compare.note}`, ...data.compare.rows.map((r) => `- ${r.label}: ${r.value}${data.compare.unit}`)].join("\n"),
    // The page's own headings move down, to sit under the project's title.
    body.trim().replace(/^## /gm, "#### "),
    data.playground && ["#### What you can write in it", "", ...GROUPS.flatMap((g) => g.commands.map((c) => `${c.en}. Try it at ${at(`/work/${id}/#${c.id}`)}\n\n\`\`\`python\n${c.code.en}\n\`\`\`\n`))].join("\n").trimEnd(),
    data.blueprint && [`#### ${data.blueprint.title}`, "", ...data.blueprint.stages.map((s) => `- ${s.name}: ${s.detail}${s.tech ? ` (${s.tech})` : ""}`)].join("\n"),
    data.tests && ["#### What was tested", "", data.tests.note, "", ...data.tests.rows.map((r) => `- ${r.part}, tested on ${r.on}, compared with ${r.against}: ${r.result}`)].join("\n"),
    data.causes && ["#### Why it falls short, and the next fix", "", ...data.causes.map((c) => `- ${c.title}. ${c.why} Next fix: ${c.fix}`)].join("\n"),
  ].filter(Boolean).join("\n\n");

  return new Response(
    [
      `# ${name}`,
      `> ${role}, in Madrid. Builds backends and applied AI, and publishes the results with the misses included.`,
      `From Ethiopia, studying for a master's in computer science and business technology at IE University, after a year as a software engineer at Tent Softlab in Valencia. Speaks English and Amharic.`,
      ...groups.map((g) => `## ${g.title}\n\n${projects.filter((p) => p.data.group === g.id).map(full ? long : short).join(full ? "\n\n" : "\n")}`),
      `## About and contact\n\n${[`- [Home](${at("/")}): introduction, experience and education`, `- [Contact](${at("/#contact")}): the way to get in touch`, `- [Resume](${at(resume)}): PDF`, ...profiles.map((p) => `- [${p.label}](${p.url})`)].join("\n")}`,
      !full && `## Optional\n\n- [Everything in one file](${at("/llms-full.txt")}): every project page as text`,
    ].filter(Boolean).join("\n\n") + "\n",
    { headers: { "Content-Type": "text/plain; charset=utf-8" } }
  );
}
