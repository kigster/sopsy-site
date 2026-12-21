// "What's new in 2.3" cards: the 2.0 cards first, then the 2.3, 2.2 and 2.1
// ones, newest release first, each tagged with its version. Every command
// shown uses a subcommand and flags from the sopsy README; tests/data.test.ts
// checks them against allow-lists taken from it.
import { wrapCommand } from "../command";
import { routeHref } from "../routes";
import { POST_QUANTUM_ID } from "./postquantum";

export interface WhatsNewItem {
  icon: string;
  tag: string;
  title: string;
  /** HTML body copy. */
  body: string;
  /** Example commands, shown as copyable lines. */
  cmds: string[];
  /** A link to the section that explains the card in depth. */
  more?: { href: string; label: string };
}

export const whatsNew: WhatsNewItem[] = [
  {
    icon: "🗝️",
    tag: "key stores",
    title: "Four key stores, and a policy for the repo",
    body: "Your key lives in the Secure Enclave (on-chip), a YubiKey (external hardware), the OS keychain or a plaintext file. <code>init</code> records which stores members may use, hardware only by default, and <code>--store auto</code> picks the strongest one your machine has. Hardware always comes before software, whatever order the list is in.",
    cmds: [wrapCommand("sopsy init", "--allow-stores yubikey,enclave")],
  },
  {
    icon: "🔑",
    tag: "yubikey",
    title: "YubiKey, without the friction",
    body: "sopsy asks you to plug the YubiKey in instead of failing, reminds you to touch it after the PIN, and caches the PIN for the session with <code>-c cached</code>. Making a key without your YubiKey on you? Press <code>e</code> to use the Secure Enclave instead. Several keys fit on one YubiKey; pick one with <code>--yubikey-slot</code>.",
    cmds: [
      wrapCommand(
        'sopsy join "Alan Turing"',
        "-s yubikey -c cached",
        "-b cached",
      ),
    ],
  },
  {
    icon: "🚀",
    tag: "run",
    title: "Secrets in a process, not on disk",
    body: "<code>sopsy run</code> decrypts into the environment of one command and writes nothing to disk. One Touch ID per launch, not one per shell or per worktree. Exit codes and signals are the command's own.",
    cmds: ["sopsy run -- bin/rails server"],
  },
  {
    icon: "✍️",
    tag: "set / unset",
    title: "Change one value, no editor",
    body: "<code>sopsy set KEY</code> asks for the value with hidden input, or reads it from stdin, so it never lands in your shell history or a process listing. <code>sopsy unset</code> removes a key. <code>set</code> needs sops 3.11 or newer.",
    cmds: [
      "sopsy set API_KEY",
      wrapCommand("op read op://dev/api/key |", "sopsy set API_KEY"),
    ],
  },
  {
    icon: "🔄",
    tag: "rotate",
    title: "Swap your key, keep your name",
    body: "<code>sopsy recipient rotate</code> replaces your key under the same name and approval: move to another store or YubiKey slot, or change a PIN or touch policy. It changes who can unwrap the data key, not the data key itself. After a lost or stolen key, add <code>--new-data-key</code>, then change the secret values.",
    cmds: [
      "sopsy recipient rotate -s enclave -t",
      "sopsy recipient rotate --new-data-key",
    ],
  },
  {
    icon: "♻️",
    tag: "rotate-data-key",
    title: "A fresh data key for every file",
    body: "Removing a recipient re-wraps the data key but keeps it, so anyone who decrypted before still could. <code>sopsy rotate-data-key</code> re-encrypts every managed file under a brand-new data key for the current recipients. Run it after offboarding, then commit.",
    cmds: ["sopsy rotate-data-key"],
  },
  {
    icon: "🧰",
    tag: "deps",
    title: "Tooling installed for you",
    body: "<code>sopsy deps</code> installs whatever is missing: <code>sops</code>, <code>age</code>, <code>age-plugin-se</code>, <code>age-plugin-yubikey</code> and <code>ykman</code>. <code>init</code> runs it first (<code>--skip-deps</code> turns it off), and an interactive <code>init</code> sets up the break-glass key by default.",
    cmds: ["sopsy deps", "sopsy init --skip-deps"],
  },
  {
    icon: "🔌",
    tag: "yubikey · enclave",
    title: "The UX for every tool it wraps",
    body: "<code>sopsy yubikey</code> and <code>sopsy enclave</code> pass your arguments straight to <code>age-plugin-yubikey</code> and <code>age-plugin-se</code>, so you never need to remember the plugin's name.",
    cmds: ["sopsy yubikey --list", "sopsy enclave --help"],
  },
  {
    icon: "🌱",
    tag: "2.3 · dotenv",
    title: "Secrets into direnv, safely",
    body: "<code>sopsy dotenv decrypt</code> prints one single-quoted <code>export NAME='value'</code> line per value, with comments and blank lines gone, so <code>eval</code> in <code>.envrc</code> exports every value exactly as the dotenv file defines it: <code>#</code>, <code>$</code> and spaces included. Capture it first, as <code>sopsy_env=\"$(sopsy dotenv decrypt)\" || exit 1</code>, so a failed decrypt fails the load. It replaces the <code>sed 's/^/export /'</code> recipe, where a comment line became a bare <code>export</code> that printed every secret.",
    cmds: [
      "sopsy dotenv decrypt",
      wrapCommand("sopsy dotenv decrypt", "staging.env.encrypted"),
    ],
  },
  {
    icon: "🐚",
    tag: "2.3 · dotenv run",
    title: "$NAME on the command line",
    body: "<code>sopsy run</code> starts the program itself, so a <code>$DATABASE_URL</code> in its arguments never expands. <code>sopsy dotenv run</code> runs the command line through <code>/bin/sh</code> with the values sourced, from a <code>0600</code> temporary file the shell deletes before the command starts. The shell gets the decrypted values plus only the inherited variables on the <code>.sopsy.yml</code> allowlist; <code>--with-current-env</code> passes all but the disallowlist.",
    cmds: [wrapCommand("sopsy dotenv run --", `'psql "$DATABASE_URL"'`)],
  },
  {
    icon: "⚛️",
    tag: "2.3 · post-quantum",
    title: "Post-quantum keys by default",
    body: "New <code>keychain</code>, <code>file</code>, break-glass and CI keys are hybrid ML-KEM-768 + X25519 (<code>age1pq1…</code>) when sops 3.12.0+ and age 1.3.0+ are installed, and classic with a warning otherwise. They guard against ciphertext recorded today and broken by a quantum computer later. Every member then needs sops 3.12.0 or newer; <code>--no-pq</code> makes a classic key while your team catches up. Classic and post-quantum recipients mix in one repository, and nothing is migrated. A file is only as strong as its weakest recipient: Secure Enclave and YubiKey keys stay classic, made by their own plugins.",
    cmds: ["sopsy recipient keygen -s file --pq", "sopsy recipient ci --no-pq"],
    more: {
      href: `${routeHref("security")}#${POST_QUANTUM_ID}`,
      label: "How post-quantum keys protect your secrets →",
    },
  },
  {
    icon: "⬆️",
    tag: "2.3 · upgrading",
    title: "Upgrading to 2.3",
    body: "sopsy now checks sops before most commands, in about 10 ms. When sops is older than 3.12.0 and Homebrew installed it, sopsy offers <code>brew upgrade sops</code>: it asks at a terminal, and upgrades unasked only under <code>-y</code> or <code>SOPSY_ASSUME_YES=1</code>. A pipe, direnv or CI with neither never upgrades: it warns on stderr, and new keys fall back to classic. If CI pins sops, move it to 3.12.0 or newer, or make the CI key with <code>--no-pq</code>.",
    cmds: ["sopsy deps --yes", "sopsy doctor"],
  },
  {
    icon: "🔗",
    tag: "2.2 · real files",
    title: "Real files only, never a symlink",
    body: "A symlink in a shared repository could send your decrypted <code>.env</code> somewhere else, or slip a file from outside the project into a commit. sopsy now refuses a link instead of following it, and names the link and its target so the fix is obvious. It never writes a config file through a link either. Your keys file and a <code>~/.sops.yaml</code> from your dotfiles may still be links.",
    cmds: ["sopsy decrypt .env.encrypted -w"],
  },
  {
    icon: "⚠️",
    tag: "2.2 · upgrading",
    title: "Upgrading to 2.2",
    body: "Replace each symlinked secret or config file with the real file. <code>--external-symlinks</code> is gone, and so is <code>--force</code>: each command now names what it allows, as <code>init --overwrite</code> or <code>--allow-ancestor-repo</code>, <code>approve --allow-expired</code>, and <code>--overwrite</code> for <code>recipient break-glass</code> and <code>recipient ci</code>. Then run <code>sopsy check</code> before you push: CI that passed on 2.1 can now fail.",
    cmds: [
      "sopsy check",
      wrapCommand('sopsy approve "Grace Hopper"', "--allow-expired"),
    ],
  },
  {
    icon: "🚦",
    tag: "2.2 · check",
    title: "A stricter CI gate",
    body: "<code>sopsy check</code> now runs nine invariants, still without a key. It judges every <code>*.encrypted</code> file git tracks, at any depth, and fails one that no creation rule covers. It also fails a plaintext <code>.bak</code> backup that got committed, with the <code>git rm --cached</code> that fixes it, and a symlinked encrypted file. Files with non-ASCII names are no longer missed.",
    cmds: [wrapCommand("sopsy check &&", 'echo "secrets hygiene: OK"')],
  },
  {
    icon: "🗂️",
    tag: "2.1 · re-keying",
    title: "Re-keying finds every file",
    body: "Adding, removing or rotating a recipient, approving a member and <code>rotate-data-key</code> follow your <code>.sops.yaml</code> creation rules over the files git lists, so nested secrets are re-keyed too. The rules match the way sops reads them. When sopsy cannot follow them, <code>add</code> and <code>approve</code> warn, while <code>remove</code>, <code>rotate</code> and <code>rotate-data-key</code> stop before changing anything, unless you pass <code>-y</code> to re-key only the glob matches.",
    cmds: ['sopsy recipient remove "Alan Turing"'],
  },
  {
    icon: "🛡️",
    tag: "2.1 · encrypt · decrypt",
    title: "Clear errors, kept backups",
    body: "<code>decrypt</code> and <code>run</code> first check that a file is SOPS-encrypted, and refuse plaintext or a raw age file with a clear message, before any YubiKey prompt. <code>encrypt -O</code> backs up a plaintext target as a gitignored <code>.bak</code> before replacing it, as <code>decrypt</code> does. Binary secrets round-trip byte for byte. Every artifact follows one name, <code>&lt;name&gt;.&lt;ext&gt;.encrypted</code>, and <code>init</code> no longer adds <code>config/*.encrypted.yaml</code>.",
    cmds: [
      wrapCommand(
        "sopsy encrypt config/app.yaml",
        "-o config/app.yaml.encrypted",
      ),
      "sopsy encrypt .env -w -O",
    ],
  },
  {
    icon: "🔧",
    tag: "2.1 · reliability",
    title: "Fewer surprises",
    body: "An empty pipe into <code>sopsy set</code> is refused, so an unset variable cannot blank a secret. <code>run</code> reads <code>export KEY=</code> lines as a shell does, lets the last value win and honors <code>--type</code>. Git errors are reported as git errors, not as a missing repository. <code>SOPSY_KEYS_FILE</code> always wins over an inherited <code>SOPS_AGE_KEY_FILE</code>, and the error line and bare help honor <code>--no-color</code>.",
    cmds: [
      wrapCommand("sopsy run -f app.encrypted", "--type dotenv -- bin/dev"),
    ],
  },
];
