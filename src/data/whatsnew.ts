// The "What's new" cards in three groups: 1.0 to 2.0, then 2.0 to the latest
// version, split by subject. The last two run newest release first, and each
// of their cards is tagged with its version. Every command shown uses a
// subcommand and flags from the sopsy docs; tests/data.test.ts checks them
// against allow-lists taken from there.
import { wrapCommand } from "../command";
import { routeHref } from "../routes";
import { POST_QUANTUM_ID } from "./postquantum";

const FILE_STORE_URL =
  "https://github.com/kigster/sopsy/blob/main/docs/key-stores.md#moving-off-the-file-store";
const BREAKING_CHANGES_URL =
  "https://github.com/kigster/sopsy#latest-release-backwards-compatibility";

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

export interface WhatsNewGroup {
  /** Heading id, for links: /new/#<id> */
  id: string;
  /** The releases the group covers. */
  span: string;
  title: string;
  items: WhatsNewItem[];
}

const since1: WhatsNewItem[] = [
  {
    icon: "🗝️",
    tag: "key stores",
    title: "Your choice of key store, and a policy for the repo",
    body: "Your key lives in the Secure Enclave (on-chip), a YubiKey (external hardware) or the OS keychain. <code>init</code> records which stores members may use, hardware only by default, and <code>--store auto</code> picks the strongest one your machine has. Hardware always comes before software, whatever order the list is in.",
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
];

const keysAndSecurity: WhatsNewItem[] = [
  {
    icon: "⚛️",
    tag: "2.4 · hardware keys",
    title: "Post-quantum hardware keys",
    body: "New Secure Enclave and YubiKey keys are now hybrid ML-KEM-768 + P-256 (<code>age1tagpq1…</code>) by default. The Enclave needs Apple Silicon with macOS 26 or newer and <code>age-plugin-se</code> 0.3.0, and keeps both halves inside the chip. A YubiKey needs <code>age-plugin-yubikey</code> 0.6.0; only its P-256 half never leaves the device. Everyone who encrypts to such a key needs <code>age-plugin-tagpq</code>, which comes with age 1.4.0. Your existing keys keep working until you rotate them.",
    cmds: ["sopsy recipient rotate -s enclave"],
    more: {
      href: `${routeHref("security")}#${POST_QUANTUM_ID}`,
      label: "What each key type protects →",
    },
  },
  {
    icon: "🔏",
    tag: "2.4 · 1password",
    title: "Keep your key in 1Password",
    body: "<code>--store 1password</code> saves your key in your own 1Password vault. When you decrypt, you approve it in 1Password. sopsy refuses a shared vault unless you insist, because everyone in it could decrypt as you. It is a software key, so <code>--store auto</code> never picks it. Every member of a repository that uses it needs sopsy 2.4. We have tried it on a Mac with the 1Password app, but not yet on Linux or with a service account.",
    cmds: [wrapCommand('sopsy join "Alan Turing"', "--store 1password")],
  },
  {
    icon: "🚫",
    tag: "2.4 · member keys",
    title: "Your key is never saved in plaintext",
    body: "The plaintext <code>file</code> store is gone. A member key lives in hardware, the OS keychain or 1Password, and sopsy makes none on a machine that has none of them. A key you already have in <code>keys.txt</code> still decrypts: <code>sopsy doctor</code> points it out, and <code>sopsy recipient rotate</code> makes you a new one. Then delete the old line yourself, once no branch or other repository needs it. The old key still opens what is in Git history, so change the secret values if others could have read it.",
    cmds: ["sopsy doctor", "sopsy recipient rotate"],
    more: { href: FILE_STORE_URL, label: "Moving off the file store →" },
  },
  {
    icon: "🤖",
    tag: "2.4 · ci key",
    title: "CI keys that never touch the disk",
    body: "<code>sopsy recipient ci</code> hands the private key straight to the command that stores it, on standard input. Without <code>--pipe-to</code> it shows the key once at a terminal and clears it once you type <code>stored</code>, but scrollback, tmux or a recording may still hold it. If the upload fails, no file in the repository changes. If re-keying fails after the upload, run it again: the new CI secret opens nothing yet.",
    cmds: [
      wrapCommand(
        "sopsy recipient ci --pipe-to",
        "'gh secret set SOPS_AGE_KEY'",
      ),
    ],
  },
  {
    icon: "💾",
    tag: "2.4 · backups",
    title: "Backups for your keys file",
    body: "A Secure Enclave key can be used only through its line in <code>keys.txt</code>. sopsy now saves a dated copy before each change and keeps the newest 20, without any plaintext private key. <code>sopsy keys restore</code> lists them and puts back what is missing. If one line is damaged, sopsy still decrypts with the others. A backup restores the reference, not the key: it works only with the same Mac or YubiKey.",
    cmds: ["sopsy keys restore"],
  },
  {
    icon: "🍏",
    tag: "2.4 · secure enclave",
    title: "Never slides past a usable Enclave",
    body: "On a Mac that has a Secure Enclave but not <code>age-plugin-se</code>, <code>--store auto</code> no longer settles for the keychain. At a terminal sopsy offers to install the plugin where Homebrew has it; otherwise, unless a YubiKey is plugged in, it stops before making a key and says what to install. To use the keychain on purpose, name it.",
    cmds: ['sopsy join "Grace Hopper" -s keychain'],
  },
  {
    icon: "⚛️",
    tag: "2.3 · post-quantum",
    title: "Post-quantum keys by default",
    body: "New <code>keychain</code>, break-glass and CI keys are hybrid ML-KEM-768 + X25519 (<code>age1pq1…</code>) when sops 3.12.0+ and age 1.3.0+ are installed, and classic with a warning otherwise. They guard against ciphertext recorded today and broken by a quantum computer later. Every member then needs sops 3.12.0 or newer; <code>--no-pq</code> makes a classic key while your team catches up. Classic and post-quantum recipients mix in one repository, and nothing is migrated. A file is only as strong as its weakest recipient: Secure Enclave and YubiKey keys were still classic in 2.3; 2.4 changes that.",
    cmds: [
      "sopsy recipient keygen -s keychain --pq",
      "sopsy recipient ci --no-pq",
    ],
    more: {
      href: `${routeHref("security")}#${POST_QUANTUM_ID}`,
      label: "How post-quantum keys protect your secrets →",
    },
  },
  {
    icon: "🔗",
    tag: "2.2 · real files",
    title: "Real files only, never a symlink",
    body: "A symlink in a shared repository could send your decrypted <code>.env</code> somewhere else, or slip a file from outside the project into a commit. sopsy now refuses a link instead of following it, and names the link and its target so the fix is obvious. It never writes a config file through a link either. Your keys file and a <code>~/.sops.yaml</code> from your dotfiles may still be links.",
    cmds: ["sopsy decrypt .env.encrypted -w"],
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
];

const toolsAndProjects: WhatsNewItem[] = [
  {
    icon: "🚪",
    tag: "2.4 · no access",
    title: "Why you can't open a file, in plain words",
    body: "When none of your keys is on a file's list, sopsy now says so, names who can open it and gives the command to ask for access, instead of passing on the message from sops. It also says when your request to join is still waiting for approval, when the key listed under your user name is not on this machine, and when it cannot tell. Other errors from sops keep their words, with long public keys cut to their start. The exit code is unchanged, and <code>--verbose</code> shows the original message. New in 2.4.2.",
    cmds: [
      'sopsy join "Your Name"',
      wrapCommand("sopsy decrypt .env.encrypted", "--verbose"),
    ],
  },
  {
    icon: "🔎",
    tag: "2.4 · check marks",
    title: "Success is now ✓",
    body: "sopsy prints <code>✓</code> where it printed <code>✔</code>, which is also an emoji that some programs draw grey and too wide. A script that searches sopsy's output for the old sign has to look for the new one. New in 2.4.2.",
    cmds: ["sopsy check", "sopsy doctor"],
    more: { href: BREAKING_CHANGES_URL, label: "All breaking changes →" },
  },
  {
    icon: "🩺",
    tag: "2.4 · doctor",
    title: "Which projects would you lose with your Mac?",
    body: "<code>sopsy doctor</code> now says whether anyone could still open this project if your machine were lost, and how to fix it if not. Sometimes it cannot tell, for example when it does not know where a key is, and then it says so. sopsy also keeps a list, on your machine only, of the projects you use it in. <code>--all</code> checks each of them by name, so keep that output out of public bug reports. <code>SOPSY_REMEMBER_PROJECTS=0</code> turns the list off.",
    cmds: ["sopsy doctor", "sopsy doctor --all"],
  },
  {
    icon: "🧰",
    tag: "2.4 · deps",
    title: "Old tools, upgraded for you",
    body: "When a tool is too old for the key at hand, sopsy offers to upgrade it with Homebrew or Cargo, whichever installed it. <code>sopsy deps --upgrade</code> brings every tool to its latest release without asking. What sopsy installs or upgrades is recorded in <code>deps-manifest.csv</code>, in <code>~/.config/sopsy</code>.",
    cmds: ["sopsy deps --upgrade", "sopsy deps --upgrade --dry-run"],
  },
  {
    icon: "🛟",
    tag: "2.4 · init",
    title: "Run init twice, lose nothing",
    body: "A second <code>sopsy init</code> keeps every member and setting, and only puts back a missing file. It makes no key and admits nobody: that is what <code>join</code> and <code>recipient rotate</code> are for. <code>--overwrite</code> still starts over, but first lists what will be lost and asks.",
    cmds: ["sopsy init"],
  },
  {
    icon: "⬆️",
    tag: "2.4 · upgrading",
    title: "Upgrading to 2.4",
    body: "Before the first new hardware key joins, every member, and every CI job that encrypts or re-keys, must upgrade sopsy and run <code>sopsy deps</code>. Otherwise they can still decrypt, but not encrypt, approve or re-key. Then check your CI jobs and scripts. A <code>SOPSY_KEYS_FILE</code> that supplies no key now stops commands that decrypt. <code>recipient ci</code> needs <code>--pipe-to</code> and no longer takes <code>-o</code> or <code>--overwrite</code>. <code>init --overwrite</code> needs <code>-y</code>, and <code>--store file</code> is an error. <code>recipient break-glass</code> waits for the word <code>stored</code>, as <code>sopsy init</code> does when it makes emergency keys; a script that piped in a newline must set <code>SOPSY_ASSUME_YES</code>. That variable and <code>-y</code> now also upgrade <code>age</code>, <code>age-plugin-yubikey</code> and <code>age-plugin-se</code>. Where <code>--store auto</code> now stops on a Mac, install the Enclave plugin, or pass <code>--store keychain</code>. The <code>software</code> group now admits 1Password too; to keep members to the OS keychain, run <code>sopsy init --allow-stores keychain</code>. 2.4.1 corrects 2.4.0: <code>sopsy edit</code> now refuses when a damaged <code>keys.txt</code> holds a private key, which your editor would inherit.",
    cmds: ["sopsy deps", "sopsy doctor"],
    more: { href: BREAKING_CHANGES_URL, label: "All breaking changes →" },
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
    icon: "⬆️",
    tag: "2.3 · upgrading",
    title: "Upgrading to 2.3",
    body: "sopsy now checks sops before most commands, in about 10 ms. When sops is older than 3.12.0 and Homebrew installed it, sopsy offers <code>brew upgrade sops</code>: it asks at a terminal, and upgrades unasked only under <code>-y</code> or <code>SOPSY_ASSUME_YES=1</code>. A pipe, direnv or CI with neither never upgrades: it warns on stderr, and new keys fall back to classic. If CI pins sops, move it to 3.12.0 or newer, or make the CI key with <code>--no-pq</code>.",
    cmds: ["sopsy deps --yes", "sopsy doctor"],
  },
  {
    icon: "⚠️",
    tag: "2.2 · upgrading",
    title: "Upgrading to 2.2",
    body: "Replace each symlinked secret or config file with the real file. <code>--external-symlinks</code> is gone, and so is <code>--force</code>: each command now names what it allows, as <code>init --overwrite</code> or <code>--allow-ancestor-repo</code>, <code>approve --allow-expired</code>, and <code>recipient break-glass --overwrite</code>. Then run <code>sopsy check</code> before you push: CI that passed on 2.1 can now fail.",
    cmds: [
      "sopsy check",
      wrapCommand('sopsy approve "Grace Hopper"', "--allow-expired"),
    ],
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

export const whatsNewGroups: WhatsNewGroup[] = [
  {
    id: "new-2-0",
    span: "1.0 → 2.0",
    title: "Key stores, and secrets without files",
    items: since1,
  },
  {
    id: "new-keys",
    span: "2.0 → 2.4",
    title: "Keys and security",
    items: keysAndSecurity,
  },
  {
    id: "new-tools",
    span: "2.0 → 2.4",
    title: "Tools and projects",
    items: toolsAndProjects,
  },
];

export const whatsNew: WhatsNewItem[] = whatsNewGroups.flatMap((g) => g.items);
