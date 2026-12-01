// Ô / bảng GIẢ (ca âm) cho từng luật của #1303, chạy trên main và PR cạnh nhau. node ca-am.mjs <main> <pr>
import fs from "node:fs";
import path from "node:path";
const [A, B] = process.argv.slice(2);
const side = (dir) => { const w = {}; for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) new Function("window", "module", fs.readFileSync(path.join(dir, "web", f), "utf8"))(w, undefined); return w; };
const wa = side(A), wb = side(B);
const sup = (header, rows, n = 101) => ({ id: "thu-soat", country: "CN", status: "partial", names: { en: "Thu" }, specTables: [{ n, title: "thử", header, rows }] });
const show = (w, s) => {
  const notes = [];
  const out = w.GenbidCatalog.fromSupplier(s, notes).filter((r) => r.kind === "engine").map((r) => {
    const sp = (r.specs || []).filter((x) => ["bore", "cyl", "disp", "oil", "coolant", "dims", "speed"].includes(x.key)).map((x) => `${x.key}=${x.value}${x.key === "bore" ? ` ⟨${x.label}⟩` : ""}`);
    let nb = "";
    try { const n = w.GenbidSpecNorm.normalizeRecord(r).find((x) => x.key === "bore"); if (n) nb = ` norm=${JSON.stringify(n.bore)} ${n.unit} miss=${n.missing.join(",")}`; } catch (e) { nb = " normERR " + e.message; }
    return `${r.model}: ${sp.join("; ")}${nb}`;
  });
  return out.join(" | ") || "(không bản ghi động cơ)";
};
const CASES = [];
const add = (name, header, rows) => CASES.push([name, sup(header, rows)]);
// Bảng cột (lined): dòng cùng số ô với tiêu đề (bdadl n129 dựng lại)
const H = "| 机组型号 | 输出功率 (主用/备用) | 柴油机品牌 | 发动机型号 | 缸数 | 缸径mm | 行程mm | 排量L | 机油容积L | 燃油消耗 (g/kw.h) | 机组尺寸(L×W×H) | 重量";
const R = "| BDA-SL500 | 450 /500 | 日本三菱 | S6R-PTA | 6 | 170 | 220 | 49.03 | 29.96 | ≤205 | 3600×1550×2300 | 4600";
add("lined gốc", [H], [R]);
add("lined đảo nhãn 行程 | 缸径", [H.replace("缸径mm | 行程mm", "行程mm | 缸径mm")], [R.replace("170 | 220", "220 | 170")]);
add("lined không kề (缸径 | 排量 | 行程)", [H.replace("缸径mm | 行程mm | 排量L", "缸径mm | 排量L | 行程mm")], [R.replace("170 | 220 | 49.03", "170 | 49.03 | 220")]);
add("lined inch trơn nhãn (in)", [H.replace("缸径mm | 行程mm", "Bore (in) | Stroke (in)")], [R.replace("170 | 220", "6.69 | 8.66")]);
add("lined inch trơn số ≥50 nhãn trơn (dựng: 'Bore | Stroke' 67 | 87 không đơn vị)", [H.replace("缸径mm | 行程mm", "Bore | Stroke")], [R.replace("170 | 220", "67 | 87")]);
add("lined Stroke = số kỳ ('4-Stroke' ô '4')", [H.replace("行程mm", "Stroke")], [R.replace("170 | 220", "170 | 4")]);
add("lined ô gộp '4-105×125' dưới nhãn 'Engine type'", [H.replace("缸径mm | 行程mm", "Engine type | Remark")], [R.replace("170 | 220", "4-105×125 | x")]);
// Lượt đi theo tiêu đề (walk): victory n104 dựng
const HV = ["| Genset Model | Frequency (HZ) | Prime Power | Standby Power | Engine Model | Fuel consumption (g/kw.h) | NO. OF CYCLINDER | BORE (mm) | STROKE (mm) | LUB-OIL CAPACITY (L) | COOLANT CAPACITY (L) | Open type Dimensions L*W*H", "| KW | KVA | KW | KVA | (mm) | (kg)"];
const RV = "| V24L | 50 | 22 | 27.5 | 24 | 30 | 1003G | 210 | 3 | 100 | 127 | 8.1 | 21 | 2000*750*1530 | 710";
add("walk gốc", HV, [RV]);
add("walk đảo nhãn STROKE | BORE", [HV[0].replace("BORE (mm) | STROKE (mm)", "STROKE (mm) | BORE (mm)"), HV[1]], [RV.replace("100 | 127", "127 | 100")]);
add("walk không kề (BORE | LUB-OIL | STROKE)", [HV[0].replace("BORE (mm) | STROKE (mm) | LUB-OIL CAPACITY (L)", "BORE (mm) | LUB-OIL CAPACITY (L) | STROKE (mm)"), HV[1]], [RV.replace("100 | 127 | 8.1", "100 | 8.1 | 127")]);
add("walk inch nhãn (in) số trơn", [HV[0].replace("BORE (mm) | STROKE (mm)", "BORE (in) | STROKE (in)"), HV[1]], [RV.replace("100 | 127", "3.94 | 5")]);
add("walk STROKE là '4 STROKE' (số kỳ)", [HV[0].replace("STROKE (mm)", "4 STROKE"), HV[1]], [RV]);
add("walk thiếu ô sau cặp (dòng ngắn hơn 1 ô)", HV, [RV.replace("| 8.1 | 21 |", "| 8.1 |")]);
add("walk ô sau cặp là chữ", HV, [RV.replace("| 8.1 | 21 |", "| - | - |")]);
add("walk thiếu ô DẦU (dòng: 100 | 127 | 21 | kích thước)", HV, [RV.replace("| 8.1 | 21 |", "| 21 |")]);
add("walk thiếu ô xi lanh (dòng lệch trước cặp)", HV, [RV.replace("| 210 | 3 | 100", "| 210 | 100")]);
add("walk thừa một ô trước cặp", HV, [RV.replace("| 210 | 3 | 100", "| 210 | 3 | 9 | 100")]);
// Bảng nhãn (label table) hai dòng
const lab = (lines) => [[], ["| 1. Engine model | 6BTA5.9-G2", "| Engine Rated Speed | rpm | 1500", "| Engine Prime Power (PRP) | kW | 100", ...lines, "| Displacement | liters | 5,9"]];
for (const [name, lines] of [
  ["nhãn gốc", ["| Bore | mm | 102", "| Stroke | mm | 120"]],
  ["nhãn đảo (Stroke trước Bore)", ["| Stroke | mm | 120", "| Bore | mm | 102"]],
  ["nhãn không liền (Bore, Cylinders, Stroke)", ["| Bore | mm | 102", "| Cylinders | 6", "| Stroke | mm | 120"]],
  ["nhãn Stroke inch", ["| Bore | mm | 102", "| Stroke | in | 4.72"]],
  ["nhãn Bore inch (ô đơn vị 'in')", ["| Bore | in | 4.02", "| Stroke | in | 4.72"]],
  ["nhãn Bore in số ≥ 50?? (ô đơn vị 'in', 102 / 120)", ["| Bore | in | 102", "| Stroke | in | 120"]],
  ["nhãn '4 Stroke' sau Bore", ["| Bore | mm | 102", "| 4 Stroke | Yes"]],
  ["nhãn 'Stroke' giá trị '4-stroke'", ["| Bore | mm | 102", "| Stroke | 4-stroke"]],
  ["nhãn ô gộp 'Cylinder- Bore×Stroke' '6-102×120'", ["| Cylinder- Bore×Stroke | 6-102×120"]],
  ["nhãn ô gộp nhãn 'Cylinder- Bore×Stroke' ô '4-stroke'", ["| Cylinder- Bore×Stroke | 4-stroke"]],
  ["nhãn 'Bore×Stroke' ô '6-102×120' (không nêu xi lanh)", ["| Bore×Stroke | 6-102×120"]],
  ["nhãn 'Bore×Stroke' ô ba số '102×120×6'", ["| Bore×Stroke | 102×120×6"]],
  ["nhãn 'Cylinder- Bore×Stroke' ô ba số '102×120×6' (đảo)", ["| Cylinder- Bore×Stroke | 102×120×6"]],
  ["nhãn 'Bore×Stroke×Cylinder' ô '102×120×6'", ["| Bore×Stroke×Cylinder | 102×120×6"]],
  ["nhãn 'Cylinders | 4' + ô gộp '6-102×120' (mâu thuẫn)", ["| Cylinders | 4", "| Cylinder- Bore×Stroke | 6-102×120"]],
  ["nhãn ô 'Bore x Stroke' '4.02 x 4.72 in'", ["| Bore x Stroke | 4.02 x 4.72 in"]],
  ["nhãn ô 'Bore x Stroke (mm)' '4.02 x 4.72 in' (mâu thuẫn đơn vị)", ["| Bore x Stroke (mm) | 4.02 x 4.72 in"]],
  ["nhãn ô 'Bore x Stroke' '4.02 x 4.72' (inch không ghi)", ["| Bore x Stroke | 4.02 x 4.72"]],
  ["nhãn ô 'Stroke x Bore' '4.72 x 4.02 in' (đảo thứ tự)", ["| Stroke x Bore | 4.72 x 4.02 in"]],
  ["nhãn ô 'Bore x Stroke' '102 x 120 (4.02 x 4.72)' không nói in", ["| Bore x Stroke | 102 x 120 (4.02 x 4.72)"]],
  ["nhãn ô 'Bore x Stroke' '102 x 120 mm (4.02 x 4.72 in)'", ["| Bore x Stroke | 102 x 120 mm (4.02 x 4.72 in)"]],
  ["nhãn ô 'Bore x Stroke' '4.02 x 4.72 in (102 x 120 mm)' (inch trước)", ["| Bore x Stroke | 4.02 x 4.72 in (102 x 120 mm)"]],
  ["nhãn ô 'Bore x Stroke' '4 x 102 x 120' ba số", ["| Bore x Stroke | 4 x 102 x 120"]],
]) { const [h, r] = lab(lines); CASES.push([name, { id: "thu-soat", country: "CN", status: "partial", names: { en: "Thu" }, specTables: [{ n: 1001, title: "thử 6BTA5.9-G2", header: h, rows: r }] }]); }
for (const [name, s] of CASES) {
  const a = show(wa, s), b = show(wb, s);
  console.log(`## ${name}\n  main: ${a}\n  PR  : ${b}${a === b ? "  (=)" : ""}`);
}
