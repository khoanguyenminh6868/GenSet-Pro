// keypower-22 (Khoa duyệt 15/12/2026, qua điều phối): 22 tờ keypower in tên model KHÁC trang chứa nó mà công suất + động cơ + Hz là
// của trang ("cùng máy, chỉ khác tên", nghiem-thu/keypower-23-khac-model.md nhánh dieu-phoi) nạp vào model TRANG, ngoại lệ tường
// minh từng tờ (ô model soát mắt `alias`); tên in trên tờ giữ ở tệp nguồn; ô công suất tờ khác trang bỏ (không đè số đang có).
// p178 (máy khác) và p1113 (không rõ) không nạp.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { rescue, webRow } from "./ocr-sheet-load.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "keypower.json"), "utf8"));
const eye = JSON.parse(fs.readFileSync(path.join(ROOT, "ocr-eye-keypower.json"), "utf8")).cells;
const srcOf = (n) => fs.readFileSync(path.join(ROOT, S.sources.find((x) => x.n === n).file), "utf8");
const nOfPage = (pid) => S.sources.find((x) => C.isSheetNo(x.n) && new RegExp(`^From: .*_${pid}\\.html$`, "m").test(srcOf(x.n)))?.n;
const pageRow = (pid) => { const s = S.sources.find((x) => !C.isSheetNo(x.n) && new RegExp(`_${pid}\\.html$`).test(x.url)); return webRow(S.specTables.find((t) => t.n === s.n).rows); };
const IDS = "p41 p47 p50 p51 p59 p531 p679 p680 p681 p683 p80 p181 p223 p403 p440 p452 p497 p524 p779 p846 p1107 p1139".split(" ");

test("rescue alias: model trang phải đúng `alias.page`", () => {
  const r = rescue({ sheet: { fields: {} } }, [{ field: "model", value: "KP-C450P", alias: { page: "KP-C450S" } }], { model: "KP-C451S" });
  assert.match(r.why, /alias/);
});

test("dữ liệu: đúng 22 tờ alias, nạp vào model trang, tên in trên tờ ở tệp nguồn, công suất / tiêu hao tờ = trang", () => {
  const al = eye.filter((e) => e.alias);
  assert.deepEqual(al.map((e) => e.id).sort(), [...IDS].sort());
  for (const e of al) {
    const n = nOfPage(e.id), t = S.specTables.find((x) => x.n === n), w = pageRow(e.id);
    assert.ok(n >= 1810 && n <= 1831, `${e.id} n${n}`);
    assert.equal(e.alias.page, w.model);
    assert.equal(t.title, `Datasheet: ${w.model}`);
    assert.ok(srcOf(n).includes(`TÊN TRÊN TỜ: tờ in "${e.value}"`), e.id);
    const o = C.sheetPick("keypower", t.rows);
    const pair = (p) => (p ? `${p.kW}/${p.kVA}` : null), web = (s) => (s && /\d/.test(s) ? s.replace(/\s+/g, "") : null);
    if (o.power?.prime) assert.equal(pair(o.power.prime), web(w.prime), `${e.id} prime`);
    if (o.power?.standby) assert.equal(pair(o.power.standby), web(w.standby), `${e.id} standby`);
    // Ô động cơ cổng đã nhận giữ nguyên chữ OCR (p223 "WP 13D405E200": cổng so bỏ dấu cách); khoá động cơ = trang.
    assert.equal(C.keyOf(o.engine), C.keyOf(w.engine), `${e.id} engine`);
  }
  for (const pid of ["p178", "p1113"]) { assert.ok(!eye.some((e) => e.id === pid), pid); assert.equal(nOfPage(pid), undefined, pid); }
});
