// Việc 1: 24 tờ keypower in model khác trang. So từng ô với (a) model trang, (b) model in trên tờ, (c) tờ khác cùng động cơ.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const REPO = process.argv[2], DIR = process.argv[3], OUT = process.argv[4];
const { judge } = await import(pathToFileURL(path.join(REPO, "suppliers/ocr-sheets.mjs")).href);
const ids = "p41 p47 p50 p51 p59 p80 p178 p181 p223 p403 p440 p452 p497 p524 p531 p679 p680 p681 p683 p779 p846 p1107 p1113 p1139".split(" ");
const all = new Map();
for (const f of fs.readdirSync(DIR).filter((f) => /^p\d+\.json$/.test(f))) { const d = JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")); all.set(d.id, d); }
const cn = JSON.parse(fs.readFileSync(path.join(REPO, "suppliers/cn/keypower.json"), "utf8"));
const norm = (s) => String(s ?? "").toUpperCase().replace(/[^A-Z0-9./]/g, "");
const nkey = (s) => String(s ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
// Page tables: model → rows (web page n<1001), with page id from source URL.
const pageOf = new Map();
for (const s of cn.sources) { const m = String(s.url).match(/_(p\d+)\.html$/); if (m) pageOf.set(s.n, m[1]); }
const webRows = [];
for (const t of cn.specTables) {
  if (t.n >= 1001 && t.n < 10001 || t.n >= 20001) continue;
  const get = (re) => { for (const r of t.rows || []) { const m = String(r).match(re); if (m) return m[1].trim(); } return null; };
  webRows.push({ n: t.n, pid: pageOf.get(t.n), model: get(/^Model:\s*(.+)$/), engine: get(/^Engine Model:\s*(.+)$/), hz: get(/^Frequency:\s*(\d+)/), prime: get(/^Prime Power \(kW\/kVA\):\s*(.+)$/), standby: get(/^Standby Power \(kW\/kVA\):\s*(.+)$/), fuel: get(/^Fuel cons 100%\(L\/H\):\s*(.+)$/), title: t.title });
}
// Loaded sheets n1001..: n → pid (From:)
const loadedPid = new Map();
for (const s of cn.sources) if (s.n >= 1001 && s.n < 2000) { const md = fs.readFileSync(path.join(REPO, "suppliers", s.file), "utf8"); const m = md.match(/^From:.*_(p\d+)\.html/m); if (m) loadedPid.set(m[1], s.n); }
const eye = JSON.parse(fs.readFileSync(path.join(REPO, "suppliers/ocr-eye-keypower.json"), "utf8")).cells;
// Gate-kept cells of every other sheet (accepted), plus eye cells.
const kept = (d) => { const k = { ...(d.judge?.keep || {}) }; for (const e of eye.filter((e) => e.id === d.id)) if (!k[e.field]?.[0]) k[e.field] = [e.value]; return k; };
const FIELDS = ["power", "rpm", "volt", "hz", "phase", "pf", "fuel", "startKw", "battAh", "battN", "auxV", "chargeA", "length", "width", "height", "weight", "tank", "engineMake", "engine", "cyl", "layout", "cycle", "asp", "bore", "disp", "compr", "engPrime", "engStandby", "gov", "coolOpen", "coolSilent", "oil", "coolant", "speedStab", "start", "exhTemp", "exhFlow", "backP", "intake", "fuelEsp", "fuel100", "fuel75", "fuel50", "excit", "altPf", "vadj", "vreg", "insul", "ip"];
const KEY = ["power", "engine", "length", "width", "height", "weight", "tank", "fuel100", "fuel75", "fuel50", "fuelEsp", "bore", "disp", "cyl", "engPrime", "engStandby"];
const cellEq = (a, b) => norm(a).replace(/L\/H$|L$|MM$|KG$/, "") === norm(b).replace(/L\/H$|L$|MM$|KG$/, "");
const votes = (raw) => { const m = new Map(); for (const x of raw || []) { const k = String(x ?? "").replace(/\s+/g, ""); if (k) m.set(k, (m.get(k) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); };
const out = [], tsv = [["tờ", "trang", "model trang", "model tờ", "động cơ trang", "động cơ tờ (OCR)", "trường", "cột", "giá trị tờ", "phiếu", "chắc (cổng)", "(a) model trang", "(a) nguồn", "(b) model tờ", "(b) nguồn", "(c) cùng động cơ", "(c) nguồn"]];
const summary = [];
for (const id of ids) {
  const d = all.get(id), f = d.sheet.fields, sm = f.model?.[0], web = d.web;
  // Gate on the sheet with the sheet's own model (only for judging which cells are sure; not loading).
  const j = judge(d.sheet, { ...web, model: sm }, "keypower");
  const sure = j.keep || {};
  const eng = f.engine?.[0] ?? votes(d.sheet.raw.engine?.[0])[0]?.[0];
  // (a) page model: the page's web table + any accepted sheet whose page model = page model.
  const A = [], B = [], Cc = [];
  for (const [pid, o] of all) {
    if (pid === id || !o.judge || o.judge.reject) continue;
    const k = kept(o); const om = k.model?.[0] ?? o.web.model, oe = k.engine?.[0] ?? (k.model?.[0] ? o.web.engine : null);
    const src = `${pid}${loadedPid.has(pid) ? ` n${loadedPid.get(pid)}` : " (cổng nhận, chưa nạp)"}`;
    if (nkey(o.web.model) === nkey(web.model)) A.push({ src, k, why: `tờ trang ${pid} (${o.web.model} / ${o.web.engine})` });
    if (nkey(om) === nkey(sm) || nkey(o.web.model) === nkey(sm)) B.push({ src, k, why: `tờ ${pid} (${om} / ${oe ?? o.web.engine})` });
    if (oe && nkey(oe) === nkey(web.engine)) Cc.push({ src, k, why: `tờ ${pid} (${om} / ${oe})` });
  }
  const wk = (w) => ({ src: `trang ${w.pid} n${w.n}`, k: { power: [w.prime, w.standby], engine: [w.engine], hz: [w.hz], fuel: [w.fuel] }, why: `trang ${w.pid}` });
  const wA = webRows.filter((w) => nkey(w.model) === nkey(web.model)), wB = webRows.filter((w) => nkey(w.model) === nkey(sm));
  const s0 = 0; const s = { id, page: web.model, sheet: sm, engPage: web.engine, engSheet: eng, hz: web.hz, webPow: `${web.prime} · ${web.standby}`, sheetPow: (f.power || []).join(" · "),
    A: A.map((x) => x.why), B: B.map((x) => x.why), C: Cc.map((x) => x.why), wA: wA.map((w) => `n${w.n} ${w.pid} ${w.model} ${w.engine} ${w.hz}Hz ${w.prime} · ${w.standby}`), wB: wB.map((w) => `n${w.n} ${w.pid} ${w.model} ${w.engine} ${w.hz}Hz ${w.prime} · ${w.standby}`), cmp: {} };
  A.push(...wA.map(wk)); B.push(...wB.map(wk)); Cc.push(...webRows.filter((w) => w.pid !== s.id && nkey(w.engine) === nkey(web.engine) && w.hz === web.hz).map(wk));
  for (const [tag, list] of [["a", A], ["b", B], ["c", Cc]]) {
    let same = 0, diff = 0, nw = 0; const dl = [];
    for (const fk of FIELDS) {
      const v = f[fk] || []; v.forEach((x, i) => {
        if (x == null) return;
        const others = list.map((o) => ({ src: o.src, v: o.k[fk]?.[i] })).filter((o) => o.v != null);
        if (!others.length) { nw++; return; }
        if (others.some((o) => cellEq(o.v, x))) same++; else { diff++; dl.push(`${fk}${i ? "#2" : ""} tờ "${x}" ↔ ${others.map((o) => `"${o.v}" (${o.src})`).join(", ")}`); }
      });
    }
    s.cmp[tag] = { same, diff, nw, dl };
  }
  for (const fk of FIELDS) (f[fk] || []).forEach((x, i) => {
    const raw = d.sheet.raw[fk]?.[i], vv = votes(raw);
    const pick = (list) => { const o = list.map((o) => ({ src: o.src, v: o.k[fk]?.[i] })).filter((o) => o.v != null); return [o.map((o) => o.v).join(" | "), o.map((o) => o.src).join(", ")]; };
    const webA = fk === "power" ? (i ? web.standby : web.prime) : fk === "engine" ? web.engine : fk === "fuel" ? web.fuel : fk === "hz" ? web.hz : "";
    const [av, as] = pick(A), [bv, bs] = pick(B), [cv, cs] = pick(Cc);
    tsv.push([id, d.url.match(/_(p\d+)/)[1], web.model, sm, web.engine, eng, fk, i + 1, x ?? "", vv.map(([k, n]) => `${k}×${n}`).join(" "), sure[fk]?.[i] != null ? "có" : (j.drop?.[`${fk}${i ? "#2" : ""}`] || "không"), [webA && `web: ${webA}`, av].filter(Boolean).join(" | "), as, bv, bs, cv, cs]);
  });
  summary.push(s);
}
fs.writeFileSync(OUT + ".json", JSON.stringify(summary, null, 1));
fs.writeFileSync(OUT + ".tsv", tsv.map((r) => r.join("\t")).join("\n") + "\n");
for (const s of summary) console.log(`${s.id} trang ${s.page} / ${s.engPage} [${s.webPow}] · tờ ${s.sheet} / ${s.engSheet} [${s.sheetPow}]\n  wA: ${s.wA.join("; ")}\n  wB: ${s.wB.join("; ") || "-"}\n  A: ${s.A.join("; ") || "-"}\n  B: ${s.B.join("; ") || "-"}\n  C: ${s.C.join("; ") || "-"}\n  a ${JSON.stringify([s.cmp.a.same, s.cmp.a.diff, s.cmp.a.nw])} b ${JSON.stringify([s.cmp.b.same, s.cmp.b.diff, s.cmp.b.nw])} c ${JSON.stringify([s.cmp.c.same, s.cmp.c.diff, s.cmp.c.nw])}\n  bdiff: ${s.cmp.b.dl.join(" ; ")}\n  cdiff: ${s.cmp.c.dl.slice(0, 12).join(" ; ")}`);
