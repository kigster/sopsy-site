import { copyFile } from "node:fs/promises";

// Other pages, a blog post of June 2026 among them, load the earlier demos from
// these addresses. The build copies the current recording there, so that git
// holds it only once.
export const OLD_DEMO_ADDRESSES = {
  "sopsy-demo-enclave.gif": "demos/terminal.gif",
  "sopsy-demo-yubikey.gif": "demos/terminal.gif",
};

/** @returns {import("astro").AstroIntegration} */
export default function oldDemoAddresses() {
  return {
    name: "old-demo-addresses",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        for (const [old, current] of Object.entries(OLD_DEMO_ADDRESSES))
          await copyFile(new URL(current, dir), new URL(old, dir)).catch(
            (error) => {
              // `just screencasts` builds the site before the first recording
              // is in place; the tests require the file.
              if (error.code !== "ENOENT") throw error;
              logger.warn(`no ${current}, so no ${old}`);
            },
          );
      },
    },
  };
}
