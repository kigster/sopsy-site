// The last two tests read the built pages: run `bun run build` first.
import { describe, it, expect } from "bun:test";
import {
  HARDWARE_ID,
  macChart,
  yubikeyChart,
  yubikeyNeeds,
} from "../src/data/hardware";

const root = new URL("..", import.meta.url).pathname;
const read = (path: string) => Bun.file(root + path).text();

describe("Compatible hardware", () => {
  it("lists every YubiKey model of the sopsy docs, with their values", () => {
    // docs/key-stores.md, "Which YubiKeys work". Empty: Yubico's pages
    // contradict each other.
    const u2f = "no, only the older U2F";
    expect(
      Object.fromEntries(
        yubikeyChart.rows.map((r) => [r.name, r.cells.map((c) => c.text)]),
      ),
    ).toEqual({
      "YubiKey 5 series, all shapes": ["yes", "yes", "yes", "yes", "yes"],
      "YubiKey 5 FIPS series": [
        "should, not tried",
        "yes",
        "yes",
        "yes",
        "yes",
      ],
      "YubiKey 4 series": [
        "yes, but it asks for the PIN at every decryption",
        "yes",
        u2f,
        "yes",
        "yes",
      ],
      "YubiKey Bio - Multi-protocol Edition": [
        "has PIV, not tried. It has no PUK, so setting up a key may fail",
        "yes",
        "yes",
        "",
        "",
      ],
      "YubiKey Bio - FIDO Edition, YubiKey C Bio - FIDO Edition": [
        "no",
        "no",
        "yes",
        "",
        "",
      ],
      "Security Key series": ["no", "no", "yes", "no", "no"],
      "YubiKey NEO": [
        "no, the plugin does not support it",
        "yes",
        u2f,
        "yes",
        "yes",
      ],
    });
  });

  it("says when the PIV PIN is also the PIN of the passkeys", () => {
    expect(yubikeyNeeds.join(" ")).toContain(
      "except on a Bio - Multi-protocol Edition",
    );
  });

  it("lists the Macs, and only one kind makes post-quantum keys", () => {
    expect(macChart.rows.map((r) => r.name)).toEqual([
      "Apple Silicon, macOS 26 or newer",
      "Apple Silicon, macOS 13 to 15",
      "Intel with a T2 chip, macOS 13 or newer",
      "Older Intel, without a T2 chip",
      "Virtual Mac, such as a CI runner",
    ]);
    expect(
      macChart.rows
        .filter((r) => r.cells.at(-1)!.text === "yes")
        .map((r) => r.name),
    ).toEqual(["Apple Silicon, macOS 26 or newer"]);
  });

  it("gives every row a cell per column, and every verdict words", () => {
    for (const { columns, rows } of [yubikeyChart, macChart])
      for (const { cells } of rows) {
        expect(cells.length).toBe(columns.length - 1);
        expect(cells[0].tone).toBeDefined();
        for (const c of cells) if (c.tone) expect(c.text).not.toBe("");
      }
  });

  it("is on the security page, as real tables", async () => {
    const page = await read("dist/security/index.html");
    expect(page).toContain(`id="${HARDWARE_ID}"`);
    expect(page).toContain(">Compatible hardware</h2>");
    expect(page.match(/<table class="hw__table"/g)?.length).toBe(2);
    expect(page).toContain('<th scope="col"');
    expect(page).toContain('<th scope="row"');
    expect(page).toContain("they have no PIV");
    expect(page).toContain("Yubico's pages contradict each other");
  });

  it("is linked from the nav and from the home page's content", async () => {
    const link = `href="/security/#${HARDWARE_ID}"`;
    const [nav, content] = (await read("dist/index.html")).split("</header>");
    expect(nav).toContain(link);
    expect(content.split(link).length - 1).toBe(2); // the diagram and the hero
  });
});
