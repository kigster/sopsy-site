// Reads the built pages, so it covers every command box and terminal wherever
// its text is written. Run `bun run build` first; CI and `just test` do.
import { describe, it, expect, beforeAll } from "bun:test";
import { existsSync } from "node:fs";
import { MAX_COMMAND_LINE, oneLineCommand } from "../src/command";

const dist = new URL("../dist/", import.meta.url).pathname;

const ENTITIES: Record<string, string> = {
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#34;": '"',
  "&#39;": "'",
  "&amp;": "&",
};
const decode = (html: string) =>
  html.replace(/&(?:lt|gt|quot|#34|#39|amp);/g, (entity) => ENTITIES[entity]!);

interface Box {
  page: string;
  shown: string;
  copied: string;
}

const boxes: Box[] = [];
const prompts: string[] = [];
// Shell snippets: they break after `;` or `||`, so they need no backslash.
const snippets: string[] = [];

beforeAll(async () => {
  if (!existsSync(dist + "index.html"))
    throw new Error("dist/ is missing: run `bun run build` first");

  for await (const page of new Bun.Glob("**/*.html").scan(dist)) {
    const pageBoxes: Box[] = [];
    const pagePrompts: string[] = [];
    const pageSnippets: string[] = [];
    new HTMLRewriter()
      .on(".copyfield", {
        element() {
          pageBoxes.push({ page, shown: "", copied: "" });
        },
      })
      .on(".copyfield > span:not(.sigil)", {
        text(chunk) {
          pageBoxes.at(-1)!.shown += chunk.text;
        },
      })
      .on(".copyfield > [data-copy]", {
        element(button) {
          pageBoxes.at(-1)!.copied = button.getAttribute("data-copy")!;
        },
      })
      .on(".terminal .prompt", {
        element() {
          pagePrompts.push("");
        },
        text(chunk) {
          pagePrompts[pagePrompts.length - 1] += chunk.text;
        },
      })
      .on(".feature__cmd", {
        element() {
          pageSnippets.push("");
        },
        text(chunk) {
          pageSnippets[pageSnippets.length - 1] += chunk.text;
        },
      })
      .transform(await Bun.file(dist + page).text());
    for (const { shown, copied } of pageBoxes)
      boxes.push({ page, shown: decode(shown), copied: decode(copied) });
    prompts.push(...pagePrompts.map(decode));
    snippets.push(...pageSnippets.map(decode));
  }
});

describe("commands on the built pages", () => {
  it("are found, wrapped ones included", () => {
    expect(boxes.some((b) => b.shown.includes("\n"))).toBe(true);
    expect(prompts.some((p) => p.includes("\n"))).toBe(true);
  });

  it("copy as the shown command on one line", () => {
    for (const { shown, copied } of boxes) {
      expect(copied).not.toBe("");
      expect(copied).not.toContain("\n");
      expect(copied).toBe(oneLineCommand(shown));
    }
  });

  it("keep shell snippets within the line limit", () => {
    expect(snippets.length).toBeGreaterThan(0);
    for (const line of snippets.flatMap((s) => s.split("\n")))
      expect(line.length).toBeLessThanOrEqual(MAX_COMMAND_LINE);
  });

  it("break long lines with a backslash", () => {
    for (const command of [...boxes.map((b) => b.shown), ...prompts]) {
      const lines = command.split("\n");
      for (const line of lines)
        expect(line.length).toBeLessThanOrEqual(MAX_COMMAND_LINE);
      for (const line of lines.slice(0, -1)) expect(line).toEndWith(" \\");
    }
  });
});
