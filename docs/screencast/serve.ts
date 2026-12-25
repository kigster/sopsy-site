/// <reference types="bun" />
// Serves the built site to the Chrome that films the diagram: on this machine
// only, and nothing outside the directory it is given.
import { join, resolve, sep } from "node:path";

/** The file a request's path names inside `root`, or null if it leads out. */
export function fileInside(root: string, pathname: string): string | null {
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (path.endsWith("/")) path += "index.html";
  const base = resolve(root);
  // Only now that `%2f` is a slash again can `..` be followed to where it leads.
  const file = resolve(join(base, path));
  return file.startsWith(base + sep) ? file : null;
}

export function serveDirectory(root: string) {
  return Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const path = fileInside(root, new URL(request.url).pathname);
      const file = path ? Bun.file(path) : null;
      return file && (await file.exists())
        ? new Response(file)
        : new Response("", { status: 404 });
    },
  });
}
