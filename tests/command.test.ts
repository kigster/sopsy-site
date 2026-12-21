import { describe, it, expect } from "bun:test";
import { oneLineCommand, wrapCommand } from "../src/command";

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
