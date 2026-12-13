// node ly-do-so.mjs <part-cũ.jsonl> <part-mới.jsonl> <out-prefix>
// So từng lượt (đủ bộ lượt có `all` đổi): dòng ứng viên ↔ bị loại ↔ vắng, kèm lý do loại (`ruled`, `why`) của CẢ HAI bên.
import fs from "node:fs";
const [FA, FB, PFX] = process.argv.slice(2);
import readline from "node:readline";
async function* recs(f) { for await (const l of readline.createInterface({ input: fs.createReadStream(f, { encoding: "utf8", highWaterMark: 1 << 24 }), crlfDelay: Infinity })) { if (!l) continue; let r; try { r = JSON.parse(l); } catch { return; } if (r.id && r.v) yield [r.id.replace(/^\d+:/, ""), r.v]; } }
const state = (v) => { const m = new Map(); for (const [k, s, ruled, why] of v.rows || []) m.set(k, { st: "cand", score: s, ruled, why }); for (const [k, ruled, why] of v.drops || []) if (!m.has(k)) m.set(k, { st: "drop", ruled, why }); return m; };
const T = {}, out = [["lượt", "chuyển", "khoá dòng", "khoá động cơ", "ruled cũ", "ruled mới", "lý do loại cũ", "lý do loại mới", "điểm cũ", "điểm mới"]];
const bump = (k) => (T[k] = (T[k] || 0) + 1);
const ruledSig = (a) => (a || []).slice().sort().join("+");
let nLuot = 0;
const itA = recs(FA), itB = recs(FB);
for (;;) {
  const [ra, rb] = await Promise.all([itA.next(), itB.next()]);
  if (ra.done || rb.done) break;
  const [id, a] = ra.value, [id2, b] = rb.value;
  if (id !== id2) { console.error("lệch thứ tự lượt", id, id2); process.exit(1); }
  if (a.error || b.error) continue;
  nLuot++;
  const sa = state(a), sb = state(b);
  for (const k of new Set([...sa.keys(), ...sb.keys()])) {
    const x = sa.get(k), y = sb.get(k);
    const e = k.split("|")[1];
    let kind = null;
    if (x?.st === "cand" && y?.st === "drop") kind = "LOẠI MỚI (ứng viên → bị loại)";
    else if (x?.st === "drop" && y?.st === "cand") kind = "MỞ LOẠI (bị loại → ứng viên)";
    else if (!x && y?.st === "cand") kind = "DÒNG MỚI → ứng viên";
    else if (!x && y?.st === "drop") kind = "DÒNG MỚI → bị loại";
    else if (x && !y) kind = x.st === "cand" ? "MẤT dòng (ứng viên → vắng)" : "MẤT dòng (bị loại → vắng)";
    else if (x?.st === "cand" && y?.st === "cand" && x.score !== y.score) kind = "ĐIỂM đổi (ứng viên)";
    else if (x?.st === "drop" && y?.st === "drop" && ruledSig(x.ruled) !== ruledSig(y.ruled)) kind = "LÝ DO LOẠI đổi (cả hai bị loại)";
    if (!kind) continue;
    bump(kind);
    if (/LOẠI MỚI|MỞ LOẠI|DÒNG MỚI → bị loại|MẤT dòng|LÝ DO/.test(kind)) bump(`${kind} :: cũ[${ruledSig(x?.ruled)}] mới[${ruledSig(y?.ruled)}]`);
    out.push([id, kind, k.slice(0, 120), e, ruledSig(x?.ruled), ruledSig(y?.ruled), (x?.why || []).join("; ").slice(0, 200), (y?.why || []).join("; ").slice(0, 200), x?.score ?? "", y?.score ?? ""]);
  }
}
fs.writeFileSync(PFX + "-ly-do.tsv", out.map((r) => r.join("\t")).join("\n"));
console.log("lượt so:", nLuot);
for (const [k, v] of Object.entries(T).sort()) console.log(String(v).padStart(7), k);
