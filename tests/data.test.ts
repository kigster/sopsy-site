import { describe, it, expect } from "bun:test";
import { MAX_COMMAND_LINE, oneLineCommand } from "../src/command";
import { whatsNew, whatsNewGroups } from "../src/data/whatsnew";
import { SOPSY_VERSION } from "../src/constants";
import { team, dennisPolicy, cachingTips } from "../src/data/teams";

// Subcommands sopsy 2.4 ships, from the sopsy README "Command Reference".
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
  "keys",
]);

// `sopsy dotenv` has exactly these subcommands in 2.4.
const DOTENV_SUBCOMMANDS = new Set(["decrypt", "run"]);

// Flags the site's new sections use, each checked against `sopsy --help`
// for 2.4. 2.2 removed `--force` (each command now names what it allows, e.g.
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
  "--store",
  "--pipe-to",
  "--upgrade",
  "--dry-run",
  "--all",
  "--verbose",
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

describe("What's new", () => {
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

  it("has the 2.0 cards first, then two groups of later ones", () => {
    expect(whatsNewGroups.map((g) => g.title)).toEqual([
      "Key stores, and secrets without files",
      "Keys and security",
      "Tools and projects",
    ]);
    expect(whatsNewGroups[0].items.map((n) => n.tag)).toEqual(CARDS_2_0);
  });

  it("covers releases up to the site's version", () => {
    const latest = SOPSY_VERSION.split(".").slice(0, 2).join(".");
    for (const g of whatsNewGroups.slice(1)) {
      expect(g.span).toBe(`2.0 → ${latest}`);
      expect(g.items[0].tag).toStartWith(`${latest} · `);
    }
  });

  it("tags every later card with its version, newest first", () => {
    for (const g of whatsNewGroups.slice(1)) {
      const versions = g.items.map((n) => {
        expect(n.tag).toMatch(/^2\.[1234] · /);
        return Number(/^2\.(\d+) · /.exec(n.tag)![1]);
      });
      expect(versions).toEqual([...versions].sort((a, b) => b - a));
    }
  });

  it("says that rotating leaves the old plaintext key behind", () => {
    const card = whatsNew.find((n) => n.tag === "2.4 · member keys")!;
    expect(card.body).toContain("delete the old line yourself");
    expect(card.body).toContain("still opens what is in Git history");
  });

  it("says where the 1Password store was tried, and where not", () => {
    const card = whatsNew.find((n) => n.tag === "2.4 · 1password")!;
    expect(card.body).toContain("tried it on a Mac with the 1Password app");
    expect(card.body).toContain("not yet on Linux or with a service account");
    // Dennis works on Linux.
    const row = dennisPolicy.find((r) => r.cmd.includes("1password"))!;
    expect(row.result).toContain("Not yet tried on Linux");
  });

  it("tells users what to do when upgrading to 2.4", () => {
    const upgrade = whatsNew.find((n) => n.tag === "2.4 · upgrading");
    if (!upgrade) throw new Error('no "2.4 · upgrading" card');
    for (const needle of [
      "--pipe-to",
      "--overwrite",
      "--store file",
      "SOPSY_ASSUME_YES",
      "--store keychain",
      "<code>software</code>",
      "every CI job that encrypts or re-keys",
      "<code>sopsy deps</code>",
      "<code>stored</code>",
      "SOPSY_KEYS_FILE",
      "sopsy init --allow-stores keychain",
      "age-plugin-se",
    ]) {
      expect(upgrade.body).toContain(needle);
    }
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
    // A file is as strong as its weakest recipient, and a YubiKey keeps only
    // half of its post-quantum key to itself; the cards must say so.
    const pq = whatsNew.find((n) => n.tag === "2.3 · post-quantum")!;
    expect(pq.body).toContain("weakest recipient");
    expect(pq.body).toContain("YubiKey keys were still classic in 2.3");
    const hardware = whatsNew.find((n) => n.tag === "2.4 · hardware keys")!;
    expect(hardware.body).toContain("only its P-256 half never leaves");
  });

  it("fills each two-column grid evenly", () => {
    for (const g of whatsNewGroups) expect(g.items.length % 2).toBe(0);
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

  it("covers the headline commands", () => {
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
      "sopsy recipient ci --pipe-to",
      "sopsy keys restore",
      "sopsy doctor --all",
      "sopsy deps --upgrade",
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
    expect(dennisPolicy.map((r) => r.tone)).toEqual(["refused", "ok", "ok"]);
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

  it("says that a portable key is confirmed with a word, not ENTER", async () => {
    const glob = new Bun.Glob("src/{data,components}/**/*.{ts,astro}");
    const root = new URL("..", import.meta.url).pathname;
    for await (const path of glob.scan(root))
      expect(await Bun.file(root + path).text()).not.toMatch(
        /(press(es)?|wait for)\s+ENTER/i,
      );
  });

  it("never offers what 2.4 removed", async () => {
    // The plaintext `file` store; `recipient ci` lost -o and --overwrite. The
    // upgrading card alone may name them, to say that they are gone.
    const glob = new Bun.Glob("src/{data,components,layouts}/**/*.{ts,astro}");
    const root = new URL("..", import.meta.url).pathname;
    for await (const path of glob.scan(root)) {
      const text = (await Bun.file(root + path).text()).replace(
        /body: "Before the first new hardware key joins.*/,
        "",
      );
      expect(text).not.toMatch(/(-s|--store) file\b/);
      expect(text).not.toMatch(/keychain(<\/code>)?\|file\b/);
      expect(text).not.toMatch(/recipient ci (-o|--output|--overwrite)/);
      expect(text).not.toContain("plaintext-key-file");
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
