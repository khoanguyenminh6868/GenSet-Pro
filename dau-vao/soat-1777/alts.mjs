// Soát ctlCands ("Phương án khác"): với mỗi chữ HSMT có tên truyền thông × vài bộ chính của từng hãng, gọi check() và ghi các phương án khác.
//   node alts.mjs <cây mã> <hsmttext.json> <out.json> [giới hạn số chữ]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [WT, HT, OUT, LIM] = process.argv.slice(2);
process.env.GENBID_SPEC_NORM = "1"; process.env.GENBID_STD_ENGINE = "0";
const B = await import(pathToFileURL(path.join(WT, "suppliers", "config-bot.mjs")).href);
const CAT = globalThis.GenbidCatalog;
const CN = path.join(WT, "suppliers", "cn");
const sups = fs.readdirSync(CN).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(CN, f), "utf8"))).filter((d) => d.status !== "incomplete");
const facts = B.modelFacts(CAT.build(sups), sups);
const texts = JSON.parse(fs.readFileSync(HT, "utf8"));
const MAINS = [["InteliLite 4 AMF25", "ComAp"], ["InteliNano AMF5", "ComAp"], ["DSE7320 MKII", "Deep Sea"]];
const CTL_LINE = "| Bộ điều khiển | x |";
const out = {}; let n = 0;
for (const [id, v] of Object.entries(texts)) {
  const text = v?.text; if (!text) continue;
  const names = B.hsmtCommNames(text); if (!names.length) continue;
  if ((n++) % (+LIM || 1) !== 0) continue;
  const h = names.join(", ");
  let res;
  try {
    res = B.check({
      requirements: [{ code: "ctl_comm", item: "Truyền thông", part: "controller", level: "core", parts: names.map((item) => ({ item })), quote: h }],
      configs: MAINS.map(([model, make], i) => ({ rank: i + 1, controller: { model, make, src: { kind: "controller", supplierId: "uleengen-test", n: 3001, line: CTL_LINE } },
        checks: [{ item: "Truyền thông", part: "controller", status: "unclear", parts: names.map((item) => ({ item, status: "unclear", offered: "Datasheet chưa ghi" })) }] })),
    }, { hsmtText: text, suppliers: sups, readWeb: () => null, origin: "all" }).result.configs;
  } catch (e) { out[id] = { error: String(e.message).slice(0, 160) }; continue; }
  for (const c of res) {
    const alts = (c.controller.alternatives || []).map((a) => `${a.model}${a.modules?.length ? "+" + a.modules.map((m) => m.model).join("+") : ""} ${a.met}/${a.total ?? ""}`);
    const dev = (c.controller.alternatives || []).map((a) => B.ctlDeviceOf(facts, sups, a.model) ? a.model : null).filter(Boolean);
    out[`${id}|${c.controller.model}`] = { alts, dev };
  }
}
console.error("chữ", n, "lượt", Object.keys(out).length);
fs.writeFileSync(OUT, JSON.stringify(out));
