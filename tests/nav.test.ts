import { describe, it, expect } from "bun:test";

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

describe("demo tabs", () => {
  it("rebind after client-side navigation and restart the video", async () => {
    const qs = await read("src/components/QuickStart.astro");
    expect(qs).toContain('document.addEventListener("astro:page-load", bind)');
    expect(qs).toContain("video.currentTime = 0");
  });
});

describe("demo videos", () => {
  it("say that the hardware was simulated, and have their files", async () => {
    const qs = await read("src/components/QuickStart.astro");
    for (const [name, device] of [
      ["sopsy-demo-enclave", "Secure Enclave"],
      ["sopsy-demo-yubikey", "YubiKey"],
    ]) {
      expect(qs).toContain(`Recorded with a simulated ${device}.`);
      for (const file of [`${name}.mp4`, `${name}.png`])
        expect(
          await Bun.file(
            new URL(`../public/demos/${file}`, import.meta.url),
          ).exists(),
        ).toBe(true);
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
