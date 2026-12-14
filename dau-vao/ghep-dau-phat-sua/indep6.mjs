// mục 6 trên dữ liệu thật: alt-fill.json chỉ giữ ứng viên ≤ mức HSMT (như khi không dòng nào khác trong 30 cần ≥ 43), check lại.
// usage: node indep6.mjs <repo root> <run dir copy>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [root, dir] = process.argv.slice(2);
const B = await import(pathToFileURL(path.join(root, "suppliers/config-bot.mjs")).href);
const af = path.join(dir, "alt-fill.json"), all = JSON.parse(fs.readFileSync(af, "utf8"));
const keep = all.filter((c) => (c.sheet?.kva ?? 0) <= 40);
fs.writeFileSync(af, JSON.stringify(keep));
fs.copyFileSync(path.join(dir, "result.checked.json"), path.join(dir, "result.json"));
const sup = JSON.parse(fs.readFileSync(path.join(dir, "suppliers.json"), "utf8"));
const origin = JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8")).origin;
const r = B.checkDir(dir, sup, [], origin);
console.log("alt-fill kept:", keep.map((c) => c.model).join(", "));
for (const c of r.result.configs) if (c.alternator?.altFill || (c.gaps || []).some((g) => /^Đầu phát ghép/.test(g))) console.log(`#${c.rank} ${c.engine?.model}: ${c.alternator?.model || "-"} kva=${c.alternator?.altFill?.kva} | ${(c.gaps || []).filter((g) => /^Đầu phát/.test(g)).map((g) => g.slice(0, 160)).join(" // ")}`);
const r2 = B.checkDir(dir, sup, [], origin);
console.log("lũy đẳng (check lại trên cùng result.json):", JSON.stringify(r.result.configs) === JSON.stringify(r2.result.configs));
