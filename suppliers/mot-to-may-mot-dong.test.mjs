// node --test suppliers/mot-to-may-mot-dong.test.mjs — bước ứng viên (`candidates`), điều phối 13/12/2026 (fg-wilson-sua câu 1, 2;
// soát #1620 mục 3): (1) dòng bảng web không ghi đầu phát + tờ PDF cùng tổ máy là MỘT chỗ; (2) dung tích tính từ đường kính ×
// hành trình × số xi lanh so với ngưỡng HSMT theo số chữ số thập phân của ngưỡng (roundCompat), không dung sai %.
import test from "node:test";
import assert from "node:assert/strict";
import { candidates, hintsOf, cnSuppliers, oneSetRows, powerAgree, catalogMd, WEB_60_NAME } from "./config-bot.mjs";

process.env.GENBID_STD_ENGINE = "0";
const C = globalThis.GenbidCatalog;
const free = (text = "") => ({ ...hintsOf(`Chương V. Yêu cầu kỹ thuật\n${text}`), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] });
const WEB = "| Model | Prime kVA | Prime kW | Engine |", SHEET = "| Model | Prime kVA | Prime kW | Engine | Alternator |";
// Một NCC: bảng web n101 (không cột đầu phát) + "tờ PDF" n1006 (đánh dấu sheetParts như partsRecords của catalog.js).
const sup = (tables) => ({ id: "ncc-a", country: "GB", confidence: "high", specTables: tables });
const web = (rows, title = "Diesel gensets 50Hz", n = 101) => ({ n, title, header: [WEB], rows });
const sheet = (rows, title = "P12-1S datasheet 50Hz", n = 1006) => ({ n, title, header: [SHEET], rows });
function run(tables, { sheets = [1006], hints = free(), cap = { value: 12, unit: "kVA" } } = {}) {
  const list = [sup(tables)], cat = C.build(list);
  for (const e of cat.engines) for (const u of e.uses) if (sheets.includes(u.n)) u.sheetParts = true;
  return { ...candidates(cat, cap, hints, { suppliers: list }), cat, list, cap, hints };
}
const tops = (r) => r.top.map((x) => `${x.u.n}:${x.a?.model || x.u.other || "-"}`).sort();

test("web không ghi đầu phát + tờ PDF cùng tổ máy / động cơ / tần số / công suất: một chỗ, giữ dòng điểm cao, điểm không đổi", () => {
  const T = [web(["| P12-1S | 12 | 9.6 | 403A-11G1 |"]), sheet(["| P12-1S | 12 | 9.6 | 403A-11G1 | FGL10031 |"])];
  const r = run(T), base = run(T, { sheets: [] });
  // Không đánh dấu tờ (đường cũ): hai chỗ.
  assert.deepEqual(tops(base), ["1006:FGL10031", "101:-"]);
  assert.deepEqual(tops(r), ["1006:FGL10031"]);
  const kept = r.top[0], old = base.top.find((x) => x.u.n === 1006);
  assert.equal(kept.score, old.score);
  assert.equal(kept.sameSet.length, 1);
  assert.equal(kept.sameSet[0].u.n, 101);
  assert.equal(kept.sameSet[0].a, null); // dòng giữ đã có đầu phát
  assert.ok(kept.why.some((w) => /cùng tổ máy P12-1S với dòng bảng n 101/.test(w)));
  // `all` vẫn đủ hai dòng.
  assert.equal(r.all.length, 2);
});

test("dòng giữ là dòng không ghi đầu phát (điểm cao hơn): nhận đầu phát của tờ, kèm nguồn đúng dòng tờ; điểm không đổi", () => {
  const T = [web(["| P12-1S | 12 | 9.6 | 403A-11G1 |"]), sheet(["| P12-1S | 12 | 9.6 | 403A-11G1 | FGL10031 |"])];
  const r = run(T, { sheets: [] }), web0 = r.all.find((x) => x.u.n === 101), sh0 = r.all.find((x) => x.u.n === 1006);
  sh0.u = { ...sh0.u, sheetParts: true };
  // Dòng web đứng trước (vd. HSMT nêu đích danh tổ máy theo chữ của bảng web).
  const rows = [{ ...web0, score: sh0.score + 1, why: [] }, { ...sh0, why: [] }];
  const gone = oneSetRows(rows);
  assert.deepEqual([...gone].map((x) => x.u.n), [1006]);
  assert.equal(rows[0].score, sh0.score + 1);
  assert.equal(rows[0].sameSet[0].a.model, "FGL10031");
  assert.equal(rows[0].sameSet[0].u.n, 1006);
  assert.equal(rows[0].sameSet[0].u.line, "| P12-1S | 12 | 9.6 | 403A-11G1 | FGL10031 |");
  assert.ok(rows[0].why.some((w) => /với dòng tờ PDF n 1006 của NCC: tính một chỗ; bổ sung từ dòng đó: đầu phát FGL10031/.test(w)));
});

test("catalogMd: dòng giữ in dòng cùng tổ máy đã gộp kèm supplierId / n / chữ dòng", () => {
  const list = [sup([web(["| P12-1S | 12 | 9.6 | 403A-11G1 |"]), sheet(["| P12-1S | 12 | 9.6 | 403A-11G1 | FGL10031 |"])])], cat = C.build(list);
  for (const e of cat.engines) for (const u of e.uses) if (u.n === 1006) u.sheetParts = true;
  const { md } = catalogMd(cat, { value: 12, unit: "kVA" }, free(), { suppliers: list });
  assert.match(md, /cùng tổ máy, dòng bảng khác của NCC \(một chỗ\): supplierId: ncc-a, n: 101/);
  assert.match(md, /\| P12-1S \| 12 \| 9\.6 \| 403A-11G1 \|$/m);
  assert.equal((md.match(/^### \d+\./gm) || []).length, 1);
});

test("tên đôi fg-wilson (sua-ncc-1512 mục 8, Khoa duyệt 15/12/2026): web 'P1250-1M / P1250-1' + tờ 'P1250-1M' cùng động cơ, công suất: một chỗ; không vế nào trùng / NCC khác / công suất khác: giữ riêng", () => {
  const T = [web(["| P12-1S | 12 | 9.6 | 403A-11G1 |"]), sheet(["| P12-1S | 12 | 9.6 | 403A-11G1 | FGL10031 |"])];
  const r = run(T, { sheets: [] }), w = r.all.find((x) => x.u.n === 101), s = r.all.find((x) => x.u.n === 1006);
  const rowsOf = (webName, sheetName, id = "fg-wilson", wp = w.u.power) => [
    { ...w, u: { ...w.u, supplierId: id, genset: webName, power: wp }, why: [] },
    { ...s, u: { ...s.u, supplierId: id, genset: sheetName, sheetParts: true }, why: [] }];
  const gone = (rows) => [...oneSetRows(rows)].map((x) => x.u.n);
  // trùng đúng một vế (vế đầu hay vế sau): một chỗ
  const rows = rowsOf("P1250-1M / P1250-1", "P1250-1M");
  assert.equal(gone(rows).length, 1);
  const kept = rows.find((x) => x.sameSet);
  assert.ok(kept && /cùng tổ máy/.test(kept.why.join(" ")));
  assert.equal(oneSetRows(rowsOf("P2000-3M / P2000-3", "P2000-3")).size, 1);
  // không vế nào trùng, NCC khác (không trong danh sách), công suất khác: giữ riêng
  assert.equal(oneSetRows(rowsOf("P1250-1M / P1250-1", "P1100-1M")).size, 0);
  assert.equal(oneSetRows(rowsOf("P1250-1M / P1250-1", "P1250-1M", "ncc-a")).size, 0);
  assert.equal(oneSetRows(rowsOf("P1250-1M / P1250-1", "P1250-1M", "fg-wilson", { prime: { kVA: 13, kW: 10.4 } })).size, 0);
  // cả hai vế đều có tờ (hai tờ khác tên): không biết vế nào, giữ riêng dòng web
  const two = [...rowsOf("P1250-1M / P1250-1", "P1250-1M"), { ...s, u: { ...s.u, supplierId: "fg-wilson", genset: "P1250-1", n: 1007, sheetParts: true }, why: [] }];
  assert.ok(![...oneSetRows(two)].some((x) => x.u.n === 101) && !two[0].sameSet);
});

test("KHÔNG gộp: hai bên ghi hai đầu phát khác nhau (hai cấu hình thật)", () => {
  const W2 = "| Model | Prime kVA | Prime kW | Engine | Alternator |";
  const r = run([{ n: 101, title: "Diesel gensets 50Hz", header: [W2], rows: ["| P12-1S | 12 | 9.6 | 403A-11G1 | S0L1-P1 |"] }, sheet(["| P12-1S | 12 | 9.6 | 403A-11G1 | FGL10031 |"])]);
  assert.deepEqual(tops(r), ["1006:FGL10031", "101:S0L1-P1"]);
  assert.ok(r.top.every((x) => !x.sameSet));
});

test("KHÔNG gộp: công suất khác nhau", () => {
  const r = run([web(["| P12-1S | 12 | 9.6 | 403A-11G1 |"]), sheet(["| P12-1S | 13 | 10.4 | 403A-11G1 | FGL10031 |"])]);
  assert.deepEqual(tops(r), ["1006:FGL10031", "101:-"]);
});

test("KHÔNG gộp: tần số khác nhau", () => {
  const r = run([web(["| P12-1S | 12 | 9.6 | 403A-11G1 |"], "Diesel gensets 60Hz"), sheet(["| P12-1S | 12 | 9.6 | 403A-11G1 | FGL10031 |"])]);
  assert.deepEqual(r.all.map((x) => x.u.freq).sort(), [50, 60]);
  assert.deepEqual(tops(r), ["1006:FGL10031", "101:-"]);
});

test("bảng web không ghi tần số, tờ ghi 50 Hz: không mâu thuẫn → một chỗ", () => {
  const r = run([web(["| P12-1S | 12 | 9.6 | 403A-11G1 |"], "Diesel gensets"), sheet(["| P12-1S | 12 | 9.6 | 403A-11G1 | FGL10031 |"])]);
  assert.deepEqual(r.all.map((x) => x.u.freq ?? null).sort(), [50, null]);
  assert.deepEqual(tops(r), ["1006:FGL10031"]);
});

test("khác nhóm xếp (máy 60 Hz / trái câu đồng bộ xếp sau): gộp khi dòng giữ (điểm cao hơn) ở nhóm SAU; KHÔNG gộp khi dòng giữ ở nhóm trước", () => {
  const T = [web(["| P12-1S | 12 | 9.6 | 403A-11G1 |"]), sheet(["| P12-1S | 12 | 9.6 | 403A-11G1 | FGL10031 |"])];
  const r = run(T, { sheets: [] }), w = r.all.find((x) => x.u.n === 101), s = r.all.find((x) => x.u.n === 1006);
  const late = (x) => (x.u.n === 1006 ? 1 : 0);
  // Tờ điểm cao hơn, ở nhóm sau (như fg-wilson P250-5 trái câu đồng bộ, pauway PWY4500-60): dòng web xếp trước nhưng rời, giữ dòng tờ.
  const rows = [{ ...w, why: [] }, { ...s, u: { ...s.u, sheetParts: true }, why: [] }];
  assert.ok(s.score > w.score);
  assert.deepEqual([...oneSetRows(rows, late)].map((x) => x.u.n), [101]);
  // Dòng web điểm cao hơn mà ở nhóm trước: giữ nó sẽ che máy 60 Hz / trái câu của tờ → không gộp.
  const rows2 = [{ ...w, score: s.score + 5, why: [] }, { ...s, u: { ...s.u, sheetParts: true }, why: [] }];
  assert.equal(oneSetRows(rows2, late).size, 0);
  assert.deepEqual([...oneSetRows(rows2)].map((x) => x.u.n), [1006]);
});

test("khác nhóm xếp: chỉ gộp khi bảng web ghi Hz hoặc tên tổ máy web có hậu tố 60 / -6 (kaihua KH-24GF không gộp)", () => {
  const T = [web(["| P12-1S | 12 | 9.6 | 403A-11G1 |"]), sheet(["| P12-1S | 12 | 9.6 | 403A-11G1 | FGL10031 |"])];
  const r = run(T, { sheets: [] }), w = r.all.find((x) => x.u.n === 101), s = r.all.find((x) => x.u.n === 1006);
  // Dòng tờ là máy 60 Hz xếp sau (HSMT không nêu tần số); cả hai dòng cùng tên tổ máy `g`.
  const late = (x) => (x.u.n === 1006 ? 1 : 0), is60 = (x) => x.u.n === 1006;
  const rowsOf = (g, freq) => [{ ...w, u: { ...w.u, genset: g, freq }, why: [] }, { ...s, u: { ...s.u, genset: g, freq: 60, sheetParts: true }, why: [] }];
  // Bảng web không ghi Hz, tên không hậu tố 60: không gộp vào tờ 60 Hz.
  assert.equal(oneSetRows(rowsOf("KH-24GF", null), late, is60).size, 0);
  // Tên có hậu tố 60 / -6, hoặc bảng web ghi Hz: gộp.
  for (const g of ["PWY900-60", "HC34GF60", "P13.5-6"]) assert.equal(oneSetRows(rowsOf(g, null), late, is60).size, 1, g);
  assert.equal(oneSetRows(rowsOf("KH-24GF", 60), late, is60).size, 1);
  // Khác nhóm xếp chỉ vì câu đồng bộ thương hiệu (không phải 60 Hz: pauway PWP165, fg-wilson P250-5): gộp, không cần Hz / hậu tố.
  assert.equal(oneSetRows(rowsOf("PWP165", null).map((x) => ({ ...x, u: { ...x.u, freq: null } })), late, () => false).size, 1);
  // Cùng nhóm xếp: điều kiện này không áp.
  assert.equal(oneSetRows(rowsOf("KH-24GF", null)).size, 1);
  // Số cỡ kết thúc bằng 60 không phải hậu tố 60 Hz: không gộp.
  for (const g of ["PWP60", "HC-60", "P160", "GF-360", "KP-6"]) assert.equal(oneSetRows(rowsOf(g, null), late, is60).size, 0, g);
});

test("WEB_60_NAME: hậu tố 60 / -6 phải đứng sau số cỡ", () => {
  for (const g of ["PWY900-60", "HC34GF60", "P13.5-6", "PWY4500-60", "P13.5 60", "PWC275D-60", "PWY110D-60", "PWY2500TF-60", "HC-10GF-60"]) assert.ok(WEB_60_NAME.test(g), g);
  for (const g of ["PWP60", "HC-60", "P160", "GF-360", "KP-6", "GF360", "HC-160"]) assert.ok(!WEB_60_NAME.test(g), g);
});

test("KHÔNG gộp: khác tên tổ máy, hoặc hai dòng cùng là bảng web (không có tờ PDF)", () => {
  assert.deepEqual(tops(run([web(["| P12-1S | 12 | 9.6 | 403A-11G1 |"]), sheet(["| P12-2S | 12 | 9.6 | 403A-11G1 | FGL10031 |"])])), ["1006:FGL10031", "101:-"]);
  assert.deepEqual(tops(run([web(["| P12-1S | 12 | 9.6 | 403A-11G1 |"]), sheet(["| P12-1S | 12 | 9.6 | 403A-11G1 | FGL10031 |"])], { sheets: [] })), ["1006:FGL10031", "101:-"]);
});

test("powerAgree: lệch ≤ 0,5, hoặc ≤ 1 và ≤ 1 %; mức một bên ghi không mâu thuẫn", () => {
  assert.ok(powerAgree({ prime: { kVA: 12, kW: 9.6 } }, { prime: { kVA: 12, kW: 9.6 } }));
  // pauway: tờ làm tròn số nguyên, bảng web ghi số lẻ (soát #1637 câu 1).
  assert.ok(powerAgree({ prime: { kW: 7 } }, { prime: { kW: 7.2 } })); // PWP10
  assert.ok(powerAgree({ prime: { kW: 13 } }, { prime: { kW: 13.2 } })); // PWP17
  assert.ok(powerAgree({ prime: { kW: 26 } }, { prime: { kW: 26.4 } })); // PWP33
  assert.ok(powerAgree({ prime: { kW: 24, kVA: 22 } }, { prime: { kW: 24.09, kVA: 21.9 } })); // PWP30
  assert.ok(powerAgree({ prime: { kW: 18 } }, { prime: { kW: 17.6 } })); // PWY22
  assert.ok(powerAgree({ prime: { kVA: 38 } }, { prime: { kVA: 37.5 } })); // PWY40
  assert.ok(powerAgree({ prime: { kW: 9.6 } }, { prime: { kW: 10 } }));
  assert.ok(!powerAgree({ prime: { kW: 9.4 } }, { prime: { kW: 10 } }));
  assert.ok(powerAgree({ standby: { kVA: 4538, kW: 3630 } }, { standby: { kVA: 4537, kW: 3630 } })); // pauway: 3630 / 0,8 = 4537,5
  assert.ok(powerAgree({ prime: { kVA: 12 } }, { standby: { kVA: 13.2 } }));
  assert.ok(!powerAgree({ prime: { kVA: 12 } }, { prime: { kVA: 13 } }));
  assert.ok(!powerAgree({ prime: { kVA: 15 } }, { prime: { kVA: 12.5 } })); // fg-wilson P13.56 tờ ↔ web
  assert.ok(!powerAgree({ standby: { kW: 880 } }, { standby: { kW: 900 } }));
});

// ---- (2) calcL ----
const geo = (eng, cyl, bs, kva = 700) => {
  const list = [{ id: "g-a", country: "CN", confidence: "high", specTables: [{ n: 101, title: "Gensets 50Hz", header: ["| Model | Prime kVA | Prime kW | Engine | Alternator | Cylinders | Bore*Stroke (mm) |"], rows: [`| G-1 | ${kva} | ${kva * 0.8} | ${eng} | NFS5-F | ${cyl} | ${bs} |`] }] }];
  return (min) => {
    const { top, dropped } = candidates(C.build(list), { value: kva, unit: "kVA" }, free(`Dung tích xi lanh ≥ ${min} lít`), { suppliers: list, origin: "cn", cn: cnSuppliers(list) });
    return [...top, ...dropped].find((x) => x.u.supplierId === "g-a");
  };
};

test("calcL: 16 × 160 × 190 = 61,1227 L đạt ≥ 61,123 L (ba chữ số thập phân của ngưỡng); dưới ngưỡng ở số chữ số đó thì loại", () => {
  const at = geo("5016-E61TRG3", 16, "160*190");
  for (const min of ["61.123", "61.12", "61.1", "61"]) assert.ok(!(at(min).ruled || []).includes("disp"), min);
  for (const min of ["61.124", "61.13", "61.2", "62"]) {
    const x = at(min);
    assert.deepEqual(x.ruled, ["disp"], min);
    assert.match(x.why.join(" "), new RegExp(`dung tích 61\\.12 L < ${min.replace(".", "\\.")} L`), min);
  }
});

test("calcL KHÔNG nới thành dung sai %: làm tròn ra đúng ngưỡng mà lệch > 1 % (như roundCompat) vẫn loại", () => {
  // 4 × 95 × 127 = 3,6 L: làm tròn số nguyên ra 4 nhưng lệch 10 % → dưới ≥ 4 L.
  assert.deepEqual(geo("N495ZD", 4, "95*127", 30)("4").ruled, ["disp"]);
  // 4 × 100 × 126,4 = 3,971 L: làm tròn số nguyên ra 4, lệch 0,7 % → đạt ≥ 4 L; ≥ 4.0 cũng vậy; ≥ 3.98 (hai chữ số: 3,97) loại.
  const at = geo("N4100ZD", 4, "100*126.4", 30);
  assert.ok(!(at("4").ruled || []).includes("disp"));
  assert.deepEqual(at("3.98").ruled, ["disp"]);
});
