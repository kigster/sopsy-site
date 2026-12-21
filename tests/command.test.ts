import { describe, it, expect } from "bun:test";
import {
  FIT_RANGE,
  fitRules,
  oneLineCommand,
  withBreak,
  wrapCommand,
} from "../src/command";

describe("wrapCommand", () => {
  it("indents options under the command", () => {
    expect(wrapCommand("sopsy join", "-s yubikey", "-b cached")).toBe(
      "sopsy join \\\n  -s yubikey \\\n  -b cached",
    );
  });

  it("starts a command after | or && at the margin", () => {
    expect(wrapCommand("op read x |", "sopsy set KEY")).toBe(
      "op read x | \\\nsopsy set KEY",
    );
    expect(wrapCommand("sopsy check &&", "echo OK")).toBe(
      "sopsy check && \\\necho OK",
    );
  });

  it("leaves a single part alone", () => {
    expect(wrapCommand("sopsy check")).toBe("sopsy check");
  });
});

describe("oneLineCommand", () => {
  it("undoes the wrapping", () => {
    expect(oneLineCommand(wrapCommand("a |", "b", "-c d"))).toBe("a | b -c d");
  });

  it("keeps a literal \\n inside a command", () => {
    const hook = "printf 'a\\nb\\n'";
    expect(oneLineCommand(hook)).toBe(hook);
  });
});

describe("withBreak", () => {
  it("breaks before the first option", () => {
    expect(withBreak("sopsy recipient rotate --new-data-key")).toBe(
      "sopsy recipient rotate \\\n  --new-data-key",
    );
  });

  it("breaks before a quoted name rather than inside it", () => {
    expect(withBreak('sopsy recipient remove "Alan Turing"')).toBe(
      'sopsy recipient remove \\\n  "Alan Turing"',
    );
  });

  it("leaves short and already wrapped commands alone", () => {
    for (const command of ["sopsy check", wrapCommand("a".repeat(40), "-b")])
      expect(withBreak(command)).toBe(command);
  });
});

describe("fitRules", () => {
  it("breaks a command only in a container narrower than its length", () => {
    expect(fitRules()).toContain(
      "@container command (width < 44ch){" +
        ".fit-44 .command__space{display:none}" +
        ".fit-44 .command__break{display:inline}}",
    );
  });

  it("has one rule for every length in range", () => {
    const lengths = [...fitRules().matchAll(/width < (\d+)ch/g)].map((m) =>
      Number(m[1]),
    );
    expect(lengths[0]).toBe(FIT_RANGE.min);
    expect(lengths.at(-1)).toBe(FIT_RANGE.max);
    expect(lengths.length).toBe(FIT_RANGE.max - FIT_RANGE.min + 1);
  });
});
