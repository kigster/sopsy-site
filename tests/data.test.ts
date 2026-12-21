import { describe, it, expect } from "bun:test";
import { MAX_COMMAND_LINE, oneLineCommand } from "../src/command";
import { whatsNew } from "../src/data/whatsnew";
import { team, dennisPolicy, cachingTips } from "../src/data/teams";

// Subcommands sopsy 2.3 ships, from the sopsy README "Command Reference".
// A command on the site that is not in this list does not exist.
const SUBCOMMANDS = new Set([
  "init",
  "doctor",
  "edit",
  "join",
  "request-access",
  "approve",
  "recipient",
  "encrypt",
  "decrypt",
  "types",
  "check",
  "deps",
  "completion",
  "run",
  "set",
  "unset",
  "rotate-data-key",
  "yubikey",
  "enclave",
  "dotenv",
]);

// `sopsy dotenv` has exactly these subcommands in 2.3.
const DOTENV_SUBCOMMANDS = new Set(["decrypt", "run"]);

// Flags the site's new sections use, each checked against the sopsy 2.3
// README. 2.2 removed `--force` (each command now names what it allows, e.g.
// `--overwrite`, `--allow-expired`) and `--[no-]external-symlinks`, so neither
// may appear here.
const FLAGS = new Set([
  "-A",
  "--allow-stores",
  "-s",
  "-c",
  "-b",
  "-t",
  "--skip-deps",
  "--new-data-key",
  "--list",
  "--help",
  "-o",
  "-w",
  "-O",
  "-f",
  "--type",
  "--allow-expired",
  "--pq",
  "--no-pq",
  "--yes",
]);

// Flags 2.2 removed; a command using one fails with an unknown-flag error.
const REMOVED_FLAGS = [
  "--force",
  "--external-symlinks",
  "--no-external-symlinks",
];

// The 2.0 cards, in order. Later releases add their cards after these and
// never drop one.
const CARDS_2_0 = [
  "key stores",
  "yubikey",
  "run",
  "set / unset",
  "rotate",
  "rotate-data-key",
  "deps",
  "yubikey · enclave",
];

// Placeholder people must be fictional or historical. These are real.
const FORBIDDEN = [/konstantin/i, /gredeskoul/i, /elena/i, /bondarchuk/i];
const ALLOWED_PEOPLE = new Set([
  "Ada",
  "Alan Turing",
  "Grace Hopper",
  "Dennis Ritchie",
]);

const shownCommands = [
  ...whatsNew.flatMap((n) => n.cmds),
  ...team.map((m) => m.cmd),
  ...dennisPolicy.map((r) => r.cmd),
  ...cachingTips.map((t) => t.cmd),
];

const sopsyCommands = shownCommands.map(
  (c) => oneLineCommand(c).split("|").pop()!.trim(), // `op read … | sopsy set KEY`
);

describe("sopsy commands shown in the What's new and team sections", () => {
  it("all call sopsy", () => {
    for (const cmd of sopsyCommands) expect(cmd).toStartWith("sopsy ");
  });

  it("wrap every line longer than the limit", () => {
    for (const line of shownCommands.flatMap((c) => c.split("\n")))
      expect(line.length).toBeLessThanOrEqual(MAX_COMMAND_LINE);
  });

  it("use only subcommands that exist", () => {
    for (const cmd of sopsyCommands) {
      const [, sub, nested] = cmd.split(/\s+/);
      expect(SUBCOMMANDS.has(sub)).toBe(true);
      if (sub === "dotenv") expect(DOTENV_SUBCOMMANDS.has(nested)).toBe(true);
    }
  });

  it("use only flags documented in the sopsy README", () => {
    for (const cmd of sopsyCommands) {
      // Everything after a bare `--` belongs to the wrapped command.
      const own = cmd.split(" -- ")[0];
      for (const flag of own.match(/(?<=\s)--?[A-Za-z][\w-]*/g) ?? []) {
        expect(FLAGS.has(flag)).toBe(true);
      }
    }
  });

  it("never use a flag 2.2 removed", () => {
    for (const flag of REMOVED_FLAGS) expect(FLAGS.has(flag)).toBe(false);
  });
});

describe("What's new in 2.3", () => {
  it("has a title, body and at least one command per card", () => {
    expect(whatsNew.length).toBeGreaterThan(0);
    for (const n of whatsNew) {
      expect(n.title.length).toBeGreaterThan(0);
      expect(n.body.length).toBeGreaterThan(0);
      expect(n.cmds.length).toBeGreaterThan(0);
    }
  });

  it("has unique tags", () => {
    const tags = whatsNew.map((n) => n.tag);
    expect(new Set(tags).size).toBe(tags.length);
  });

  it("keeps every 2.0 card first, in order", () => {
    expect(whatsNew.slice(0, CARDS_2_0.length).map((n) => n.tag)).toEqual(
      CARDS_2_0,
    );
  });

  it("tags every appended card with its 2.1, 2.2 or 2.3 version", () => {
    const appended = whatsNew.slice(CARDS_2_0.length);
    expect(appended.length).toBeGreaterThan(0);
    for (const n of appended) expect(n.tag).toMatch(/^2\.[123] · /);
  });

  it("lists the appended cards newest release first", () => {
    const versions = whatsNew
      .slice(CARDS_2_0.length)
      .map((n) => Number(/^2\.(\d+) · /.exec(n.tag)![1]));
    expect(versions).toEqual([...versions].sort((a, b) => b - a));
  });

  it("tells users what to do when upgrading to 2.3", () => {
    const upgrade = whatsNew.find((n) => n.tag === "2.3 · upgrading");
    if (!upgrade) throw new Error('no "2.3 · upgrading" card');
    for (const needle of [
      "3.12.0",
      "brew upgrade sops",
      "<code>-y</code>",
      "SOPSY_ASSUME_YES",
      "--no-pq",
    ]) {
      expect(upgrade.body).toContain(needle);
    }
  });

  it("does not overclaim what post-quantum keys protect", () => {
    // Hardware keys stay classic, and a file is as strong as its weakest
    // recipient; the card must say both.
    const pq = whatsNew.find((n) => n.tag === "2.3 · post-quantum")!;
    expect(pq.body).toContain("weakest recipient");
    expect(pq.body).toContain("YubiKey keys stay classic");
  });

  it("fills the two-column grid evenly", () => {
    expect(whatsNew.length % 2).toBe(0);
  });

  it("tells users what to do when upgrading to 2.2", () => {
    const upgrade = whatsNew.find((n) => n.tag === "2.2 · upgrading")!;
    for (const needle of [
      "symlink",
      "--external-symlinks",
      "--force",
      "--overwrite",
      "--allow-ancestor-repo",
      "--allow-expired",
      "sopsy check",
    ]) {
      expect(upgrade.body).toContain(needle);
    }
  });

  it("covers the headline 2.0 and 2.3 commands", () => {
    const all = whatsNew.flatMap((n) => n.cmds.map(oneLineCommand)).join("\n");
    for (const needle of [
      "--allow-stores",
      "sopsy run",
      "sopsy set",
      "sopsy recipient rotate",
      "sopsy rotate-data-key",
      "sopsy deps",
      "sopsy yubikey",
      "sopsy enclave",
      "sopsy dotenv decrypt",
      "sopsy dotenv run",
    ]) {
      expect(all).toContain(needle);
    }
  });

  it("does not overclaim what rotating a key does", () => {
    // Rotating or removing a recipient keeps the data key; the copy must say
    // so and point at the commands that actually replace it.
    const rotate = whatsNew.find((n) => n.tag === "rotate")!;
    expect(rotate.body).toContain("not the data key itself");
    expect(rotate.body).toContain("--new-data-key");
    expect(rotate.body).toContain("change the secret values");
  });
});

describe("Team scenarios", () => {
  it("has one card per store story, in README order", () => {
    expect(team.map((m) => m.accent)).toEqual([
      "policy",
      "yubikey",
      "enclave",
      "linux",
    ]);
  });

  it("uses only the README's historical placeholder people", () => {
    for (const m of team) expect(ALLOWED_PEOPLE.has(m.name)).toBe(true);
  });

  it("shows every policy outcome for Dennis", () => {
    expect(dennisPolicy.map((r) => r.tone)).toEqual(["refused", "ok", "warn"]);
    for (const r of dennisPolicy) expect(r.cmd).toContain("Dennis Ritchie");
  });
});

describe("site copy", () => {
  it("never uses forbidden real names as placeholders", async () => {
    const glob = new Bun.Glob("src/{data,components,pages}/**/*.{ts,astro}");
    const root = new URL("..", import.meta.url).pathname;
    for await (const path of glob.scan(root)) {
      // The footer's copyright line names the real author, by design.
      if (path.endsWith("Footer.astro")) continue;
      const text = await Bun.file(root + path).text();
      for (const re of FORBIDDEN) expect(text).not.toMatch(re);
    }
  });

  it("never shows sopsy commands that do not exist", async () => {
    // `sopsy setup …` and `init --require` were never shipped.
    const glob = new Bun.Glob("src/components/**/*.astro");
    const root = new URL("..", import.meta.url).pathname;
    for await (const path of glob.scan(root)) {
      const text = await Bun.file(root + path).text();
      expect(text).not.toContain("sopsy setup");
      expect(text).not.toContain("--require");
      expect(text).not.toContain("brew trust kigster/tap");
      // 2.3: `sed 's/^/export /'` over decrypted output prints every secret
      // on a comment line; the site shows `sopsy dotenv decrypt` instead.
      expect(text).not.toMatch(/sopsy decrypt[^<]*\|\s*sed/);
      expect(text).not.toMatch(/s\/\^(\([^)]*\))?\/export/);
      for (const flag of REMOVED_FLAGS) expect(text).not.toContain(flag);
    }
  });
});
