import fs from "node:fs";
const f = "C:/Projects/GenSet Pro/wt-crawl-luot/suppliers/crawl-queue.test.mjs";
let s = fs.readFileSync(f, "utf8");
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a); s = s.replace(a, () => b); };
rep(`  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));`, `  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  srv.unref();`);
rep(`trang đã mất (404) thì bỏ", async () => {
  const s = await serve({ ...shop() });`, `trang đã mất (404) thì bỏ", async () => {
  const s = await serve({ ...shop(), "/alpha-20kw-generator.html": 404 });`);
rep(`["/alpha-10kw-generator.html", 102]]`, `["/alpha-10kw-generator.html", 102], ["/alpha-20kw-generator.html", 103]]`);
rep(`["--max", "12"]`, `["--max", "18"]`);
rep(`"trang đọc lại được thì lấy bảng mới");`, `"trang đọc lại được thì lấy bảng mới");
  assert.ok(s.hits.includes("/alpha-20kw-generator.html"));
  assert.equal(r.found.filter((t) => t.url.endsWith("/alpha-20kw-generator.html")).length, 0, "404 thì bỏ bảng cũ");`);
fs.writeFileSync(f, s);
