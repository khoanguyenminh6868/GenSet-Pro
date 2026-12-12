# Đo độ phủ thông số model tổ máy (12/12/2026, origin/main 30ac73b5)

**Kết luận**: bản chuẩn còn rất thưa. 32.937 model của 229 NCC, trung vị chỉ 3/26 trường req; không model nào đủ 26; chỉ 10 model có đủ bộ 8 mục (công suất, tần số, điện áp, động cơ, đầu phát, kích thước, khối lượng, tiêu hao). Công suất (93,8 %) và động cơ (97,1 %) phủ tốt; điện áp 7,9 %, tần số 33,8 %, tiêu hao 100 % tải 23,5 %. 7 trường req hoàn toàn 0 % (brand, made_in, genset_type, overload, load_step, iso8528_class, standards).
Chỉ đọc, không sửa mã, không PR. Cách đo: `standardOf` trên mọi `suppliers/cn/*.json`, doc `part === "genset"`, thông số ở `doc.models[khoá].fields[id]` (mảng ứng viên `{value, raw, src}`). Trường "có" = có ít nhất một ứng viên `value` khác null và không phải mảng rỗng (cách tính "mảng không rỗng" cho cùng kết quả: 225.325 ô). Đã xem model AP1600-3S của acepow-fuan để chắc đúng tầng.

## 1. Quy mô
- Model: 32.937; NCC (doc genset): 229; trường genset: 33; trường có cờ req: 26.
- `supplier`, `model`, `brand_country` luôn 100 % (tự điền; brand_country `suppliers: 0`), nên đừng đọc là "đã đọc được".

## 2. Từng trường (số model có / %)
| trường | req | model | % |
|---|---|---|---|
| supplier |  | 32937 | 100.0% |
| model | x | 32937 | 100.0% |
| series |  | 0 | 0.0% |
| brand | x | 0 | 0.0% |
| brand_country |  | 32937 | 100.0% |
| made_in | x | 0 | 0.0% |
| engine_model |  | 31994 | 97.1% |
| alternator_model |  | 7836 | 23.8% |
| controller_model |  | 510 | 1.5% |
| power | x | 30879 | 93.8% |
| frequency | x | 11142 | 33.8% |
| voltage | x | 2599 | 7.9% |
| phases | x | 2421 | 7.4% |
| power_factor | x | 567 | 1.7% |
| current | x | 1690 | 5.1% |
| freq_regulation | x | 150 | 0.5% |
| fuel | x | 1890 | 5.7% |
| fuel_100 | x | 7734 | 23.5% |
| fuel_75 | x | 757 | 2.3% |
| fuel_50 | x | 409 | 1.2% |
| tank | x | 858 | 2.6% |
| runtime |  | 542 | 1.6% |
| dimensions | x | 12963 | 39.4% |
| weight | x | 11046 | 33.5% |
| noise | x | 382 | 1.2% |
| genset_type | x | 0 | 0.0% |
| overload | x | 0 | 0.0% |
| load_step | x | 0 | 0.0% |
| iso8528_class | x | 0 | 0.0% |
| ambient | x | 7 | 0.0% |
| breaker | x | 103 | 0.3% |
| battery | x | 35 | 0.1% |
| standards | x | 0 | 0.0% |

## 3. Số trường req mỗi model (26 trường)
- Trung vị: **3**. Đủ 26: **0**. ≥ 10: **105**. ≤ 3: **17.932** (54,4 %).
- Phân bố (số trường → số model): 1→593, 2→10.175, 3→7.164, 4→5.252, 5→6.079, 6→2.328, 7→422, 8→704, 9→115, 10→16, 11→86, 12→3. Cao nhất là 12.
- Lưu ý: 7 trường req không bao giờ có nên trần thực tế là 19.

## 4. NCC
20 NCC nhiều model nhất, xếp theo TB trường req tăng dần (NCC, số model, TB req):
- voltgent: 666 model, TB 2.00
- pauway-tianjin: 500 model, TB 2.00
- landtop-fuzhou: 495 model, TB 2.00
- waeta-fujian: 469 model, TB 2.00
- yanan-power: 447 model, TB 2.04
- previa-ningde: 583 model, TB 2.07
- agg-fuzhou: 785 model, TB 2.09
- walter-yangzhou: 600 model, TB 3.17
- mecca-power: 993 model, TB 3.66
- longkai-power: 583 model, TB 3.83
- elitech-power: 485 model, TB 3.96
- fdk-energy: 713 model, TB 4.03
- jet-power: 443 model, TB 4.05
- aosif: 523 model, TB 4.07
- wintpower: 614 model, TB 4.47
- excel-power-ningde: 457 model, TB 4.94
- teksan: 511 model, TB 4.95
- agestar: 515 model, TB 5.09
- zhengchi-power: 471 model, TB 6.37
- depco-power: 519 model, TB 7.88

10 NCC đầy đủ nhất (TB req cao nhất, tối thiểu 5 model):
- shanhua: 20 model, TB 9.95
- endress-stromerzeuger: 14 model, TB 8.07
- depco-power: 519 model, TB 7.88
- slong-power: 13 model, TB 7.85
- huachai-deutz: 20 model, TB 7.65
- koop-changzhou: 21 model, TB 7.57
- chenxing-weifang: 16 model, TB 7.00
- zc-power: 9 model, TB 7.00
- jiuan-power: 48 model, TB 6.71
- zhengchi-power: 471 model, TB 6.37

Không giới hạn số model, có 3 NCC lẻ 1–2 model vượt: repower-gas (1 model, 9,00), jichai-huanneng (1, 7,00), kena-chongqing (2, 7,00); shanhua vẫn đầu (9,95).
Bảy NCC lớn nhất (voltgent, pauway-tianjin, landtop-fuzhou, waeta-fujian, yanan-power, previa-ningde, agg-fuzhou) cộng ≈ 3.900 model đều TB ≈ 2: gần như chỉ có model + công suất. Đây là nơi cải thiện được nhiều model nhất.

## 5. Đủ bộ 8 mục
- đủ bộ 8 (công suất, tần số, điện áp, động cơ, đầu phát, kích thước, khối lượng, tiêu hao [bất kỳ mức 100/75/50]): 10
- tiêu hao = fuel_100: 6
- bỏ đầu phát và động cơ (6 mục: công suất, tần số, điện áp, kích thước, khối lượng, tiêu hao): 96
- có power: 30879
- có frequency: 11142
- có voltage: 2599
- có engine: 31994
- có alt: 7836
- có dim: 12963
- có weight: 11046
- có fuel: 8093
- Định nghĩa "tiêu hao": có ít nhất một trong fuel_100 / fuel_75 / fuel_50. Đủ 8 mục = **10 model**; nếu chỉ tính fuel_100 = 6 model.
- Bỏ yêu cầu động cơ + đầu phát (6 mục còn lại) = 96 model.
- Số model có từng mục: công suất 30.879; tần số 11.142; điện áp 2.599; động cơ 31.994; đầu phát 7.836; kích thước 12.963; khối lượng 11.046; tiêu hao 8.093.

## Câu cần Khoa quyết
Không có. Đề xuất (không làm trong phiên này): ưu tiên bộ đọc điện áp / tần số / tiêu hao cho 7 NCC lớn TB ≈ 2, và hỏi lại 7 trường req đang 0 % có bộ đọc chưa (series cũng 0 %).

## Script (ngoài repo, chạy từ gốc repo trên origin/main; `dump.mjs` mất ≈ 2–3 phút)
### dump.mjs
```js
import fs from "node:fs"; import path from "node:path";
const R = "/home/user/GenSet-Pro/suppliers";
const { standardOf } = await import(R + "/spec-standard.mjs");
const dir = path.join(R, "cn");
const all = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const docs = standardOf(all);
fs.writeFileSync("genset-docs.json", JSON.stringify(docs.filter((d) => d.part === "genset")));
console.log("done", docs.length);
```
### count.mjs  (node count.mjs genset-docs.json suppliers/spec-fields.json)
```js
// Đếm độ phủ thông số model tổ máy. Dùng: node count.mjs <genset-docs.json> <spec-fields.json> [--peek]
import fs from "node:fs";
const [docsFile, fieldsFile, flag] = process.argv.slice(2);
const docs = JSON.parse(fs.readFileSync(docsFile, "utf8"));
const FIELDS = JSON.parse(fs.readFileSync(fieldsFile, "utf8")).parts.genset;
const ids = FIELDS.map((f) => f.id), reqIds = FIELDS.filter((f) => f.req).map((f) => f.id);
const hv = (v) => v != null && !(Array.isArray(v) && v.length === 0);
const has = (v) => Array.isArray(v) ? v.some((e) => hv(e && typeof e === "object" && "value" in e ? e.value : e)) : hv(v);
export const hasRaw = (v) => hv(v);
const rows = []; // {ncc, key, f:Set}
for (const d of docs) {
  const ms = Array.isArray(d.models) ? d.models : Object.entries(d.models || {}).map(([k, v]) => ({ key: k, ...v }));
  for (const m of ms) {
    const fl = m.fields || {};
    rows.push({ ncc: d.supplier || d.supplierId || d.id, key: m.key || m.model || m.id, f: new Set(ids.filter((i) => has(fl[i]))) });
  }
}
if (flag === "--peek") { console.log(Object.keys(docs[0]), docs[0].id); const m0 = Array.isArray(docs[0].models) ? docs[0].models[0] : Object.values(docs[0].models)[0]; console.log(JSON.stringify(m0).slice(0, 1500)); process.exit(0); }
const N = rows.length, nccs = new Set(rows.map((r) => r.ncc));
const out = [];
const P = (s = "") => out.push(s);
P(`MODELS ${N} NCC ${nccs.size} FIELDS ${ids.length} REQ ${reqIds.length}`);
P("== từng trường: số model có, %");
for (const f of FIELDS) { const c = rows.filter((r) => r.f.has(f.id)).length; P(`${f.id}\t${f.req ? "req" : ""}\t${c}\t${(100 * c / N).toFixed(1)}%`); }
const rc = rows.map((r) => reqIds.filter((i) => r.f.has(i)).length).sort((a, b) => a - b);
const med = N % 2 ? rc[(N - 1) / 2] : (rc[N / 2 - 1] + rc[N / 2]) / 2;
P(`== số trường req mỗi model: trung vị ${med}, đủ ${rc.filter((x) => x === reqIds.length).length}, >=10 ${rc.filter((x) => x >= 10).length}, <=3 ${rc.filter((x) => x <= 3).length}`);
const hist = {}; for (const x of rc) hist[x] = (hist[x] || 0) + 1; P("phân bố: " + JSON.stringify(hist));
const by = new Map(); for (const r of rows) { const a = by.get(r.ncc) || []; a.push(reqIds.filter((i) => r.f.has(i)).length); by.set(r.ncc, a); }
const per = [...by].map(([ncc, a]) => ({ ncc, n: a.length, avg: a.reduce((x, y) => x + y, 0) / a.length }));
P("== 20 NCC nhiều model nhất, TB req ít nhất (lấy 20 NCC nhiều model nhất rồi xếp TB tăng dần)");
for (const p of [...per].sort((a, b) => b.n - a.n).slice(0, 20).sort((a, b) => a.avg - b.avg)) P(`${p.ncc}\t${p.n}\t${p.avg.toFixed(2)}`);
P("== 10 NCC đầy đủ nhất (TB req cao nhất, >=5 model)");
for (const p of per.filter((p) => p.n >= 5).sort((a, b) => b.avg - a.avg).slice(0, 10)) P(`${p.ncc}\t${p.n}\t${p.avg.toFixed(2)}`);
P("== 10 NCC đầy đủ nhất (mọi NCC, TB cao nhất)");
for (const p of [...per].sort((a, b) => b.avg - a.avg).slice(0, 10)) P(`${p.ncc}\t${p.n}\t${p.avg.toFixed(2)}`);
const set = { power: ["power"], frequency: ["frequency"], voltage: ["voltage"], engine: ["engine_model"], alt: ["alternator_model"], dim: ["dimensions"], weight: ["weight"], fuel: ["fuel_100", "fuel_75", "fuel_50"] };
const full = (r, any) => any ? ["power", "frequency", "voltage", "engine_model", "alternator_model", "dimensions", "weight"].every((i) => r.f.has(i)) && ["fuel_100", "fuel_75", "fuel_50"].some((i) => r.f.has(i)) : false;
P(`== đủ bộ 8 (công suất, tần số, điện áp, động cơ, đầu phát, kích thước, khối lượng, tiêu hao [bất kỳ mức 100/75/50]): ${rows.filter((r) => full(r, true)).length}`);
P(`   tiêu hao = fuel_100: ${rows.filter((r) => ["power", "frequency", "voltage", "engine_model", "alternator_model", "dimensions", "weight", "fuel_100"].every((i) => r.f.has(i))).length}`);
P(`   bỏ đầu phát và động cơ (6 mục: công suất, tần số, điện áp, kích thước, khối lượng, tiêu hao): ${rows.filter((r) => ["power", "frequency", "voltage", "dimensions", "weight"].every((i) => r.f.has(i)) && ["fuel_100", "fuel_75", "fuel_50"].some((i) => r.f.has(i))).length}`);
for (const [k, v] of Object.entries(set)) P(`   có ${k}: ${rows.filter((r) => v.some((i) => r.f.has(i))).length}`);
console.log(out.join("\n"));
```
