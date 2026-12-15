// Sửa theo soát lần 3 #1494 (12/12/2026): S1 (tệp chặn ghi trước `_gate-*`), S2 (dừng theo từng nhóm công suất), S3 (chạy lại
// cùng run_id không ghi đè `_gate-*` cũ), S4 (tệp `.part` sót không lên repo).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import http from "node:http";
import { spawn } from "node:child_process";
import { TEMPLATES } from "./ocr-sheets.mjs";
import { gateOf, gateDir, baselineOf, ungatedOf, GROUP_MIN_SHEETS, GROUP_SHARE } from "./ocr-sheets-gate.mjs";

const T = TEMPLATES.keypower, RUN = fileURLToPath(new URL("./ocr-sheets-run.mjs", import.meta.url));
const WF = fs.readFileSync(new URL("../.github/workflows/sheets-ocr.yml", import.meta.url), "utf8");
const BOX = [1, 1, 1, 2, 2], MAKES = ["BAUDOUIN", "CUMMINS", "PERKINS", "YUCHAI"];
const rec = (id, { make = "BAUDOUIN", power = "100/125", oil = "10L" } = {}) => ({
  id, web: { title: `KP 50Hz ${make} Engine X`, prime: power },
  sheet: { bad: {}, raw: { model: [["KP-X"]] }, boxes: { model: [BOX], power: [BOX, BOX], hz: [BOX], engine: [BOX], fuel: [BOX], oil: [BOX] }, grid: {} },
  judge: { eye: [], drop: {}, pending: {}, keep: { power: [power, null], oil: oil == null ? undefined : [oil] } },
});
const base4 = baselineOf(["p91", "p92", "p93", "p94"].map((id, i) => rec(id, { make: MAKES[i] })), T);
const T2 = { ...T, gate: { ...base4, sheets: ["p91"] } };
const put = (dir, f, s) => fs.writeFileSync(path.join(dir, f), typeof s === "string" ? s : JSON.stringify(s));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "s1s4-"));
const has = (dir, f) => fs.existsSync(path.join(dir, f));
const ids = (dir, f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")).ids;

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

test("S1: the gate is killed while writing _gate-<run>.json → the blocking file is already there, the next run stops", async () => {
  const dir = tmp(), real = fs.renameSync;
  try {
    put(dir, "p1.json", rec("p1"));
    // "Bị giết" đúng lúc đổi tên `_gate-*.json.part` → `_gate-*.json`.
    fs.renameSync = (a, b, ...r) => { if (/_gate-[^/]*\.json$/.test(b)) throw new Error("killed"); return real(a, b, ...r); };
    assert.throws(() => gateDir(dir, T2, "700"), /killed/);
    fs.renameSync = real;
    assert.ok(has(dir, "_cho-soat.json"));
    assert.ok(!has(dir, "_gate-700.json"));
    let r = await runner(dir);
    assert.equal(r.code, 0); assert.equal(r.hits, 0); assert.match(r.log, /DỪNG: có _cho-soat\.json/);
    // Người soát xoá _cho-soat.json: p1 vẫn chưa chốt → không đọc tờ mới, Checkpoint chốt lại.
    fs.rmSync(path.join(dir, "_cho-soat.json"));
    r = await runner(dir);
    assert.equal(r.code, 3); assert.equal(r.hits, 0); assert.match(r.log, /chưa qua chốt kiểm \(p1\)/);
    // Lượt chạm điều kiện dừng: `_dung.json` cũng có trước khi ghi `_gate-*`.
    put(dir, "p2.json", { ...rec("p2"), judge: undefined });
    fs.renameSync = (a, b, ...r) => { if (/_gate-[^/]*\.json$/.test(b)) throw new Error("killed"); return real(a, b, ...r); };
    assert.throws(() => gateDir(dir, T2, "701"), /killed/);
    fs.renameSync = real;
    assert.ok(has(dir, "_dung.json"));
  } finally { fs.renameSync = real; fs.rmSync(dir, { recursive: true, force: true }); }
});

test("S2: one power group losing most cells in a mixed run stops even when the whole-run limit does not", () => {
  // Nhóm ≤ 50 kW 40 tờ đọc đủ, nhóm 50–300 kW 10 tờ mất 100 % ô dầu. Mốc: dầu đọc 90 % ở cả hai nhóm.
  const base = { ...base4, groups: { ...base4.groups, oil: { le50: [90, 100, 100, 100], "50-300": [90, 100, 100, 100] } } };
  const run = (nMid, readMid = 0) => [
    ...Array.from({ length: 40 }, (_, i) => rec(`p${300 + i}`, { make: MAKES[i % 4], power: "30/37" })),
    ...Array.from({ length: nMid }, (_, i) => rec(`p${400 + i}`, { make: MAKES[i % 4], oil: i < readMid ? "10L" : null })),
  ];
  const g = gateOf(run(10), T, null, base, "1");
  // Cả lượt: 50 ô, kỳ vọng 45, đọc 40, thiếu 5 < ngưỡng 12.5 → điều kiện cả lượt không dừng.
  assert.equal(g.fill.oil.verdict, null);
  assert.deepEqual(g.fill.oil.groups["50-300"], { sheets: 10, n: 10, got: 0, expect: 9, sd: 0.95, short: 9, limit: 7.2, verdict: "dừng" });
  assert.ok(g.stop.some((s) => /^trường oil nhóm 50–300 kW: in ở 10 tờ, đọc 0 \/ 10/.test(s)), g.stop.join("\n"));
  assert.equal(g.fill.oil.groups.le50.verdict, null);
  // Dưới 8 tờ có in trong nhóm: không dừng theo nhóm.
  assert.equal(GROUP_MIN_SHEETS, 8);
  assert.ok(!gateOf(run(7), T, null, base, "1").stop.some((s) => /oil/.test(s)));
  // Ngưỡng nhóm = max(80 % kỳ vọng = 7.2, 3σ = 2.85) (điều phối chọn 0,8, 12/12/2026). Đọc 2 / 10 (thiếu 7 ≤ 7.2): không dừng.
  assert.equal(GROUP_SHARE, 0.8);
  assert.ok(!gateOf(run(10, 2), T, null, base, "1").stop.some((s) => /oil/.test(s)));
  // Đọc 1 / 10 (thiếu 8 > 7.2): dừng.
  assert.ok(gateOf(run(10, 1), T, null, base, "1").stop.some((s) => /oil nhóm 50–300 kW/.test(s)));
  // Trường đọc thấp: mốc 30 %, 10 tờ mất hết (thiếu 3 > 80 % kỳ vọng = 2.4 nhưng < 3σ = 4.35) → không dừng (dao động nhị thức;
  // không có chặn 3σ thì 77 % lượt 48 tờ rút từ chính mốc dừng oan ở ngưỡng 50 %, 46 % ở ngưỡng 75 %).
  const low = { ...base, groups: { ...base.groups, oil: { le50: [90, 100, 100, 100], "50-300": [30, 100, 100, 100] } } };
  const gl = gateOf(run(10), T, null, low, "1").fill.oil.groups["50-300"];
  assert.equal(gl.limit, 4.3); assert.equal(gl.verdict, null);
});

test("S3: gating twice with the same run id (workflow Re-run) keeps the first _gate file; the workflow names runs by attempt", () => {
  const dir = tmp();
  try {
    put(dir, "p1.json", rec("p1"));
    gateDir(dir, T2, "800");
    fs.rmSync(path.join(dir, "_cho-soat.json"));
    put(dir, "p2.json", rec("p2", { make: "CUMMINS" }));
    const g = gateDir(dir, T2, "800");
    assert.equal(g.gateFile, "_gate-800-2.json");
    assert.deepEqual(ids(dir, "_gate-800.json"), ["p1"]);
    assert.deepEqual(ids(dir, "_gate-800-2.json"), ["p2"]);
    assert.deepEqual(ungatedOf(dir, T2).todo, []);
    assert.match(JSON.parse(fs.readFileSync(path.join(dir, "_cho-soat.json"), "utf8")).note, /_gate-800-2\.json/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  assert.match(WF, /RUN: \$\{\{ github\.run_id \}\}-\$\{\{ github\.run_attempt \}\}/);
  assert.match(WF, /ocr-sheets-gate\.mjs [^\n]*--run "\$RUN"/);
  assert.match(WF, /tmp\/\$NCC-crops-\$RUN"/);
  assert.ok(!/--run "\$\{\{ github\.run_id \}\}"/.test(WF));
});

test("S4: a leftover .part file is removed even when the runner stops early, and the commit step never adds one", async () => {
  const dir = tmp();
  try {
    for (const stopFile of ["_cho-soat.json", "_dung.json"]) {
      put(dir, stopFile, { run: "x", stop: [] });
      put(dir, "p9.json.part", '{"id":"p9"');
      const r = await runner(dir);
      assert.match(r.log, new RegExp(`DỪNG: có ${stopFile.replace(".", "\\.")}`));
      assert.ok(!has(dir, "p9.json.part"), stopFile);
      fs.rmSync(path.join(dir, stopFile));
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  const del = WF.indexOf(`find "ocr-data/$NCC" -name '*.part' -delete`), add = WF.indexOf(`git add "ocr-data/$NCC"`);
  assert.ok(del > 0 && del < add);
});
