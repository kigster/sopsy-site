/** Longest line of a boxed or terminal example command. */
export const MAX_COMMAND_LINE = 40;

/**
 * Joins the parts of a long example command with `\` line breaks. Options are
 * indented under the command; a command after `|` or `&&` starts at the margin.
 */
export function wrapCommand(...parts: string[]): string {
  return parts.reduce((command, part) => {
    const indent = /(\||&&)$/.test(command) ? "" : "  ";
    return `${command} \\\n${indent}${part}`;
  });
}

/** The same command on one line: what the copy buttons and labels use. */
export function oneLineCommand(command: string): string {
  return command.replace(/ \\\n */g, " ");
}

/** One-line lengths, in characters, that fitRules covers. */
export const FIT_RANGE = { min: 31, max: 80 };

/**
 * Gives a command that has no break one a phone may need: before its first
 * option, or else before its last word. Shorter commands fit a phone as is.
 */
export function withBreak(command: string): string {
  if (command.includes("\n") || command.length < FIT_RANGE.min) return command;
  const [, head, tail] =
    /^(.+?) (-.*)$/.exec(command) ??
    /^(.+?) ("[^"]*"|[^\s"]+)$/.exec(command) ??
    [];
  return head ? wrapCommand(head, tail!) : command;
}

/**
 * CSS that shows a command on one line when its container has room, and with
 * its `\` line breaks when it does not. Commands are monospaced, so a length in
 * characters is a width in `ch`. A container query cannot read a custom
 * property, hence one rule per length. Command.astro sets the classes.
 */
export function fitRules(): string {
  let css = "";
  for (let length = FIT_RANGE.min; length <= FIT_RANGE.max; length++)
    css +=
      `@container command (width < ${length}ch){` +
      `.fit-${length} .command__space{display:none}` +
      `.fit-${length} .command__break{display:inline}}`;
  return css;
}
