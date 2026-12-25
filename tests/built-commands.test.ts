// Reads the built pages, so it covers every command box and terminal wherever
// its text is written. Run `bun run build` first; CI and `just test` do.
import { describe, it, expect, beforeAll } from "bun:test";
import { existsSync } from "node:fs";
import {
  fitRules,
  FIT_RANGE,
  MAX_COMMAND_LINE,
  oneLineCommand,
} from "../src/command";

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
  // The page holds both a space and a `\` break where a command can break, and
  // CSS shows one of them. Read the broken form.
  html
    .replaceAll("  \\\n", " \\\n")
    .replace(/&(?:lt|gt|quot|#34|#39|amp);/g, (entity) => ENTITIES[entity]!);

interface Box {
  page: string;
  shown: string;
  copied: string;
}

const boxes: Box[] = [];
const prompts: string[] = [];
// Shell snippets: they break after `;` or `||`, so they need no backslash.
const snippets: string[] = [];
// [length in the fit-N class, length of the command, prompt included]
const fits: [number, number][] = [];

beforeAll(async () => {
  if (!existsSync(dist + "index.html"))
    throw new Error("dist/ is missing: run `bun run build` first");

  for await (const page of new Bun.Glob("**/*.html").scan(dist)) {
    const pageBoxes: Box[] = [];
    const pagePrompts: string[] = [];
    const pageSnippets: string[] = [];
    const pageFits: { fit: number; text: string; prompt: number }[] = [];
    let prompt = 0;
    new HTMLRewriter()
      .on(".copyfield", {
        element() {
          pageBoxes.push({ page, shown: "", copied: "" });
          prompt = 0;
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
          prompt = 2;
        },
        text(chunk) {
          pagePrompts[pagePrompts.length - 1] += chunk.text;
        },
      })
      .on(".command", {
        element(command) {
          const fit = /fit-(\d+)/.exec(command.getAttribute("class")!);
          if (!fit) return;
          pageFits.push({ fit: Number(fit[1]), text: "", prompt });
        },
      })
      .on("[class*=fit-]", {
        text(chunk) {
          pageFits.at(-1)!.text += chunk.text;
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
      .on(".team__tipcmd", {
        element() {
          prompt = 0;
        },
      })
      .transform(await Bun.file(dist + page).text());
    for (const { shown, copied } of pageBoxes)
      boxes.push({ page, shown: decode(shown), copied: decode(copied) });
    prompts.push(...pagePrompts.map(decode));
    snippets.push(...pageSnippets.map(decode));
    for (const { fit, text, prompt } of pageFits)
      fits.push([fit, oneLineCommand(decode(text)).length + prompt]);
  }
});

describe("commands on the built pages", () => {
  it("are found, wrapped ones included", () => {
    expect(boxes.some((b) => b.shown.includes("\n"))).toBe(true);
    expect(prompts.some((p) => p.includes("\n"))).toBe(true);
  });

  it("switch to the broken form at their own length", async () => {
    expect(fits.length).toBeGreaterThan(0);
    for (const [fit, length] of fits) {
      expect(fit).toBe(length);
      expect(fit).toBeGreaterThanOrEqual(FIT_RANGE.min);
      expect(fit).toBeLessThanOrEqual(FIT_RANGE.max);
    }
  });

  it("ship the rules and hide the breaks until a rule shows them", async () => {
    const page = await Bun.file(dist + "new/index.html").text();
    expect(page).toContain(fitRules());
    let css = "";
    for await (const file of new Bun.Glob("_astro/*.css").scan(dist))
      css += await Bun.file(dist + file).text();
    expect(css).toMatch(/\.command__break\s*\{\s*display:\s*none/);
    expect(css).toMatch(/\.command-container\s*\{[^}]*inline-size/);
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

describe("the step after init", () => {
  // `init` has written .env.encrypted already, and `-wO .env` says so shortly.
  const longForm = /encrypt[\s\\]+\.env[\s\\]+-o[\s\\]+\.env\.encrypted/;
  const words = (markup: string) => decode(markup.replace(/<[^>]*>/g, ""));

  it("is never shown in the long form", async () => {
    const found: string[] = [];
    for await (const page of new Bun.Glob("**/*.html").scan(dist))
      if (longForm.test(words(await Bun.file(dist + page).text())))
        found.push(page);
    const script = new URL("../docs/screencast/team.yml", import.meta.url);
    if (longForm.test(await Bun.file(script).text())) found.push("team.yml");
    expect(found).toEqual([]);
  });
});

describe("sopsy's output as the site shows it", () => {
  // U+2714 is also an emoji; sopsy 2.4.2 prints U+2713. Only the card that
  // tells of the change names the old sign.
  it("marks success as sopsy does", async () => {
    const found: string[] = [];
    for await (const page of new Bun.Glob("**/*.html").scan(dist)) {
      const html = await Bun.file(dist + page).text();
      if (html.replaceAll("printed <code>\u2714</code>", "").includes("\u2714"))
        found.push(page);
    }
    expect(found).toEqual([]);
  });
});
