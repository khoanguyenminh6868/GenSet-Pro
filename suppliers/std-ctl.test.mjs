// Việc C bước 2: nguồn bản chuẩn BĐK cho lượt bot (std-ctl.mjs + ctlOfRun / prep / checkDir của config-bot.mjs).
// Cờ GENBID_STD_CTL mặc định TẮT (chỉ "1" bật); cùng cổng dấu với bản chuẩn động cơ; tệp ctl-std.json trong thư mục lượt cho lệnh
// `check --dir .` của agent. Không mạng: io giả.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as SC from "./std-ctl.mjs";
import { STD_FIELDS } from "./ctl-req.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "std-ctl-"));
let seq = 0;
const tmpDir = (n) => { const d = path.join(TMP, `${n}-${++seq}`); fs.mkdirSync(d, { recursive: true }); return d; };
const v = (value, raw, row = 1) => ({ value, raw, src: { supplierId: "smartgen", n: 1001, table: 0, row }, origin: "ctl-sheet", suppliers: 1 });
const DOC = { protections: [v("Low Oil Pressure", "| 3 | Low Oil Pressure | When the oil pressure value"), v("High Temp.", "| 2 | High Temp. | When"), v("Over Speed", "| 4 | Over Speed |"),
  v("Gen Over Voltage", "| 7 | Gen Over Voltage |"), v("Gen Under Voltage", "| 8 | Gen Under Voltage |"), v("Gen Over Frequency", "| 5 | Gen Over Frequency |"), v("Gen Under Frequency", "| 6 | Gen Under Frequency |"),
  v("Emergency Stop", "| 1 | Emergency Stop |"), v("Gen Loss of Phase", "| 9 | Gen Loss of Phase |"), v("Over Power", "| 10 | Over Power |")],
  alarms: [v("Low Fuel Level", "| 6 | Low Fuel Level | When the fuel level"), v("Charge Alt Fail", "| 4 | Charge Alt Fail |")], emergency_stop: [v(true, "Emergency stop input")] };

test("cờ GENBID_STD_CTL: mặc định TẮT, chỉ \"1\" là bật", () => {
  assert.equal(SC.stdCtlOn({}), false);
  for (const x of ["", "0", "true", "yes", "on", "2"]) assert.equal(SC.stdCtlOn({ GENBID_STD_CTL: x }), false, x);
  assert.equal(SC.stdCtlOn({ GENBID_STD_CTL: "1" }), true);
  assert.equal(SC.stdCtlOn({ GENBID_STD_CTL: " 1 " }), true);
});

test("remoteSource: part=controller, đúng các trường ctl-req đọc, full=1, trang 1000; thiếu raw (API cũ) → lỗi; bộ đệm theo dấu", async () => {
  assert.deepEqual(SC.FIELDS, STD_FIELDS);
  const asked = [];
  const page = (n, from) => Array.from({ length: n }, (_, i) => ({ key: `K${from + i}`, fields: i === 0 ? DOC : {} }));
  const get = async (q) => { asked.push(q); const from = +new URLSearchParams(q).get("from"); return page(from === 0 ? 1000 : 3, from); };
  const cacheFile = path.join(tmpDir("cache"), "c.json"), stamp = { commit: "c1", at: "a1" };
  const m = await SC.remoteSource(get, { cacheFile, stamp });
  assert.equal(asked.length, 2);
  const q = new URLSearchParams(asked[0]);
  assert.equal(q.get("kind"), "specstd"); assert.equal(q.get("part"), "controller"); assert.equal(q.get("full"), "1");
  assert.deepEqual(q.get("fields").split(","), STD_FIELDS);
  assert.equal(new URLSearchParams(asked[1]).get("from"), "1000");
  assert.equal(m.size, 1003); assert.deepEqual(m.get("K0"), DOC);
  // Cùng dấu → bộ đệm, không gọi web.
  const again = await SC.remoteSource(async () => { throw new Error("không được gọi"); }, { cacheFile, stamp });
  assert.equal(again.size, 1003);
  // API chưa có full (trả mục đã cắt raw / src) → không dùng (đường cũ), không chấm thiếu câu trích.
  const slim = async () => [{ key: "X", fields: { protections: [{ value: "Low Oil Pressure", suppliers: 1 }] } }];
  await assert.rejects(SC.remoteSource(slim), /không trả raw/);
  assert.equal((await SC.remoteSource(async () => [])).size, 0);
  await assert.rejects(SC.remoteSource(async () => ({ error: "x" })), /không phải danh sách/);
});

test("tệp lượt ctl-std.json: ghi / đọc khứ hồi; null hoặc Map rỗng → không có tệp (xoá tệp cũ)", () => {
  const dir = tmpDir("file");
  assert.equal(SC.readRunFile(dir), null);
  assert.equal(SC.writeRunFile(dir, new Map([["HGM6120N", DOC], ["AMF25", { dc_supply: [v("8-36 V DC", "| Power supply | 8-36 V DC")] }]])), true);
  const back = SC.readRunFile(dir);
  assert.deepEqual([...back.keys()], ["AMF25", "HGM6120N"], "sắp theo khoá");
  assert.deepEqual(back.get("HGM6120N"), DOC);
  assert.equal(SC.writeRunFile(dir, null), false);
  assert.equal(fs.existsSync(path.join(dir, SC.FILE)), false);
  SC.writeRunFile(dir, new Map([["A", DOC]])); SC.writeRunFile(dir, new Map());
  assert.equal(fs.existsSync(path.join(dir, SC.FILE)), false);
});

// ---------- ctlOfRun: cùng cổng dấu với động cơ (stdOfRun / stdForRun) ----------
const C = await import(pathToFileURL(path.join(HERE, "config-bot.mjs")).href);
const U = "2026-12-01T00:00:00Z";
const R = { "web/catalog.js": "r" }, ST = { v: 1, state: "done", at: "s", commit: "c", readers: R, suppliers: { "cn-a": { u: U } }, ahead: [] };
const SUPS = [{ id: "cn-a", status: "partial" }];
const base = (o = {}) => ({ now: () => 0, sleep: async () => {}, stamp: async () => ST, head: async () => ({ state: "done", at: "s" }), stamps: async () => [{ id: "cn-a", updated_at: U }], readers: async () => R,
  load: async () => new Map([["HGM6120N", DOC]]), log: () => {}, ...o });

test("ctlOfRun: dấu khớp → Map; khác phiên bản mã / tải lỗi / API chưa có full / bản chuẩn rỗng → null + câu riêng của BĐK (không dừng lượt)", async () => {
  let r = await C.ctlOfRun(SUPS, { io: base(), retryMs: 0 });
  assert.equal(r.note, ""); assert.deepEqual(r.std.get("HGM6120N"), DOC);
  r = await C.ctlOfRun(SUPS, { io: base({ readers: async () => ({ "web/catalog.js": "khác" }) }), retryMs: 0 });
  assert.equal(r.std, null);
  assert.match(r.note, /^Yêu cầu bộ điều khiển chấm như cũ \(không theo bản chuẩn BĐK\): .*khác phiên bản mã/);
  r = await C.ctlOfRun(SUPS, { io: base({ load: async () => { throw new Error("bản chuẩn BĐK: máy chủ không trả raw (full=1 chưa có trên web)"); } }), retryMs: 0 });
  assert.equal(r.std, null);
  assert.match(r.note, /^Yêu cầu bộ điều khiển chấm như cũ \(không theo bản chuẩn BĐK\): không tải được bản chuẩn từ web$/);
  r = await C.ctlOfRun(SUPS, { io: base({ load: async () => new Map() }), retryMs: 0 });
  assert.equal(r.std, null); assert.match(r.note, /chấm như cũ/);
  // Bản chuẩn được đăng lại giữa lúc tải → không trộn.
  r = await C.ctlOfRun(SUPS, { io: base({ head: async () => ({ state: "done", at: "khác" }) }), retryMs: 0 });
  assert.equal(r.std, null); assert.match(r.note, /đăng lại trong lúc máy bot đang tải/);
});

test("ctlRunOf: cờ tắt → null, không gọi gì (không mạng)", async () => {
  const was = process.env.GENBID_STD_CTL;
  delete process.env.GENBID_STD_CTL;
  try { assert.equal(await C.ctlRunOf(SUPS), null); process.env.GENBID_STD_CTL = "0"; assert.equal(await C.ctlRunOf(SUPS), null); }
  finally { if (was === undefined) delete process.env.GENBID_STD_CTL; else process.env.GENBID_STD_CTL = was; }
});

// ---------- Lệnh `check --dir .` của agent (checkDir) đọc ctl-std.json ----------
test("check --dir (lệnh của agent, checkDir): có ctl-std.json → chấm theo bản chuẩn BĐK; không tệp → y như main", async () => {
  const RG = await import(pathToFileURL(path.join(HERE, "fixtures", "runs", "regress.mjs")).href);
  const run = RG.runsOf("config").find((r) => r.tender === "IB2600586587");
  const b = RG.readBundle(run.input);
  const mk = (std) => {
    const dir = tmpDir("cli");
    fs.writeFileSync(path.join(dir, "result.json"), JSON.stringify(b.result));
    fs.writeFileSync(path.join(dir, "hsmt.txt"), b.hsmtText);
    fs.writeFileSync(path.join(dir, "suppliers.json"), JSON.stringify(b.suppliers));
    fs.writeFileSync(path.join(dir, "meta.json"), JSON.stringify(b.meta));
    SC.writeRunFile(dir, std);
    const p = spawnSync(process.execPath, [path.join(HERE, "config-bot.mjs"), "check", "--dir", dir], { encoding: "utf8", env: { ...process.env, GENBID_STD_ENGINE: "0" } });
    assert.equal(p.status, 0, p.stderr);
    return JSON.parse(fs.readFileSync(path.join(dir, "result.checked.json"), "utf8"));
  };
  const leaves = (res) => res.configs.flatMap((c) => c.checks.filter((x) => x.part === "controller").flatMap((x) => (x.parts?.length ? x.parts : [x]).map((p) => ({ k: `${c.rank}|${x.item}|${p.item || ""}`, st: p.status, q: p.sourceQuote || "", std: !!p.ctlStd }))));
  const plain = mk(null), std = new Map([["HGM6120N", DOC], ["HGM6110N", DOC]]), withStd = mk(std);
  // Không tệp = chính `check` không ctlStd (y main).
  const direct = C.check(JSON.parse(JSON.stringify(b.result)), { hsmtText: b.hsmtText, suppliers: b.suppliers, readWeb: () => null, origin: b.meta.origin, basis: b.meta.basis, sized: !!b.meta.sized, cap: b.meta.cap || null }).result;
  C.rankConfigs(direct);
  assert.deepEqual(leaves(plain), leaves(direct));
  const a = leaves(plain), z = leaves(withStd);
  assert.ok(z.some((l) => l.std), "có lá do code chấm theo bản chuẩn");
  for (const l of z.filter((l) => l.std)) assert.match(l.q, /^\| \d+ \| /, "câu trích = raw của giá trị bản chuẩn");
  // Lá không mang ctlStd giữ nguyên trạng thái.
  const before = new Map(a.map((l) => [l.k, l.st]));
  for (const l of z.filter((l) => !l.std)) if (before.has(l.k)) assert.equal(l.st, before.get(l.k), l.k);
});
