// agy-nap-c (Khoa 15/12/2026, phần C): tờ chính hãng agy tìm được (FPT, Cummins, MTU, HD Hyundai, Baudouin, Volvo Penta), nạp thành bảng
// RIÊNG của hồ sơ hãng; bộ đọc bố cục CAT.makerList (web/catalog.js MAKER_LISTS) đọc trên dữ liệu thật cn/. Số so với ảnh trang của tờ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const read = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const tables = (id, n) => read(id).specTables.filter((x) => x.n === n);
const facts = (id, n, i = 0) => {
  const s = read(id), t = tables(id, n)[i];
  return C.makerAcrossFacts(s, t).map((x) => `${x.model}|${x.key}=${x.value}${x.rpm ? `@${x.rpm} ${x.rating}` : ""}`);
};
const of = (list, model) => list.filter((x) => x.startsWith(`${model}|`));

test("FPT G-Drive non regolamentate: kWm netto stand-by / principale theo 50 / 60 Hz; '-' không ra số; N45SM1F = NEF45SM1F (Khoa 15/12)", () => {
  const f = facts("fpt-industrial", 1001);
  const sm1f = ["|cyl=4L", "|disp=4,5", "|engPower=60@1500 standby", "|engPower=55@1500 prime"];
  assert.deepEqual(of(f, "NEF45SM1F"), sm1f.map((x) => `NEF45SM1F${x}`));
  assert.deepEqual(of(f, "N45SM1F"), sm1f.map((x) => `N45SM1F${x}`));
  assert.deepEqual(of(f, "CURSOR13TE2F").filter((x) => /engPower/.test(x)), ["CURSOR13TE2F|engPower=372@1500 standby", "CURSOR13TE2F|engPower=336@1500 prime",
    "CURSOR13TE2F|engPower=334@1800 standby", "CURSOR13TE2F|engPower=300@1800 prime"]);
  // Chỉ NEF45SM1F có tên thứ hai: N45SM3 / N67TM7 không suy ra.
  assert.equal(new Set(f.map((x) => x.split("|")[0])).size, 28);
  assert.ok(!f.some((x) => /^N(45|67)(?!SM1F)/.test(x)));
});

test("Cummins G-Drive: mã cuối dòng, ESP / PRP kWm gộp, tốc độ theo tên bảng; dòng N/A và mã ghi hai lần khác số không ra công suất", () => {
  assert.deepEqual(of(facts("cummins-engines", 1010, 0), "QSB5-G5"), ["QSB5-G5|cyl=4 inline", "QSB5-G5|engPower=113@1500 standby", "QSB5-G5|engPower=97@1500 prime"]);
  // Ba cột kWm (Gross) ESP | PRP | COP đứng trước sáu số tổ máy (kWe | kVA × 3): "1790 | 1615 | 1305 | 1653 | 2066 | …".
  assert.deepEqual(of(facts("cummins-engines", 1010, 0), "QSK60-G3").filter((x) => /engPower/.test(x)), ["QSK60-G3|engPower=1790@1500 standby", "QSK60-G3|engPower=1615@1500 prime"]);
  const u50 = facts("cummins-engines", 1010, 2);
  assert.deepEqual(of(u50, "6CTAA8.3-G9"), []);
  assert.deepEqual(of(u50, "QSZ13-G10").filter((x) => /engPower/.test(x)), []);
  // Bảng không có tốc độ trong tên thì không đọc.
  const s = read("cummins-engines"), t = { ...tables("cummins-engines", 1010)[0], title: "Cummins" };
  assert.deepEqual(C.makerAcrossFacts(s, t), []);
});

test("MTU Gendrive: 1600 prime 3B, 4000 standby 3D; dòng tốc độ mở phần; 3E / 3F không nạp", () => {
  const p = facts("mtu-rolls-royce", 1006);
  assert.ok(p.includes("12V 1600 G31F|engPower=806@1500 prime"));
  assert.ok(p.includes("12V 1600 G41S|engPower=905@1800 prime"));
  assert.equal(p.length, 12);
  const sb = facts("mtu-rolls-royce", 1007);
  assert.ok(sb.includes("20V 4000 G94LF|engPower=3308@1500 standby"));
  assert.ok(sb.includes("12V 4000 G74S|engPower=1736@1800 standby"));
  assert.ok(sb.every((x) => / standby$/.test(x)));
  assert.equal(sb.length, 19);
});

test("HD Hyundai leaflet Non-Tier: ESP / PRP kWm 50 / 60 Hz", () => {
  assert.deepEqual(of(facts("hd-hyundai-infracore", 1014), "DP086CE"), ["DP086CE|engPower=294@1500 standby", "DP086CE|engPower=267@1500 prime",
    "DP086CE|engPower=335@1800 standby", "DP086CE|engPower=305@1800 prime"]);
});

test("Baudouin Fiche 6M26 / 6M33: thông số series cho mọi model của tờ; model '^' chỉ standby", () => {
  assert.deepEqual(of(facts("baudouin", 1022), "6M26G550/5"), ["6M26G550/5|engPower=448@1500 prime", "6M26G550/5|engPower=490@1500 standby",
    "6M26G550/5|bore=150 x 150 mm", "6M26G550/5|disp=15.9 L", "6M26G550/5|cyl=6"]);
  assert.deepEqual(of(facts("baudouin", 1023), "6M33G750/5^").filter((x) => /engPower/.test(x)), ["6M33G750/5^|engPower=670@1500 standby"]);
});

test("Volvo Penta off-road D13 / D8 Stage V: chỉ dung tích; danh mục không đọc bảng", () => {
  assert.deepEqual(facts("volvo-penta", 114), ["TAD1381VE", "TAD1382VE", "TAD1383VE", "TAD1384VE", "TAD1385VE"].map((m) => `${m}|disp=12.8 litres`));
  const s = read("volvo-penta");
  assert.ok(!C.fromSupplier(s).some((r) => r.n === 114 || r.n === 115));
  assert.ok(!C.fromSupplier(read("cummins-engines")).some((r) => r.n === 1010));
});

test("modelFacts: một dòng tờ ghi số cả 1500 lẫn 1800 rpm là hai fact (khoá trùng gồm tốc độ); dòng lặp cùng tốc độ vẫn một", async () => {
  const { modelFacts } = await import("./config-bot.mjs");
  const s = read("fpt-industrial"), cat = { engines: [{ key: C.keyOf("CURSOR13TE2F"), model: "CURSOR13TE2F", make: "FPT", uses: [] }], alternators: [] };
  const got = (modelFacts(cat, [s], { stdKeys: true }).get(`engine:${C.keyOf("CURSOR13TE2F")}`) || [])
    .filter((f) => f.key === "engPrime" || f.key === "engStandby").map((f) => `${f.key}=${f.value}@${f.rpm}`).sort();
  assert.deepEqual(got, ["engPrime=300@1800", "engPrime=336@1500", "engStandby=334@1800", "engStandby=372@1500"]);
});
