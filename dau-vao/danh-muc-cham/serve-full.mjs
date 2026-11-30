// Server thử NGOÀI git: như web/test/serve.mjs nhưng collection supplier = toàn bộ suppliers/cn (436 NCC), để đo màn Thông số.
//   node serve-full.mjs <repoDir> <port>
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const REPO = process.argv[2], PORT = +process.argv[3] || 4391;
const WEB = path.join(REPO, "web"), HERE = path.join(WEB, "test");
const { indexHtml } = await import(pathToFileURL(path.join(HERE, "serve.mjs")).href);
const seed = JSON.parse(fs.readFileSync(path.join(HERE, "fixtures", "seed.json"), "utf8"));
const cn = path.join(REPO, "suppliers", "cn");
seed.colls.supplier = Object.fromEntries(fs.readdirSync(cn).filter((f) => f.endsWith(".json")).map((f) => { const d = JSON.parse(fs.readFileSync(path.join(cn, f), "utf8")); return [d.id, d]; }));
const seedText = JSON.stringify(seed);
console.log("seed MB", (seedText.length / 1e6).toFixed(1), "suppliers", Object.keys(seed.colls.supplier).length);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".css": "text/css; charset=utf-8" };
http.createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, "http://x").pathname);
  const send = (code, type, body) => { r.writeHead(code, { "content-type": type, "cache-control": "no-cache" }); r.end(body); };
  if (p === "/" || p === "/index.html") return send(200, TYPES[".html"], indexHtml());
  if (p === "/shim.js") return send(200, TYPES[".js"], fs.readFileSync(path.join(HERE, "fake-shim.js")));
  if (p === "/__test/seed.json") return send(200, TYPES[".json"], seedText);
  if (/^\/(api|test)\//.test(p) || p.includes("..")) return send(404, "text/plain", "nf");
  const f = path.join(WEB, p);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return send(404, "text/plain", "nf");
  send(200, TYPES[path.extname(f)] || "application/octet-stream", fs.readFileSync(f));
}).listen(PORT, "127.0.0.1", () => console.log("ready " + PORT));
