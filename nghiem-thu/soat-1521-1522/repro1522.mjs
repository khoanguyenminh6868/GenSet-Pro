// Tái hiện độc lập S1–S4 trên bản sao 48 tờ keypower thật (ocr/keypower-run), mã PR 3433f185.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
const W = "/home/user/wt-1522/suppliers/";
const SRC = "/tmp/claude-0/s/582236952419/scratchpad/kp/ocr-data/keypower";
const mk = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "rp-")); for (const f of fs.readdirSync(SRC)) fs.copyFileSync(path.join(SRC, f), path.join(d, f)); return d; };
const rj = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const gate = (d, run, pre) => spawnSync(process.execPath, [...(pre ? ["--import", pre] : []), W + "ocr-sheets-gate.mjs", "--ncc", "keypower", "--dir", d, "--run", run], { encoding: "utf8" });
const runner = (d) => { fs.writeFileSync(path.join(d, "queue.txt"), "p5\np6\n"); const r = spawnSync(process.execPath, [W + "ocr-sheets-run.mjs", "--ncc", "keypower", "--queue", path.join(d, "queue.txt"), "--out", d, "--delay", "0"], { encoding: "utf8", env: { ...process.env, OCR_SITE_BASE: "http://127.0.0.1:9" } }); return { code: r.status, log: (r.stdout + r.stderr).split("\n").filter(Boolean).slice(0, 2).join(" | ").slice(0, 200) }; };
const T = JSON.parse(fs.readFileSync(SRC + "/p43.json", "utf8"));
const add = (d, id, mut) => { const x = structuredClone(T); x.id = id; if (mut) mut(x); fs.writeFileSync(path.join(d, id + ".json"), JSON.stringify(x)); };
const has = (d, f) => fs.existsSync(path.join(d, f));
const ls = (d) => fs.readdirSync(d).filter((f) => /^_(gate|dung|cho)/.test(f)).join(",");
const base = rj(SRC + "/_status.json"); void base;

// Hook ghi: bị "giết" khi đổi tên _gate-*.json.part → _gate-*.json
const hook = path.join(os.tmpdir(), "kill-gate.mjs");
fs.writeFileSync(hook, `import fs from "node:fs"; const r = fs.renameSync; fs.renameSync = (a, b, ...x) => { if (/_gate-[^/]*\\.json$/.test(b)) process.exit(137); return r(a, b, ...x); };`);

console.log("== S1 bị giết giữa hai lệnh ghi");
{ const d = mk(); add(d, "p9001"); add(d, "p9002", (x) => { x.web.title = x.web.title + " X"; });
  const g = gate(d, "801", hook); console.log("gate thoát", g.status, "| tệp:", ls(d));
  let r = runner(d); console.log("runner lượt kế:", JSON.stringify(r));
  if (has(d, "_cho-soat.json")) fs.rmSync(path.join(d, "_cho-soat.json")); r = runner(d); console.log("xoá _cho-soat rồi chạy lại:", JSON.stringify(r));
  const g2 = gate(d, "801b"); console.log("Checkpoint chốt lại: thoát", g2.status, "| tệp:", ls(d), "| ids:", JSON.stringify(rj(path.join(d, "_gate-801b.json")).ids)); }

console.log("== S3 hai lần chốt cùng run_id");
{ const d = mk(); add(d, "p9001"); gate(d, "802"); fs.rmSync(path.join(d, "_cho-soat.json")); add(d, "p9002"); const g = gate(d, "802");
  console.log("thoát", g.status, "| tệp:", ls(d), "| ids 802:", JSON.stringify(rj(path.join(d, "_gate-802.json")).ids), "802-2:", JSON.stringify(rj(path.join(d, "_gate-802-2.json")).ids));
  fs.rmSync(path.join(d, "_cho-soat.json"), { force: true }); fs.rmSync(path.join(d, "_dung.json"), { force: true }); const r = runner(d); console.log("runner sau khi người soát xoá tệp chặn:", JSON.stringify(r));
  gate(d, "802"); console.log("lần ba:", ls(d)); }

console.log("== S4 .part sót + tệp chặn");
for (const stopFile of ["_cho-soat.json", "_dung.json"]) { const d = mk(); fs.writeFileSync(path.join(d, stopFile), JSON.stringify({ run: "x", stop: [] })); fs.writeFileSync(path.join(d, "p9.json.part"), "{"); fs.writeFileSync(path.join(d, "x.part"), "");
  const r = runner(d); console.log(stopFile, "runner:", JSON.stringify(r), "| .part còn:", fs.readdirSync(d).filter((f) => f.endsWith(".part")).join(",") || "không"); }
