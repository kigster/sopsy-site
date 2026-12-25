import { describe, it, expect } from "bun:test";
import { cp, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import oldDemoAddresses from "../integrations/old-demo-addresses.mjs";

const read = (path: string) =>
  Bun.file(new URL(`../${path}`, import.meta.url)).text();

const nav = await read("src/components/Nav.astro");
const css = await read("src/styles/global.css");

describe("nav", () => {
  it("links to GitHub with an icon that has an accessible name", () => {
    const gh = nav.match(/<a\s+class="nav__gh"[\s\S]*?<\/a>/)?.[0] ?? "";
    expect(gh).toContain('aria-label="sopsy on GitHub"');
    expect(gh).toContain("href={repo}");
    expect(gh).toContain('aria-hidden="true"'); // the SVG itself is decorative
    expect(nav).toContain('const repo = "https://github.com/kigster/sopsy"');
  });

  it("styles the crates.io link like the other nav links", () => {
    expect(nav).toMatch(/<a class="nav__crate" href=\{crate\}/);
    expect(css).toMatch(/\.nav__links a,\s*\.nav__crate \{/);
    expect(css).toMatch(/\.nav__links a:hover,\s*\.nav__crate:hover \{/);
  });

  it("pulls the first section 40px closer to the nav", () => {
    expect(css).toMatch(/main > section:first-of-type \{\s*margin-top: -40px;/);
  });

  it("no longer shows a GitHub text button", () => {
    expect(nav).not.toContain("GitHub ↗");
  });

  it("gives the GitHub icon a visible focus style", () => {
    expect(css).toMatch(/\.nav__gh:focus-visible\s*\{[^}]*outline:/);
  });

  it("has a hamburger that exposes its state", () => {
    expect(nav).toContain('id="nav-burger"');
    expect(nav).toContain('aria-expanded="false"');
    expect(nav).toContain('aria-controls="nav-menu"');
  });

  it("collapses at the measured breakpoint", () => {
    // 1152px is the narrowest viewport where the full bar fits (see global.css).
    expect(css).toContain("@media (max-width: 1199px) {\n  .nav__burger");
  });
});

describe("guide dropdown", () => {
  it("is a button that exposes its state and controls its panel", () => {
    expect(nav).toMatch(/class:list=\{\[\s*"nav__drop"/);
    expect(nav).toContain('aria-expanded="false"');
    expect(nav).toContain("aria-controls={`nav-${item.id}`}");
  });

  it("flattens into plain rows under the hamburger", () => {
    expect(css).toMatch(
      /@media \(max-width: 1199px\) \{\s*\.nav__drop \{\s*display: none;/,
    );
    expect(css).toMatch(/\.nav__group \.nav__sub,[\s\S]*?display: contents;/);
  });
});

describe("demo videos", () => {
  const demos = (file: string) =>
    Bun.file(new URL(`../public/demos/${file}`, import.meta.url));
  const quickStart = () => read("src/components/QuickStart.astro");

  it("say on the page that the hardware is simulated", async () => {
    expect((await quickStart()).replace(/\s+/g, " ")).toContain(
      "The hardware is simulated: the YubiKey, its <code>ykman</code> tool and the Mac's Secure Enclave are stand-ins.",
    );
  });

  it("play by themselves, except with reduced motion", async () => {
    const qs = await quickStart();
    for (const attribute of ["muted", "loop", "playsinline"])
      expect(qs).toMatch(new RegExp(`\\s${attribute}\\n`));
    expect(qs).toContain("prefers-reduced-motion: reduce");
    expect(qs).toContain('document.addEventListener("astro:page-load", bind)');
  });

  // The sopsy README and blog posts load these addresses.
  it("keep their six addresses", async () => {
    for (const name of ["diagram", "terminal"])
      for (const kind of ["gif", "webp", "mp4"])
        expect(await demos(`${name}.${kind}`).exists()).toBe(true);
  });

  it("are asked for anew with each release", async () => {
    const qs = await quickStart();
    for (const kind of ["mp4", "png"])
      expect(qs).toContain(`/demos/terminal.${kind}?v=\${SOPSY_VERSION}`);
  });

  it("are copied to the old addresses by the build", async () => {
    const dist = await mkdtemp(join(tmpdir(), "dist-"));
    await cp(new URL("../public/demos", import.meta.url), join(dist, "demos"), {
      recursive: true,
    });
    const hook = oldDemoAddresses().hooks["astro:build:done"]!;
    await hook({ dir: pathToFileURL(`${dist}/`) } as Parameters<
      typeof hook
    >[0]);
    for (const name of ["enclave", "yubikey"])
      expect(await readFile(join(dist, `sopsy-demo-${name}.gif`))).toEqual(
        await readFile(join(dist, "demos/terminal.gif")),
      );
    await rm(dist, { recursive: true });
    expect(await read("astro.config.mjs")).toContain(
      "integrations: [oldDemoAddresses()]",
    );
  });

  it("can be missing while a first recording is made", async () => {
    const dist = await mkdtemp(join(tmpdir(), "sopsy-dist-"));
    const warned: string[] = [];
    const build = () =>
      (oldDemoAddresses().hooks["astro:build:done"] as any)({
        dir: pathToFileURL(`${dist}/`),
        logger: { warn: (message: string) => warned.push(message) },
      });
    try {
      await build();
      expect(warned).toHaveLength(2);
      // Any other failure stops the build.
      await mkdir(join(dist, "demos/terminal.gif"), { recursive: true });
      await expect(build()).rejects.toThrow();
    } finally {
      await rm(dist, { recursive: true, force: true });
    }
  });

  it("have GIFs under 2 MB that loop for ever", async () => {
    for (const name of ["diagram", "terminal"]) {
      const gif = demos(`${name}.gif`);
      expect(gif.size).toBeLessThan(2_000_000);
      // The NETSCAPE loop block: a count of 0 is for ever.
      const bytes = Buffer.from(await gif.arrayBuffer());
      const block = bytes.indexOf("NETSCAPE2.0");
      expect(block).toBeGreaterThan(0);
      expect(bytes.readUInt16LE(block + 13)).toBe(0);
    }
  });
});

describe("layout", () => {
  it("uses the 10% wider content width", () => {
    expect(css).toContain("--container: 1298px;");
  });
});

describe("marquee", () => {
  it("caps the scrolling text at 1400px inside a full-bleed band", async () => {
    const marquee = await read("src/components/Marquee.astro");
    expect(marquee).toContain('<div class="marquee__viewport">');
    expect(css).toMatch(
      /\.marquee__viewport \{\s*max-width: 1400px;\s*margin-inline: auto;\s*overflow: hidden;/,
    );
  });
});

describe("flow diagram", () => {
  it("has a pause button that reports its state", async () => {
    const fd = await read("src/components/FlowDiagram.astro");
    expect(fd).toMatch(
      /class="fd__pause"\s+aria-pressed="false"\s+aria-label="Pause animation"/,
    );
    expect(fd).toContain("svg?.pauseAnimations()");
    expect(fd).toContain(".fd__stage[data-paused] .fd__flow");
  });
});

describe("flow diagram", () => {
  it("puts the scenario pills between the picture and the explanation", async () => {
    const fd = await read("src/components/FlowDiagram.astro");
    const svg = fd.indexOf('class="fd__svg"');
    const pills = fd.indexOf('class="fd__tabs"');
    const text = fd.indexOf('class="fd__side"');
    expect(svg).toBeGreaterThan(0);
    expect(pills).toBeGreaterThan(svg);
    expect(text).toBeGreaterThan(pills);
  });

  it("ties every pill to the explanation panel", async () => {
    const fd = await read("src/components/FlowDiagram.astro");
    expect(fd).toMatch(/role="tab"[^>]*aria-controls="fd-panel"/s);
    expect(fd).toMatch(/class="fd__side"\s+id="fd-panel"\s+role="tabpanel"/);
    expect(fd).toMatch(/"\.fd__side"\)!\s*\.setAttribute\("aria-labelledby"/);
  });
});
