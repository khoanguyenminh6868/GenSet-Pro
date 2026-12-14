// PDF đợt 4c (Khoa duyệt 13/12/2026): tờ maverick-generators đọc đầy đủ (maverickAGF) THAY bảng "Tìm NCC" n2001–2007 cùng URL.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const cn = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "maverick-generators.json"), "utf8"));
const sheets = cn.specTables.filter((t) => C.isSheetNo(+t.n));

test("mỗi PDF còn đúng một bảng: 7 tờ n1001–1007, không còn bảng / nguồn n2001+ cùng URL", () => {
  assert.deepEqual(sheets.map((t) => t.n), [1001, 1002, 1003, 1004, 1005, 1006, 1007]);
  const urls = new Set(cn.sources.filter((s) => C.isSheetNo(s.n)).map((s) => s.url));
  assert.equal(urls.size, 7);
  assert.ok(!cn.sources.some((s) => s.n >= 2001 && s.n <= 2999 && urls.has(s.url)));
  assert.ok(!cn.specTables.some((t) => t.n >= 2001 && t.n <= 2999));
  for (const s of cn.sources.filter((x) => C.isSheetNo(x.n))) {
    const body = fs.readFileSync(path.join(ROOT, "sources", "maverick-generators", `${s.n}.md`), "utf8");
    for (const r of sheets.find((t) => t.n === s.n).rows) assert.ok(body.includes(r), `n${s.n}: ${r}`);
  }
});

test("AGF-33S: tên ở dòng Silent type, công suất prime / standby, động cơ + đầu phát + BĐK", () => {
  const o = C.sheetPick("maverick-generators", sheets.find((t) => t.title === "Datasheet: AGF-33S").rows);
  assert.deepEqual(o.power, { prime: { kVA: 30, kW: 24 }, standby: { kVA: 33, kW: 26.5 } });
  assert.equal(o.engine, "4DX21-45D");
  assert.equal(o.brand, "FAWDE");
  assert.equal(o.alt.model, "WR184G16");
  assert.equal(o.ctl.value, "Digital Panel HGM420");
  assert.equal(o.freq, 50);
});

// (Khoa duyệt 14/12/2026, to-may-sua-nho việc 5: the exception MAVERICK_PRIME_ONLY reads the prime figures, which the alternator block
// of the same sheet confirms; the standby stays unread. Test `to-may-sua-nho.test.mjs`.)
test("AGF-66S: dòng công suất ghi AGF-69/S → chỉ prime 60 / 48 (ngoại lệ MAVERICK_PRIME_ONLY); AGF-82S bỏ ô nén mâu thuẫn", () => {
  const o = C.sheetPick("maverick-generators", sheets.find((t) => t.title === "Datasheet: AGF-66S").rows);
  assert.deepEqual(o.power, { prime: { kVA: 60, kW: 48 } });
  const r = C.fromSupplier(cn).find((x) => x.genset === "AGF-82S" && x.kind === "engine");
  assert.ok(r && !r.specs.some((s) => s.key === "compr"));
});
