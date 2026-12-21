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
