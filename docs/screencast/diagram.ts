/// <reference types="bun" />
// Films one round of the home page diagram in headless Chrome, under the site's
// logo, and writes the frames with an ffmpeg concat list.
// bin/screencasts runs it after `bun run build`:
//
//   bun docs/screencast/diagram.ts DIR
//
// Chrome is driven over its DevTools protocol, so there is nothing to install.
// $CHROME names the browser when it is not in one of the usual places.

import { existsSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

const [out] = process.argv.slice(2);
if (!out) throw new Error("usage: diagram.ts DIR");

const WIDTH = 432;
const HEIGHT = 780;
const FRAME_MS = 40;
// A round is about 35 s; this only stops a diagram that no longer turns.
const LIMIT_MS = 180_000;

const chrome = [
  process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  Bun.which("google-chrome"),
  Bun.which("chromium"),
].find((path) => path && existsSync(path));
if (!chrome) throw new Error("no Chrome found; set CHROME");

const dist = resolve(import.meta.dir, "../../dist");
const server = Bun.serve({
  port: 0,
  async fetch(request) {
    let path = decodeURIComponent(new URL(request.url).pathname);
    if (path.endsWith("/")) path += "index.html";
    const file = Bun.file(join(dist, path));
    return (await file.exists())
      ? new Response(file)
      : new Response("", { status: 404 });
  },
});

const profile = join(out, "chrome-profile");
const browser = Bun.spawn(
  [
    chrome,
    "--headless=new",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "--hide-scrollbars",
    "--mute-audio",
    "--use-mock-keychain",
    "--password-store=basic",
    ...(process.env.CI ? ["--no-sandbox"] : []),
    "about:blank",
  ],
  { stdout: "ignore", stderr: "ignore" },
);

async function until<T>(what: string, probe: () => Promise<T>): Promise<T> {
  const end = Date.now() + LIMIT_MS;
  while (Date.now() < end) {
    const value = await probe();
    if (value) return value;
    await Bun.sleep(20);
  }
  throw new Error(`gave up waiting for ${what}`);
}

try {
  const port = await until("Chrome", async () => {
    const file = Bun.file(join(profile, "DevToolsActivePort"));
    return (await file.exists()) ? (await file.text()).split("\n")[0] : "";
  });
  const targets = (await (
    await fetch(`http://127.0.0.1:${port}/json/list`)
  ).json()) as { type: string; webSocketDebuggerUrl: string }[];
  const page = targets.find((target) => target.type === "page")!;
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((open) => socket.addEventListener("open", open));

  const waiting = new Map<number, (message: any) => void>();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(String(event.data));
    waiting.get(message.id)?.(message);
  });
  let id = 0;
  const send = (method: string, params: object = {}) =>
    new Promise<any>((done, failed) => {
      waiting.set(++id, ({ result, error }) =>
        error ? failed(new Error(error.message)) : done(result),
      );
      socket.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression: string) =>
    (
      await send("Runtime.evaluate", {
        expression,
        awaitPromise: true,
        returnByValue: true,
      })
    ).result.value;

  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: WIDTH,
    height: HEIGHT,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `localStorage.setItem("sopsy-theme", "dark")`,
  });
  await send("Page.navigate", {
    url: `http://127.0.0.1:${server.port}/`,
  });
  await until("the diagram", () =>
    evaluate(`!!document.querySelector(".fd__stage[data-running]")`),
  );
  // The layout moves when the fonts load, so scroll only after that.
  await evaluate(`document.fonts.ready.then(() => true)`);
  // The navigation's logo, without its version, takes the place of the list
  // above the diagram's title.
  await evaluate(`(() => {
    const logo = document.querySelector("header.nav .brand").cloneNode(true);
    logo.querySelector("small").remove();
    logo.style.zoom = "1.9";
    const holder = document.createElement("div");
    holder.id = "film-logo";
    holder.append(logo);
    document.querySelector(".fd__features").replaceWith(holder);
    for (const element of [document.documentElement, document.body])
      element.style.overflowX = "clip";
    // No scrollbar, and nothing still fading in during the first frames.
    const style = document.createElement("style");
    style.textContent = "::-webkit-scrollbar{display:none!important}" +
      "[data-reveal],.fd__title{transition:none!important;animation:none!important;" +
      "opacity:1!important;transform:none!important}";
    document.head.append(style);
    document.querySelector("header.nav").style.display = "none";
    return document.fonts.ready.then(() => {
      scrollTo({ top: scrollY + logo.getBoundingClientRect().top - 24, behavior: "instant" });
      return true;
    });
  })()`);

  const state = () =>
    evaluate(`document.querySelector(".fd__stage").dataset.state`);
  // A round starts where the diagram turns back to "init".
  await until("the last scenario", async () => (await state()) !== "init");
  await until("a new round", async () => (await state()) === "init");
  // Let the last scenario's arrows fade out.
  await Bun.sleep(300);

  const frames: { file: string; at: number }[] = [];
  // The logo slides in from the right, and slows down until it lands.
  await evaluate(`void document.getElementById("film-logo").animate(
    [{ transform: "translateX(440px)" }, { transform: "translateX(0)" }],
    { duration: 2000, easing: "cubic-bezier(0.12,0.75,0.2,1)", fill: "both" })`);
  const start = performance.now();
  let left = false;
  while (true) {
    const at = performance.now() - start;
    const now = await state();
    left ||= now !== "init";
    if (left && now === "init") break;
    if (at > LIMIT_MS) throw new Error("the diagram did not finish its round");
    const { data } = await send("Page.captureScreenshot", {
      format: "jpeg",
      quality: 92,
    });
    const file = `frame-${String(frames.length).padStart(4, "0")}.jpg`;
    await Bun.write(join(out, file), Buffer.from(data, "base64"));
    frames.push({ file, at });
    await Bun.sleep(Math.max(0, FRAME_MS - (performance.now() - start - at)));
  }
  const end = performance.now() - start;

  await Bun.write(
    join(out, "frames.txt"),
    frames
      .map(({ file, at }, i) => {
        const next = frames[i + 1]?.at ?? end;
        return `file '${file}'\nduration ${((next - at) / 1000).toFixed(4)}\n`;
      })
      .join(""),
  );
  console.error(
    `filmed ${(end / 1000).toFixed(1)} s of the diagram, ${frames.length} frames`,
  );
  socket.close();
} finally {
  browser.kill();
  await browser.exited;
  server.stop(true);
  rmSync(profile, { recursive: true, force: true });
}
