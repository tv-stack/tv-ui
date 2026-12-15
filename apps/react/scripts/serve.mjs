// A static server for the builds, and the installed Chrome (CHROME_PATH, else the usual places).
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".woff": "font/woff" };

/** Serves `dir` (under apps/react). `onReport` gets what a page POSTs to /report. */
export function serve(dir, port = 0, onReport) {
  const root = fileURLToPath(new URL(`../${dir}/`, import.meta.url));
  if (!existsSync(root)) throw new Error(`No build in ${root}: run the build first.`);
  const server = createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    if (req.method === "POST") {
      let body = "";
      req.on("data", (d) => (body += d));
      req.on("end", () => (res.end("ok"), onReport?.(body)));
      return;
    }
    let file = join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (file.startsWith(root) && existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!file.startsWith(root) || !existsSync(file)) return void ((res.statusCode = 404), res.end());
    res.setHeader("Content-Type", TYPES[extname(file)] ?? "application/octet-stream");
    res.end(readFileSync(file));
  });
  return new Promise((done) => server.listen(port, () => done({ port: server.address().port, close: () => new Promise((r) => server.close(r)) })));
}

/** The builds in `dir`, served, and a headless Chrome to open them. */
export async function openApps(dir, args = []) {
  const executablePath = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium"].find((p) => p && existsSync(p));
  if (!executablePath) throw new Error("No Chrome found: set CHROME_PATH.");
  const { port, close } = await serve(dir);
  return { browser: await chromium.launch({ executablePath, headless: true, args }), url: `http://localhost:${port}`, close };
}
