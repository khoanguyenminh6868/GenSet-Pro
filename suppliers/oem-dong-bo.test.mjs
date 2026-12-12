// node --test suppliers/oem-dong-bo.test.mjs — goi-y-oem-dong-bo (Khoa duyệt 12/12/2026): `candidates` đọc câu cấm tổ máy lắp ráp
// OEM (oemBanOf → hintsOf().oemBan) và câu đồng bộ thương hiệu (brandSyncOf); dòng trái câu xếp sau mọi dòng khác, KHÔNG bị loại.
// Câu HSMT là câu nguyên văn của bộ đo top 30 (IB2400367420, IB2300188511, IB2600395994, IB2400229394, IB2400389856, IB2600511162).
import test from "node:test";
import assert from "node:assert/strict";
import { candidates, hintsOf, oemBanOf, syncRowVerdict } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog, BP = globalThis.GenbidBidprice;
const BAN = [
  "Tổ máy phát điện: Tính đồng bộ thương hiệu: Đồng bộ với động cơ dầu diesel, đầu phát điện và bộ điều khiển tích hợp được thiết kế, sản xuất và lắp ráp bởi một nhà sản xuất duy nhất; tổ máy lắp ráp OEM không được chấp nhận",
  "Tổ máy 2500 kVA: Tính đồng bộ thương hiệu: Tổ máy là loại đồng bộ gồm động cơ diesel, đầu phát điện và bộ điều khiển tích hợp, do một nhà sản xuất duy nhất thiết kế, sản xuất và lắp ráp; tổ máy lắp ráp OEM không được chấp nhận",
  "Tổ máy 800 kVA: Hãng sản xuất, xuất xứ, tình trạng: Sản phẩm đồng bộ chính hãng nguyên chiếc, mới 100%, chưa qua sử dụng, xuất xứ chính hãng thương hiệu G7; không chấp nhận lắp ráp dạng OEM",
];
// Chữ OEM mà không cấm: không tính.
const NOT_BAN = [
  "Máy phát điện 100KVA: Kiểu máy, chứng nhận OEM: Tổ máy phát điện phải được lắp ráp và bảo hành bởi một nhà sản xuất duy nhất. Nhà sản xuất/lắp ráp tổ máy phải có chứng nhận OEM từ hãng sản xuất động cơ, đầu phát điện và bộ điều khiển.",
  "Tổ máy 1500 kVA: Thương hiệu OEM: Phải mang thương hiệu của nhà tổ hợp chính thức (OEM), lắp ráp nguyên bộ, đồng bộ theo tiêu chuẩn nhà sản xuất, cấu hình tiêu chuẩn được công bố trong catalogue/datasheet chính thức",
  "Tổ máy: Xuất xứ: Nhập khẩu và lắp ráp tại Việt Nam hoặc nhập khẩu đồng bộ nguyên máy, không nhập khẩu qua nước thứ 3",
];
const SYNC3 = "Tổ máy phát điện 1600 kVA: Tính đồng bộ thương hiệu: Toàn bộ máy phát điện gồm động cơ, đầu phát, bảng điều khiển phải cùng 01 thương hiệu và 01 hãng sản xuất.";

test("oemBanOf: ba câu cấm thật; câu chỉ nhắc OEM / lắp ráp thì không", () => {
  const CLAUSE = ["tổ máy lắp ráp OEM không được chấp nhận", "tổ máy lắp ráp OEM không được chấp nhận", "không chấp nhận lắp ráp dạng OEM"];
  BAN.forEach((l, i) => assert.deepEqual(oemBanOf(`Chương V\n${l}\nTần số 50 Hz`), { quote: l, clause: CLAUSE[i] }, l));
  for (const l of NOT_BAN) assert.equal(oemBanOf(l), null, l);
  assert.equal(hintsOf(`Chương V. Yêu cầu kỹ thuật\n${BAN[2]}`).oemBan.quote, BAN[2]);
  // Gói không có câu cấm: hints không có khoá mới (y như trước).
  assert.equal("oemBan" in hintsOf(`Chương V. Yêu cầu kỹ thuật\n${NOT_BAN[0]}`), false);
});

// Hồ sơ như cn/: welland-power (GB, genset_oem, tên không là hãng nào), fg-wilson (họ Caterpillar), NCC phân phối, NCC TQ mang tên hãng ngoại.
const welland = { id: "welland-power", country: "GB", role: "genset_oem", names: { en: "Welland Power Limited", brands: ["Welland Power"] } };
const fgw = { id: "fg-wilson", country: "GB", role: "genset_oem", names: { en: "FG Wilson" } };
const dist = { id: "dist", country: "CN", role: "distributor", names: { en: "Some Trading Co" } };
const fujian = { id: "x-cummins", country: "CN", role: "genset_oem", names: { en: "Fujian Cummins Power Co" } };
const perkins = { make: "Perkins", model: "2806A-E18TAG4" }, stamford = { make: "Stamford", model: "S6L1D-C41" };

test("syncRowVerdict: câu OEM — NCC không phải hãng của động cơ thì không đạt; không rõ thì cần xác nhận, không hạ", () => {
  const oem = oemBanOf(BAN[0]);
  const w = syncRowVerdict(null, oem, { e: perkins, a: stamford, s: welland });
  assert.equal(w.off, true);
  assert.match(w.why[0], /tổ máy lắp ráp OEM không được chấp nhận.*động cơ hãng Caterpillar.*Welland Power Limited không ghi là hãng động cơ nào/);
  assert.equal(syncRowVerdict(null, oem, { e: perkins, a: stamford, s: fgw }).off, false, "FG Wilson = họ Caterpillar, đúng hãng động cơ Perkins");
  for (const [s, re] of [[dist, /NCC phân phối/], [fujian, /chưa rõ là chính hãng hay xưởng lắp ráp/]]) {
    const v = syncRowVerdict(null, oem, { e: { make: "Cummins", model: "QSK23-G3" }, s });
    assert.equal(v.off, false, s.id); assert.match(v.why[0], re);
  }
  const unk = syncRowVerdict(null, oem, { e: { make: "", model: "X123" }, s: welland });
  assert.equal(unk.off, false); assert.match(unk.why[0], /chưa rõ hãng động cơ/);
});

test("syncRowVerdict: câu đồng bộ 3 bộ phận IB2400229394 — cùng cách chấm với syncCheck", () => {
  const sync = BP.brandSyncOf(SYNC3);
  assert.deepEqual([sync.need, sync.parts], [3, ["engine", "alternator", "controller"]]);
  const w = syncRowVerdict(sync, null, { e: perkins, a: stamford, s: welland });
  assert.equal(w.off, true); assert.match(w.why[0], /^trái câu đồng bộ thương hiệu HSMT "Tổ máy phát điện 1600 kVA/);
  // Động cơ Perkins + đầu phát chưa rõ hãng + BĐK chưa rõ, NCC FG Wilson: còn có thể đủ 3/3 → cần xác nhận, không hạ.
  const f = syncRowVerdict(sync, null, { e: perkins, a: null, s: fgw });
  assert.equal(f.off, false); assert.match(f.why[0], /cần xác nhận/);
  // Không có câu nào: không đổi gì.
  assert.deepEqual(syncRowVerdict(null, null, { e: perkins, a: stamford, s: welland }), { off: false, why: [] });
});

// Tiêu đề bảng ghi hãng động cơ (như trang NCC thật: "Perkins Series"): catalog đọc hãng từ đó.
const table = (n, rows) => ({ n, title: "Perkins diesel gensets 50Hz", header: ["| Model | Prime kVA | Prime kW | Engine | Alternator |"], rows });
const sups = () => [
  { ...welland, confidence: "high", specTables: [table(101, ["| 53WP0800B00 | 720 | 576 | 2806A-E18TAG4 | S6L1D-C41 |", "| 53WP0800B03 | 720 | 576 | 2806A-E18TAG4 | TAL049B |"])] },
  { ...fgw, confidence: "low", specTables: [table(101, ["| P720 | 720 | 576 | 2806A-E18TAG4 | |"])] },
];
const cap = { value: 700, unit: "kVA" };
const ids = (hints, o = {}) => { const list = sups(); return candidates(C.build(list), cap, hints, { suppliers: list, makeCap: 0, ...o }).top.map((r) => `${r.u.supplierId}:${r.syncOff ? "off" : "ok"}`); };

test("candidates: câu cấm OEM đưa dòng của hãng động cơ lên trước; không có câu thì như cũ; không dòng nào bị loại", () => {
  const plain = ids(hintsOf("Chương V. Yêu cầu kỹ thuật\nTần số 50 Hz"));
  const oem = ids(hintsOf(`Chương V. Yêu cầu kỹ thuật\nTần số 50 Hz\n${BAN[0]}`));
  assert.equal(plain.length, 3); assert.equal(oem.length, 3);
  assert.ok(plain[0].startsWith("welland-power"), "không có câu: dòng welland nhiều điểm hơn đứng đầu");
  assert.ok(plain.every((x) => x.endsWith(":ok")));
  assert.deepEqual(oem, ["fg-wilson:ok", "welland-power:off", "welland-power:off"]);
});

test("candidates: không dòng nào đạt câu đồng bộ thì vẫn xếp hạng đủ dòng, ghi rõ trái câu nào", () => {
  const sync = BP.brandSyncOf(SYNC3), list = sups().slice(0, 1);
  const R = candidates(C.build(list), cap, hintsOf(`Chương V. Yêu cầu kỹ thuật\nTần số 50 Hz\n${SYNC3}`), { suppliers: list, makeCap: 0, sync });
  assert.equal(R.top.length, 2);
  for (const r of R.top) { assert.equal(r.syncOff, true); assert.ok(r.why.some((w) => w.startsWith('trái câu đồng bộ thương hiệu HSMT "Tổ máy phát điện 1600 kVA'))); }
});

test("candidates: trần mỗi hãng không cho dòng trái câu (hãng khác) chiếm chỗ của dòng không trái câu", () => {
  // welland: động cơ Baudouin (NCC không phải Baudouin → trái câu OEM); fg-wilson: hai động cơ Perkins (họ Caterpillar = NCC).
  const w = { ...welland, confidence: "high", specTables: [{ ...table(101, ["| 53WB0825A00 | 720 | 576 | 12M26G825/5 | TAL049B |", "| 53WB0825A01 | 720 | 576 | 12M26G825/5 | S6L1D-C41 |"]), title: "Baudouin diesel gensets 50Hz" }] };
  const list = [w, { ...fgw, confidence: "low", specTables: [table(101, ["| P720 | 720 | 576 | 2806A-E18TAG4 | |", "| P700 | 700 | 560 | 2806A-E18TAG2 | |"])] }];
  const run = (max) => candidates(C.build(list), cap, hintsOf(`Chương V. Yêu cầu kỹ thuật\nTần số 50 Hz\n${BAN[0]}`), { suppliers: list, makeCap: 1, max }).top.map((r) => `${r.u.supplierId}:${r.syncOff ? "off" : "ok"}`);
  // Hai chỗ: cả hai dòng fg-wilson (vượt trần 1 dòng mỗi hãng), không phải một dòng welland trái câu.
  assert.deepEqual(run(2), ["fg-wilson:ok", "fg-wilson:ok"]);
  assert.deepEqual(run(30), ["fg-wilson:ok", "fg-wilson:ok", "welland-power:off", "welland-power:off"]);
});
