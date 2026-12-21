// The post-quantum section on /security. Facts come from the sopsy 2.3 README
// ("Post-quantum keys need sops 3.12.0") and
// docs/decisions/decisions-on-post-quantum-keys.md.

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
    h: "Hybrid ML-KEM-768 + X25519",
    p: "age's post-quantum keys combine ML-KEM-768 (NIST FIPS 203) with X25519, so an attacker has to break both. The public key, <code>age1pq1…</code>, is about 2,000 characters; the secret is <code>AGE-SECRET-KEY-PQ-1…</code>. age makes them from 1.3.0 on, and sops reads them from 3.12.0 on.",
  },
  {
    kbd: "the catch",
    h: "As strong as the weakest recipient",
    p: "An attacker needs only one wrap of the data key, so a file is post-quantum only when every recipient's key is. Secure Enclave and YubiKey keys are classic P-256 keys made by their own plugins, so a repository with hardware members still has classic wraps. That is the trade: hardware stops key theft today, and post-quantum keys protect against a future computer.",
  },
];

export interface PqKeyRow {
  key: string;
  where: string;
  type: string;
  tone: "ok" | "warn";
}

// Which keys sopsy 2.3 makes post-quantum by default.
export const pqKeys: PqKeyRow[] = [
  {
    key: "enclave",
    where: "Secure Enclave (age-plugin-se)",
    type: "Classic P-256: the chip makes its own key type",
    tone: "warn",
  },
  {
    key: "yubikey",
    where: "YubiKey PIV slot (age-plugin-yubikey)",
    type: "Classic P-256: the YubiKey makes its own key type",
    tone: "warn",
  },
  {
    key: "keychain",
    where: "macOS Keychain or Linux Secret Service",
    type: "Post-quantum by default",
    tone: "ok",
  },
  {
    key: "file",
    where: "Plaintext keys.txt (mode 0600)",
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
      "Post-quantum when sops reads it (3.12.0+) and age makes it (1.3.0+); classic X25519 otherwise, with a warning naming the tool to upgrade.",
  },
  {
    flags: "--pq",
    result:
      "Post-quantum, or an error naming what to upgrade. Refused with --store enclave or --store yubikey.",
  },
  {
    flags: "--no-pq",
    result:
      "Classic X25519, which every sops reads: for a team whose members cannot upgrade sops yet.",
  },
];
