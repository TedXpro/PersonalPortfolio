import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// One Markdown file per project. The order within a group decides the order on the Work page.
const projects = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/projects" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    group: z.enum(["ai", "products"]),
    order: z.number(),
    when: z.string(),
    part: z.string(),
    // Made with other people, so search engines are told I contributed rather than created it.
    shared: z.boolean().default(false),
    built: z.array(z.string()),
    proof: z.string(),
    // The gold leaf picture for this project. Products with an image use that instead.
    scene: z.enum(["surge", "search", "arena", "bubble", "pages", "shelf", "lock"]).optional(),
    links: z.array(z.object({ label: z.string(), url: z.url() })).min(1),
    image: z.object({ src: z.string(), alt: z.string() }).optional(),
    compare: z
      .object({
        title: z.string(),
        note: z.string(),
        max: z.number(),
        unit: z.string().default(""),
        rows: z.array(z.object({ label: z.string(), value: z.number(), mine: z.boolean().default(false) })),
      })
      .optional(),
    // The in-depth half of the page. Projects without it keep the short version.
    replay: z.boolean().default(false),
    // Opens the page with the Qulf playground instead of the usual top.
    playground: z.boolean().default(false),
    blueprint: z
      .object({
        title: z.string(),
        stages: z.array(
          z.object({
            id: z.string(),
            name: z.string(),
            col: z.number(),
            row: z.number(),
            kind: z.enum(["step", "store", "guard"]).default("step"),
            detail: z.string(),
            tech: z.string().optional(),
          })
        ),
        flows: z.array(z.tuple([z.string(), z.string()])),
      })
      .optional(),
    tests: z
      .object({
        note: z.string(),
        rows: z.array(z.object({ part: z.string(), on: z.string(), against: z.string(), result: z.string() })),
      })
      .optional(),
    causes: z.array(z.object({ title: z.string(), why: z.string(), fix: z.string() })).optional(),
  }),
});

export const collections = { projects };
