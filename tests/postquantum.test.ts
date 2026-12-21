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

  it("is honest that hardware keys stay classic", () => {
    // sopsy 2.3 only makes keychain, file, break-glass and CI keys
    // post-quantum; the Enclave and YubiKey plugins make their own P-256 keys.
    const byKey = Object.fromEntries(pqKeys.map((r) => [r.key, r]));
    expect(Object.keys(byKey).sort()).toEqual([
      "break-glass",
      "ci",
      "enclave",
      "file",
      "keychain",
      "yubikey",
    ]);
    for (const hw of ["enclave", "yubikey"]) {
      expect(byKey[hw].tone).toBe("warn");
      expect(byKey[hw].type).toContain("Classic");
    }
    for (const sw of ["keychain", "file", "break-glass", "ci"]) {
      expect(byKey[sw].tone).toBe("ok");
      expect(byKey[sw].type).toContain("Post-quantum");
    }
    const ifAnyClassic = pqPoints.find((p) => p.kbd === "the catch");
    if (!ifAnyClassic) throw new Error('no "the catch" card');
    expect(ifAnyClassic.h).toContain("weakest recipient");
    expect(ifAnyClassic.p).toContain("only when every recipient");
  });

  it("is introduced, limits included, where the security page opens", async () => {
    const intro = await Bun.file(root + "src/components/Enclave.astro").text();
    expect(intro).toContain("#${POST_QUANTUM_ID}");
    expect(intro).toContain("post-quantum by default");
    expect(intro).toContain("still classic P-256");
  });

  it("explains both flags and the default", () => {
    expect(pqFlags.map((r) => r.flags)).toEqual([
      "Neither flag",
      "--pq",
      "--no-pq",
    ]);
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
  it("from the 2.3 post-quantum card", () => {
    const card = whatsNew.find((n) => n.tag === "2.3 · post-quantum");
    if (!card) throw new Error('no "2.3 · post-quantum" card');
    expect(card.more?.href).toBe(`${routeHref("security")}#${POST_QUANTUM_ID}`);
  });
});
