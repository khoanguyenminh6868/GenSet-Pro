// node --test suppliers/duong-kinh-hanh-trinh.test.mjs — đường kính và hành trình ghi RIÊNG (duong-kinh-hanh-trinh, Khoa 01/12/2026
// "sửa luật chung, có đo"): hai cột "缸径 | 行程", hai dòng nhãn "Bore" + "Stroke" → MỘT spec `bore` "đường kính × hành trình" như bảng
// "Bore × Stroke" một ô (`boreStroke` của web/catalog.js). Ca dương là dòng thật trong suppliers/cn (test kiểm dòng còn y chữ); ca âm
// dựng từ nhãn thật (gtl "Intake Stroke", "4 Stroke", "四冲程") hoặc nhãn dựng khi cn/ không có ca thật (ghi rõ "dựng").
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const real = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const bores = (r) => (r?.specs || []).filter((x) => x.key === "bore");
const recs = (s, n) => C.fromSupplier(typeof s === "string" ? real(s) : s).filter((r) => r.n === n);
const hasLine = (id, n, line) => real(id).specTables.some((t) => t.n === n && [...(t.header || []), ...(t.rows || [])].includes(line));
const one = (r) => { const b = bores(r); assert.equal(b.length, 1, JSON.stringify(b)); return { key: b[0].key, label: b[0].label, value: b[0].value }; };

test("joinedCells: hai ô nguồn nguyên văn đi kèm số ghép (spec-standard đánh dấu rawJoined)", () => {
  const r = recs("koten-power", 139).find((x) => x.kind === "engine" && x.model === "4Z3.2-G11" && bores(x).length);
  assert.deepEqual(bores(r)[0].joinedCells, ["98mm", "105mm"]);
  const v = recs("victory-generator", 104).find((x) => x.kind === "engine" && x.genset === "V24L");
  assert.deepEqual(bores(v)[0].joinedCells, ["100", "127"]);
});

test("hai cột liền kề, dòng cùng số ô với tiêu đề (bdadl n129, xinzhengfa n105, frs n101): một số đường kính × hành trình", () => {
  const cases = [
    ["bdadl-shanghai", 129, "S6R-PTA", "| BDA-SL500 | 450 /500 | 日本三菱 | S6R-PTA | 6 | 170 | 220 | 6 | 29.96 | ≤205 | 3600×1550×2300 | 4600", "170 × 220", "缸径mm × 行程mm"],
    ["xinzhengfa", 105, "4B3.9-G1", "| ZF-20 | 24 | 4B3.9-G1 | 27/24 | 4 | 102 | 120 | 11 | 209 | 1600*720*1200 | 900", "102 × 120", "缸径 mm × 行程 mm"],
    ["frs-shenyang", 101, "403A-11G1", "| FRS-7P | 7 | 8 | 1100*670*1313 | 2000*920*1252 | 550 | 727 | 403A-11G1 | 3/L | 77 | 81 | 1.131 | 252 | 4.9 | 5.2", "77 × 81", "缸径 mm × 行程 mm"],
  ];
  for (const [id, n, model, line, value, label] of cases) {
    assert.ok(hasLine(id, n, line), `${id} n${n}: dòng nguồn đổi`);
    const r = recs(id, n).find((x) => x.kind === "engine" && x.model === model && x.line === line);
    assert.ok(r, `${id} ${model}`);
    assert.deepEqual(one(r), { key: "bore", label, value }, `${id} ${model}`);
  }
});

test("hai cột, tiêu đề khác độ rộng dòng (lượt đi theo tiêu đề): victory, honny, kente 'Storke', jichai, zhengdian", () => {
  const cases = [
    ["victory-generator", 104, "1003G", "| V24L | 50 | 22 | 27.5 | 24 | 30 | 1003G | 210 | 3 | 100 | 127 | 8.1 | 21 | 2000*750*1530 | 710", "100 × 127"],
    ["honny-dongguan", 101, "PTAA6L-EG490", "| HGM550E | 550 | 500 | 440 | 400 | 109 | 722 | PTAA6L-EG490 | 490 | 445 | L6 | 135 | 166 | 14 | 15.5:1 | GP500-4P | 3400 | 1300 | 1650 | 3400", "135 × 166"],
    ["kente-power", 102, "SC4H95D2", "| KT-SC70 | 70/55 | 63/50 | 15.1 | SC4H95D2 | 4L | 105 | 124 | 4.3 | Elec. | 1980*880*1510 | 960", "105 × 124"],
    ["zhengdian-zhengzhou", 102, "G128ZLD", "| 200GF 1 | 198 | 180 | 361/324 | 2340 | 2860×1100×1600 | G128ZLD | 206/187 | 6 | 135 | 150 | 12.88 | 17:1 | 28.7 | 225", "135 × 150"],
  ];
  for (const [id, n, model, line, value] of cases) {
    assert.ok(hasLine(id, n, line), `${id} n${n}: dòng nguồn đổi`);
    const r = recs(id, n).find((x) => x.kind === "engine" && x.model === model && x.line === line);
    assert.ok(r, `${id} ${model}`);
    assert.equal(one(r).value, value, `${id} ${model}`);
  }
  // jichai n101: "Cylinders bore,mm | Piston stroke,mm"; số khớp hình học của chính dòng (6 × 190 × 210 = 35,73 L ghi trong dòng)
  const j = recs("jichai", 101).find((x) => x.model === "6190ZLC");
  assert.deepEqual(one(j), { key: "bore", label: "Cylinders bore,mm × Piston stroke,mm", value: "190 × 210" });
  assert.ok(Math.abs((Math.PI / 4) * 190 * 190 * 210 * 6 / 1e6 - 35.73) < 0.01);
  // Khoa 01/12/2026 câu 1 (duong-kinh-hanh-trinh-2): lượt đi ĐỌC TIẾP sau cặp, chỉ thêm khoá chưa ai đọc. victory V24L: dầu 8.1 L
  // ("LUB-OIL CAPACITY") đứng SAU cột hành trình nay đọc (test suppliers/duong-kinh-hanh-trinh-2.test.mjs).
  const v = recs("victory-generator", 104).find((x) => x.kind === "engine" && x.genset === "V24L");
  assert.equal((v.specs || []).find((x) => x.key === "oil")?.value, "8.1");
});

test("hai dòng nhãn liền nhau (bảng nhãn): đơn vị ô 'mm' hoặc trong ô số; nhiều cột ghép theo từng cột", () => {
  const cases = [
    ["xinrongbang-fujian", 1001, "MKWY490D", ["| Bore | mm | 90", "| Stroke | mm | 105"], "90 × 105 mm", "Bore × Stroke"],
    ["repower-gas", 1001, "12V190ZDT1-1", ["| Bore | 190 mm", "| Stroke | 210 mm"], "190 × 210 mm", "Bore × Stroke"],
    ["shanhua", 1002, "12M33D1450E310", ["| 缸径 Bore(mm) | 150", "| 冲程 Stroke (mm) | 185"], "150 × 185", "缸径 Bore(mm) × 冲程 Stroke (mm)"],
    ["aosif", 1062, "QSK50-G7", ["| Bore mm | 159", "| Stroke mm | 159"], "159 × 159", "Bore mm × Stroke mm"],
    // "mm" chỉ ghi ở dòng đường kính: là đơn vị của cặp
    ["hyundai-power-products", 5001, "HY4A140Z-D25", ["| Bore | mm | 108", "| Stroke | 132"], "108 × 132 mm", "Bore × Stroke"],
  ];
  for (const [id, n, model, lines, value, label] of cases) {
    for (const l of lines) assert.ok(hasLine(id, n, l), `${id} n${n}: ${l}`);
    const r = recs(id, n).find((x) => x.kind === "engine" && x.model === model && bores(x).length);
    assert.ok(r, `${id} ${model}`);
    assert.deepEqual(one(r), { key: "bore", label, value }, `${id} ${model}`);
  }
  // koten n139: "| Bore | 98mm | 95mm" + "| Strock | 105mm | 105mm", hai cột hai động cơ
  for (const l of ["| Bore | 98mm | 95mm", "| Strock | 105mm | 105mm"]) assert.ok(hasLine("koten-power", 139, l), l);
  const k = recs("koten-power", 139).filter((x) => x.kind === "engine" && bores(x).length);
  assert.deepEqual(k.map((x) => [x.model, one(x).value]), [["4Z3.2-G11", "98 × 105 mm"], ["4Z3.0-G12", "95 × 105 mm"]]);
});

test("ca âm, dòng thật: không ghép khi số cột hai dòng khác nhau, hai dòng không liền nhau, nhãn hành trình của thứ khác", () => {
  // yangdong n109: dòng đường kính 7 số, dòng hành trình 4 số → không biết số nào của động cơ nào: giữ đường kính như cũ
  assert.ok(hasLine("yangdong", 109, "| Stoke(mm) | 90 | 100 | 105 | 118"));
  assert.deepEqual(one(recs("yangdong", 109).find((x) => x.model === "YD380")), { key: "bore", label: "Bore(mm)", value: "80" });
  // koten n1028: "| Bore | 150mm" rồi dòng khác, "| Stroke | 185mm" ở xa → như cũ
  assert.equal(one(recs("koten-power", 1028).find((x) => x.kind === "engine")).value, "150mm");
  // hosem n1001 (PDF hai cột xen): "| Bore (mm) | 160.00" / "| Model | 4016TAG1A" / "| Stroke (mm) | 190.00" → không ghép.
  // Từ PDF đợt 1b tờ này đọc bằng SHEET_FORMATS "hosemA", bộ đọc không lấy đường kính đứng một mình (không có ô "lỗ × hành
  // trình"): không có spec `bore` nào, và chắc chắn không có "160 × 190" ghép.
  assert.ok(fs.readFileSync(new URL("./sources/hosem-power/1001.md", import.meta.url), "utf8").includes("| Bore (mm) | 160.00"));
  assert.deepEqual(bores(recs("hosem-power", 1001).find((x) => x.kind === "engine")), []);
  // Dựng (soát #1571 / #1572 T2): ba dòng của tờ A-P2000 đưa thẳng vào bộ đọc chung — đường kính và hành trình cách nhau một
  // dòng thì không ghép (đường kính như cũ); liền nhau thì ghép (ca đối chứng).
  const vertical = (rows) => ({ id: "thu-dkht", country: "CN", status: "partial", names: { en: "Thu" }, specTables: [{ n: 101, title: "thử", header: [], rows }] });
  assert.deepEqual(bores(recs(vertical(["| Bore (mm) | 160.00", "| Engine Model | 4016TAG1A", "| Stroke (mm) | 190.00"]), 101).find((x) => x.kind === "engine")).map((x) => x.value), ["160.00"]);
  assert.deepEqual(bores(recs(vertical(["| Engine Model | 4016TAG1A", "| Bore (mm) | 160.00", "| Stroke (mm) | 190.00"]), 101).find((x) => x.kind === "engine")).map((x) => x.value), ["160.00 × 190.00"]);
  // gtl n105: "Intake Stroke (mm)" là kỳ nạp, không phải hành trình piston (nghi thì không đọc) → như cũ
  assert.ok(hasLine("gtl-power", 105, "| Intake Stroke (mm) | 100 | 103"));
  assert.deepEqual(recs("gtl-power", 105).filter((x) => x.kind === "engine").map((x) => one(x).value), ["84", "87"]);
});

// Bảng dựng từ một dòng thật (bdadl n129), chỉ đổi NHÃN cột hành trình / đường kính để thử ca âm.
const HEAD = "| 机组型号 | 输出功率 (主用/备用) | 柴油机品牌 | 发动机型号 | 缸数 | 缸径mm | 行程mm | 排量L | 机油容积L | 燃油消耗 (g/kw.h) | 机组尺寸(L×W×H) | 重量";
const ROW = "| BDA-SL500 | 450 /500 | 日本三菱 | S6R-PTA | 6 | 170 | 220 | 6 | 29.96 | ≤205 | 3600×1550×2300 | 4600";
const table = (head, row = ROW) => ({ id: "thu-dkht", country: "CN", status: "partial", names: { en: "Thu" }, specTables: [{ n: 101, title: "thử", header: [head], rows: [row] }] });
const boreOf = (head, row) => bores(recs(table(head, row), 101).find((x) => x.kind === "engine"));

test("ca âm, nhãn: số kỳ ('4 Stroke', '四冲程', 冲程数), hành trình của bơm / kỳ nạp, đường kính ống xả, đơn vị inch", () => {
  assert.equal(boreOf(HEAD)[0].value, "170 × 220", "bảng gốc");
  for (const s of ["4 Stroke", "四冲程", "Intake Stroke (mm)", "Injection pump stroke mm" /* dựng */, "Stroke (in)" /* dựng */])
    assert.deepEqual(boreOf(HEAD.replace("行程mm", s)).map((x) => x.value), ["170"], s);
  // "冲程数" là nhãn kiểu động cơ (`engType`): ô số dưới nó làm dòng lệch tiêu đề, cả dòng không đọc như trước; không ghép
  assert.deepEqual(boreOf(HEAD.replace("行程mm", "冲程数")).filter((x) => /×/.test(x.value)), []);
  // dựng: "Bore" của ống xả không phải đường kính xi lanh (đọc theo luật cũ của nhãn "bore", không ghép)
  assert.deepEqual(boreOf(HEAD.replace("缸径mm", "Exhaust pipe bore mm")).map((x) => x.value), ["170"]);
  // hai số ngoài 50–400 mm (dựng: hành trình 22) → không ghép, đường kính như cũ
  assert.deepEqual(boreOf(HEAD, ROW.replace("| 170 | 220 |", "| 170 | 22 |")).map((x) => x.value), ["170"]);
  // ô không phải một số ("220/230") → không ghép
  assert.deepEqual(boreOf(HEAD, ROW.replace("| 170 | 220 |", "| 170 | 220/230 |")).map((x) => x.value), ["170"]);
});

test("chuẩn hoá đọc được đường kính / hành trình theo thứ tự nhãn ghép, đơn vị từ nhãn hoặc ô", async () => {
  await import("../web/spec-norm.js");
  const SN = globalThis.GenbidSpecNorm;
  const n = (label, value) => SN.normalizeRecord({ kind: "engine", specs: [{ key: "bore", label, value }] }).find((x) => x.key === "bore");
  assert.deepEqual([n("缸径mm × 行程mm", "170 × 220").bore, n("缸径mm × 行程mm", "170 × 220").unit], [{ bore: 170, stroke: 220 }, "mm"]);
  assert.deepEqual([n("Bore × Stroke", "90 × 105 mm").bore, n("Bore × Stroke", "90 × 105 mm").unit], [{ bore: 90, stroke: 105 }, "mm"]);
  // không ghi đơn vị ở đâu (honny "缸径 | 行程"): thiếu đơn vị như mọi bảng một ô không ghi đơn vị, không đoán
  assert.ok(n("缸径 × 行程", "135 × 166").missing.includes("unit"));
});
