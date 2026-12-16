// node --test suppliers/model-makes.test.mjs — MODEL_MAKES của web/catalog.js (Khoa duyệt 08/12/2026 cả 3 câu của
// nghiem-thu/gan-hang-2.md, nhánh dieu-phoi): hãng có nguồn NGOÀI bảng cho model "(chưa rõ hãng)", mức A + B.
// Mỗi mục phải có y chữ trong sources/<id>/<n>.md ở đúng số dòng ghi; chỉ áp khi khoá chưa có hãng; nhãn riêng của NCC hiện
// "(nhãn riêng của NCC)"; tên hãng không có trong ENGINE_BRANDS / ALT_BRANDS không cho xuất xứ. Dữ liệu thật: suppliers/cn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";
import { madeChecks } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const L = C.MODEL_MAKES;
const root = new URL("./", import.meta.url);
const dir = new URL("./cn/", import.meta.url);
const all = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(new URL(f, dir), "utf8")));
const byId = new Map(all.map((s) => [s.id, s]));
const files = new Map();
const lines = (id, n) => {
  const p = new URL(`./sources/${id}/${n}.md`, root);
  if (!files.has(p.href)) files.set(p.href, fs.existsSync(p) ? fs.readFileSync(p, "utf8").split(/\r?\n/) : null);
  return files.get(p.href);
};
// Mã có trong chữ: 1–4 từ liền nhau cùng ô ra đúng khoá, hoặc chuỗi mã không dính chữ Latin / số hai bên ("发动机型号：KM292FE").
const hasModel = (text, model) => {
  const key = C.keyOf(model);
  for (const cell of text.split("|")) {
    const w = cell.split(/\s+/).filter(Boolean);
    for (let i = 0; i < w.length; i++) for (let j = i; j < Math.min(w.length, i + 4); j++) if (C.keyOf(w.slice(i, j + 1).join(" ")) === key) return true;
  }
  const N = text.normalize("NFKC").toUpperCase(), M = model.normalize("NFKC").toUpperCase();
  for (const v of new Set([M, M.replace(/\s+/g, "")])) { let i = -1; while ((i = N.indexOf(v, i + 1)) >= 0) if (!/[A-Z0-9]/.test(N[i - 1] || " ") && !/[A-Z0-9]/.test(N[i + v.length] || " ")) return true; }
  return false;
};
// Chữ hãng trong câu trích: biểu thức của ENGINE_BRANDS / ALT_BRANDS khi tên có trong danh sách, không thì đúng chữ tên.
// "Kaipu" là tên báo cáo gan-hang-2 dùng cho chữ "凯普" (không phải gộp hai hãng).
const ALIAS = { Kaipu: /凯普|kaipu/i };
const hasMake = (text, kind, name) => {
  const re = ALIAS[name] || ((kind === "e" ? C.ENGINE_BRANDS : C.ALT_BRANDS).find(([, n]) => n === name) || [])[0];
  return re ? re.test(text) : text.toLowerCase().includes(name.toLowerCase());
};
const MAKER_ROLE = { e: "engine_maker", a: "alternator_maker" };
const OWN = [["comler-power", "康姆勒"], ["kingway-power", "Kingway"], ["voltgent", "RAYWIN"]];

test("danh sách: 615 mục, mức A / B, mỗi model một mục", () => {
  // 616 → 615: gỡ "BFM3" (mecca-n5001-tiep C3: khoá BFM3 chỉ có từ dòng bảng mecca cắt đuôi mã, nay là BFM3 G1 / G2 / G3).
  assert.equal(L.length, 615);
  // soát #1369 (08/12/2026): R504 là ký hiệu bản vẽ, C13 là động cơ Caterpillar của cat-tianjin, "SDEC Engine Model" là nhãn khuôn mẫu
  for (const [k, m] of [["a", "R-50-4"], ["e", "C13"], ["e", "YC6C935N-D30"]]) assert.equal(L.some((r) => r[0] === k && C.keyOf(r[1]) === C.keyOf(m)), false, m);
  // câu trích nêu lựa chọn / hãng thứ hai ("Honda or LT420", "Stamford/SURIRELLA 274K") không phải căn cứ hãng
  const alt = L.filter((r) => [].concat(r[7]).some((q) => /\bor\b|或|\/\s*SURIRELLA/i.test(q)));
  assert.deepEqual(alt.map((r) => r[1]), []);
  assert.ok(L.every((r) => (r[0] === "e" || r[0] === "a") && (r[6] === "A" || r[6] === "B")));
  const keys = L.map((r) => `${r[0]}|${C.keyOf(r[1])}`);
  assert.equal(new Set(keys).size, keys.length);
});

test("mỗi mục có y chữ ở đúng dòng của tệp nguồn, dòng có mã, mức A có chữ hãng", () => {
  const bad = [];
  for (const r of L) {
    const [kind, model, name, id, n, no, level, q] = r, F = lines(id, n);
    if (!F) { bad.push(`${model}: không có sources/${id}/${n}.md`); continue; }
    const line = F[no - 1] || "";
    if (typeof q === "string") {
      if (!line.includes(q)) { bad.push(`${model}: dòng ${no} không có "${q}"`); continue; }
      if (!hasModel(q, model)) bad.push(`${model}: câu trích không có mã`);
      if (level === "A" && !hasMake(q, kind, name)) bad.push(`${model}: câu trích không có hãng ${name}`);
    } else {
      // [dòng ghi hãng (nhãn "制造商" / "Manufacturer" / tiêu đề cột, ≤ 40 dòng trên hoặc 3 dòng quanh), phần dòng có mã]
      if (!line.includes(q[1]) || !hasModel(q[1], model)) { bad.push(`${model}: dòng ${no} không có mã "${q[1]}"`); continue; }
      const near = F.slice(Math.max(0, no - 41), no + 3).some((l) => l.trim() === q[0]);
      if (!near) bad.push(`${model}: không thấy dòng hãng "${q[0]}" gần dòng ${no}`);
      if (!hasMake(q[0], kind, name)) bad.push(`${model}: dòng hãng không có ${name}`);
    }
    if (level === "B" && typeof q === "string" && !hasMake(q, kind, name) && byId.get(id)?.role !== MAKER_ROLE[kind]) bad.push(`${model}: mức B mà ${id} không phải hãng ${kind}`);
  }
  assert.deepEqual(bad, []);
});

test("nhãn riêng của NCC: đúng ba cặp NCC + tên Khoa nêu", () => {
  const own = [...new Set(L.filter((r) => r[8]).map((r) => `${r[3]}|${r[2]}`))].sort();
  assert.deepEqual(own, OWN.map((x) => x.join("|")).sort());
  // mọi mục của ba cặp đó đều là nhãn riêng
  assert.ok(L.filter((r) => OWN.some(([s, m]) => r[3] === s && r[2] === m)).every((r) => r[8] === 1));
});

test("không gộp tên viết khác (Khoa câu 3): 无锡动力 ≠ Wudong, Kaipu ≠ Kaixun, Huafeng ≠ Weichai, 磐谷 ≠ 磐古", () => {
  const names = new Set(L.map((r) => r[2]));
  assert.ok(names.has("无锡动力") && !names.has("Wudong"));
  assert.ok(names.has("Kaipu") && !names.has("Kaixun"));
  assert.ok(names.has("Huafeng"));
  assert.ok(!names.has("磐谷") && !names.has("磐古"));
});

const built = C.build(all);
const find = (kind, model) => built[kind === "e" ? "engines" : "alternators"].find((x) => x.key === C.keyOf(model) || x.key.endsWith(`|${C.keyOf(model)}`));
// Khoá theo NCC của mục ("nenjo-generator|HJI18", "changsong-weifang|T4236") trước khoá chung.
const findOf = (r) => built[r[0] === "e" ? "engines" : "alternators"].find((x) => x.key === `${r[3]}|${C.keyOf(r[1])}`) || find(r[0], r[1]);

test("dữ liệu thật: mọi mục áp vào khoá chưa có hãng, via 'nguồn ngoài bảng'", () => {
  const miss = [];
  for (const r of L) {
    const e = findOf(r);
    if (!e) { miss.push(`${r[1]}: không có khoá`); continue; }
    const m = e.makes.find((x) => x.via === "nguồn ngoài bảng");
    // Khoá nay có MỘT hãng, ĐÚNG hãng của mục, từ bảng / tên trang của NCC (cào lại 15 NCC 12/12/2026: C7.1 "Caterpillar" ở
    // tên trang aoke-yangzhou n161; 4105ZLD "Ricardo" elitech; 3M78, 4L88, ZN485Q… "Changchai" powerzoo / genlitec): mục danh
    // sách không còn được áp (chỉ áp cho khoá chưa có hãng) mà hãng không đổi. Hãng khác hay nhiều hãng vẫn báo lỗi.
    if (!m && e.makes.length === 1 && e.makes[0].name === r[2]) continue;
    if (!m || e.makes.length !== 1 || m.name !== r[2] || m.supplierId !== r[3] || m.n !== r[4]) miss.push(`${r[1]}: ${e.make}`);
  }
  assert.deepEqual(miss, []);
});

test("WD150D15: nguồn tên trang mâu thuẫn (Cummins / Wudong / FAWDE), aoke '发动机品牌' ghi 无锡动力 ở dòng → 无锡动力", () => {
  const e = find("e", "WD150D15");
  assert.equal(e.make, "无锡动力");
  assert.equal(e.makeConflict, null);
  assert.ok(e.makesAll.some((m) => m.via === "tên trang" && m.name === "Wudong"));
  // 无锡动力 có xuất xứ ở MAKE_ORIGIN (wudong-wuxi n1: "地址：中国江苏省无锡市…")
  assert.equal(C.originOf(e), "cn");
});

test("nhãn riêng: COMLER… hiện '康姆勒 (nhãn riêng của NCC)', không cho xuất xứ", () => {
  const e = find("e", "COMLER12G312");
  assert.equal(e.make, "康姆勒 (nhãn riêng của NCC)");
  assert.equal(e.makes[0].own, true);
  assert.equal(C.originOf(e), null);
  assert.deepEqual(C.brandOf(e), []);
  // nhóm G7 / G20 y như khi chưa có hãng (RAYWIN 3M18TG7/5: mẫu mã Mitsubishi của FOREIGN_MODEL vẫn quyết)
  const r = find("e", "3M18TG7/5");
  for (const g of ["g7", "g20", "g7eu"]) assert.equal(C.groupOf(r, g), C.groupOf({ ...r, makes: [] }, g), g);
  assert.equal(find("e", "3D11G3/A").make, "RAYWIN (nhãn riêng của NCC)");
});

test("MAKE_ORIGIN: mỗi mục là tên của MODEL_MAKES, có nguồn, câu nguyên văn có trong tệp đã lưu; không mục cho Kaipu / nhãn riêng", () => {
  const O = C.MAKE_ORIGIN, bad = [];
  assert.equal(O.length, 22);
  const keys = O.map((o) => `${o[0]}|${o[1]}`);
  assert.equal(new Set(keys).size, keys.length);
  for (const [part, name, country, src, quotes] of O) {
    if (!L.some((r) => r[0] === part && r[2] === name && !r[8])) bad.push(`${name}: không có trong MODEL_MAKES`);
    if (!/^[A-Z]{2}$/.test(country)) bad.push(`${name}: nước ${country}`);
    if (!quotes.length) bad.push(`${name}: không có câu trích`);
    if (/^https?:\/\//.test(src)) continue;
    const p = new URL(`./${src}`, root);
    if (!fs.existsSync(p)) { bad.push(`${name}: không có ${src}`); continue; }
    const text = fs.readFileSync(p, "utf8");
    for (const q of quotes) if (!text.includes(q)) bad.push(`${name}: ${src} không có "${q}"`);
  }
  assert.deepEqual(bad, []);
  for (const n of ["Kaipu", "康姆勒", "RAYWIN", "Kingway"]) assert.equal(O.some((o) => o[1] === n), false, n);
});

test("tên có MAKE_ORIGIN cho xuất xứ như hãng có sẵn; Kaipu và nhãn riêng vẫn không", () => {
  const y = find("e", "YN48GBZ");
  assert.equal(y.make, "Yunnei");
  assert.equal(y.makes[0].origin, undefined);
  assert.equal(C.originOf(y), "cn");
  assert.deepEqual(C.brandOf(y), ["CN"]);
  const h = find("e", "3H50TIC");
  assert.equal(C.originOf(h), "other");
  assert.deepEqual(C.brandOf(h), ["DE"]);
  assert.equal(C.groupOf(h, "g7"), true);
  const j = find("e", "J208");
  assert.deepEqual(C.brandOf(j), ["AT"]);
  assert.equal(C.groupOf(j, "g7"), false);
  assert.equal(C.groupOf(j, "g7eu"), true);
  assert.deepEqual(C.brandOf(find("a", "WR444FS")), ["CN"]);
  const k = find("e", "12VAZD");
  assert.equal(k.make, "Kaipu");
  assert.equal(k.makes[0].origin, false);
  assert.equal(C.originOf(k), C.originOf({ ...k, makes: [] }));
  assert.deepEqual(C.brandOf(k), []);
  const st = find("a", "UCI274C14");
  assert.equal(st.make, "Stamford");
  assert.deepEqual(C.brandOf(st), ["GB"]);
});

// Soát #1369 lỗi 4: check nhóm G7 / G20 (madeChecks) đọc `p.make || entry.make` thẳng vào `madeIn`, tên ngoài FOREIGN_ENGINE
// thành "hãng Trung Quốc" → "không đạt". Hãng `origin: false` phải ra "cần xác nhận" như khi chưa rõ hãng.
test("check nơi SX G7 / G20: hãng không xuất xứ (Kaipu, nhãn riêng) ra 'cần xác nhận', không 'không đạt'", () => {
  const req = (q) => [{ code: "engine_origin", item: "Xuất xứ động cơ", requirement: q, quote: q, part: "engine", level: "core" }];
  const cases = [["12VAZD", "Kaipu"], ["COMLER12G312", "康姆勒 (nhãn riêng của NCC)"], ["3D11G3/A", "RAYWIN (nhãn riêng của NCC)"]];
  for (const [model, make] of cases) {
    const e = find("e", model);
    assert.equal(e.make, make, model);
    assert.ok(e.makes.some((m) => m.origin === false), model);
    for (const q of ["Động cơ: Xuất xứ: EU – G7", "Động cơ: Xuất xứ: G20"]) for (const pm of [make, undefined]) {
      const c = { engine: { model: e.model, ...(pm ? { make: pm } : {}), src: { kind: "catalog", supplierId: e.uses[0].supplierId } }, checks: [] };
      const y = madeChecks(c, req(q), null, built).checks[0];
      assert.equal(y.status, "confirm", `${model} ${q} make=${pm}`);
      assert.doesNotMatch(y.note || "", /Trung Quốc/, model);
    }
  }
  // Tên có trong ENGINE_BRANDS vẫn cho xuất xứ như cũ (FPT qua MODEL_MAKES: Ý, thuộc G7).
  const f = find("e", "NEF45TM2A.A96");
  assert.equal(f.make, "FPT");
  const c = { engine: { model: f.model, make: "FPT", src: { kind: "catalog", supplierId: f.uses[0].supplierId } }, checks: [] };
  assert.notEqual(madeChecks(c, req("Động cơ: Xuất xứ: EU – G7"), null, built).checks[0].status, "not_met");
  // Hãng có MAKE_ORIGIN: hãng TQ (Yunnei) → nơi SX G7 không đạt như mọi hãng TQ; Hatz (Đức) đòi nơi SX → chưa rõ nơi, cần CO;
  // đòi thương hiệu G7 → đạt theo thương hiệu.
  const one = (model, q) => { const e = find("e", model); return madeChecks({ engine: { model: e.model, make: e.make, src: { kind: "catalog", supplierId: e.uses[0].supplierId } }, checks: [] }, req(q), null, built).checks[0]; };
  assert.equal(one("YN48GBZ", "Động cơ: Xuất xứ: EU – G7").status, "not_met");
  assert.equal(one("3H50TIC", "Động cơ: Xuất xứ: EU – G7").status, "confirm");
});

// Q1 soát #1369, Khoa 08/12/2026: 19 mã kiểu Perkins của changsong khoá theo NCC; huatai-yangzhou / xinzhengfa không nhận 长松.
test("changsong: mã MODEL_MAKES khoá theo NCC, khoá chung của NCC khác không có hãng", () => {
  const cs = L.filter((r) => r[3] === "changsong-weifang");
  assert.equal(cs.length, 19);
  for (const r of cs) {
    const k = C.keyOf(r[1]);
    const own = built.engines.find((x) => x.key === `changsong-weifang|${k}`);
    assert.ok(own, r[1]);
    assert.equal(own.make, "潍坊市长松柴油机有限责任公司", r[1]);
    assert.deepEqual([...own.suppliers], ["changsong-weifang"], r[1]);
    const shared = built.engines.find((x) => x.key === k);
    assert.ok(shared, r[1]);
    assert.equal(shared.uses.some((u) => u.supplierId === "changsong-weifang"), false, r[1]);
    assert.equal(shared.makes.some((m) => m.via === "nguồn ngoài bảng"), false, r[1]);
    assert.ok([...shared.suppliers].every((s) => s === "huatai-yangzhou" || s === "xinzhengfa"), r[1]);
  }
});

test("không đè hãng nguồn đã ghi; chỉ áp cho động cơ / đầu phát", () => {
  const mk = (rows) => ({ id: "x", country: "CN", confidence: "high", role: "genset_oem", specTables: [{ n: 1, title: "", header: ["| Model | Power kVA | Engine"], rows }] });
  const a = C.build([mk(["| G1 | 60 | Cummins YN48GBZ"])]).engines.find((x) => x.key === "YN48GBZ");
  if (a) assert.equal(a.makes.some((m) => m.via === "nguồn ngoài bảng"), false);
  const b = C.build([mk(["| G1 | 60 | YN48GBZ"])]).engines.find((x) => x.key === "YN48GBZ");
  if (b) assert.equal(b.make, "Yunnei");
});
