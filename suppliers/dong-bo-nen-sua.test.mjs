// Phần "nên sửa" của soát #1529 / #1534 (nghiem-thu/soat-1529-1534.md N1–N4, nhánh dieu-phoi) và N2 của soát #1536
// (nghiem-thu/soat-1536.md): test canh các phần sửa của brandSyncOf chưa có test, ghép dòng khi tiêu đề cỡ "I." / "II.",
// chữ hiện trên màn đủ các dòng của yêu cầu ghép, câu cùng hãng còn sót mà nghĩa rõ là đòi, và `check` đọc nhóm nước theo
// CÙNG cỡ với `prep` (partsOnlyOf / gensetOriginOf nhận `sizing`). Đo trên mọi HSMT + lô lịch sử ở nghiem-thu/hoan-tat-1525.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
process.env.GENBID_STD_ENGINE = "0";
const C = await import("./config-bot.mjs");
const BP = globalThis.GenbidBidprice;
const syncOf = (lines) => { const s = BP.brandSyncOf(lines.join("\n")); return s && [s.need, s.parts]; };

test("brandSyncOf N1: the six parts of #1529 no test held", () => {
  // (a) "..." after the trigger is no full stop: the parts after it are in the clause
  assert.deepEqual(syncOf(["Tính đồng bộ: Tổ máy phải do cùng một nhà sản xuất thiết kế... gồm động cơ, đầu phát, bộ điều khiển."]), [3, ["engine", "alternator", "controller"]]);
  // (b) "Đối với máy phát điện có … do một hãng …" is a condition even with no "CO" after it (SYNC_IF alone)
  assert.equal(syncOf(["Đối với máy phát điện có động cơ, đầu phát do một hãng sản xuất, nhà thầu được ưu tiên khi xét"]), null);
  // (c) "không cùng" in a row of one part: that row asks nothing, the other row alone is no requirement
  assert.equal(syncOf(["Động cơ: Thương hiệu: cùng nhãn hiệu tổ máy", "Đầu phát: Thương hiệu: không cùng nhãn hiệu tổ máy"]), null);
  // (d) rows of one part merge only when they ask the GENSET's make (SYNC_GENSET), not "cùng hãng với vỏ cách âm"
  assert.equal(syncOf(["Đầu phát: Hãng: cùng hãng với vỏ cách âm", "Bảng điều khiển: Hãng: cùng hãng với vỏ cách âm"]), null);
  // (e) (f) "máy phát (điện)" beside "động cơ" is the alternator, before "và động cơ" and after "động cơ và", each alone
  assert.deepEqual(syncOf(["Máy phát điện và động cơ được sản xuất cùng một hãng"]), [2, ["engine", "alternator"]]);
  assert.deepEqual(syncOf(["Động cơ và máy phát điện được sản xuất cùng một hãng"]), [2, ["engine", "alternator"]]);
});

test("brandSyncOf N2: headings 'I.' / 'II.' are two gensets; 'Máy 15kVA' and 'Máy 15 kVA' one", () => {
  assert.equal(syncOf(["I. Máy 15 kVA", "Động cơ: Thương hiệu: cùng thương hiệu với tổ máy", "II. Máy 11 kVA", "Đầu phát: Thương hiệu: cùng thương hiệu với tổ máy"]), null);
  assert.equal(syncOf(["A. Máy 15 kVA", "Động cơ: Thương hiệu: cùng thương hiệu với tổ máy", "B. Máy 11 kVA", "Đầu phát: Thương hiệu: cùng thương hiệu với tổ máy"]), null);
  assert.deepEqual(syncOf(["Máy 15kVA: Động cơ: cùng thương hiệu với tổ máy", "Máy 15 kVA: Đầu phát: cùng thương hiệu với tổ máy"]), [2, ["engine", "alternator"]]);
  // one heading over both rows: one genset, merged (as before)
  assert.deepEqual(syncOf(["I. Máy 15 kVA", "Động cơ: Thương hiệu: cùng thương hiệu với tổ máy", "Đầu phát: Thương hiệu: cùng thương hiệu với tổ máy"]), [2, ["engine", "alternator"]]);
});

test("brandSyncOf N4: sentences of the same make still missed, whose meaning is plain", () => {
  // thật: IB2300343943 (lô + HSMT), IB2300083611 (lô + HSMT)
  assert.deepEqual(syncOf(["Tổ máy phát điện 35 kVA: Động cơ và đầu phát: Đồng bộ một thương hiệu"]), [2, ["engine", "alternator"]]);
  assert.deepEqual(syncOf(["Động cơ và đầu phát", "Đồng bộ một thương hiệu"]), [2, ["engine", "alternator"]]);
  assert.deepEqual(syncOf(["Tổ máy 60 kVA: Đầu phát và động cơ: Đồng bộ nhà sản xuất"]), [2, ["engine", "alternator"]]);
  // thật: IB2500372309 (HSMT), IB2300046166 (HSMT) — "bộ chuyển nguồn tự động (ATS)" one more item of the list
  assert.deepEqual(syncOf(["- Tổ máy phát điện loại đồng bộ, trong đó động cơ, đầu phát, bộ điều khiển, khung vỏ máy, bộ chuyển nguồn tự động (ATS) được sản xuất đồng bộ cùng nhà sản xuất máy phát điện, nhằm đảm bảo tính tương thích cao"]), [3, ["engine", "alternator", "controller"]]);
  assert.deepEqual(syncOf(["Các thiết bị chính gồm: Động cơ, đầu phát, bảng điều khiển, vỏ bảo vệ chống ồn, bộ chuyển nguồn tự động (ATS) do cùng một nhà sản xuất;"]), [3, ["engine", "alternator", "controller"]]);
  // the ATS in its own clause still stops it
  assert.equal(syncOf(["Bộ chuyển nguồn tự động (ATS) cùng thương hiệu với động cơ và đầu phát"]), null);
  // thật: IB2200063776 (lô) — "Cùng được sản xuất bởi nhà sản xuất tổ máy", one row a part
  assert.deepEqual(syncOf(["Động cơ: Hãng sản xuất, mã hiệu, xuất xứ: Cùng được sản xuất bởi nhà sản xuất tổ máy phát điện; thông tin công bố rộng rãi trên website và tra cứu được",
    "Đầu phát: Hãng sản xuất, mã hiệu, xuất xứ: Cùng được sản xuất bởi nhà sản xuất tổ máy phát điện; thông tin công bố rộng rãi trên website và tra cứu được",
    "Bảng điều khiển: Hãng, thông số chung: Cùng nhà sản xuất tổ máy"]), [3, ["engine", "alternator", "controller"]]);
  // thật: IB2400155713 (HSMT, OCR "Đông cơ")
  assert.deepEqual(syncOf(["Đông cơ và đầu phát cùng 1 thương hiệu sản xuất"]), [2, ["engine", "alternator"]]);
  // thật: IB2300230061 (lô + HSMT), IB2300194512 — "bộ phận điều khiển" is the controller
  assert.deepEqual(syncOf(["Máy phát điện: Tính đồng bộ: Động cơ, đầu phát điện, bộ phận điều khiển, tăng áp, phụ kiện phải được thiết kế và chế tạo bởi cùng một hãng duy nhất"]), [3, ["engine", "alternator", "controller"]]);
  // still no requirement: the filters of the engine's make (IB2400617546), "đồng bộ theo máy", the standard of the maker
  assert.equal(syncOf(["Tổ máy phát điện 630 kVA: Phụ kiện - lọc dầu, lọc nhớt, lọc gió: Đồng bộ cùng hãng sản xuất động cơ"]), null);
  assert.equal(syncOf(["Tổ máy phát điện 35 kVA: Vỏ cách âm: Đồng bộ theo máy"]), null);
  assert.equal(syncOf(["động cơ, đầu phát, bộ điều khiển phải được đồng bộ theo tiêu chuẩn của nhà sản xuất"]), null);
});

test("N3: a requirement merged from rows shows every row (requirement quotes, check hsmtQuote, result.brandSync.rows)", () => {
  const rows = ["Động cơ: Thương hiệu: Hãng sản xuất động cơ cùng một hãng với hãng sản xuất tổ máy phát điện", "Động cơ: Công suất dự phòng: ≥ 320 kWm ở tốc độ 1500 vòng/phút",
    "Đầu phát: Thương hiệu: Hãng sản xuất đầu phát cùng một hãng với hãng sản xuất tổ máy phát điện"];
  const sync = BP.brandSyncOf(rows.join("\n"));
  assert.deepEqual(sync.rows, [rows[0], rows[2]]);
  const v = C.syncCheck(sync, { engine: "Cummins", alternator: "Cummins" }, []);
  assert.equal(v.hsmtQuote, `${rows[0]} ‖ ${rows[2]}`);
  // one clause naming the parts: its one line, as before
  const one = BP.brandSyncOf("Tính đồng bộ: Động cơ, đầu phát và bộ điều khiển cùng một nhà sản xuất");
  assert.equal(C.syncCheck(one, {}, []).hsmtQuote, one.quote);
  // the requirement (check): quote is one HSMT line word for word, the other rows in `quotes`; web lists them
  const src = fs.readFileSync(new URL("./config-bot.mjs", import.meta.url), "utf8");
  assert.match(src, /quote: sync\.quote, \.\.\.\(more\.length \? \{ quotes: more \} : \{\}\)/);
  assert.match(src, /result\.brandSync = \{[^}]*rows: sync\.rows/);
  const web = fs.readFileSync(new URL("../web/index.html", import.meta.url), "utf8");
  assert.match(web, /q\.byCode && q\.quotes\?\.length \? q\.quotes\.map/);
});

test("soát #1536 N2: check reads partsOnly / the genset group of the run's size, as prep does", () => {
  // IB2500271331 (HSMT, chữ rút gọn): 12 kVA asks EU / G7 of the engine only; 30 kVA of the genset too
  const t = [" A     Yêu cầu kỹ thuật của “Máy phát điện Diesel 12KVA/1pha”", " I     Yêu cầu chung đối với tổ máy phát điện", "       Công suất liên tục ≥ 12 kVA",
    " II    Yêu cầu đối với động cơ", "       Thương hiệu thuộc các hãng EU hoặc G7",
    " B     Yêu cầu kỹ thuật của “Máy phát điện Diesel 30KVA/3pha”", " I     Yêu cầu chung đối với tổ máy phát điện", "       Thương hiệu thuộc các hãng EU hoặc G7", "       Công suất liên tục ≥ 30 kVA",
    " II    Yêu cầu đối với động cơ", "       Thương hiệu thuộc các hãng EU hoặc G7"].join("\n");
  const s = C.sizesOf(["12 kVA, 30 kVA", "Máy phát điện 12KVA và 30KVA"], "Máy phát điện 12KVA và 30KVA", t);
  const at = (k) => ({ size: s.find((x) => x.cap.value === k), sizes: s });
  const origin = C.originOfHsmt(t, at(12))?.origin;
  assert.ok(origin, "12 kVA has a group");
  // the case: the whole tender is "genset", the 12 kVA run "parts"
  assert.equal(C.partsOnlyOf(origin, t), false);
  assert.equal(C.partsOnlyOf(origin, t, at(12)), true);
  assert.equal(C.partsOnlyOf(origin, t, at(30)), false);
  // check gets the run's sizing from meta.json (prep writes it), and passes it to both calls
  const src = fs.readFileSync(new URL("./config-bot.mjs", import.meta.url), "utf8");
  assert.match(src, /\.\.\.\(multi \? \{ sized: true, sizing \} : \{\}\)/);
  assert.match(src, /export function check\(result, \{[^}]*sizing = null/);
  assert.equal((src.match(/partsOnlyOf\(origin, hsmtText, sizing\)/g) || []).length, 2);
  assert.equal((src.match(/gensetOriginOf\(origin, hsmtText, sizing\)/g) || []).length, 2);
  assert.doesNotMatch(src, /partsOnlyOf\(origin, hsmtText\)|gensetOriginOf\(origin, hsmtText\)/);
  assert.equal((src.match(/sizing: meta\.sizing \|\| null/g) || []).length, 2, "checkDir and keepFound after a run");
});
