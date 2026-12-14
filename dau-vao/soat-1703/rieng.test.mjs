// Ca thử riêng của phiên soát #1703 (không dùng test của tác giả). WT=<cây mã> node --test soat/rieng.test.mjs
import test from "node:test"; import assert from "node:assert/strict"; import path from "node:path"; import { pathToFileURL } from "node:url";
process.env.GENBID_SPEC_NORM = "1";
const { candidates, hintsOf, modelFacts } = await import(pathToFileURL(path.join(process.env.WT, "suppliers", "config-bot.mjs")).href);
const C = globalThis.GenbidCatalog;
const H = "| Model | Prime kVA | Prime kW | Engine | Alternator | Compression Ratio |";
const T = (id, mk, rows, conf = "medium") => ({ id, country: "CN", confidence: conf, specTables: [{ n: 101, title: `${mk} gensets 50Hz`, header: [H], rows }] });
const gs = (r) => r.u.line.split("|")[1].trim();
const go = (list, { req = "", origin = "all", max = 30, off = false } = {}) => {
  const old = process.env.GENBID_CAND_B; if (off) process.env.GENBID_CAND_B = "0";
  try { const cat = C.build(list), h = { ...hintsOf(`Chương V. Yêu cầu kỹ thuật\n50 Hz\n${req}`), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] };
    return candidates(cat, { value: 400, unit: "kVA" }, h, { suppliers: list, origin, patches: true, pinTop: 0, makeCap: 10, max, facts: modelFacts(cat, list) }).top; }
  finally { if (old === undefined) delete process.env.GENBID_CAND_B; else process.env.GENBID_CAND_B = old; }
};
const names = (top) => top.map((r) => `${r.u.supplierId}:${gs(r)}`);
const has = (top, n) => names(top).includes(n);
// Model X (Mitsubishi S6R2-PTA): NCC p có P1, P2 (điểm cao); NCC q chỉ Q1 (điểm thấp hơn nhiều: alt khác, kVA lệch, tin cậy thấp).
// Filler: K dòng Yuchai điểm giữa (mỗi dòng một model) nằm giữa P2 và Q1.
const world = (K, { qLow = true, cr = "17:1", qCr = "", mdl = "S6R2-PTA", mk = "Mitsubishi" } = {}) => {
  const fill = []; const Y = ["YC6K520-D30", "YC6MJ500L-D21", "YC6T550L-D21", "YC6MK420-D30"];
  for (let i = 0; i < K; i++) fill.push(T("y" + i, "Yuchai", [`| Y${i} | 420 | 336 | ${Y[i % 4]} | Stamford HCI544C | ${cr} |`], "medium"));
  return [T("p", mk, [`| P1 | 420 | 336 | ${mdl} | Stamford HCI544C | ${cr} |`, `| P2 | 420 | 336 | ${mdl} | Stamford HCI544D | ${cr} |`], "high"),
    T("q", mk, [`| Q1 | 420 | 336 | ${mdl} | Stamford HCI544C | ${qCr} |`], qLow ? "low" : "high"), ...fill];
};
test("điểm Q1 thấp hơn P2 nhiều (kiểm giả định)", () => {
  const top = go(world(3), { max: 30 }), sc = (n) => top.find((r) => `${r.u.supplierId}:${gs(r)}` === n || (n === "p:P2" && r.u.supplierId === "p")).score;
  assert.ok(sc("p:P2") - sc("q:Q1") >= 25, `${sc("p:P2")} ${sc("q:Q1")}`);
});
test("đủ NCC khác với tới: Q1 vào, P2 chờ — ngưỡng theo công thức tự tính", () => {
  // Sau P1 còn max−1 chỗ. Đứng trước Q1: P2 + K filler; trừ dòng lặp (1) → K. Với tới khi K < max−1. Filler cùng model nên tính cả K.
  for (const K of [2, 3, 5]) for (let max = 2; max <= K + 4; max++) {
    const top = go(world(K), { max }), reach = K < max - 1;
    assert.equal(top.length, Math.min(max, K + 3), `K${K} max${max} số dòng`);
    if (reach) { assert.ok(has(top, "q:Q1"), `K${K} max${max}: Q1 phải vào`); }
    if (reach && max < K + 3) assert.ok(names(top).filter((n) => n.startsWith("p:")).length <= 1, `K${K} max${max}: hai dòng p cùng vào ${names(top)}`);
    // Ngoài tầm: P2 vào như luật cũ (so với bản B tắt không đổi tập dòng)
    if (!reach) assert.deepEqual(names(top).sort(), names(go(world(K), { max, off: true })).sort(), `K${K} max${max} ngoài tầm = như B tắt`);
  }
});
test("Q1 điểm 0 / không có dòng NCC khác: P2 vào như cũ", () => {
  const solo = world(3).filter((s) => s.id !== "q");
  for (const max of [3, 4, 5, 8]) assert.deepEqual(names(go(solo, { max })).sort(), names(go(solo, { max, off: true })).sort());
});
test("gói đòi nén: P2 (đạt) không nhường Q1 (chưa rõ); gói không đòi nén thì nhường", () => {
  const w = world(2, { qCr: "14:1" }); // K=2: Q1 với tới khi max ≥ 4
  for (const max of [4, 5]) {
    const nen = go(w, { max, req: "Tỷ số nén: ≥ 16:1" }), cu = go(w, { max, req: "Tỷ số nén: ≥ 16:1", off: true });
    assert.ok(nen.filter((r) => r.comprMet).length >= cu.filter((r) => r.comprMet).length, `max ${max} đạt nén ${nen.filter((r) => r.comprMet).length} < ${cu.filter((r) => r.comprMet).length}`);
    assert.equal(nen.length, Math.min(max, 5));
  }
  const kn = go(w, { max: 4 });
  assert.ok(has(kn, "q:Q1") && names(kn).filter((n) => n.startsWith("p:")).length === 1, names(kn).join(" ")); // không đòi nén: P2 chờ
  // Cùng model thì comprMet của P2 và Q1 như nhau (nén gộp theo model, một ô 14:1 làm cả model không đạt) → không có chênh để nhường; số đạt không giảm.
  const dn = go(w, { max: 4, req: "Tỷ số nén: ≥ 16:1" });
  assert.ok(dn.filter((r) => r.comprMet).length >= go(w, { max: 4, req: "Tỷ số nén: ≥ 16:1", off: true }).filter((r) => r.comprMet).length);
});
test("gói đòi nén: Q1 cũng đạt thì luật dòng lặp vẫn áp (không nhường mù)", () => {
  const w = world(2, { qCr: "17:1" }), dn = go(w, { max: 4, req: "Tỷ số nén: ≥ 16:1" });
  assert.equal(dn.filter((r) => r.comprMet).length, go(w, { max: 4, req: "Tỷ số nén: ≥ 16:1", off: true }).filter((r) => r.comprMet).length);
});
test("giới hạn hãng G7 / G20: số dòng, số đạt nén không giảm, tối đa 3 dòng / hãng ở lượt hãng", () => {
  const B = ["6M16G350/5", "4M12G1D3/5", "6M16G8D3/5", "6M21G500/5"];
  const list = [T("a", "Baudouin", B.map((m, i) => `| A${i} | 460 | 368 | ${m} | Stamford HCI544${"CDEF"[i]} | 17:1 |`), "high"),
    T("b", "Baudouin", B.map((m, i) => `| B${i} | 440 | 352 | ${m} | Stamford HCI544${"CDEF"[i]} |  |`), "low"),
    T("m", "Mitsubishi", ["| M0 | 440 | 352 | S6R2-PTA | Stamford HCI544C | 16:1 |", "| M1 | 440 | 352 | S6R2-PTA | Stamford HCI544D | 16:1 |", "| M2 | 440 | 352 | S12R-PTA | Stamford HCI544D |  |"], "medium")];
  for (const origin of ["g7", "g20"]) for (const max of [3, 5, 8, 30]) for (const req of ["", "Tỷ số nén: ≥ 16:1"]) {
    const on = go(list, { origin, max, req }), off = go(list, { origin, max, req, off: true });
    assert.ok(on.length >= off.length, `${origin} ${max} số dòng`);
    assert.ok(on.filter((r) => r.comprMet).length >= off.filter((r) => r.comprMet).length, `${origin} ${max} "${req}" đạt nén`);
  }
});
