// The post-quantum section on /security. Facts come from sopsy's
// docs/key-stores.md: the key types of the Secure Enclave and the YubiKey, and
// "Post-quantum keys need sops 3.12.0".

/** The page section's id, so What's new can link to it. */
export const POST_QUANTUM_ID = "post-quantum";

export interface PqPoint {
  /** Short label above the heading. */
  kbd: string;
  h: string;
  /** HTML body copy. */
  p: string;
}

export const pqPoints: PqPoint[] = [
  {
    kbd: "the threat",
    h: "Harvest now, decrypt later",
    p: "sops encrypts each value with AES-256-GCM under one data key per file, and a 256-bit symmetric key holds up against the quantum attacks known today. The weak point is the data key's wrap: sops wraps it once per recipient with that recipient's public key, and a large enough quantum computer breaks the classic X25519 and P-256 curves. Ciphertext copied from Git today can wait for that computer.",
  },
  {
    kbd: "the fix",
    h: "Two locks instead of one",
    p: "A post-quantum key combines ML-KEM-768 (NIST FIPS 203) with a classic curve, so an attacker has to break both. Software and portable keys pair it with X25519 (<code>age1pq1…</code>), which needs age 1.3.0 and sops 3.12.0. Hardware keys pair it with P-256 (<code>age1tagpq1…</code>), and whoever encrypts to one needs <code>age-plugin-tagpq</code>, which comes with age 1.4.0.",
  },
  {
    kbd: "the catch",
    h: "As strong as the weakest recipient",
    p: "An attacker needs only one wrap of the data key, so a file is post-quantum only when every recipient's key is. A hardware key made before 2.4 stays classic P-256 until its owner rotates it. YubiKeys have a limit of their own: none does ML-KEM yet, so the seed of that half is stored on the device and can be read off it, with the PIN, or without one under the PIN policy <code>never</code>. Whoever copies it still needs the YubiKey itself, or a quantum computer that breaks P-256.",
  },
];

export interface PqKeyRow {
  key: string;
  where: string;
  type: string;
  tone: "ok" | "warn";
}

// Which keys sopsy 2.4 makes post-quantum by default. "warn": with a limit.
export const pqKeys: PqKeyRow[] = [
  {
    key: "enclave",
    where: "Secure Enclave (age-plugin-se)",
    type: "Post-quantum on Apple Silicon with macOS 26 or newer and age-plugin-se 0.3.0; both halves stay in the chip. Classic P-256 otherwise",
    tone: "ok",
  },
  {
    key: "yubikey",
    where: "YubiKey PIV slot (age-plugin-yubikey)",
    type: "Post-quantum with age-plugin-yubikey 0.6.0, but only the P-256 half never leaves the device. Classic P-256 with older plugins",
    tone: "warn",
  },
  {
    key: "keychain",
    where: "macOS Keychain or Linux Secret Service",
    type: "Post-quantum by default",
    tone: "ok",
  },
  {
    key: "1password",
    where: "Your own 1Password vault",
    type: "Post-quantum by default",
    tone: "ok",
  },
  {
    key: "break-glass",
    where: "Offline, in your vault",
    type: "Post-quantum by default",
    tone: "ok",
  },
  {
    key: "ci",
    where: "One CI secret, SOPS_AGE_KEY",
    type: "Post-quantum by default",
    tone: "ok",
  },
];

export interface PqFlagRow {
  flags: string;
  result: string;
}

// `--pq` / `--no-pq` on init, join, recipient keygen, rotate, break-glass, ci.
export const pqFlags: PqFlagRow[] = [
  {
    flags: "Neither flag",
    result:
      "Post-quantum when your tools, and for the Secure Enclave your macOS, can make it; classic otherwise. sopsy offers to upgrade a tool that is too old.",
  },
  {
    flags: "--pq",
    result: "Post-quantum, or an error naming what is missing.",
  },
  {
    flags: "--no-pq",
    result:
      "Classic: X25519 for software and portable keys, P-256 in hardware. For a team whose members cannot upgrade their tools yet. A YubiKey has no such choice with age-plugin-yubikey 0.6.0: encrypting to its classic key needs age-plugin-tag, which comes with age 1.4.0.",
  },
];
