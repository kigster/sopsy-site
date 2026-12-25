import { describe, it, expect } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { get } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileInside, serveDirectory } from "../docs/screencast/serve";

// `fetch` would resolve `..` itself; this sends the path as it is written.
const request = (port: number, path: string) =>
  new Promise<{ status?: number; body: string }>((done, failed) => {
    get({ host: "127.0.0.1", port, path }, (response) => {
      let body = "";
      response.on("data", (chunk) => (body += chunk));
      response.on("end", () => done({ status: response.statusCode, body }));
    }).on("error", failed);
  });

describe("the server that films the diagram", () => {
  const outside = [
    "/../secret",
    "/%2e%2e/secret",
    "/..%2fsecret",
    "/..%2f..%2fsecret",
    "/%2e%2e%2fsecret",
    "/sub/..%2f..%2fsecret",
    "/..%2fdist-too/secret",
  ];

  it("names no file outside its directory", () => {
    for (const path of outside) {
      const file = fileInside("/site/dist", path);
      // A plain `..` at the top stays at the top, inside the directory.
      expect(file === null || file.startsWith("/site/dist/")).toBe(true);
    }
    expect(fileInside("/site/dist", "/../secret")).toBeNull();
    expect(fileInside("/site/dist", "/..%2fsecret")).toBeNull();
    expect(fileInside("/site/dist", "/..%2fdist-too/secret")).toBeNull();
    expect(fileInside("/site/dist", "/%")).toBeNull();
    expect(fileInside("/site/dist", "/a/")).toBe("/site/dist/a/index.html");
  });

  it("listens on this machine only and serves nothing from outside", async () => {
    const work = await mkdtemp(join(tmpdir(), "sopsy-serve-"));
    await mkdir(join(work, "dist/sub"), { recursive: true });
    await mkdir(join(work, "dist-too"));
    await writeFile(join(work, "dist/index.html"), "the site");
    await writeFile(join(work, "secret"), "not for you");
    await writeFile(join(work, "dist-too/secret"), "not for you");
    const server = serveDirectory(join(work, "dist"));
    try {
      expect(server.hostname).toBe("127.0.0.1");
      expect(await request(server.port!, "/")).toEqual({
        status: 200,
        body: "the site",
      });
      for (const path of outside)
        expect((await request(server.port!, path)).status).toBe(404);
    } finally {
      server.stop(true);
      await rm(work, { recursive: true, force: true });
    }
  });
});
