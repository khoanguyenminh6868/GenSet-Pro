// Đo phép chéo công suất trên mọi tờ đã đọc: node powchk.mjs <ocr-data/keypower> <keypower.json>
import fs from "node:fs";
import path from "node:path";
const [dir, tpl] = process.argv.slice(2);
const base = new Set(JSON.parse(fs.readFileSync(tpl, "utf8")).gate.sheets);
const pair = (s) => { const m = String(s ?? "").replace(/\s+/g, "").match(/^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/); return m ? [Number(m[1]), Number(m[2])] : null; };
const out = { ratio: [], order: [], name: [] }; let n = 0;
for (const f of fs.readdirSync(dir).filter((f) => /^p\d+\.json$/.test(f))) {
  const r = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  if (!r.sheet || r.judge?.reject) continue; n++;
  const tag = `${r.id}${base.has(r.id) ? "*" : ""}`, P = r.sheet.fields.power ?? [], K = r.judge.keep.power ?? [];
  P.forEach((v, i) => { const p = pair(v); if (p && Math.abs(p[0] / p[1] / 0.8 - 1) > 0.02) out.ratio.push(`${tag} c${i + 1} "${v}" (keep ${JSON.stringify(K[i] ?? null)}, web ${i ? r.web.standby : r.web.prime})`); });
  const a = pair(P[0]), b = pair(P[1]);
  if (a && b && (a[0] > b[0] || a[1] > b[1])) out.order.push(`${tag} "${P[0]}" > "${P[1]}"`);
  const m = String(r.web.model ?? "").match(/(\d+(?:\.\d+)?)([PS])$/i);
  if (m) { const want = Number(m[1]), col = m[2].toUpperCase() === "P" ? a : b; if (col && Math.abs(col[1] / want - 1) > 0.05) out.name.push(`${tag} ${r.web.model}: kVA cột ${m[2]} = ${col[1]}`); }
}
console.log(`tờ nhận: ${n} (* = 48 tờ mốc)`);
for (const [k, v] of Object.entries(out)) console.log(`== ${k}: ${v.length}\n` + v.join("\n"));
