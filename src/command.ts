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
export const FIT_RANGE = { min: MAX_COMMAND_LINE + 1, max: 80 };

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
