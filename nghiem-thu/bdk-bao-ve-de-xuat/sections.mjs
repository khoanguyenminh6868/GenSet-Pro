// node sections.mjs <repo> <out.tsv>: danh sách cảnh báo / dừng máy CÓ NHÃN LOẠI trong tờ hãng BĐK (không phải bảng ANSI):
//  SmartGen: đề mục "WARNING ALARM(S)" / "SHUTDOWN ALARM(S)" / "TRIP AND STOP ALARM" / "TRIP ALARM" + dòng "| n | Tên".
//  Deep Sea: dòng "IEEE C37.2 - NN <tên thiết bị>" (manual 1016) + đề mục "Warnings" / "Shutdowns" / "Electrical Trips".
// Gắn model bằng controllerSheetFacts (như bộ đọc). Chỉ đo, không phải bộ đọc.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, outTsv] = process.argv.slice(2);
const S = path.join(repo, "suppliers");
await import(pathToFileURL(path.join(repo, "web", "spec-std.js")).href);
await import(pathToFileURL(path.join(S, "spec-standard.mjs")).href);
const { controllerSheetFacts } = await import(pathToFileURL(path.join(S, "config-bot.mjs")).href);
const { otherSheet, foreignSheet } = await import(pathToFileURL(path.join(S, "controllers-features.mjs")).href);
const NFKC = (s) => String(s ?? "").normalize("NFKC").replace(/\s+/g, " ").trim();
const HEAD = /^(?:\|\s*)?(?:\d+(?:\.\d+)*\s*\|?\s*)?(WARNING|SHUTDOWN|TRIP AND STOP|TRIP|ELECTRICAL TRIP|INDICATION|BLOCK|ALARM)\s+ALARMS?\s*\|?$/i;
const NEXT = /^(?:\|\s*)?\d+(?:\.\d+)+\s*\|?\s*[A-Z]{3,}|^(?:\|\s*)?\d+\s*\|\s*[A-Z][A-Z ]{4,}\|?$/; // đề mục số kế tiếp
const ITEM = /^\|\s*(\d{1,2})\s*\|\s*([A-Za-z][^|]{2,60}?)\s*(?:\||$)/;
const DSE_HEAD = /^(?:\|\s*)?(?:\d+(?:\.\d+)*\s*\|?\s*)?(Warnings?|Shutdowns?|Electrical Trips?)\s*\|?$/i;
const IEEE = /IEEE C37\.2\s*[-–]\s*(\d{2}[A-Z]?)\s+([A-Za-z][A-Za-z /-]{2,50}?)(?:\s+Device|\s*\||$)/;
const dir = path.join(S, "cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const rows = [];
for (const s of list) {
  if (s.role !== "controller_maker" || !["smartgen", "deep-sea-electronics"].includes(s.id)) continue;
  for (const t of s.specTables || []) {
    if (otherSheet(t.title) || foreignSheet(t)) continue;
    const byLine = new Map();
    for (const { model, f } of controllerSheetFacts(s, t)) { if (!byLine.has(f.line)) byLine.set(f.line, new Set()); byLine.get(f.line).add(model); }
    let kind = null;
    t.rows.forEach((r) => {
      const l = NFKC(r);
      if (/\.{4,}/.test(l)) return;
      const h = l.match(s.id === "smartgen" ? HEAD : DSE_HEAD);
      if (h) { kind = h[1].toLowerCase().replace(/s$/, ""); return; }
      if (kind && NEXT.test(l)) kind = null;
      const it = s.id === "smartgen" && kind ? l.match(ITEM) : null;
      const ie = s.id === "deep-sea-electronics" ? l.match(IEEE) : null;
      if (!it && !ie) return;
      const name = it ? it[2].trim() : `${ie[2].trim()} (IEEE C37.2 ${ie[1]})`;
      for (const m of byLine.get(r) || []) rows.push([s.id, t.n, m, it ? kind : "ieee", name, l.slice(0, 200)].join("\t"));
    });
  }
}
fs.writeFileSync(outTsv, "ncc\tn\tmodel\tloai\tten\tdong\n" + rows.join("\n") + "\n");
const agg = {};
for (const r of rows) { const [ncc, , m, k, name] = r.split("\t"); const a = (agg[`${ncc}\t${k}`] ||= { models: new Set(), names: new Set() }); a.models.add(m); a.names.add(name.toLowerCase()); }
for (const [k, a] of Object.entries(agg)) console.log(`${k}\tmodel ${a.models.size}\ttên khác nhau ${a.names.size}\t${[...a.models].sort().join(" ")}`);
