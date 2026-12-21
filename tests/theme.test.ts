import { describe, it, expect } from "bun:test";

const read = (path: string) =>
  Bun.file(new URL(`../src/${path}`, import.meta.url)).text();

describe("color scheme", () => {
  it("defaults to light, with or without JavaScript", async () => {
    const base = await read("layouts/Base.astro");
    expect(base).toMatch(/<html[^>]*\sdata-theme="light"/);
    expect(base).toContain('if (t !== "light" && t !== "dark") t = "light"');
  });

  it("offers dark on the toggle first", async () => {
    expect(await read("components/Nav.astro")).toContain(
      'aria-label="Switch to dark theme"',
    );
  });
});
