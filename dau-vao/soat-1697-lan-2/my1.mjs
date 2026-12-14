// soát độc lập #1697 lần 2: ca thử tự viết. usage: node my1.mjs <repo root>
process.env.GENBID_STD_ENGINE = "0"; process.env.GENBID_STD_CTL = "0";
import { pathToFileURL } from "node:url";
import path from "node:path";
const root = process.argv[2];
const B = await import(pathToFileURL(path.join(root, "suppliers/config-bot.mjs")).href);
const withFlag = (v, fn) => { const was = process.env.GENBID_COMPOSED; process.env.GENBID_COMPOSED = v; try { return fn(); } finally { if (was === undefined) delete process.env.GENBID_COMPOSED; else process.env.GENBID_COMPOSED = was; } };
const rt = (model, rows, supplierId, n, phase = 3) => rows.map(([volt, kVA, hz = 50]) => ({ part: "alternator", hz, duty: "Cont.", phase, rise: "H 125/40 °C", volt, kVA, lines: [`| ${model} | ${volt} | ${kVA}`], supplierId, n, model, url: "u" }));
const RT = { alt: new Map([
  ["A395", rt("AA 39.5", [[380, 39.5], [400, 40]], "mk", 1)],
  ["A40", rt("AB 40", [[380, 40], [400, 40]], "mk", 2)],
  ["A43", rt("AC 43", [[380, 43], [400, 43]], "mk", 3)],
  ["A46", rt("AD 46", [[380, 46], [400, 46]], "mk", 4)],
  ["A455", rt("AE 45.5", [[380, 45.5], [400, 46.5]], "mk", 5)],
  ["A50", rt("AF 50", [[380, 50], [400, 50]], "mk", 6)],
  ["A55", rt("AG 55", [[380, 55], [400, 55]], "mk", 7)],
  ["A518", rt("AH 51.8", [[380, 51.8], [400, 51.8]], "mk", 8)],
  ["A515", rt("AI 51.5", [[380, 51.5], [400, 51.5]], "mk", 9)],
  ["A545", rt("AJ 54.5", [[380, 54.5], [400, 54.5]], "mk", 10)],
]), attr: new Map() };
const SUP = [{ id: "mk", role: "alternator_maker" }];
const sheet = (n, kva) => ({ supplierId: "mk", n, label: "Continuous cấp H 125 K / 40 °C, 50 Hz, 3 pha, 380 / 400 V", kva, lines: [] });
const mk = (model, n, kva) => ({ model, make: "Mk", src: { kind: "maker", supplierId: "mk", n, url: "u", lines: [] }, fromMaker: true, kva, rating: "x", options: [], sheet: sheet(n, kva) });
const off = (model, n) => ({ model, make: "Mk", src: { kind: "catalog", supplierId: "x", n, line: `| G | ${model} |` }, sheet: sheet(n, 0) });
const M = { 395: mk("AA 39.5", 1, 39.5), 40: mk("AB 40", 2, 40), 43: mk("AC 43", 3, 43), 46: mk("AD 46", 4, 46), 50: mk("AF 50", 6, 50), 55: mk("AG 55", 7, 55), 518: mk("AH 51.8", 8, 51.8), 515: mk("AI 51.5", 9, 51.5) };
const mkReqs = (kva = 40, extra = []) => B.altReqsOf([{ item: "Công suất đầu phát", requirement: `Công suất liên tục ≥ ${kva} kVA` }, { item: "Tần số", requirement: "50 Hz" }, { item: "Điện áp", requirement: "380/220V – 400/230V" }, ...extra]);
const U = (power, extra = {}) => ({ supplierId: "s", n: 5, line: "| G1 | E1 |", genset: "G1", power, freq: 50, other: null, ...extra });
const cfg = (alt = null) => ({ rank: 4, genset: { model: "G1", src: { kind: "catalog", supplierId: "s", n: 5, line: "| G1 | E1 |" } }, engine: { model: "E1", make: "Yanmar", src: { kind: "catalog", supplierId: "s", n: 5, line: "| G1 | E1 |" } },
  alternator: alt, checks: [{ item: "Công suất đầu phát", part: "alternator", status: "met", offered: "agent" }, { item: "Công suất", part: "genset", status: "unclear" }], gaps: [] });
const run = (u, alt, list, { reqs = mkReqs(), cap = { value: 40, unit: "kVA" }, flag = "1", suppliers = SUP, hsmtText = "" } = {}) => {
  const r = { requirements: reqs, configs: [cfg(alt)] }, built = { engines: [{ key: "E1", model: "E1", make: "Yanmar", uses: [u] }], alternators: [] }, problems = [];
  withFlag(flag, () => B.makerAltFix(r, { suppliers, RT, built, rowOf: () => u, cap, problems, hsmtText, ...(list !== undefined ? { altFill: list } : {}) }));
  return { r, c: r.configs[0], problems };
};
const pick = (m) => ({ model: m.model, make: m.make, src: { ...m.src } });
let bad = 0;
const show = (name, got, ok, extra = "") => { if (!ok) bad++; console.log(`${ok ? "OK  " : "FAIL"} ${name}: ${got}${extra ? " | " + extra : ""}`); };
const need = (c) => c.alternator?.model ?? null;
const kvaOf = (c) => c.alternator ? (c.alternator.altFill?.sheet?.kva ?? c.alternator.kva ?? "?") : null;

// 1. AI đặt
for (const [kva, m, wantNot] of [[43, 395, "AA 39.5"], [43, 40, "AB 40"], [46, 43, "AC 43"], [40, 395, "AA 39.5"]]) {
  const u = U({ prime: { kVA: kva } });
  const { c, problems } = run(u, pick(M[m]), [M[395], M[40], M[43], M[46], M[50]]);
  show(`1 AI đặt ${M[m].model} cho dòng ${kva}`, `${need(c)} (${kvaOf(c)})`, need(c) !== wantNot && (!c.alternator || kvaOf(c) >= kva), problems.join(" / "));
}
// 1b. AI đặt tờ hãng dưới số sau suy giảm / sheet.derated
{ const m = { ...M[43], sheet: { ...M[43].sheet, derated: 38 } }; const { c } = run(U({ prime: { kVA: 43 } }), pick(m), [m, M[46]]); show("1b AI đặt AC 43 có derated 38", `${need(c)} (${kvaOf(c)})`, need(c) !== "AC 43"); }
// 1c. AI đặt đầu phát NCC chào (offered) trong danh sách, tờ hãng 39.5 ở 380 / 40 ở 400, dòng cần 40
{ const o = off("AA 39.5", 1); const { c } = run(U({ prime: { kVA: 40 } }), pick(o), [o, M[43]]); show("1c AI đặt offered AA 39.5 dòng 40", `${need(c)}`, need(c) !== "AA 39.5"); }
// 1d. AI đặt đầu phát NGOÀI danh sách (không phải tờ hãng) trên dòng không ghi đầu phát, dưới mức dòng
{ const o = off("AA 39.5", 1); const { c, problems } = run(U({ prime: { kVA: 43 } }), pick(o), [M[43], M[46]]); show("1d AI đặt offered NGOÀI danh sách AA 39.5 dòng 43", `${need(c)} (${kvaOf(c)})`, need(c) !== "AA 39.5", problems.join(" / ")); }
// 1e. AI đặt tờ hãng ngoài danh sách
{ const { c } = run(U({ prime: { kVA: 43 } }), pick(M[395]), [M[43], M[46]]); show("1e AI đặt maker NGOÀI danh sách AA 39.5 dòng 43", `${need(c)} (${kvaOf(c)})`, need(c) !== "AA 39.5"); }
// 1f. không có alt-fill (altFill undefined) mà AI đặt
{ const { c } = run(U({ prime: { kVA: 43 } }), pick(M[395]), undefined); show("1f altFill=undefined AI đặt AA 39.5 dòng 43", `${need(c)} (${kvaOf(c)})`, need(c) !== "AA 39.5"); }
// 2. altAuto: code chọn, danh sách có cả ứng viên thấp
for (const [pw, kva, list] of [[{ prime: { kVA: 43 } }, 43, [M[395], M[40], M[43], M[46]]], [{ prime: { kVA: 40 } }, 40, [M[395], M[40]]], [{ standby: { kVA: 46 } }, 46, [M[43], M[46], M[50]]]]) {
  const { c } = run(U(pw), null, list); show(`2 altAuto ${JSON.stringify(pw)}`, `${need(c)} (${kvaOf(c)})`, !c.alternator || kvaOf(c) >= kva);
}
// 2b. makerAlts / more: danh sách rỗng
{ const { c } = run(U({ prime: { kVA: 43 } }), null, []); show("2b altFill=[] dòng 43 (more từ makerAlts)", `${need(c)} (${kvaOf(c)})`, !c.alternator || kvaOf(c) >= 43, c.gaps.join(" / ")); }
{ const { c } = run(U({ prime: { kVA: 43 } }), null, [M[395]]); show("2c altFill chỉ có 39.5 dòng 43", `${need(c)} (${kvaOf(c)})`, !c.alternator || kvaOf(c) >= 43, c.gaps.join(" / ")); }
// 3. chỉ dự phòng
{ const { c } = run(U({ standby: { kVA: 46 } }), null, [M[43], M[46]]); show("3 chỉ standby 46", `${need(c)} (${kvaOf(c)})`, kvaOf(c) === 46 || kvaOf(c) >= 46); }
{ const { c } = run(U({ standby: { kVA: 46 } }), pick(M[43]), [M[43], M[46]]); show("3b chỉ standby 46, AI đặt 43", `${need(c)} (${kvaOf(c)})`, !c.alternator || kvaOf(c) >= 46); }
// 4. chỉ kW
for (const [kw, spec, want] of [[44, [], 55], [44, [{ key: "pf", value: "0,85" }], 55], [44, [{ key: "pf", value: "1" }], 55], [44, [{ key: "pf", value: "0,75" }], 58.7], [41.5, [], 51.9]]) {
  const u = U({ prime: { kW: kw } }, { specs: spec }), { c } = run(u, null, [M[43], M[46], M[50], M[515], M[518], M[55]]);
  show(`4 kW ${kw} pf ${spec[0]?.value ?? "-"} cần ≥ ${want}`, `${need(c)} (${kvaOf(c)})`, !c.alternator || kvaOf(c) >= want - 0.05, c.gaps.join(" / ").slice(0, 160));
}
{ const u = U({ prime: { kW: 44 } }, { specs: [{ key: "pf", value: "0,85" }] }), { c } = run(u, pick(M[50]), [M[43], M[50], M[55]]); show("4b kW 44 pf .85, AI đặt 50 (<55)", `${need(c)} (${kvaOf(c)})`, !c.alternator || kvaOf(c) >= 55); }
// 5. không ghi công suất
{ const u = U(null), { c } = run(u, null, [M[395], M[40], M[43]]); show("5 không ghi công suất, HSMT 40", `${need(c)} (${kvaOf(c)})`, !c.alternator || kvaOf(c) >= 40, c.gaps.join(" / ").slice(0, 200)); }
{ const u = U(null), { c } = run(u, pick(M[395]), [M[395], M[40], M[43]]); show("5b không ghi công suất, AI đặt 39.5", `${need(c)} (${kvaOf(c)})`, !c.alternator || kvaOf(c) >= 40, c.gaps.join(" / ").slice(0, 200)); }
{ const u = U({}), { c } = run(u, pick(M[40]), [M[395], M[40], M[43]]); show("5c power {} AI đặt 40", `${need(c)} (${kvaOf(c)})`, !c.alternator || kvaOf(c) >= 40, c.gaps.join(" / ").slice(0, 200)); }
// 6. HSMT 1 pha
{ const u = U({ prime: { kVA: 43 } }, { phase: 1 }); const reqs = mkReqs(40, [{ item: "Số pha", requirement: "1 pha" }]); const { c, problems } = run(u, pick(M[43]), [M[43]], { reqs, hsmtText: "máy phát điện 1 pha" }); show("6 HSMT 1 pha, AI đặt AC 43", `${need(c)}`, true, `${problems.join(" / ")} | ${c.gaps.join(" / ")}`); }
// 7. HSMT đòi hãng
{ const reqs = mkReqs(40, [{ item: "Hãng đầu phát", requirement: "Stamford hoặc tương đương" }]); const { c } = run(U({ prime: { kVA: 43 } }), null, [M[43]], { reqs }); show("7 HSMT hãng Stamford, list chỉ Mk", `${need(c)}`, true, c.gaps.join(" / ").slice(0, 200)); }
const reqs2 = mkReqs(40, [{ item: "Nhãn hiệu đầu phát", requirement: "Stamford" }]);
{ const { c } = run(U({ prime: { kVA: 43 } }), pick(M[43]), [M[43]], { reqs: reqs2 }); show("7b AI đặt Mk khi HSMT đòi Stamford", `${need(c)}`, true, c.gaps.join(" / ").slice(0, 200)); }
console.log(bad ? `FAIL ${bad}` : "tất cả OK");
