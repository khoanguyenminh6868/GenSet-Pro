// Truy lý do loại / mở loại: chạy candidates cho vài lượt, in dòng của một động cơ (rows hay dropped + ruled + why).
//   node probe.mjs <WT> <CN> <bidhist.json> <engineKey> <lượt1,lượt2,...>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , WT, CN, BIDHIST, ENG, IDS] = process.argv;
process.env.GENBID_SPEC_NORM = "1";
const B = await import(pathToFileURL(path.join(WT, "suppliers", "config-bot.mjs")).href);
const lib = path.join(WT, "suppliers", "row-flags-lib.mjs");
const RF = fs.existsSync(lib) ? await import(pathToFileURL(lib).href) : null;
const CAT = globalThis.GenbidCatalog, BP = globalThis.GenbidBidprice;
const bj = JSON.parse(fs.readFileSync(BIDHIST, "utf8")), docs = bj.docs;
const sups = fs.readdirSync(CN).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(CN, f), "utf8"))).filter((d) => d.status !== "incomplete");
const blocked = RF ? RF.blockedRows(sups, {}) : null;
const hist = Object.values(docs).map((x) => x.d).filter((d) => d && BP.isGensetName(d.bidName) && BP.bidKind(d.bidName) === "supply" && d.config?.text);
const full = CAT.build(sups), cn = B.cnSuppliers(sups), cache = new Map();
const STDE_FILE = path.join(WT, "suppliers", "std-engine.mjs");
const STDE0 = fs.existsSync(STDE_FILE) ? await import(pathToFileURL(STDE_FILE).href) : null;
const STDE = STDE0 && STDE0.stdEngineOn() ? STDE0 : null;
const stdMap = STDE ? await STDE.localSource(sups) : null;
function catFor(origin, sync, partsOnly, brand, gs = origin) {
  const k = [origin, !!sync, partsOnly, brand, gs].join("|");
  if (!cache.has(k)) {
    const grp = B.groupSuppliers(sups, gs, !!sync, partsOnly, brand);
    const cat = { ...full, engines: B.byOrigin(full.engines, origin, cn, grp) };
    const facts = grp ? B.modelFacts({ ...full, engines: B.byOrigin(full.engines, origin, cn) }, sups) : B.modelFacts(cat, sups);
    cache.set(k, { cat, facts });
  }
  return cache.get(k);
}
const want = new Set(IDS.split(","));
for (const d of hist) {
  const key = d.notifyNo, text = d.config.text, kvaText = (d.config.kvas || []).map((k) => `${k.v} ${k.u}`).join(", ");
  if (![...want].some((w) => w.startsWith(key + "#"))) continue;
  const found = B.sizesOf([kvaText, d.bidName], d.bidName, text);
  const runs = B.runsOf ? B.runsOf(found, text, () => B.capacity([d.bidName, kvaText])) : [{ cap: B.capacity([d.bidName, kvaText]), sizing: null }];
  runs.forEach((rn, ri) => {
    if (!want.has(`${key}#${ri}`) || !rn.cap) return;
    const hints0 = B.hintsOf(text, "", rn.sizing), auto = B.originOfHsmt(text, rn.sizing), origin = auto?.origin || "all", sync = B.syncOfRun ? B.syncOfRun(text, rn.sizing) : BP.brandSyncOf(text);
    const partsOnly = B.partsOnlyOf(origin, text, rn.sizing), brand = auto?.basis === "brand" && !partsOnly;
    const { cat, facts } = catFor(origin, sync, partsOnly, brand, B.gensetOriginOf ? B.gensetOriginOf(origin, text, rn.sizing) : origin);
    const R = B.candidates(cat, rn.cap, hints0, { suppliers: sups, origin, cn, sync, facts, ...(blocked ? { blocked } : {}), ...(stdMap ? { std: stdMap } : {}) });
    const hit = (x) => (x.e?.key || "") === ENG;
    console.log(`== ${key}#${ri} cap ${JSON.stringify(rn.cap)} hints compr=${hints0.compr ?? "-"} minDisp=${hints0.minDisp ?? "-"} minCyl=${hints0.minCyl ?? "-"} phase=${hints0.phase ?? "-"} | rows ${R.all.length} dropped ${R.dropped.length}`);
    if (process.argv[7]) console.log("  điểm dòng đầu phát", process.argv[7], ":", R.all.filter((x) => (x.a?.key || "") === process.argv[7]).map((x) => `${x.u.supplierId}|${x.e.key}=${x.score}`).join(" ; ").slice(0, 700));
    console.log("  trong all:", R.all.filter(hit).length, "| dropped:", R.dropped.filter(hit).map((x) => `${x.u.supplierId} ${JSON.stringify(x.ruled)} ${(x.why || []).join("; ").slice(0, 160)}`).join(" || ") || "-");
  });
}
// (thêm) in điểm các dòng có đầu phát = ALT (đối số 8)
if (process.argv[7]) { /* điểm in ở dưới trong vòng lặp qua biến toàn cục */ }
