// keypower-207 việc 4 (Khoa duyệt 14/12/2026): tờ cổng loại vì đọc sai ô MODEL được cứu khi ô model soát mắt (hai người đọc trùng,
// = model trang từng ký tự) thay chữ OCR rồi chạy lại cổng; tờ in động cơ khác trang (soát #1644) nạp như tờ in, thành cấu hình
// riêng `<model>@<động cơ>` của tab Tổ máy; bốn tờ vướng 0/O (p280 p568 p269 p729) không có ô cấu hình riêng.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { rescue, decide, eyeCells } from "./ocr-sheet-load.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog, TM = globalThis.GenbidToMay;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "keypower.json"), "utf8"));
const eye = JSON.parse(fs.readFileSync(path.join(ROOT, "ocr-eye-keypower.json"), "utf8")).cells;
const srcOf = (n) => fs.readFileSync(path.join(ROOT, S.sources.find((x) => x.n === n).file), "utf8");
const nOfPage = (pid) => S.sources.find((x) => C.isSheetNo(x.n) && new RegExp(`^From: .*_${pid}\\.html$`, "m").test(srcOf(x.n)))?.n;

test("rescue: ô model soát mắt phải = model trang từng ký tự; chạy lại cổng", () => {
  const web = { model: "KP-M650P" };
  assert.match(rescue({ sheet: { fields: {} } }, [], web).why, /không có ô model/);
  assert.match(rescue({ sheet: { fields: {} } }, [{ field: "model", value: "KP-M65OP" }], web).why, /≠ model trang/);
});

test("cấu hình riêng: decide nhận động cơ tờ khác trang chỉ với ô `config`; eyeCells đòi ngày Khoa duyệt", () => {
  const sheet = { judge: { keep: { model: ["KP-30P"], engine: ["4DX21-45D"], hz: ["50"] }, drop: {} }, sheet: { fields: {} } };
  const web = { model: "KP-30P", engine: "4DW92-39D-HMS20W", hz: "50" };
  assert.match(decide(sheet, web).why, /động cơ tờ/);
  assert.equal(decide(sheet, web, { engine: { sheet: "4DX21-45D", config: true } }).ok, true);
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "eye-")), "e.json");
  try {
    fs.writeFileSync(tmp, JSON.stringify({ cells: [{ id: "p1", field: "engine", value: "4DX21-45D", reader1: "4DX21-45D", reader2: "4DX21-45D", config: {} }] }));
    assert.throws(() => eyeCells(tmp), /cấu hình riêng/);
  } finally { fs.rmSync(path.dirname(tmp), { recursive: true, force: true }); }
});

test("dữ liệu: 27 tờ cứu (model = trang), 3 tờ cấu hình riêng tách khoá model@động cơ, tờ vướng 0/O không nạp", () => {
  const V4 = "p93 p112 p113 p126 p127 p177 p228 p231 p270 p272 p286 p288 p289 p338 p340 p442 p455 p459 p503 p686 p765 p816 p989 p990 p991 p1006 p1008".split(" ");
  for (const pid of V4) {
    const n = nOfPage(pid);
    assert.ok(n >= 1780 && n <= 1809, `${pid} n${n}`);
    assert.match(srcOf(n), /ô model SOÁT MẮT/);
    const m = eye.find((e) => e.id === pid && e.field === "model");
    assert.equal(S.specTables.find((t) => t.n === n).title, `Datasheet: ${m.value}`);
  }
  const rows = TM.indexOf(C.build([S]), C.gensetKeyOf);
  for (const [pid, model, engine] of [["p410", "KP-450P", "CA6DM3J-46DG33"], ["p489", "KP-H460P", "P158LC"], ["p496", "KP-H800P", "DP222CB"]]) {
    const n = nOfPage(pid), rs = rows.filter((r) => r.uses.some((u) => u.n === n));
    assert.match(srcOf(n), /CẤU HÌNH RIÊNG/);
    assert.equal(rs.length, 1, pid);
    assert.equal(rs[0].key, `${C.gensetKeyOf(model)}@${C.keyOf(engine)}`, pid);
    assert.deepEqual([...new Set(rs[0].uses.map((u) => u.n))], [n], `${pid}: cấu hình chỉ có tờ`);
  }
  // p395: cấu hình KP-30P@4DX21-45D đã có tờ n1313 (trang p860); tờ p395 chỉ thêm bồn khác (80 ↔ 90 L) → không nạp, hỏi Khoa.
  for (const pid of ["p280", "p568", "p269", "p729", "p395"]) {
    assert.ok(!eye.some((e) => e.id === pid && e.config), pid);
    assert.equal(nOfPage(pid), undefined, pid);
  }
});
