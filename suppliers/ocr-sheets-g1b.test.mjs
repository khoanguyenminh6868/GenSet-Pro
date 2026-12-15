// Sửa theo soát lần 2 #1494 (12/12/2026): G1b (chốt kiểm gặp tệp hỏng thì lượt kế vẫn không đọc tờ mới), N3 (tờ nhận theo đường C1
// vào danh sách soát ô định danh).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import http from "node:http";
import { spawn } from "node:child_process";
import { judge, TEMPLATES } from "./ocr-sheets.mjs";
import { gateOf, gateDir, baselineOf, ungatedOf, writeJsonAtomic } from "./ocr-sheets-gate.mjs";

const T = TEMPLATES.keypower, RUN = fileURLToPath(new URL("./ocr-sheets-run.mjs", import.meta.url));
const BOX = [1, 1, 1, 2, 2];
const rec = (id, { make = "BAUDOUIN", judge: j } = {}) => ({
  id, web: { title: `KP 50Hz ${make} Engine X`, prime: "100/125" },
  sheet: { bad: {}, raw: { model: [["KP-X"]] }, boxes: { model: [BOX], power: [BOX, BOX], hz: [BOX], engine: [BOX], fuel: [BOX], oil: [BOX] }, grid: {} },
  judge: j ?? { eye: [], drop: {}, pending: {}, keep: { power: ["100/125", null], oil: ["10L"] } },
});
const base4 = baselineOf(["p91", "p92", "p93", "p94"].map((id, i) => rec(id, { make: ["BAUDOUIN", "CUMMINS", "PERKINS", "YUCHAI"][i] })), T);
const T2 = { ...T, gate: { ...base4, sheets: ["p91"] } };
const put = (dir, f, s) => fs.writeFileSync(path.join(dir, f), typeof s === "string" ? s : JSON.stringify(s));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "g1b-"));

// Chạy ocr-sheets-run trên thư mục (khung keypower thật: mốc 48 tờ) với máy chủ giả đếm số lần gọi web.
async function runner(dir) {
  let hits = 0;
  const server = http.createServer((q, s) => { hits++; s.statusCode = 404; s.end(); });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  try {
    put(dir, "queue.txt", "p5\np6\n");
    let log = "";
    const code = await new Promise((res) => {
      const p = spawn(process.execPath, [RUN, "--ncc", "keypower", "--queue", path.join(dir, "queue.txt"), "--out", dir, "--delay", "0"], { env: { ...process.env, OCR_SITE_BASE: `http://127.0.0.1:${server.address().port}` } });
      p.stdout.on("data", (d) => { log += d; }); p.stderr.on("data", (d) => { log += d; });
      p.on("exit", res);
    });
    return { code, hits, log };
  } finally { server.close(); }
}
const dung = (dir) => JSON.parse(fs.readFileSync(path.join(dir, "_dung.json"), "utf8"));

test("G1b: a sheet JSON cut short mid-write → gate writes _dung.json naming it, the next run reads no new sheet", async () => {
  const dir = tmp();
  try {
    put(dir, "p1.json", rec("p1"));
    put(dir, "p2.json", JSON.stringify(rec("p2", { make: "CUMMINS" }), null, 1).slice(0, 200)); // tiến trình bị giết giữa lúc ghi
    const g = gateDir(dir, T2, "500");
    assert.ok(g.broken.some((b) => /^p2\.json: JSON hỏng/.test(b)));
    assert.ok(dung(dir).stop.some((s) => /p2\.json/.test(s)));
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, "_gate-500.json"), "utf8")).ids, ["p1"]); // tờ hỏng chưa chốt
    assert.ok(!fs.existsSync(path.join(dir, "_cho-soat.json")));
    // Lượt kế: có _dung.json → không đọc. Người xoá _dung.json mà chưa sửa tệp → vẫn không đọc vì p2 chưa chốt (G1b a).
    let r = await runner(dir);
    assert.equal(r.code, 3); assert.equal(r.hits, 0); assert.match(r.log, /DỪNG: có _dung\.json/);
    fs.rmSync(path.join(dir, "_dung.json"));
    r = await runner(dir);
    assert.equal(r.code, 3); assert.equal(r.hits, 0); assert.match(r.log, /DỪNG: 1 tờ đã đọc chưa qua chốt kiểm \(p2\)/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("G1b: a broken _gate-*.json → gate checks nothing and writes _dung.json; the runner refuses to read (exit 3)", async () => {
  const dir = tmp();
  try {
    put(dir, "p1.json", rec("p1"));
    put(dir, "_gate-old.json", '{"run":"old","ids":[');
    const g = gateDir(dir, T2, "501");
    assert.equal(g.fatal, true);
    assert.ok(dung(dir).stop.some((s) => /_gate-old\.json/.test(s)));
    assert.ok(!fs.existsSync(path.join(dir, "_gate-501.json")));
    // Thiếu khoá ids cũng là hỏng.
    put(dir, "_gate-old.json", { run: "old" });
    assert.ok(gateDir(dir, T2, "502").broken.some((b) => /thiếu khoá ids/.test(b)));
    fs.rmSync(path.join(dir, "_dung.json"));
    const r = await runner(dir);
    assert.equal(r.code, 3); assert.equal(r.hits, 0); assert.match(r.log, /không đọc được _gate-old\.json/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("G1b: a sheet with `sheet` but no `judge`, or a checkpoint that throws, → _dung.json, never an exception", async () => {
  const dir = tmp();
  try {
    put(dir, "p1.json", rec("p1"));
    put(dir, "p3.json", { ...rec("p3"), judge: undefined });
    const g = gateDir(dir, T2, "503");
    assert.ok(g.broken.some((b) => b === "p3.json: có sheet mà không có judge"));
    assert.ok(dung(dir).stop.some((s) => /p3\.json/.test(s)));
    fs.rmSync(path.join(dir, "_dung.json"));
    const r = await runner(dir);
    assert.equal(r.code, 3); assert.equal(r.hits, 0); assert.match(r.log, /chưa qua chốt kiểm \(p3\)/);
    // Sửa tệp rồi chốt lại: p3 được chốt, lượt kế chỉ còn chờ soát mắt.
    put(dir, "p3.json", rec("p3"));
    const g2 = gateDir(dir, T2, "504");
    assert.deepEqual(g2.broken, []);
    assert.deepEqual(ungatedOf(dir, T2).todo, []);
    // Bản ghi lạ làm chính phép chốt ném lỗi (eye không phải mảng): bắt lỗi, ghi _dung.json, không chốt tờ nào.
    put(dir, "p4.json", rec("p4", { judge: { eye: 5, drop: {}, keep: {} } }));
    const g3 = gateDir(dir, T2, "505");
    assert.equal(g3.fatal, true);
    assert.ok(dung(dir).stop.some((s) => /chốt kiểm lỗi/.test(s)));
    assert.deepEqual(ungatedOf(dir, T2).todo, ["p4"]);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("G1b: a broken _status.json stops the run instead of throwing", () => {
  const dir = tmp();
  try {
    put(dir, "p1.json", rec("p1"));
    put(dir, "_status.json", '{"done":["p1"');
    const g = gateDir(dir, T2, "506");
    assert.ok(g.stop.some((s) => /_status\.json: JSON hỏng/.test(s)));
    assert.ok(fs.existsSync(path.join(dir, "_dung.json")));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("G1b: sheet results and _status.json are written to a temp file then renamed (a kill mid-write leaves the old file)", () => {
  const dir = tmp(), f = path.join(dir, "p1.json"), real = fs.writeFileSync;
  try {
    writeJsonAtomic(f, { id: "p1", v: 1 });
    // Ghi được nửa tệp thì "bị giết".
    fs.writeFileSync = (file, data, ...a) => { real(file, String(data).slice(0, 5), ...a); throw new Error("killed"); };
    assert.throws(() => writeJsonAtomic(f, { id: "p1", v: 2 }), /killed/);
    fs.writeFileSync = real;
    assert.deepEqual(JSON.parse(fs.readFileSync(f, "utf8")), { id: "p1", v: 1 });
    assert.deepEqual(fs.readdirSync(dir).filter((x) => x.endsWith(".json")), ["p1.json"]); // tệp tạm không phải *.json
  } finally { fs.writeFileSync = real; fs.rmSync(dir, { recursive: true, force: true }); }
  const src = fs.readFileSync(RUN, "utf8");
  assert.ok(!/writeFileSync\(path\.join\(out, (`\$\{id\}\.json`|"_status\.json"|f)\)/.test(src));
  // 4 chỗ ghi của lượt đọc / --rejudge + 1 của --revote (câu 5, 13/12/2026).
  assert.equal((src.match(/writeJsonAtomic\(path\.join\(out, /g) ?? []).length, 5);
});

test("N1: a low-read field losing most of its cells stops; a lost label counts as an unread printed cell when ≥ 80 % of the group prints it", () => {
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(rec(`p${200 + i}`, { make: ["BAUDOUIN", "CUMMINS", "PERKINS", "YUCHAI"][i % 4] }), i));
  const oil = (r, v) => ({ ...r, judge: { ...r.judge, keep: { ...r.judge.keep, oil: v == null ? undefined : [v] } } });
  // Mốc dầu 30 % (nhóm 50–300 kW): 60 ô có in, kỳ vọng 18, đọc 6 (mất 2 / 3). Ngưỡng max(min(15, 9), 3σ = 10.6) = 10.6 < 12 → dừng
  // (ngưỡng cũ max(25 %, 3σ) = 15 và max(25 %, 50 % kỳ vọng, 3σ) = 15 đều không dừng).
  const low = { ...base4, groups: { ...base4.groups, oil: { "50-300": [30, 100, 100, 100] } } };
  const g = gateOf(many(60, (r, i) => oil(r, i < 6 ? "10L" : null)), T, null, low, "1");
  assert.equal(g.fill.oil.limit, 10.6);
  assert.ok(g.stop.some((s) => /trường oil đọc 6 \/ 60 ô có in/.test(s)));
  // Đọc 12 (mất 1 / 3, thiếu 6 < 10.6): không dừng.
  assert.ok(!gateOf(many(60, (r, i) => oil(r, i < 12 ? "10L" : null)), T, null, low, "1").stop.some((s) => /oil/.test(s)));
  // Mất nhãn dầu trên cả 20 tờ: trường in trên 19 / 20 tờ của nhóm (95 %) → 20 ô có in, đọc 0 → dừng.
  const lost = many(20, (r) => ({ ...oil(r, null), sheet: { ...r.sheet, bad: { oil: "không thấy nhãn (Lube oil capacity)" } } }));
  const hi = { ...base4, groups: { ...base4.groups, oil: { "50-300": [19, 19, 19, 20] } } };
  assert.equal(gateOf(lost, T, null, hi, "1").fill.oil.n, 20);
  assert.ok(gateOf(lost, T, null, hi, "1").stop.some((s) => /trường oil đọc 0 \/ 20/.test(s)));
  // Trường chỉ in trên 15 / 20 tờ (75 %): mất nhãn là tờ không in trường đó, không tính.
  const mid = { ...base4, groups: { ...base4.groups, oil: { "50-300": [15, 15, 15, 20] } } };
  assert.equal(gateOf(lost, T, null, mid, "1").fill.oil.n, 0);
});

test("N2: the OCR workflow reads sheets on the latest commit of the branch, not on the pushed SHA", () => {
  const wf = fs.readFileSync(new URL("../.github/workflows/sheets-ocr.yml", import.meta.url), "utf8");
  const pull = wf.indexOf("git fetch -q --depth=1 origin \"$BRANCH\""), read = wf.indexOf("node suppliers/ocr-sheets-run.mjs");
  assert.ok(pull > 0 && pull < read);
  assert.match(wf.slice(pull, read), /git checkout -q -B "\$BRANCH" FETCH_HEAD/);
  // Chỉ nhánh `ocr/<ncc>-run` kích hoạt lượt OCR (push lên nhánh mã như ocr/keypower-c1-c2 thì không).
  assert.match(wf, /branches: \['ocr\/\*-run'\]/);
});

test("N3: every sheet taken through the C1 path (model unread) puts its identity cells in the review list", () => {
  const web = { model: "KP-B375P", prime: "300/375", standby: "320/400", hz: "50", fuel: "82.1", engine: "6M21G400/5", title: "KP-B375P 50Hz 300kW Baudouin Engine 6M21G400/5" };
  const fields = { model: [null], power: ["300/375", "320/400"], hz: ["50"], fuel: ["82.1"], engine: [null] };
  const j = judge({ fields, bad: {}, raw: {} }, web);
  assert.equal(j.reject, undefined);
  const c1 = { ...rec("p1"), web, judge: j }, plainOk = rec("p2", { make: "CUMMINS" });
  const g = gateOf([c1, plainOk], T, null, base4, "7"), c1why = (c) => /đường C1/.test(c.why);
  for (const [key, col] of [["model", 1], ["power", 1], ["power", 2], ["hz", 1], ["engine", 1], ["fuel", 1]]) assert.ok(g.review.some((c) => c.id === "p1" && c.key === key && c.col === col && c1why(c)), `${key} ${col}`);
  assert.ok(!g.review.some((c) => c.id === "p2" && c1why(c)));
});
