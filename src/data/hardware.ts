// The "Compatible hardware" section on /security. Every fact comes from
// sopsy's docs/key-stores.md: "Which YubiKeys work", "Which Secure Enclave key
// types sopsy makes" and "Installing the plugin by hand".

/** The page section's id, for links: /security/#compatible-hardware */
export const HARDWARE_ID = "compatible-hardware";

export const KEY_STORES_URL =
  "https://github.com/kigster/sopsy/blob/main/docs/key-stores.md";

/** A table cell: text, and for a verdict its color. The text says it too. */
export interface Cell {
  text: string;
  tone?: "ok" | "warn" | "refused";
}

export interface HardwareTable {
  /** The table's name, for screen readers. */
  caption: string;
  /** Column headings. The first column names the device. */
  columns: string[];
  rows: { name: string; cells: Cell[] }[];
}

const yes: Cell = { text: "yes" };
const no: Cell = { text: "no" };
const works: Cell = { text: "yes", tone: "ok" };
// Yubico's pages contradict each other: the docs leave these cells empty.
const unclear: Cell = { text: "" };
const onlyU2f: Cell = { text: "no, only the older U2F" };
const byHand: Cell = { text: "Install the plugin by hand" };

/** HTML list items. */
export const yubikeyNeeds: string[] = [
  "<b>PIV</b>, the smart card function, switched on for USB.",
  "<b>P-256 keys in PIV.</b> The YubiKey 4 and 5 series have them.",
  "<b>A free PIV slot</b> for each key, one of the 20 that sopsy uses.",
  "<b>A PIV PIN that you know.</b> It is not the PIN of your passkeys, except on a Bio - Multi-protocol Edition, where both share one.",
];

export const yubikeyChart: HardwareTable = {
  caption: "YubiKey compatibility chart",
  columns: [
    "Model",
    "Works with sopsy",
    "PIV",
    "Passkeys (FIDO2)",
    "TOTP codes",
    "OpenPGP",
  ],
  rows: [
    {
      name: "YubiKey 5 series, all shapes",
      cells: [works, yes, yes, yes, yes],
    },
    {
      name: "YubiKey 5 FIPS series",
      cells: [{ text: "should, not tried", tone: "warn" }, yes, yes, yes, yes],
    },
    {
      name: "YubiKey 4 series",
      cells: [
        {
          text: "yes, but it asks for the PIN at every decryption",
          tone: "ok",
        },
        yes,
        onlyU2f,
        yes,
        yes,
      ],
    },
    {
      name: "YubiKey Bio - Multi-protocol Edition",
      cells: [
        {
          text: "has PIV, not tried. It has no PUK, so setting up a key may fail",
          tone: "warn",
        },
        yes,
        yes,
        unclear,
        unclear,
      ],
    },
    {
      name: "YubiKey Bio - FIDO Edition, YubiKey C Bio - FIDO Edition",
      cells: [{ text: "no", tone: "refused" }, no, yes, unclear, unclear],
    },
    {
      name: "Security Key series",
      cells: [{ text: "no", tone: "refused" }, no, yes, no, no],
    },
    {
      name: "YubiKey NEO",
      cells: [
        { text: "no, the plugin does not support it", tone: "refused" },
        yes,
        onlyU2f,
        yes,
        yes,
      ],
    },
  ],
};

export const macChart: HardwareTable = {
  caption: "Macs whose Secure Enclave sopsy can use",
  columns: ["Mac", "Works with sopsy", "Setup", "Post-quantum key"],
  rows: [
    {
      name: "Apple Silicon, macOS 26 or newer",
      cells: [works, { text: "Homebrew installs the plugin" }, yes],
    },
    {
      name: "Apple Silicon, macOS 13 to 15",
      cells: [works, byHand, { text: "no, classic P-256" }],
    },
    {
      name: "Intel with a T2 chip, macOS 13 or newer",
      cells: [works, byHand, { text: "no, classic P-256, also on macOS 26" }],
    },
    {
      name: "Older Intel, without a T2 chip",
      cells: [
        { text: "no, it has no Secure Enclave", tone: "refused" },
        { text: "Use a YubiKey" },
        no,
      ],
    },
    {
      name: "Virtual Mac, such as a CI runner",
      cells: [
        {
          text: "perhaps not: sopsy cannot tell before it makes a key",
          tone: "warn",
        },
        { text: "Usually needs the keychain" },
        { text: "not known" },
      ],
    },
  ],
};
