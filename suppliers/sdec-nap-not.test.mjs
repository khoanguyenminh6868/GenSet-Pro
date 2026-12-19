// sdec-nap-not (Khoa duyệt 17/12/2026, cau-hoi/soat-1830-1832 C2): bảng sdec.vn n1001–1003 nạp NỐT mọi dòng 13 ô của tệp nguồn có mã ô
// động cơ ĐÚNG khoá danh mục mà hãng là SDEC (isEngineMakerOf), cùng bố cục MAKER_LISTS.sdec; bỏ dòng 3000 rpm ("16.8（3000）") và dòng mã
// chưa có trong danh mục (SC4H80D2, 4HTAA4.5-G31 / G32, 6HTAA7.2-G31 / G32). Không gán theo dải ("4Z3.2 (G41-G42)" của bảng đầu trang).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts, isEngineMakerOf } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(ROOT, "cn");
const S = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const rec = S.find((s) => s.id === "sdec");
const NS = [1001, 1002, 1003];
const tableOf = (n) => rec.specTables.find((t) => t.n === n);
const only = { ...rec, specTables: rec.specTables.filter((t) => NS.includes(t.n)) };
const facts = (model) => {
  const f = modelFacts({ engines: [{ key: C.keyOf(model), model, make: "SDEC", uses: [] }], alternators: [] }, [only]);
  return (f.get(`engine:${C.keyOf(model)}`) || []).map((x) => `${x.key}=${x.value}@${x.rpm}`).sort();
};

test("mỗi bảng = đúng các dòng 13 ô của tệp nguồn có mã là khoá động cơ SDEC, theo thứ tự tệp, trừ dòng 3000 rpm", () => {
  const cat = C.build(S), eng = new Map(cat.engines.map((e) => [e.key, e]));
  const want = { 1001: 34, 1002: 25, 1003: 10 };
  for (const n of NS) {
    const text = fs.readFileSync(path.join(ROOT, "sources", "sdec", `${n}.md`), "utf8");
    const exp = text.split(/\r?\n/).filter((l) => {
      const c = C.cellsOf(l);
      if (!l.startsWith("|") || c.length !== 13 || /3000/.test(l)) return false;
      const e = eng.get(C.keyOf(c[4]));
      return C.isCode(c[4]) && !!e && isEngineMakerOf(e, rec);
    });
    assert.deepEqual(tableOf(n).rows, exp, `n${n}`);
    assert.equal(exp.length, want[n], `n${n}`);
  }
  const codes = NS.flatMap((n) => tableOf(n).rows.map((l) => C.cellsOf(l)[4]));
  for (const c of ["SC4H80D2", "4HTAA4.5-G31", "4HTAA4.5-G32", "6HTAA7.2-G31", "6HTAA7.2-G32", "3Z1.1-G41", "3ZT1.1-G41"]) assert.ok(!codes.includes(c), c);
});

test("bảng sdec.vn vẫn không dựng bản ghi danh mục (catalog: false)", () => {
  const cat = C.build([only]);
  assert.deepEqual([...(cat.engines || []), ...(cat.alternators || [])].map((e) => e.key), []);
});

test("modelFacts: dòng mới đọc đúng cột, '/' không ra số", () => {
  // chỉ 50 Hz (60 Hz "/")
  assert.deepEqual(facts("SC4H95D2"), ["engPrime=62@1500", "engStandby=68@1500"]);
  assert.deepEqual(facts("SC9D340D2"), ["engPrime=228@1500", "engStandby=255@1500"]);
  // ESP 1800 khác PRP 1500 (dòng cuối trang D)
  assert.deepEqual(facts("6DTAA8.9-G34"), ["engPrime=245@1500", "engPrime=268@1800", "engStandby=253@1500", "engStandby=282@1800"]);
  // dòng trang Z không ghi 3000 rpm
  assert.deepEqual(facts("3Z1.1-G42"), ["engPrime=10@1500", "engPrime=12@1800", "engStandby=11@1500", "engStandby=13.2@1800"]);
  // dòng ghi kVA 60 Hz gõ lệch "25 | 38" (ô tổ máy, không đọc): số động cơ giữ
  assert.deepEqual(facts("4Z2.9-G420"), ["engPrime=22@1500", "engPrime=26@1800", "engStandby=24@1500", "engStandby=29@1800"]);
  // 4ZTAA4.1-G21 có ở CẢ trang Z (n1001) lẫn trang H (n1002), cùng bốn số: hai dòng nguồn, số y nhau
  const f = modelFacts({ engines: [{ key: "4ZTAA41G21", model: "4ZTAA4.1-G21", make: "SDEC", uses: [] }], alternators: [] }, [only]).get("engine:4ZTAA41G21");
  assert.deepEqual([...new Set(f.map((x) => x.n))].sort(), [1001, 1002]);
  assert.deepEqual([...new Set(f.map((x) => `${x.key}=${x.value}@${x.rpm}`))].sort(), ["engPrime=64@1500", "engPrime=76@1800", "engStandby=70@1500", "engStandby=83@1800"]);
});
