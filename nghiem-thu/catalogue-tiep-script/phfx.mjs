// fact THD / vreg của 4 tờ LS / kwise (như test to-dau-phat-so-pha) trên một worktree: in danh sách
import fs from "node:fs";
const WT = process.argv[2];
const { modelFacts } = await import(`${WT}/suppliers/config-bot.mjs`);
const C = globalThis.GenbidCatalog;
const dir = `${WT}/suppliers/cn/`;
const ids = fs.readdirSync(dir).filter((f) => f.endsWith(".json") && (/TAL\s?-?A?\s?0?46|LSA\s?46\.3|KAL\s?184/i.test(fs.readFileSync(dir + f, "utf8")) || ["kwise-generator.json", "leroy-somer-fuzhou.json"].includes(f)));
const list = ids.map((f) => JSON.parse(fs.readFileSync(dir + f, "utf8"))).filter((d) => d.status !== "incomplete");
const facts = modelFacts(C.build(list), list);
const mine = (f) => (f.supplierId === "leroy-somer-fuzhou" && [1004, 1010, 1018].includes(f.n)) || (f.supplierId === "kwise-generator" && f.n === 1002);
for (const [k, v] of facts) if (k.startsWith("alternator:")) for (const f of v) if (mine(f) && ["thd", "vreg"].includes(f.key)) console.log(k, f.supplierId, f.n, f.key, f.phase, f.line);
