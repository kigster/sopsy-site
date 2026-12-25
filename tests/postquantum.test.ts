import { describe, it, expect } from "bun:test";
import {
  POST_QUANTUM_ID,
  pqPoints,
  pqKeys,
  pqFlags,
} from "../src/data/postquantum";
import { whatsNew } from "../src/data/whatsnew";
import { routeHref } from "../src/routes";

const root = new URL("..", import.meta.url).pathname;

describe("post-quantum section", () => {
  it("covers the threat, the fix and the catch", () => {
    expect(pqPoints.map((p) => p.kbd)).toEqual([
      "the threat",
      "the fix",
      "the catch",
    ]);
    const all = pqPoints.map((p) => p.p).join(" ");
    for (const needle of ["AES-256-GCM", "ML-KEM-768", "3.12.0", "age1pq1"]) {
      expect(all).toContain(needle);
    }
  });

  it("says which keys are post-quantum, and the YubiKey's limit", () => {
    // sopsy's docs/key-stores.md: the Enclave keeps both halves inside, on
    // Apple Silicon with macOS 26 or newer; the ML-KEM seed of a
    // YubiKey key can be read off the device.
    const byKey = Object.fromEntries(pqKeys.map((r) => [r.key, r]));
    expect(Object.keys(byKey).sort()).toEqual([
      "1password",
      "break-glass",
      "ci",
      "enclave",
      "keychain",
      "yubikey",
    ]);
    for (const row of pqKeys) {
      expect(row.type).toContain("Post-quantum");
      expect(row.tone).toBe(row.key === "yubikey" ? "warn" : "ok");
    }
    expect(byKey.enclave.type).toContain(
      "Apple Silicon with macOS 26 or newer",
    );
    expect(byKey.enclave.type).toContain("both halves stay in the chip");
    expect(byKey.yubikey.type).toContain("age-plugin-yubikey 0.6.0");
    expect(byKey.yubikey.type).toContain("only the P-256 half never leaves");
    const ifAnyClassic = pqPoints.find((p) => p.kbd === "the catch");
    if (!ifAnyClassic) throw new Error('no "the catch" card');
    expect(ifAnyClassic.h).toContain("weakest recipient");
    expect(ifAnyClassic.p).toContain("only when every recipient");
    expect(ifAnyClassic.p).toContain("can be read off it");
  });

  it("is introduced, limits included, where the security page opens", async () => {
    const intro = await Bun.file(root + "src/components/Enclave.astro").text();
    expect(intro).toContain("#${POST_QUANTUM_ID}");
    expect(intro).toContain("post-quantum by default");
    expect(intro).toContain("stay classic P-256 until you rotate them");
    expect(intro).toContain("only the P-256 half never leaves the device");
  });

  it("explains both flags and the default", () => {
    expect(pqFlags.map((r) => r.flags)).toEqual([
      "Neither flag",
      "--pq",
      "--no-pq",
    ]);
    // `--no-pq` does not spare a YubiKey team the newer age.
    expect(pqFlags[2].result).toContain("A YubiKey has no such choice");
  });

  it("says how to recover from classic wraps left in Git history", async () => {
    // Old commits hold classic wraps of the same data key HEAD uses, so the
    // copy must name a data-key rotation and changing the values.
    const component = await Bun.file(
      root + "src/components/PostQuantum.astro",
    ).text();
    for (const needle of [
      "same data key",
      "sopsy rotate-data-key",
      "--new-data-key",
      "change the values",
      "SOPSY_ASSUME_YES",
    ]) {
      expect(component).toContain(needle);
    }
  });

  it("renders on the security page with the id What's new links to", async () => {
    const sections = await Bun.file(root + "src/sections.ts").text();
    expect(sections).toMatch(/security: \[[^\]]*PostQuantum/);
    const component = await Bun.file(
      root + "src/components/PostQuantum.astro",
    ).text();
    expect(component).toContain("id={POST_QUANTUM_ID}");
  });
});

describe("What's new links to the post-quantum section", () => {
  it("from the 2.3 and 2.4 cards about it", () => {
    for (const tag of ["2.3 · post-quantum", "2.4 · hardware keys"]) {
      const card = whatsNew.find((n) => n.tag === tag);
      if (!card) throw new Error(`no "${tag}" card`);
      expect(card.more?.href).toBe(
        `${routeHref("security")}#${POST_QUANTUM_ID}`,
      );
    }
  });
});
