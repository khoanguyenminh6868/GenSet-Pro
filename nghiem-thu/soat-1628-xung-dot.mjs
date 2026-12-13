// Số nén / dung tích / xi lanh / nòng×hành trình của tờ westinpower ↔ NCC khác (cùng khoá động cơ). node x.mjs <cây PR> <out.tsv> [<cây main>]
import fs from "node:fs";
import { loadSide } from "./spec-diff.mjs";
const D = process.argv[2];
const side = loadSide(D); const N = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const ws = side.S.find((x) => x.id === "westinpower");
const sheetN = new Set(ws.specTables.filter((t) => String((t.rows || [])[0] || "").trim() === "Excellent Power Solution").map((t) => t.n));
const num0 = (v) => { const m = String(v).replace(/：/g, ":").replace(",", ".").match(/\d+(?:\.\d+)?/); return m ? +m[0] : null; };
const F = ["cyl", "disp", "compr", "bore"]; let CUR = "";
const num = (v) => { let x = num0(v); if (x == null) return null; if (CUR === "disp" && (/cc|ml/i.test(String(v)) || x > 300)) x = x / 1000; return x; };
const nb = (v) => String(v).replace(/\s/g, "").replace(/[×*xX\/]/g, "x").replace(/mm/gi, "");
const byKey = new Map();
for (const s of side.S) for (const r of side.C.fromSupplier(s)) { if (r.kind !== "engine") continue; const k = N(r.model);
  for (const sp of r.specs || []) if (F.includes(sp.key)) { const kk = k + "|" + sp.key; if (!byKey.has(kk)) byKey.set(kk, []); byKey.get(kk).push({ src: `${s.id}#${r.n}`, v: String(sp.value).trim(), sheet: s.id === "westinpower" && sheetN.has(r.n), n: r.n, model: r.model }); } }
const out = [["khoá động cơ", "thông số", "giá trị tờ westinpower (n)", "NCC khác (NCC#n: giá trị)", "kết luận"]]; const st = { cặp: 0, chỉMộtNguồn: 0, cóNguồnKhác: 0, trùng: 0, LỆCH: 0 }; const one = { cyl: 0, disp: 0, compr: 0, bore: 0 };
const conf = []; const oneList = [];
for (const [kk, arr] of byKey) { const sh = arr.filter((a) => a.sheet); if (!sh.length) continue; const ot = arr.filter((a) => !a.sheet); st.cặp++; const f = kk.split("|")[1];
  if (!ot.length) { st.chỉMộtNguồn++; one[f]++; oneList.push([kk.split("|")[0], f, [...new Set(sh.map((a) => a.n + ": " + a.v))].join("; ")]); continue; }
  st.cóNguồnKhác++; CUR = f; const eq = (a, b) => (f === "bore" ? nb(a.v) === nb(b.v) : f === "cyl" ? num(a.v) === num(b.v) : Math.abs(num(a.v) - num(b.v)) <= (f === "disp" ? 0.03 * num(b.v) : 0.06));
  const bad = sh.filter((a) => !ot.some((b) => eq(a, b)));
  if (bad.length) { st.LỆCH++; conf.push([kk.split("|")[0], f, [...new Set(sh.map((a) => a.n + ": " + a.v))].join("; "), [...new Set(ot.map((a) => a.src + ": " + a.v))].join("; "), "MÂU THUẪN"]); } else st.trùng++; }
fs.writeFileSync(process.argv[3], [...out, ...conf].map((r) => r.join("\t")).join("\n") + "\n");
fs.writeFileSync(process.argv[3].replace(/\.tsv$/, "-mot-nguon.tsv"), "khoá động cơ\tthông số\tgiá trị tờ (n: giá trị)\n" + oneList.map((r) => r.join("\t")).join("\n") + "\n");
console.log(st, one); console.log(conf.map((r) => r.join(" | ")).join("\n"));
