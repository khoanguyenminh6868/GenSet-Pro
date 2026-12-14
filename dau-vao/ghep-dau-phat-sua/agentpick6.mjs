// mục 1 trên dữ liệu thật: AI đặt một đầu phát của alt-fill.json (main: TAL 042 E 39,5 / LSA 42.3 S5 40) cho DP024CAP (prime 43), check.
// usage: node agentpick6.mjs <repo root> <run dir copy> <alt-fill.json to use> <model>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [root, dir, afFrom, model] = process.argv.slice(2);
const B = await import(pathToFileURL(path.join(root, "suppliers/config-bot.mjs")).href);
fs.copyFileSync(afFrom, path.join(dir, "alt-fill.json"));
const list = JSON.parse(fs.readFileSync(afFrom, "utf8")), m = list.find((c) => c.model === model);
const res = JSON.parse(fs.readFileSync(path.join(dir, "result.checked.json"), "utf8"));
const c0 = res.configs.find((c) => c.engine?.model === "DP024CAP");
B.altAutoUndo(c0);
c0.alternator = { model: m.model, make: m.make, src: m.src };
fs.writeFileSync(path.join(dir, "result.json"), JSON.stringify(res));
const sup = JSON.parse(fs.readFileSync(path.join(dir, "suppliers.json"), "utf8"));
const origin = JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8")).origin;
const r = B.checkDir(dir, sup, [], origin);
const c = r.result.configs.find((x) => x.engine?.model === "DP024CAP");
console.log(`AI đặt ${model} → #${c.rank} ${c.alternator?.model || "-"} byCode=${!!c.alternator?.altFill?.byCode} kva=${c.alternator?.altFill?.kva}`);
console.log("  problems:", (r.problems || []).filter((p) => /đầu phát ghép/.test(p)).join(" / "));
console.log("  gaps:", (c.gaps || []).filter((g) => /^Đầu phát/.test(g)).map((g) => g.slice(0, 170)).join(" // "));
console.log("  notes 'Code đã bỏ':", (r.result.notes || []).filter((n) => /Code đã bỏ/.test(n)).join(" / ") || "không");
