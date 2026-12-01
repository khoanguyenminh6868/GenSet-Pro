// node --test suppliers/std-vote.test.mjs — K1 / K2 (Khoa 01/12/2026): Gợi ý cấu hình lấy SỐ + `ids` từ bản chuẩn nhưng GIỮ luật
// loại đã chốt; luật là MỘT bản ở web/spec-std.js. Trên MỌI model động cơ của suppliers/cn, so quyết định của đường cũ (lá phiếu
// từ modelFacts, như candidates đọc) với đường bản chuẩn (lá phiếu dựng từ doc bằng stdVotes, cờ hình học + nhóm chép bảng của
// doc): số xi lanh / dung tích (giá trị thắng số đông + số so ngưỡng) và tỉ số nén ("mọi số là một số đến độ làm tròn").
// Hai đường chỉ được khác khi DỮ LIỆU khác (NCC / số khác nhau: bảng nhãn nhiều model theo cột D1, ô không so được C7, …);
// cùng dữ liệu mà khác quyết định = lỗi luật → đỏ. Bảng phân loại in ra (console) để soát.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts, normFig, BLOCK, geoRows, engineDispVoters, rowsMapOf, comprFig, geoVoteOn } from "./config-bot.mjs";
import { standardOf } from "./spec-standard.mjs";
import { engineStd } from "./std-engine.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const C = globalThis.GenbidCatalog, S = globalThis.GenbidSpecStd;
const dir = path.join(ROOT, "cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s.status !== "incomplete");

// Cách candidates đọc số của một fact (lớp chuẩn hoá, GENBID_SPEC_NORM mặc định bật): số | BLOCK | null.
const readOf = (key) => (f) => {
  const x = normFig(f, undefined, key === "disp" ? { unit: "L" } : {});
  if (x.ok) return (key === "disp" ? x.r.num : x.r.count) ?? null;
  return x.why.includes("value") ? null : BLOCK;
};
const sig = (mj, key) => (mj ? `${mj.win}|${key === "disp" ? S.majExact(mj, "min") : ""}|${key === "disp" ? S.majExact(mj, "max") : ""}` : "-");
// NCC → các số (BLOCK ghi "?"), sau luật hình học + người bỏ phiếu: dữ liệu mà lá phiếu thực sự thấy.
const seen = (all, key, geo, voter) => {
  const m = new Map();
  for (const [f, x] of S.geoKeep(all, key, geo)) { if (x == null) continue; const v = key === "disp" ? voter(f.supplierId) : f.supplierId; m.set(v, [...new Set([...(m.get(v) || []), x === BLOCK ? "?" : x])].sort()); }
  return JSON.stringify([...m].sort(([a], [b]) => (a < b ? -1 : 1)));
};

test("mọi model: đường cũ ↔ bản chuẩn cùng quyết định khi cùng dữ liệu (luật một bản ở web/spec-std.js)", { timeout: 900000 }, () => {
  const built = C.build(list), facts = modelFacts(built, list), docs = new Map(standardOf(list, { facts, built }).filter((d) => d.part === "engine").map((d) => [d.key, d]));
  const sup = new Map(list.map((s) => [s.id, s])), rowsMap = rowsMapOf(list);
  const out = { same: 0, dataDiff: 0, bug: [], byWhy: {} };
  for (const e of built.engines) {
    const doc = docs.get(e.key);
    if (!doc) continue;
    const std = engineStd(doc.fields), ef = facts.get(`engine:${e.key}`) || [];
    const geo = geoVoteOn() ? geoRows(e.uses, rowsMap) : null;
    let voters = null;
    const voter = (s) => (voters ||= engineDispVoters(e, ef, sup, rowsMap)).get(s) ?? s;
    for (const key of ["cyl", "disp"]) {
      const items = key === "cyl" ? std.cyl : std.disp;
      if (!items) continue;
      const oldAll = ef.filter((f) => f.key === key).map((f) => [f, readOf(key)(f)]);
      const d = S.stdVotes(items, key === "cyl" ? S.READ_CYL : S.READ_DISP);
      const a = S.voteOf(oldAll, key, { geo, voter, tally: C.tally }), b = S.voteOf(d.all, key, { geo: geoVoteOn() ? d.geo : null, voter: d.voter, tally: C.tally });
      if (sig(a, key) === sig(b, key)) { out.same++; continue; }
      const sa = seen(oldAll, key, geo, voter), sb = seen(d.all, key, d.geo, d.voter);
      if (sa === sb) { out.bug.push({ key: e.key, field: key, old: sig(a, key), now: sig(b, key), data: sa }); continue; }
      out.dataDiff++;
      const why = oldAll.some(([, x]) => x === BLOCK) ? "C7 ô không so được (BLOCK)" : !oldAll.length ? "fact không có số (chỉ dòng / bảng nhãn nhiều model)" : "NCC / số khác (D1 …)";
      out.byWhy[why] = (out.byWhy[why] || 0) + 1;
    }
    if (std.compr) {
      const xs = ef.filter((f) => f.key === "compr").map((f) => comprFig(f.value)), ys = S.stdVotes(std.compr, S.READ_COMPR).all.map(([, x]) => x);
      // "mọi số là một số đến độ làm tròn" của từng đường: số đại diện hoặc "-" (giữ dòng).
      const one = (zs) => (zs.length && !zs.some((z) => z == null) && [...new Set(zs)].every((p) => zs.every((q) => S.roundCompat(p, q))) ? Math.min(...zs) : "-");
      const [p, q] = [one(xs), one(ys)];
      // Cùng số chung → mọi số HSMT cho cùng kết quả comprOffOf; một bên "-" (mâu thuẫn) thì kiểm thẳng bằng hàm luật.
      if (p === q || (p !== "-" && q !== "-" && S.roundCompat(p, q))) { out.same++; continue; }
      const sa = JSON.stringify([...new Set(xs.map(String))].sort()), sb = JSON.stringify([...new Set(ys.map(String))].sort());
      if (sa === sb) { out.bug.push({ key: e.key, field: "compr", old: p, now: q }); continue; }
      out.dataDiff++;
      const why = xs.some((x) => x == null) ? "C7 tỉ số nén không đọc được" : !xs.length ? "fact không có số (chỉ dòng / bảng nhãn nhiều model)" : "NCC / số khác (D1 …)";
      out.byWhy[`compr: ${why}`] = (out.byWhy[`compr: ${why}`] || 0) + 1;
    }
  }
  console.log(JSON.stringify({ giong: out.same, khacDoDuLieu: out.dataDiff, theoLyDo: out.byWhy, loiLuat: out.bug.length }));
  assert.ok(out.same > 3000, `quá ít model so được (${out.same})`);
  assert.deepEqual(out.bug, [], "cùng dữ liệu mà khác quyết định: luật hai đường không còn là một");
});

test("luật đường cũ của config-bot gọi đúng hàm của web/spec-std.js (không bản thứ hai)", () => {
  const src = fs.readFileSync(path.join(ROOT, "config-bot.mjs"), "utf8");
  assert.match(src, /export function majorityOf\(figs\) \{ return STD\.majorityOf\(figs, CAT\.tally\); \}/);
  assert.match(src, /export function majorityRound\(figs\) \{ return STD\.majorityRound\(figs, CAT\.tally\); \}/);
  assert.match(src, /export function geoKeep\(all, key, geo, ownOf = \(\) => null\) \{ return STD\.geoKeep\(all, key, geo, ownOf\); \}/);
  assert.match(src, /STD\.comprOffOf\(/);
  for (const f of ["std-engine.mjs", "config-bot.mjs"]) {
    const s = fs.readFileSync(path.join(ROOT, f), "utf8");
    assert.ok(!/won < 3 \* next/.test(s), `${f}: có bản thứ hai của luật số đông`);
    assert.ok(!/goodVals\.has\(grp\(x\)\)/.test(s), `${f}: có bản thứ hai của luật hình học`);
  }
});
