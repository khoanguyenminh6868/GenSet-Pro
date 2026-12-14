// node cmp40.mjs <wt> <ref> <log.json> <out.tsv> — 40 tổ máy: bảng tờ cũ "Datasheet: PDF" (ref) bị tờ mới thay (log.replacedOld
// + bảng cũ cùng URL của tờ mới): so MỌI ô của bản ghi cũ ↔ bản ghi mới cùng tổ máy + loại + khoá mã. In: giong / khac / mat / them,
// kèm dòng chữ tờ chứa giá trị (cũ: sources/<n>.md ở ref; mới: ở cây hiện tại).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
const [, , wt, ref, logf, out] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const git = (p) => execFileSync("git", ["-C", wt, "show", `${ref}:${p}`], { maxBuffer: 1 << 28 }).toString();
const A = JSON.parse(git("suppliers/cn/lees-power.json")), B = JSON.parse(fs.readFileSync(path.join(wt, "suppliers/cn/lees-power.json"), "utf8"));
const log = JSON.parse(fs.readFileSync(logf, "utf8"));
const urlA = new Map(A.sources.map((s) => [s.n, s.url])), urlB = new Map(B.sources.map((s) => [s.url, s.n]));
const pairs = []; // [old n, new n, set, engine]
for (const x of log.replacedOld) { const [on, , nu, g, e] = x.split("\t"); pairs.push([+on, urlB.get(nu), g, e]); }
// the old table of the SAME url as the new sheet (n kept): its old "Datasheet: PDF" record
const oldPdf = new Set(A.specTables.filter((t) => t.title === "Datasheet: PDF").map((t) => t.n));
for (const [, nn, g, e] of [...pairs]) if (oldPdf.has(nn) && !pairs.some((p) => p[0] === nn)) pairs.push([nn, nn, g, e]);
const ra = C.fromSupplier(A), rb = C.fromSupplier(B);
const cells = (o) => {
  const m = {};
  if (o.freq != null) m.freq = o.freq;
  for (const [l, p] of Object.entries(o.power || {})) for (const k of ["kW", "kVA"]) if (p[k] != null) m[`power.${l}.${k}`] = p[k];
  for (const sp of o.specs || []) m[`spec.${sp.key}`] = sp.value;
  for (const sp of o.encSpecs || []) m[`enc.${sp.key}`] = sp.value;
  if (o.other) m.other = o.other;
  return m;
};
const txtA = (n) => { try { return git(`suppliers/sources/lees-power/${n}.md`); } catch { return ""; } };
const txtB = (n) => fs.readFileSync(path.join(wt, "suppliers/sources/lees-power", `${n}.md`), "utf8");
const lineOf = (t, v) => { const s = String(v).replace(/\s+/g, ""); const l = t.split("\n").find((l) => l.replace(/\s+/g, "").includes(s)); return l ? l.trim().slice(0, 140) : "(không thấy nguyên văn)"; };
const rows = [["n_cu", "n_moi", "to_may", "dong_co", "loai", "o", "ket_qua", "cu", "moi", "dong_chu_cu", "dong_chu_moi"]];
const cnt = {};
for (const [on, nn, g, e] of pairs.sort((a, b) => a[0] - b[0])) {
  const olds = ra.filter((o) => +o.n === on && o.genset === g);
  for (const o of olds) {
    const nw = rb.find((x) => +x.n === nn && x.kind === o.kind && x.genset === g && C.keyOf(x.model) === C.keyOf(o.model));
    if (!nw) { rows.push([on, nn, g, o.model, o.kind, "(bản ghi)", "mat-ban-ghi", "", "", "", ""]); cnt["mat-ban-ghi"] = (cnt["mat-ban-ghi"] || 0) + 1; continue; }
    const a = cells(o), b = cells(nw);
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const r = a[k] == null ? "them" : b[k] == null ? "mat" : String(a[k]) === String(b[k]) ? "giong" : "khac";
      cnt[r] = (cnt[r] || 0) + 1;
      if (r === "giong" || r === "them") continue;
      rows.push([on, nn, g, `${o.model}${o.model !== nw.model ? ` → ${nw.model}` : ""}`, o.kind, k, r, a[k] ?? "", b[k] ?? "", a[k] != null ? lineOf(txtA(on), a[k]) : "", lineOf(txtB(nn), b[k] ?? a[k])]);
    }
  }
}
fs.writeFileSync(out, rows.map((r) => r.join("\t")).join("\n") + "\n");
console.log(`${pairs.length} cặp bảng cũ → tờ mới; ô: ${JSON.stringify(cnt)}`);
