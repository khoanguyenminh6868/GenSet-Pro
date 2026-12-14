// recover.mjs <lees-ban-trung.tsv> <r-a4.json> <out.tsv> : 299 ô bảng tờ cũ mất ở a3 (loại o-cu-mat) — a4 có lại ở bản ghi tờ thay chưa
// "lai-giong" (cùng giá trị sau bỏ khoảng trắng / đơn vị viết thường / số 0 đuôi), "lai-khac-viet" (cùng các số, khác chữ),
// "lai-khac-so", "chua" (a4 không có ô đó).
import fs from "node:fs";
const [, , TSV, R, OUT] = process.argv;
const r = JSON.parse(fs.readFileSync(R, "utf8"));
const byN = new Map();
for (const [k, m] of Object.entries(r)) { const n = +k.split("|")[0]; if (!byN.has(n)) byN.set(n, []); byN.get(n).push(m); }
const norm = (s) => String(s).replace(/ \[[^\]]*\]$/, "").replace(/\s+/g, "").replace(/(\d+)\.(\d*?)0+(?!\d)/g, (x, a, b) => (b ? `${a}.${b}` : a)).toLowerCase().replace(/(mm|l|l\/h)$/, "");
const nums = (s) => (String(s).replace(/ \[[^\]]*\]$/, "").match(/\d+(\.\d+)?/g) || []).map((x) => String(+x)).join(",");
const out = [["trang_thai", "to_may", "dong_co", "o", "cu", "a4", "n_cu_moi"].join("\t")], cnt = {};
for (const l of fs.readFileSync(TSV, "utf8").split("\n")) {
  const f = l.split("\t");
  if (f[0] !== "o-cu-mat") continue;
  const [, g, e, o, v, , det] = f, nn = det.match(/n(\d+)→n(\d+)/), n = +nn[2];
  const ms = byN.get(n) || [];
  let key = o.startsWith("power.rated") ? null : o;
  const vals = key ? ms.map((m) => m[key]).filter((x) => x != null) : [];
  let st;
  if (!key) { st = "chua (rated: nhãn mơ hồ của bảng cũ, a4 có standby / prime)"; }
  else if (!vals.length) st = "chua";
  else if (vals.some((x) => norm(x) === norm(v))) st = "lai-giong";
  else if (vals.some((x) => nums(x) === nums(v) && nums(v))) st = "lai-khac-viet";
  else st = "lai-khac-so";
  const s0 = st.split(" ")[0];
  cnt[`${s0}|${o}`] = (cnt[`${s0}|${o}`] || 0) + 1;
  out.push([st, g, e, o, v, vals.join(" / "), `${nn[1]}→${nn[2]}`].join("\t"));
}
fs.writeFileSync(OUT, out.join("\n") + "\n");
const tot = {};
for (const [k, v] of Object.entries(cnt)) { const s = k.split("|")[0]; tot[s] = (tot[s] || 0) + v; }
console.log(JSON.stringify(tot));
for (const [k, v] of Object.entries(cnt).sort()) console.log(v + "\t" + k);
