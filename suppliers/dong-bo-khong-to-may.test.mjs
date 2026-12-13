// Khoa 13/12/2026 (~06:05, qua điều phối; nghiem-thu/soat-1525-1553.md câu 1, nhánh dieu-phoi): "Không yêu cầu về hãng tổ máy thì
// xưởng TQ vẫn ok". Câu chỉ đòi các bộ phận cùng hãng VỚI NHAU (brandSyncOf `of` "parts"): so họ hãng các bộ phận, cùng hãng thì đạt dù
// NCC là xưởng lắp ráp Trung Quốc, đã rõ khác hãng thì trái, chưa rõ thì "cần xác nhận". Câu nêu hãng / tổ máy ("cùng hãng với tổ máy",
// "nhà sản xuất tổ máy …", 2/3) như cũ; câu mơ hồ ("máy phát điện", "lắp ráp bởi một nhà sản xuất", website của hãng tổ máy) như cũ.
import { test } from "node:test";
import assert from "node:assert/strict";
process.env.GENBID_STD_ENGINE = "0";
const C = await import("./config-bot.mjs");
const BP = globalThis.GenbidBidprice;
const ofOf = (l) => BP.brandSyncOf(l)?.of;

test("whose make the clause asks: the parts among themselves, the genset's maker, or not clear", () => {
  // the parts among themselves (IB2300135189, IB2300277166, IB2400299108, IB2400606080, Khoa 13/12/2026's samples)
  assert.equal(ofOf("Máy phát điện: Đồng bộ thương hiệu động cơ và đầu phát: Động cơ và đầu phát đồng bộ cùng một thương hiệu sản xuất"), "parts");
  assert.equal(ofOf("Tổ máy 160KVA: Đồng bộ thương hiệu và vỏ: Động cơ và đầu phát cùng một hãng sản xuất; tổ máy có vỏ cách âm"), "parts");
  assert.equal(ofOf("Chung - Cấu hình tổ máy, tiêu chuẩn: Tổ máy phát điện xoay chiều 3 pha, đồng bộ, gồm động cơ và đầu phát cùng một hãng sản xuất, lắp ráp tổng thành và test trước khi xuất xưởng, đáp ứng ISO 8528."), "parts");
  assert.equal(ofOf("Máy phát điện 50KVA - Tổ máy: Tính đồng bộ: Các thành phần chính là động cơ và đầu phát được sản xuất đồng bộ bởi 01 nhà sản xuất"), "parts");
  assert.equal(ofOf("Máy phát điện và động cơ được sản xuất đồng bộ cùng một hãng sản xuất/thương hiệu"), "parts");
  // the genset's maker
  assert.equal(ofOf("Tổ máy: Tình trạng, xuất xứ, đồng bộ: Máy phát điện mới 100%, nhập khẩu đồng bộ nguyên chiếc gồm vỏ cách âm, động cơ, đầu phát cùng một hãng sản xuất với tổ máy"), "genset");
  assert.equal(ofOf("Đặc tính cơ bản: Tính đồng bộ: Toàn bộ tổ máy, động cơ, đầu phát đều được sản xuất bởi một hãng hoặc một thương hiệu"), "genset");
  assert.equal(ofOf("Tổ máy phát điện: Tính đồng bộ: Tổ máy đồng bộ cùng một nhà sản xuất, gồm động cơ, đầu phát, bộ điều khiển"), "genset");
  assert.equal(ofOf("Tổ máy phát điện 1600 kVA: Tính đồng bộ thương hiệu: Toàn bộ máy phát điện gồm động cơ, đầu phát, bảng điều khiển phải cùng 01 thương hiệu và 01 hãng sản xuất."), "genset");
  assert.equal(ofOf("- Động cơ (Engine), Đầu phát (Alternator) và Bộ điều khiển (Control Panel) phải được hãng sản xuất tổ máy sản xuất đồng bộ"), "genset");
  assert.equal(ofOf("Tổ máy 300 kVA: Đồng bộ thương hiệu: 2 trong 3 bộ phận chính (động cơ, đầu phát, bộ điều khiển) phải cùng thương hiệu của tổ máy phát điện"), "genset");
  assert.equal(ofOf("Đồng bộ 02 trong 03 bộ phận chính (động cơ, đầu phát, bộ điều khiển) bởi nhà sản xuất máy phát điện"), "genset");
  // not clear: listed, read as before (the genset's)
  assert.equal(ofOf("Máy 250 kVA: Tính đồng bộ: Thiết bị máy phát đồng bộ từ một nhà sản xuất, gồm động cơ, đầu phát, hệ thống cảnh báo và vỏ chống ồn"), "unclear");
  assert.equal(ofOf("Tính đồng bộ: Động cơ, đầu phát, bảng điều khiển được thiết kế, sản xuất, lắp ráp bởi cùng một nhà sản xuất"), "unclear");
  assert.equal(ofOf("Tổ máy: Đồng bộ nhãn hiệu: Động cơ, đầu phát và vỏ chống ồn cùng một nhãn hiệu, thông tin có trên website nhà sản xuất tổ máy."), "unclear");
});

test("the strictest over every line: another row naming the set's maker makes it the genset's (soát #1591)", () => {
  // (the clause ends with its full stop: the lines below are other rows, not its sentence)
  const P = "Tổ máy: Tính đồng bộ: Động cơ và đầu phát cùng một hãng sản xuất.";
  const of = (...l) => BP.brandSyncOf([P, ...l].join("\n"));
  // the 19 packages of soát #1591 B: the row of a part asks the genset's make
  for (const l of [
    "Động cơ: Thương hiệu: Cùng thương hiệu với hãng sản xuất tổ máy", // IB2200021336, IB2200049662, IB2400440257, IB2400489270
    "Máy 200 kVA: Động cơ - hãng: Cùng nhà sản xuất tổ máy", // IB2400249622
    "Động cơ: Thương hiệu: Hãng sản xuất động cơ là hãng sản xuất tổ máy phát điện", // IB2500448140
    "Động cơ: Thương hiệu: Hãng sản xuất động cơ cùng một hãng với hãng sản xuất tổ máy phát điện", // IB2500177769
    "Động cơ - hãng, xuất xứ: Cùng hãng sản xuất và cùng xuất xứ với tổ máy; model do nhà thầu đề xuất.", // IB2600164177
    "Động cơ: Nhà sản xuất: Nhà sản xuất chính hãng, cùng thương hiệu tổ máy", // IB2600313010
    "Động cơ: Hãng sản xuất đồng bộ theo nhà sản xuất tổ máy phát điện.", // IB2400448320
    "Bộ điều khiển kỹ thuật số (đồng bộ hãng): Bộ điều khiển đồng bộ theo hãng sản xuất tổ máy phát điện.", // IB2300147913
    "Bộ điều khiển - Nhãn hiệu, lắp đặt: Cùng nhãn hiệu với động cơ, đầu phát và tổ máy", // IB2500394492
    "Đầu phát: Hãng sản xuất, xuất xứ: Nhà thầu cung cấp thông tin hãng và xuất xứ; nhãn hiệu cùng với nhãn hiệu tổ máy", // IB2400514819 …
    "Động cơ: Nhà sản xuất và Serial: Động cơ do cùng nhà sản xuất với tổ máy phát điện", // IB2600194231
  ]) {
    const s = of(l);
    assert.equal(s.of, "genset", l);
    assert.deepEqual(s.rows, [P, l]);
  }
  // an HSMT table: the part on the heading above ("Đầu phát" / "3 Nhãn hiệu | … | Đạt")
  assert.equal(of("Đầu phát", "2 Xuất xứ Nhà thầu cung cấp thông tin", "3 Nhãn hiệu Nhãn hiệu cùng với nhãn hiệu tổ máy Đạt Không đạt").of, "genset");
  // the 51 packages of soát #1591 A stay the parts': lines that name the set but ask no part of its make
  assert.equal(of(
    "Nhà thầu là hãng sản xuất tổ máy hoặc đại lý ủy quyền",
    "Catalogue tổ máy, động cơ, đầu phát cùng các tiêu chuẩn kỹ thuật của máy",
    "Vỏ chống ồn: cùng hãng sản xuất tổ máy",
    "Đầu phát: thông tin hãng có trên website hãng sản xuất tổ máy",
    "Động cơ: không cần cùng hãng với tổ máy",
    "● 15 điểm: Hãng sản xuất động cơ cùng hãng với tổ máy",
  ).of, "parts");
  // a lot's text that lost its labels: the set's maker asked of a part that cannot be told → not clear (IB2200026268)
  assert.equal(of("Nằm trên máy và trên ATS", "Cùng thương hiệu với hãng sản xuất tổ máy").of, "unclear");
  // another genset of the tender: its own rows
  assert.equal(BP.brandSyncOf(["Máy 10 kVA: Tính đồng bộ: Động cơ và đầu phát cùng một hãng sản xuất", "Máy 500 kVA: Động cơ - hãng: Cùng nhà sản xuất tổ máy"].join("\n")).of, "parts");
});

const CN = { country: "CN", role: "genset_oem", names: { en: "Xx Power Equipment Co" } };
const cummins = { e: { make: "Cummins", model: "6BTA5.9-G2" }, a: { make: "Stamford", model: "UCI274E" }, s: CN, ctl: [] };
const mixed = { e: { make: "Cummins", model: "6BTA5.9-G2" }, a: { make: "Leroy Somer", model: "TAL044" }, s: CN, ctl: [] };
const parts = { need: 2, parts: ["engine", "alternator"], quote: "Động cơ và đầu phát đồng bộ cùng một thương hiệu sản xuất", of: "parts" };
const set = { ...parts, quote: "Động cơ, đầu phát cùng một hãng sản xuất với tổ máy", of: "genset" };

test("a clause of the parts only: an assembler in China with the parts of one make meets it; known other makes fail; unknown asks", () => {
  const ok = C.syncRowVerdict(parts, null, cummins);
  assert.equal(ok.off, false);
  assert.equal(ok.why.length, 1);
  assert.match(ok.why[0], /^đạt câu đồng bộ thương hiệu HSMT .*cùng hãng Cummins; HSMT chỉ đòi các bộ phận cùng hãng với nhau/);
  assert.equal(C.syncRowVerdict(parts, null, mixed).off, true);
  const ask = C.syncRowVerdict(parts, null, { ...cummins, a: null });
  assert.equal(ask.off, false);
  assert.match(ask.why.join(" "), /cần xác nhận.*chưa rõ hãng của đầu phát/);
  // the check of the result says the same, met
  const v = C.syncCheck(parts, { engine: "Cummins", alternator: "Cummins" }, [{ name: "Xx Power", fam: null }]);
  assert.equal(v.status, "met");
  assert.match(v.requirement, /cùng một hãng \(HSMT không đòi hãng tổ máy\)/);
  // a clause of the genset's maker: as before, the assembler does not meet it
  assert.equal(C.syncRowVerdict(set, null, cummins).off, true);
  assert.equal(C.syncCheck(set, { engine: "Cummins", alternator: "Cummins" }, [{ name: "Xx Power", fam: null }]).status, "not_met");
  // a clause read before this change (no `of`): as before
  assert.equal(C.syncRowVerdict({ ...parts, of: undefined }, null, cummins).off, true);
});
