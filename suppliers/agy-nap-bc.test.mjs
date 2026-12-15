// agy-nap-bc (Khoa 14/12/2026, phần B): tờ chính hãng agy tìm được, nạp thành dòng RIÊNG của hồ sơ hãng. Bộ đọc bố cục riêng
// CAT.makerList (web/catalog.js MAKER_LISTS) đọc trên dữ liệu thật cn/: mỗi số đúng cột / đúng model, đúng mức, sai một ô thì bỏ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const read = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const facts = (id, n, i = 0) => {
  const s = read(id), t = s.specTables.filter((x) => x.n === n && x.header?.length)[i];
  return C.makerAcrossFacts(s, t).map((x) => `${x.model}|${x.key}=${x.value}${x.rpm ? `@${x.rpm}${x.rating ? ` ${x.rating}` : ""}` : ""}`);
};

test("HD Hyundai trang từng động cơ: mã trong ngoặc là model, công suất theo mức và tốc độ, dấu phẩy hàng nghìn", () => {
  assert.deepEqual(facts("hd-hyundai-infracore", 2014), ["DP054CB|cyl=L4", "DP054CB|disp=5.0 ℓ", "DP054CB|asp=Turbo Charger & Inter Cooler", "DP054CB|bore=110 x 132 mm",
    "DP054CB|engPower=156 @ 1,500@1500 standby", "DP054CB|engPower=142 @ 1,500@1500 prime", "DP054CB|engPower=175 @ 1,800@1800 standby", "DP054CB|engPower=159 @ 1,800@1800 prime"]);
  // "1,240 @ 1500" (n2013): số nghìn có dấu phẩy, tốc độ không.
  assert.ok(facts("hd-hyundai-infracore", 2013).includes("DP372CC|engPower=1,240 @ 1500@1500 standby"));
  // "-" (DP222LA không có 50 Hz): không ra số.
  assert.deepEqual(facts("hd-hyundai-infracore", 2010).filter((x) => /engPower/.test(x)), ["DP222LA|engPower=737 @ 1,800@1800 standby", "DP222LA|engPower=670 @ 1,800@1800 prime"]);
});

test("HD Hyundai DM03VP: chỉ hai dòng Stage V, gộp không quạt Standby | Prime", () => {
  assert.deepEqual(facts("hd-hyundai-infracore", 1013), ["DM03VP|engPower=78.1@1500 standby", "DM03VP|engPower=73.8@1500 prime", "DM03VP|engPower=92.4@1800 standby", "DM03VP|engPower=84.8@1800 prime"]);
});

test("Mitsubishi: bảng định mức của trang một model; SL series theo ô gộp của trang", () => {
  assert.deepEqual(facts("mitsubishi-engines", 1009), ["S6A3-PTAA|engPower=483.0@1500 standby", "S6A3-PTAA|engPower=440.0@1500 prime"]);
  const sl = facts("mitsubishi-engines", 1011);
  assert.ok(sl.includes("S4L2|asp=Natural-aspirated") && sl.includes("S4L2-T|asp=Turbocharged") && sl.includes("S3L2|asp=Natural-aspirated"));
  assert.ok(sl.includes("S4L2|disp=1758") && sl.includes("S3L2|disp=1318") && sl.includes("S4L2|oil=6.0") && sl.includes("S3L2|oil=4.2"));
  assert.ok(sl.includes("S4L2|cyl=4") && sl.includes("S3L2|cyl=3"));
});

test("Yanmar America, Honda, Kohler KDI: hồ sơ genset_oem của chính hãng; công suất không ghi mức không đọc", () => {
  assert.deepEqual(facts("yanmar", 1001), ["3TNV82A-GGE|cyl=3", "3TNV82A-GGE|bore=82 X 84", "3TNV82A-GGE|disp=1331", "3TNV82A-GGE|asp=Naturally Aspirated", "3TNV82A-GGE|gov=Mechanical", "3TNV82A-GGE|oil=5.5L"]);
  assert.deepEqual(facts("honda-power", 1001), ["GX630|cyl=2", "GX630|bore=78 x 72 mm", "GX630|disp=688 cm3", "GX630|compr=9.3 : 1", "GX630|oil=1.7 l"]);
  assert.deepEqual(facts("honda-power", 1002), ["GX390|bore=88 x 64 mm", "GX390|disp=389 cm3", "GX390|compr=8.2 : 1", "GX390|oil=1.1 l"]);
  assert.deepEqual(facts("rehlko", 1001), ["KDI 1903 M|cyl=3", "KDI 2504 M|cyl=4", "KDI 1903 M|disp=1861", "KDI 2504 M|disp=2482", "KDI 1903 M|oil=8.9", "KDI 2504 M|oil=11.5", "KDI 1903 M|bore=88 × 102", "KDI 2504 M|bore=88 × 102"]);
});

test("Yuchai trang một cột model (YCA08): đọc như bảng ngang, cả tên trong ngoặc", () => {
  const f = facts("yuchai", 1014);
  assert.ok(f.includes("YCA08350-D30|engPower=235/1500@1500 prime") && f.includes("YCA08350-G30|engPower=259/1500@1500 standby"));
  assert.ok(f.includes("YCA08350-D30|disp=7.53") && f.includes("YCA08350-D30|bore=110×132"));
});

test("Bảng không đúng tiêu đề / thiếu ô: không đọc", () => {
  const s = read("mitsubishi-engines"), t = s.specTables.find((x) => x.n === 1011);
  assert.equal(C.makerList(s, { ...t, header: ["| | S3L2 | S4L2"] }), null);
  const bad = C.makerAcrossFacts(s, { ...t, rows: t.rows.map((l) => l.replace("| 4.2 | 6.0", "| 4.2")) }).filter((x) => x.key === "oil");
  assert.deepEqual(bad, []);
  assert.deepEqual(C.makerAcrossFacts({ ...read("yanmar"), id: "khac" }, read("yanmar").specTables.find((x) => x.n === 1001)), []);
});

test("Danh mục: bảng SL Mitsubishi không ra mã rác, ô HD 'DX05 (DP054CB)' tách hai mã như DX22 (DP222CC)", () => {
  const models = (id, n) => C.fromSupplier(read(id)).filter((o) => +o.n === n).map((o) => o.model);
  assert.deepEqual(models("mitsubishi-engines", 1011), []);
  assert.deepEqual(models("hd-hyundai-infracore", 2014), ["DX05", "DP054CB"]);
  assert.deepEqual(models("hd-hyundai-infracore", 2016), ["DX08", "DP086CCV"]);
  assert.deepEqual(models("hd-hyundai-infracore", 2012), ["DX22", "DP222CC"]);
});

test("Yuchai n1013 YCV2.5 (bảng ngang không hàng 'Generator'): chỉ makerAcrossFacts đọc; danh mục không đọc, 'valves per cylinder' không là số xi lanh (sua-1748)", () => {
  const s = read("yuchai");
  assert.deepEqual(C.fromSupplier(s).filter((o) => +o.n === 1013).map((o) => o.model), []);
  const f = facts("yuchai", 1013);
  assert.ok(f.includes("YCV2.5T55-G20|disp=2.5"), "fact bảng ngang vẫn có");
  assert.ok(!f.some((x) => /\|cyl=2$/.test(x)), "không fact cyl = số van");
  // Bảng ngang cũ (n1001, có hàng "Generator | PRP(kWe)") vẫn không ra bản ghi danh mục, như trước.
  assert.deepEqual(C.fromSupplier(s).filter((o) => +o.n === 1001).map((o) => o.model), []);
});

test("Bộ điều khiển Cat GCCP: chỉ đời có số, tên hãng Cat", () => {
  assert.deepEqual(C.controllersIn("GCCP 1.3 – Control Panel").map((c) => `${c.brand}:${c.model}`), ["Cat:GCCP 1.3"]);
  assert.deepEqual(C.controllersIn("Control panels GCCP1.4 control panel").map((c) => c.model), ["GCCP 1.4"]);
  assert.deepEqual(C.controllersIn("GCCP 控制面板").filter((c) => c.model), []);
});
