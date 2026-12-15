// Datasheets of ONE genset each, for the suppliers on web/catalog.js SHEET_FORMATS (gp-cgm-datasheet, Khoa 07/12/2026 "cào tất cả
// datasheet của green-power và cgm"; điều phối 08/12/2026):
//   node suppliers/sheet-datasheets.mjs <id> --pages                  links of the specs/<id>.json pages (datasheetLinks)
//   node suppliers/sheet-datasheets.mjs <id> --urls <file>            one URL per line (first tab-separated cell; second: page)
//   [--text-cache <dir>]  use <dir>/<file name>.txt as the sheet's text when there (the output of this same reading, saved by
//                         an earlier download: pdftotext -table + pdfText), else download
// Each sheet is read as crawl-datasheets.mjs reads a PDF (xpdf pdftotext -table, pdfText) and saved whole as sources/<id>/<n>.md
// (n from 1001 after the datasheets kept); datasheets/<id>.json gets { n, url, title: "Datasheet: <genset>", from, header: [], rows }
// with rows = the lines catalog.js SHEET_PICK keeps, word for word. Earlier tables of a listed format are replaced; other
// datasheet tables (a catalogue, n1001) are kept with their n. Then: merge-specs.mjs <id>, verify.mjs.
// A sheet is kept only when the genset it names is the one its file name names (green-power "GP280-SCANIA-ST-0.pdf" → a set
// "GP280 …"; cgm "it-en-fr-80B.pdf" → "80B"): no model is guessed. green-power posts each set four times (ST / LE / LI / MC:
// Stamford, Leroy-Somer, Linz, Mecc Alte alternators; the engine part is the same): ONE is kept, ST else LE, LI, MC (điều phối
// 08/12/2026), which also keeps the n inside 1001–1999 (1,296 links; 2001+ are internet finds).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { pdfText, datasheetLinks } from "./crawl-datasheets.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const FIRST = 1001, LAST = 1999;

// The genset a file name names, and the variant group of a file (one sheet kept per group).
const NAMING = {
  "green-power-generators": (file) => {
    const m = file.match(/^(GP[^-]+)-([A-Z]+)-(ST|LE|LI|MC)-(.+)\.pdf$/i);
    // "GP280-SCANIA-…" names the set GP280; "GP10006M31-BAUDOUIN-…" the set GP1000 with engine 6M31 (the sheet: "GP1000 SM/B"),
    // "GP330TAD1341-VOLVO-…" GP330 with TAD1341GE: the rest of the name must be part of the sheet's engine model.
    const fits = (g, engine) => {
      const b = g.replace(/\s+[A-Z]{1,3}\/\S+$/, "").replace(/\s+/g, "").replace(/-[A-Z]+$/, ""), rest = m[1].slice(b.length);
      return m[1].toUpperCase().startsWith(b.toUpperCase()) && (!rest || C.keyOf(engine || "").includes(C.keyOf(rest)));
    };
    // "GP760-BAUDOUIN-LE-0-1.pdf", "GP1460-VOLVO-LI-SV-2.pdf": a re-upload number after the suffix, the same set as "…-ST-0.pdf".
    return m ? { group: `${m[1]}-${m[2]}-*-${m[4].replace(/^(.+?)-\d+$/, "$1")}`.toUpperCase(), variant: m[3].toUpperCase(), fits } : null;
  },
  "cgm-italia": (file) => {
    const m = file.match(/^it-en-fr-(\d+[A-Z]+)\.pdf$/);
    return m ? { group: m[1], variant: "", fits: (g) => g === m[1] } : null;
  },
};
// PDF đợt 1 (byText formats): the set is the one the sheet PRINTS; a file name that names a set must name that one
// (kaihua "hc-550gf2-13l.pdf" → "HC-550GF2-13L"; "hc-220gf.pdf" printing Baifa's "BF-P220" is not kaihua's set). A name that
// names none (voltgent's "6aa8fb1be0be3.pdf", kaihua's "20250830094639252.pdf") leaves the check to the sheet's own text.
const compact = (x) => String(x).toUpperCase().replace(/\.PDF$/, "").replace(/[^A-Z0-9]/g, "");
const byFile = (file) => ({ group: file, variant: "", byText: true, fits: (g) => /^\d+\.pdf$|^[0-9a-f]{12,}\.pdf$/i.test(file) || compact(file).startsWith(compact(g)) });
// aurora-generators (pdf-edge, 13/12/2026): "agi28p-e_specifications.pdf" prints "AGi28P".
NAMING["aurora-generators"] = byFile;
NAMING["kaihua-genset"] = byFile;
// agg-power (PDF đợt 1b): "DG SPEC CU110D5-6BT5.9-G2.pdf", "DG SPEC CU1250G5-NG-K50N-G10_104452.pdf": the name after "SPEC "
// starts with the set the sheet prints, then "-" (or ends).
NAMING["agg-power"] = (file) => ({ group: file, variant: "", byText: true,
  fits: (g) => { const n = file.replace(/\.pdf$/i, "").replace(/^[A-Z]{2} SPEC\s+/i, ""); return n.toUpperCase() === g.toUpperCase() || n.toUpperCase().startsWith(g.toUpperCase() + "-"); } });
// superwatt-swt (PDF đợt 1b): "0a8aa03cf53d-SV770-EN-TWD1645GE.pdf", "…-332kW-60HZ-diesel-generator-SCM415X-6ZTAA13-G3-…":
// one word of the name (between "-") is the set the sheet prints; a name with no such word ("…-SC250-…" for a sheet
// printing "SC250X") is not that sheet's.
NAMING["superwatt-swt"] = (file) => ({ group: file, variant: "", byText: true,
  fits: (g) => file.replace(/\.pdf$/i, "").split(/[-_]+/).some((w) => w.toUpperCase() === g.toUpperCase()) });
// hosem-power (PDF đợt 1b): "Specification of A-C200.pdf" names the set; "Specification of 1000kVA Cummins Generator Set.pdf"
// names none (the sheet's text decides).
NAMING["hosem-power"] = (file) => ({ group: file, variant: "", byText: true,
  fits: (g) => { const m = file.match(/\bA-[A-Z]+\d+[A-Z]?(?![A-Z0-9])/i); return m ? C.keyOf(m[0]) === C.keyOf(g) : true; } });
// sanq-power (PDF đợt 1b): "SQP10（S）  403A-11G1.pdf", "SQC125-6（S） 6BT5.9-G2.pdf": the name before "（S）" is the set (the
// sheet prints "Model ：SQP10（S）", read as SQP10); a file name without "（S）" must start with the set ("SQP16.pdf").
NAMING["sanq-power"] = (file) => ({ group: file, variant: "", byText: true,
  fits: (g) => { const m = file.match(/^(.+?)\s*[（(]S[）)]/); return m ? C.keyOf(m[1]) === C.keyOf(g) : compact(file).startsWith(compact(g)); } });
// PDF đợt 1a: landtop names most sheets with 10 random letters ("3ZTm3PBjcf.pdf"), some with the set ("LTP10P.pdf").
NAMING["landtop-fuzhou"] = (file) => { const b = byFile(file); return { ...b, fits: (g) => b.fits(g) || (/^[A-Za-z0-9]{10}\.pdf$/.test(file) && !/^LTP/i.test(file)) }; };
NAMING["voltgent"] = byFile;
// PDF đợt 1a (tiếp): wintpower names a sheet by engine + kVA ("4B3.9-G1-4B3.9-G2-30KVA-CUMMINS-GENSET-DATASHEET1.pdf" prints
// WT-C25), never by the set: the set is the one the sheet prints (its own head line and set row must agree, wintpowerWT).
NAMING["wintpower"] = (file) => ({ group: file, variant: "", byText: true, fits: () => true });
// PDF đợt 1a (tiếp): fdk-energy names a sheet by the set without the "FDK-" the sheet prints ("CG250-H1-QSL9-G2.pdf" → "FDK-CG250/H1").
NAMING["fdk-energy"] = (file) => { const b = byFile(file); return { ...b, fits: (g) => b.fits(String(g).replace(/^FDK-/, "")) }; };
NAMING["westinpower"] = byFile; // PDF đợt 1a (tiếp): "TP2500T.pdf", "TP1100(127 220V)/TP1100LS.pdf" name the set
// westinpower-tan-so (Khoa duyệt 14/12/2026): a westinpower sheet of another FREQUENCY or VOLTAGE is its own configuration, so the
// "one sheet" key of the set is set + engine + frequency + voltage, all from the sheet's own head line ("DIESEL GENERATING SET
// 220/127V-60Hz-3Phase", catalog.js setVoltKey), never from the link. The link's folders ("60Hz/TP/TP1100(127 220V)/…") must
// agree with the sheet: a "50Hz/" link holding a 60 Hz sheet (TP220LS, TP220ZS) is not taken (listed with the two values).
// Only westinpower. (T / L / Z, one per set, is applied after this, within one frequency + voltage: suppliers/CLAUDE.md.)
// koten-power (sua-nho-1412-b, Khoa duyệt 14/12/2026): a koten sheet of another FREQUENCY is its own configuration too (KDY-100/S
// LR4M3L-D 50 Hz ↔ 60 Hz; KDY-70/S LR4B3Z-D 50 Hz beside the web's 60 Hz row): the key adds the frequency the reader gives (the
// head's, only when the power row agrees with it: KDY-70/S "60HZ YTO 70KVA" heads "50Hz" and prints "60/1800", no frequency, key
// ""), and a sheet whose frequency is not the web row's (`FREQ_CONFIG`) is taken as its own configuration, not left out. Only
// koten: other suppliers keep "one sheet per set + engine" and "another frequency than the web row is not taken".
export const SHEET_VARIANT = { westinpower: (o) => C.setVoltKey(o.freq, o.setVolt) || "", "koten-power": (o) => (o.freq ? String(o.freq) : "") };
export const FREQ_CONFIG = new Set(["koten-power"]);
export function linkAgrees(id, url, o) {
  if (id !== "westinpower") return null;
  const u = decodeURIComponent(new URL(url).pathname), f = u.match(/\/(50|60)Hz\//), v = u.match(/\((\d{3}) (\d{3})V\)\//);
  const why = [];
  if (f && +f[1] !== o.freq) why.push(`link ${f[1]} Hz, tờ ${o.freq} Hz`);
  if (v && C.setVoltKey(o.freq, `${v[1]}/${v[2]}V`)?.split("|")[1] !== C.setVoltKey(o.freq, o.setVolt)?.split("|")[1]) why.push(`link ${v[1]}/${v[2]} V, tờ ${o.setVolt || "không ghi"}`);
  return why.length ? `link khác chữ tờ: ${why.join("; ")}` : null;
}
NAMING["pauway-tianjin"] = byFile;
// fg-wilson (pdf-edge, 13/12/2026): the files are Caterpillar asset numbers ("CM20160905-12528-29970"), they name no set.
NAMING["fg-wilson"] = (file) => (/^CM\d{8}-[0-9a-z]+-[0-9a-z]+$/.test(file) ? { group: file, variant: "", byText: true, fits: () => true } : null);
// PDF đợt 1a (đọc lại longkai-power): "LG55SC-aidlo….pdf", "LG1000C+2-aidlr….pdf", "LG120CQSB无参数资料.xls2-….pdf",
// "LG100WP-60HZ-….pdf" begin with the set the sheet prints.
NAMING["longkai-power"] = byFile;
// PDF đợt 2: long-gen "CATALOGUE-GENSET-LGFS-187.pdf" names the set (byFile); mecca "MC110YT+Generator+Set+Technical+Data-….pdf" too.
// uleengen names a power and an engine make ("100KVA-Cummins-diesel-generator-specification.pdf"), never the set: the sheet's own
// text names it (the reader's "| GENERATOR | UC100GFS"). `fits` gets the set and the engine only: it checks the file name's shape;
// that the file's power and engine make are the sheet's is checked on every stored sheet by pdf-dot-2.test.mjs.
NAMING["long-gen"] = (file) => byFile(file.replace(/^CATALOGUE-GENSET-/i, ""));
// PDF đợt 4c: maverick "FAW-33S-50Hz-3-Phase-Silent.pdf" / "AGF-44S-50Hz-…" prints "AGF-33S": the figure + "S" after the first "-".
NAMING["maverick-generators"] = (file) => ({ group: file, variant: "", byText: true, fits: (g) => { const m = file.match(/^(?:FAW|AGF)-(\d+S)-50Hz-/); return !!m && g === `AGF-${m[1]}`; } });
NAMING["mecca-power"] = byFile;
// PDF đợt 4c (gas sets): repower-gas names the set's power ("300kw 50Hz Technical Specification.pdf", "Main specification of 1.2MW gas
// genset.pdf", "1900kw Natural Gas Genset(20V).pdf"): the sheet's set must begin with that kW ("300GF-T", "1200GF-T"). jichai-huanneng
// "1.pdf", "Technical-data.pdf", "natural-gas-generator.pdf" name no set: the sheet's own text names it.
NAMING["repower-gas"] = (file) => ({ group: file, variant: "", byText: true, fits: (g) => {
  const m = file.match(/(?:^|\s)(\d+(?:\.\d+)?)(kw|mw)\b/i), kw = m && Math.round(+m[1] * (/mw/i.test(m[2]) ? 1000 : 1));
  return !!kw && new RegExp(`^${kw}GF`).test(g);
} });
NAMING["jichai-huanneng"] = (file) => ({ group: file, variant: "", byText: true, fits: () => /^(\d+|[A-Za-z-]+)\.pdf$/.test(file) });
// PDF đợt 3 phần A: koten names a sheet by frequency + engine make + kVA ("50HZ YTO 100KVA Diesel Generator Set Specification.pdf",
// "FAWDE 60Hz 340kVA Diesel Genset Specification.pdf"), never by the set: the set is the one the sheet prints (kotenKD).
NAMING["koten-power"] = (file) => ({ group: file, variant: "", byText: true, fits: () => /^(\d+HZ \S+|FAWDE \d+Hz) \d+kVA Diesel Gen(erator )?[Ss]et Specification\.pdf$/i.test(file) });
// kente-power names its sheets with 8–9 hex ("7998c71c1.pdf"): the set is the one the sheet prints (kentKT).
NAMING["kente-power"] = (file) => ({ group: file, variant: "", byText: true, fits: () => /^[0-9a-f]{8,9}\.pdf$/i.test(file) });
// teksan's rental sheets are pages ".../pdf/7077/TJ30-RPE/400/" (no file name; the set is a path segment): the set is the one the
// sheet prints (teksanTJ), and a link naming another set is not its sheet.
NAMING["teksan"] = (file) => ({ group: file, variant: "", byText: true, fits: () => file === "" });
// lees-power (ldycdn CDN): "LSC100S3-6-aidnkBpoKqqRliSnqqonrljk.pdf" — the name before "-aid…" is the set the sheet prints
// ("LSC100S3-6" is not "LSC100S3"); other names must start with the set.
NAMING["lees-power"] = (file) => ({ group: file, variant: "", byText: true, fits: (g) => {
  const m = file.match(/^(.+?)-aid[A-Za-z]+\.pdf$/);
  return m ? m[1].toUpperCase() === String(g).toUpperCase() : compact(file).startsWith(compact(g));
} });
NAMING["uleengen"] = (file) => ({ group: file, variant: "", byText: true, fits: () => /^\d+(\.\d+)?(KVA|KW)-[A-Za-z]+-diesel-generator-(specification|silent|standby)\.pdf$/i.test(file) });
// powerzoo (PDF đợt 1b tiếp): "B100P5+(4M10G110+5)-aidljBpiKirloSRklrkrioikn.pdf", "C40P5-4BT3.9-G1-aidpo….pdf",
// "YC150P5（YC6B205L-D20）50Hz-aidll….pdf": the name begins with the set the sheet prints (byFile), and the engine the name
// writes after it must be the one the sheet prints (as agg's sheets of another set's template: "Y9P5（3TNV76-GGE）" printing
// "3TNM68-GGE" is not taken, neither as the web's set nor as a configuration of its own). A name with no engine leaves it to the text.
NAMING["powerzoo"] = (file) => {
  const b = byFile(file);
  return { ...b, fits: (g, engine) => {
    if (!b.fits(g)) return false;
    // (letters and digits only: the name writes "/" and spaces as "+", "4M10G110+5" = "4M10G110/5"; the tail "50Hz",
    // "-EU+Stage+Ⅴ" is no part of the engine)
    const az = (x) => String(x).toUpperCase().replace(/[^A-Z0-9]/g, "");
    const rest = az(file.replace(/\.pdf$/i, "").replace(/-aid[A-Za-z]+$/, "").replace(/-EU\+Stage\+Ⅴ$/, "").replace(/-?\d{2}Hz$/i, "").slice(String(g).length));
    return !/\d/.test(rest) || rest === az(engine || "");
  } };
};
// PDF đợt 4: mpmc-powertech "MCL1000S1OSSCKTA38G5LY404EDSE4520.pdf", "MC1150(S)-2(QSK38-G5) specification.pdf": the name's
// letters and digits begin with the set's ("MCL1000(S)-1" → MCL1000S1).
NAMING["mpmc-powertech"] = byFile;
// gfe-power "500kVA_GFE550CSC_Tech_Data_Sheet.pdf", "18kVA_GFE20BSC-1.pdf": one "_" word of the name is the set the sheet prints.
NAMING["gfe-power"] = (file) => ({ group: file, variant: "", byText: true,
  fits: (g) => { const n = file.replace(/\.pdf$/i, "").toUpperCase(), G = String(g).toUpperCase(); return n.split("_").some((w) => w === G) || n.startsWith(G + "-GFE-") || n.startsWith(G + "_"); } });
// winco (`multi`: one sheet, several sets; điều phối 13/12/2026 "nạp cả model chưa có trên web"): the file name "SP-258_DR100F4.pdf" must name
// one of the sets the sheet prints, by their letters and figures ("DR100"); a name of a size only ("SP-203_30PTOC4.pdf") likewise.
// Not checked against the sheet's whole name: SP-260_DR600F4.pdf prints DR600V4 (the Volvo set), the printed name is kept.
NAMING["winco"] = (file) => ({ group: file, variant: "", byText: true, fits: (g) => g.split(", ").some((x) => compact(file).includes(compact(x.match(/^(?:\d+[A-Z]+|[A-Z]+\d+)/)[0]))) });
// PDF đợt 4d: powerco "Data-Sheet-PCS65P-PCS100P.pdf", "Data-Sheet-PCS135-PCS200P.pdf", "Data-Sheet-PCS225P-PCS250P-1206.pdf": the
// figures of the first and the last set the sheet prints (its power table, in order).
NAMING["powerco-systems"] = (file) => ({ group: file, variant: "", byText: true, fits: (g) => {
  const m = file.match(/^Data-Sheet-PCS(\d+)P?-PCS(\d+)P(?:-\d+)?\.pdf$/), s = g.split(", ").map((x) => x.match(/^PCS(\d+)P$/)?.[1]);
  return !!m && s.length >= 2 && s[0] === m[1] && s[s.length - 1] === m[2];
} });
// PDF đợt 4b: biao-xiamen names its sheets by upload time or a number ("20260122144157_94417.pdf", "12.pdf"), never the set: the
// sheet's own text names it.
NAMING["biao-xiamen"] = (file) => ({ group: file, variant: "", byText: true, fits: () => /^\d+(_\d+)?\.pdf$/i.test(file) });
// genlitec names a power, a make and an engine ("50hz-120kw-cummins-6btaa5-9-g2-diesel-generator-30-file-1.pdf"), never the set;
// the engine of the name is not always the sheet's (that sheet prints 6BTAA5.9-G12 on both pages): the sheet's text decides.
NAMING["genlitec"] = (file) => ({ group: file, variant: "", byText: true, fits: () => true });
// younes-bros names a make, an engine and a power ("ListerPetter-LP443G3-83KVA.pdf"), or nothing of the set
// ("Specification Sheet…"): the sheet's own head line "YBLP 83 – LP443G3" decides.
NAMING["younes-bros"] = (file) => ({ group: file, variant: "", byText: true, fits: () => true });
// PDF đợt 4b: genesal-energy "GEN110FC_50Hz_NEF45-TM2A_ECP-34-2S4A.pdf", "GEN14-5KC_60Hz_…" (the canopied name): its letters and
// figures are the set the sheet prints first ("GEN110F", "GEN14,5K") + "C".
NAMING["genesal-energy"] = (file) => ({ group: file, variant: "", byText: true, fits: (g) => compact(file.split("_")[0]) === compact(g) + "C" });
// plus-power names its sheets by a hash ("006490eb9eebd12999cbc56fa7dbcb75.pdf"): the sheet's text decides.
NAMING["plus-power"] = (file) => ({ group: file, variant: "", byText: true, fits: () => /^[0-9a-f]{32}\.pdf$/i.test(file) });
const ORDER = ["ST", "LE", "LI", "MC", ""];
// PDF đợt 4c (Khoa duyệt 13/12/2026): suppliers whose several sheets of one set + engine ("_new", "_unbranded_datasheet",
// "Updated_Fuel_Lines" of gfe-power) are read as one when the reading is the same (see the `parts` loop). The comparison is of every
// figure (power, frequency, engine make + code, alternator, controller, each spec's key, build, value and unit), not of labels.
// lees-power (PDF đợt 3 phần A, a3, Khoa duyệt 14/12/2026): 103 sets whose 2–3 links (the CDN posts a sheet again) differ in text.
const SAME_READ = new Set(["gfe-power", "lees-power"]);
// PDF đợt 3 phần A, a3 (Khoa duyệt 14/12/2026): a set + engine taken now that an older sheet table of ANOTHER link already has
// (lees-power "Datasheet: PDF" of crawl-datasheets, read before the sheet reader: mostly the power only, "LSV350S3-E rated 254")
// replaces that table only when the set, the engine and the frequency are the same; the old table's frequency is its record's,
// else the one "| Hz | 50" (or "| Frequency | Hz | 60", maybe followed by a cell of the column the old page interleaves:
// "| Frequency | Hz | 60 | ØThe generator set complies with ISO 8528-5") its own saved text prints, one value only. Any of the
// three not the same, or not known:
// the old table stays and the sheet is not taken (luật một tờ). Sheets of another frequency / engine are never merged.
const REPLACE_OLD = { "lees-power": /^Datasheet: PDF$/ };
export function oldSheetFreq(text) {
  const hz = new Set();
  for (const l of String(text).split("\n")) { const m = l.match(/^\|\s*(?:Frequency\s*\|\s*)?Hz\s*\|\s*(50|60)\s*(?:\|.*)?$/); if (m) hz.add(+m[1]); }
  return hz.size === 1 ? [...hz][0] : null;
}
const spOf = (s) => `${s.key}|${s.build || ""}|${s.value}|${s.unitCell || ""}`;
const readParts = (o) => ({
  power: JSON.stringify(o.power ?? null), freq: String(o.freq ?? ""), brand: String(o.brand ?? ""), engine: String(o.engine),
  alt: o.alt ? `${o.alt.model}|${o.alt.brand || ""}|${(o.alt.specs || []).map(spOf).sort().join(";")}` : "", ctl: o.ctl ? String(o.ctl.value) : "",
  // (one spec per line: a value may hold ";", lees "208/120; 220/127; 416/240;")
  specs: (o.specs || []).map(spOf).sort().join("\n"), encSpecs: (o.encSpecs || []).map(spOf).sort().join("\n"),
});
export const readSum = (o) => JSON.stringify(readParts(o));
// PDF đợt 3 phần A, a4 (Khoa duyệt 14/12/2026 "làm 1,2,3 cho lees"; lees-power only, not gfe-power): of several sheets of one set +
// engine whose readings differ, the one whose reading holds EVERY cell of each other one is read, when the cells they share are
// the same figure; a cell may differ only in how its unit is written or in spaces ("7.1 L/H" ↔ "7.1 L/h", "21.927L" ↔ "21.927 L").
// A figure that differs, a word that differs (HYUNDAI ↔ DOOSAN), or sheets that each have a cell the other has not: none is read.
const SAME_CONTAINS = new Set(["lees-power"]);
// one cell as compared: spaces out; a figure's trailing zeros out ("14.0:1" ↔ "14:1", the same figure); the unit (the value's
// letters after its figure, and the unit cell) in lower case
const cellNorm = (v, unit = "") => {
  const s = `${v ?? ""}${unit ?? ""}`.replace(/\s+/g, "").replace(/(\d+)\.(\d*?)0+(?!\d)/g, (x, a, b) => (b ? `${a}.${b}` : a));
  const m = s.match(/^([\d.,:*x×/]*\d)(\D.*)?$/i);
  return m ? m[1] + (m[2] || "").toLowerCase() : s;
};
const cellsOfRead = (o) => {
  const out = new Map(), put = (k, v) => { if (v != null && v !== "") out.set(k, v); };
  for (const [lvl, p] of Object.entries(o.power || {})) for (const u of ["kVA", "kW"]) if (p && p[u] != null) put(`power.${lvl}.${u}`, String(+p[u]));
  put("freq", o.freq != null ? String(o.freq) : ""); put("brand", String(o.brand ?? "")); put("engine", String(o.engine ?? ""));
  if (o.alt) { put("alt", `${o.alt.model}|${o.alt.brand || ""}`); for (const s of o.alt.specs || []) put(`alt.${s.key}|${s.build || ""}`, cellNorm(s.value, s.unitCell)); }
  put("ctl", o.ctl ? String(o.ctl.value) : "");
  for (const s of o.specs || []) { const k = `spec.${s.key}|${s.build || ""}`; if (out.has(k)) out.set(k, `${out.get(k)}\n${cellNorm(s.value, s.unitCell)}`); else put(k, cellNorm(s.value, s.unitCell)); }
  for (const s of o.encSpecs || []) put(`enc.${s.key}|${s.build || ""}`, cellNorm(s.value, s.unitCell));
  return out;
};
// every cell of `small` is in `big` with the same value (as cellNorm compares)
export const readContains = (big, small) => { const B = cellsOfRead(big); for (const [k, v] of cellsOfRead(small)) if (B.get(k) !== v) return false; return true; };
// the one reading that holds every other one (several only when they hold each other: the one with the most cells, then the first)
export function containsPick(os) {
  const ok = os.map((o, i) => os.every((p, j) => i === j || readContains(o, p)));
  const idx = ok.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return -1;
  return idx.reduce((a, b) => (cellsOfRead(os[b]).size > cellsOfRead(os[a]).size ? b : a));
}
// The fields that differ between readings, with the spec keys that differ ("specs: fuel75, weight").
export function readDiff(os) {
  const ps = os.map(readParts), out = [];
  for (const f of Object.keys(ps[0])) {
    if (new Set(ps.map((p) => p[f])).size === 1) continue;
    if (f !== "specs" && f !== "encSpecs") { out.push(f); continue; }
    const all = new Set(ps.flatMap((p) => p[f].split("\n").filter(Boolean)));
    const keys = [...new Set([...all].filter((x) => !ps.every((p) => p[f].split("\n").includes(x))).map((x) => x.split("|")[0]))];
    out.push(`${f}: ${keys.join(", ")}`);
  }
  return out.join("; ");
}
// The web rows of the supplier (cn/<id>.json, its tables other than the sheets read now): for each set, the engines and the
// frequencies they are written with. A sheet is kept only for a set the web names with the SAME engine (keyOf) and, when the
// web row writes a frequency, the same frequency (điều phối 12/12/2026: "tờ chỉ gắn vào model khi đúng CÙNG model và cùng bản").
function webSets(id, skip) {
  const s = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
  const sets = new Map();
  for (const o of C.fromSupplier({ ...s, specTables: (s.specTables || []).filter((t) => !skip(t)) })) {
    if (!o.genset) continue;
    // "P2000-3M / P2000-3" (fg-wilson's page of one set under two names): the sheet prints one of them.
    const names = id === "fg-wilson" ? [...new Set([o.genset, ...o.genset.split(" / ")])] : [o.genset];
    for (const k of names.map((x) => C.gensetKeyOf(x))) {
      if (!sets.has(k)) sets.set(k, []);
      sets.get(k).push({ kind: o.kind, model: o.model, freq: o.freq ?? null, n: o.n, line: o.line });
    }
  }
  return sets;
}
// PDF câu 8 (Khoa 13/12/2026): a sheet that does not fit the web as one of its rows is still taken when it is
//   (a) a set the web does not name → its own model;
//   (b) a set the web names with ANOTHER engine → its own configuration (catalog key model + engine, the Tổ máy tab and the standard
//       split a model of 2+ engine keys: the sheet's figures and the web row's never meet);
//   (d) a set the web writes in a row naming its engine AND another code ("WP10D320E200 6M16G350/5") → the configuration of that row
//       (catalog.js sheetConfigs links the sheet row to it).
// Not taken: a sheet code that is only the web code CUT (a proper start or end of it, keyOf: voltgent "CURSOR13TE2A." of
// "CURSOR13TE2A.S551", pauway "D31" of "YC6TC840-D31"): the same engine written short, neither its own configuration nor the web's
// (that would be guessing the rest of the code); a sheet of another frequency than the web row of the same engine.
// sheetTake(sets, o, text) → { take: true, kind: "web" | "moi" | "cau-hinh-rieng" | "hai-dong-co", why } | { take: false, why }.
export function sheetTake(sets, o, text, id = "") {
  const why = webFit(sets, o);
  if (!why) return { take: true, kind: "web", why: null };
  if (FREQ_CONFIG.has(id) && why.startsWith("tần số khác web")) return { take: true, kind: "cau-hinh-rieng", why: `${why}: cấu hình riêng theo tần số (FREQ_CONFIG)` };
  if (why === "model chưa có trên web") return { take: true, kind: "moi", why };
  if (why.startsWith("web ghi thêm động cơ khác cùng dòng")) return { take: true, kind: "hai-dong-co", why };
  if (why.startsWith("động cơ khác web")) {
    const k = C.keyOf(o.engine), webs = [...new Set(sets.get(C.gensetKeyOf(o.genset)).filter((x) => x.kind === "engine").map((x) => x.model))];
    // Cut = a proper start / end of the web code that the sheet's own text writes in full elsewhere ("FPT R24MANS01.23A01" heading
    // over the cut cell "R24MANS01.23A0"; "| 发动机规格 | YC6TC840-D31" under the cut head "D31"). A start the sheet never writes
    // longer is another engine (kaihua KH-250GF "NTA855-G1" ≠ web "NTA855-G1A").
    const words = new Set(String(text || "").split(/[\s|，,；;:：()（）]+/).filter(Boolean).map((w) => C.keyOf(w)));
    const cut = webs.filter((m) => { const w = C.keyOf(m); return w.length > k.length && (w.startsWith(k) || w.endsWith(k)) && words.has(w); });
    if (cut.length) return { take: false, why: `mã tờ chỉ là phần của mã web (${cut.join(", ")}): cùng mã viết cắt, không nạp` };
    return { take: true, kind: "cau-hinh-rieng", why };
  }
  return { take: false, why };
}
function webFit(sets, o) {
  const w = sets.get(C.gensetKeyOf(o.genset));
  if (!w) return "model chưa có trên web";
  const eng = w.filter((x) => x.kind === "engine");
  // The web cell may write the engine with a second name ("WP10D320E200 6M16G350/5": Weichai's and Baudouin's code of one engine):
  // the sheet's code as one whole word of it is the same engine; a part of a word is not ("6M33G6D3/5" ≠ "6M33G715/5").
  // The web ROW of the set that also names ANOTHER engine code (a second name in the cell "WP10D320E200 6M16G350/5", or a row
  // read as two engines "4M10G83/6 WP4.1D95E201") is not taken yet (12/12/2026, hỏi Khoa): the standard keys that set by all
  // the row's engines and the sheet's by one, and splits it in two docs (kaihua: 14 sets). Other rows of the same set name
  // with other engines (kaihua's "HC-150GF" 1106A-70TG1 / TAD732GE / …) are other sets. A word that is no code ("2806A-E18TAG2
  // L", pauway) is not another engine.
  const words = (x) => String(x.model).split(/[\s+]+/).filter(Boolean);
  const same = (x) => C.keyOf(x.model) === C.keyOf(o.engine) || words(x).some((w) => C.keyOf(w) === C.keyOf(o.engine));
  const hit = eng.filter(same);
  // (a code of several words, "TCD12.1 G1", is the whole cell: no other name)
  const other = hit.some((x) => C.keyOf(x.model) !== C.keyOf(o.engine) && words(x).some((w) => C.keyOf(w) !== C.keyOf(o.engine) && /\d/.test(w) && w.length >= 5)) ||
    eng.some((x) => !same(x) && hit.some((y) => y.n === x.n && y.line === x.line));
  if (hit.length && other) return `web ghi thêm động cơ khác cùng dòng (${[...new Set(eng.map((x) => x.model))].join(", ")}): chưa nạp`;
  if (eng.length && !eng.some(same)) return `động cơ khác web (${[...new Set(eng.map((x) => x.model))].join(", ")})`;
  // PDF đợt 1a: the web row names its engine in a cell the catalog does not read as a code (landtop "| LTP14P | … |
  // 403A-15G1无锡 | LTP164S-10": no engine record): the sheet's engine must be that code (its letters and digits begin the
  // sheet's, "403A-15G1(China)"), else it is another engine ("403D-15G(China)"); a sheet of each would split the set in two.
  if (!eng.length) {
    const ascii = (x) => String(x).toUpperCase().replace(/[^A-Z0-9]/g, "");
    const others = new Set(w.map((x) => ascii(x.model)).concat([ascii(o.genset)]));
    const codes = [...new Set(w.flatMap((x) => String(x.line || "").replace(/^\|\s*/, "").split(/\s*\|\s*/)).filter((c) => /\d/.test(c) && /[A-Z]/i.test(c) && ascii(c).length >= 5 && !others.has(ascii(c))))];
    if (codes.length && !codes.some((c) => ascii(o.engine).startsWith(ascii(c)) || ascii(c).startsWith(ascii(o.engine)))) return `động cơ khác web (chữ dòng web: ${codes.join(", ")})`;
  }
  const fq = [...new Set(eng.filter((x) => same(x) && x.freq != null).map((x) => x.freq))];
  if (fq.length && o.freq != null && !fq.includes(o.freq)) return `tần số khác web (${fq.join(", ")} Hz)`;
  return null;
}

// The sheets `fit` (each { l, d: { url, text }, o }) of ONE set + engine: when there are two or more and their text is the same
// character for character, { keep, dups } (keep = the one whose URL already has an n in `oldN`, else the first); else null.
// SAME_TEXT_IGNORE: explicit pairs only (supplier + set + engine), the exact lines a copy adds that are not figures; the texts
// are compared without those lines, and the copy WITHOUT them is kept. Not a rule: any other difference still keeps both out.
export const SAME_TEXT_IGNORE = [
  // powerzoo P1250P5 (4012-46TWG2A): two sheets on the micyjz CDN, one with a contact footer under three pages; every figure the
  // same (Khoa chốt 13/12/2026 qua điều phối: nạp một bản).
  { supplierId: "powerzoo", genset: "P1250P5", engine: "4012-46TWG2A", lines: ["| www.powerzoos.com | E-mail: info@powerzoos.com", "Tel: +86 13358296663"],
    why: "hai tờ chỉ khác dòng liên hệ ở chân trang (Khoa chốt 13/12/2026)" },
];
export function sameTextPick(fit, oldN = new Map(), supplierId = "") {
  if (fit.length < 2) return null;
  const x = SAME_TEXT_IGNORE.find((e) => e.supplierId === supplierId && fit.every((c) => c.o.genset === e.genset && c.o.engine === e.engine));
  const bare = (t) => (x ? t.split("\n").filter((l) => !x.lines.includes(l.trim())).join("\n") : t);
  if (!fit.every((c) => bare(c.d.text) === bare(fit[0].d.text))) return null;
  const plain = x && fit.filter((c) => bare(c.d.text) === c.d.text);
  const keep = (plain && plain.length === 1 && plain[0]) || fit.find((c) => oldN.has(c.d.url)) || fit[0];
  return { keep, dups: fit.filter((c) => c !== keep), ...(x ? { ignore: x } : {}) };
}

export async function sheetText(url, cacheDir) {
  const file = decodeURIComponent(new URL(url).pathname.split("/").pop());
  // PDF đợt 1a: the download branch names a text "<file>__<first 8 hex of sha1(URL)>.txt" (two links of one file name are two
  // sheets: fdk-energy 2021 ↔ 2026 uploads, westinpower one name per voltage, longkai one file on two CDN hosts); that name
  // first, then "<file>.txt".
  const base = cacheDir && path.join(cacheDir, file.replace(/\.pdf$/i, ""));
  const byUrl = base && `${base}__${createHash("sha1").update(url).digest("hex").slice(0, 8)}.txt`;
  if (byUrl && fs.existsSync(byUrl)) return { url, text: fs.readFileSync(byUrl, "utf8") };
  const cached = base && base + ".txt";
  if (cached && fs.existsSync(cached)) return { url, text: fs.readFileSync(cached, "utf8") };
  const r = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.subarray(0, 5).toString("latin1") !== "%PDF-") throw new Error("not a PDF");
  const tmp = path.join(os.tmpdir(), `sds-${process.pid}-${Math.random().toString(36).slice(2)}.pdf`);
  fs.writeFileSync(tmp, buf);
  try { return { url: r.url || url, text: pdfText(execFileSync("pdftotext", ["-table", "-enc", "UTF-8", tmp, "-"], { maxBuffer: 64 << 20, timeout: 60000 }).toString("utf8")) }; }
  finally { fs.rmSync(tmp, { force: true }); }
}

async function linksOfPages(id) {
  const { get, closeBrowser } = await import("./crawl-specs.mjs");
  const pages = [...new Set(JSON.parse(fs.readFileSync(path.join(ROOT, "specs", `${id}.json`), "utf8")).map((t) => t.url))];
  const out = new Map();
  for (const page of pages) {
    let html; try { ({ html } = await get(page)); } catch (e) { console.log("x trang", page, e.message); continue; }
    for (const l of datasheetLinks(html, page, new URL(page).hostname.replace(/^www\.|^m\./, ""))) if (!out.has(l.url)) out.set(l.url, page);
  }
  await closeBrowser();
  return [...out].map(([url, from]) => ({ url, from }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), id = args[0], opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
  const fmt = (C.SHEET_FORMATS || []).find((x) => x.supplierId === id);
  if (!id || !fmt || !NAMING[id] || (!args.includes("--pages") && !opt("--urls"))) { console.error("usage: sheet-datasheets.mjs <id trong SHEET_FORMATS> --pages | --urls <file> [--text-cache <dir>]"); process.exit(2); }
  let v = ""; try { v = execFileSync("pdftotext", ["-v"], { stdio: ["ignore", "pipe", "pipe"] }).toString(); } catch (e) { v = `${e.stdout || ""}${e.stderr || ""}`; }
  // With --text-cache (PDF đợt 1: text made by xpdf on GitHub Actions) no pdftotext is needed here; a sheet not in the cache fails.
  if (!opt("--text-cache") && !/xpdf|Glyph & Cog/i.test(v)) { console.error("Cần pdftotext của xpdf (có -table): đặt C:\\Program Files\\Git\\mingw64\\bin đầu PATH."); process.exit(2); }
  const links = args.includes("--pages") ? await linksOfPages(id)
    : fs.readFileSync(opt("--urls"), "utf8").split(/\r?\n/).filter(Boolean).map((l) => { const [url, from] = l.split("\t"); return { url, from: from || url }; });
  // Group the links; the other PDFs (catalogues, welders, pumps...) are counted, not read.
  const groups = new Map(), other = [];
  for (const l of links) {
    const nm = NAMING[id](decodeURIComponent(new URL(l.url).pathname.split("/").pop()));
    if (!nm) { other.push(l.url); continue; }
    if (!groups.has(nm.group)) groups.set(nm.group, []);
    groups.get(nm.group).push({ ...l, ...nm });
  }
  const outFile = path.join(ROOT, "datasheets", `${id}.json`), dir = path.join(ROOT, "sources", id);
  const old = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : [];
  // byText formats (PDF đợt 1): an older table of one of the links read now (voltgent "Datasheet: [EN]" of crawl-datasheets) is
  // replaced too, whatever its title.
  const reading = new Set(links.map((l) => l.url));
  const fmts = (C.SHEET_FORMATS || []).filter((x) => x.supplierId === id);
  // (`owns`, PDF đợt 1a westinpower: an earlier table of the same title made by another reader stays unless its URL is read now.)
  const keepOld = (t) => !fmts.some((f) => f.title.test(String(t.title || "").trim()) && (!f.owns || f.owns(t))) && !(fmt.parts && reading.has(t.url));
  const kept = old.filter(keepOld);
  const oldSheets = new Set(old.filter((t) => !keepOld(t)).map((t) => t.n));
  const keptN = new Set(kept.map((t) => t.n));
  let n = Math.max(FIRST - 1, ...[...keptN].filter((x) => x >= FIRST && x <= LAST)) + 1;
  const found = [], saved = [], log = { groups: groups.size, other: other.length, read: 0, failed: [], noSheet: [], wrongName: [], sameSet: [] };
  const setOf = new Map();
  // byText: read every sheet first, then keep a sheet only when it is the ONE sheet of its set + engine that fits the web
  // (kaihua names many engine options with one set name, "HC-150GF" with 1106A-70TG1 and TAD732GE: one sheet each).
  if (fmt.parts) {
    // (cn/ tables carry no url: an old sheet table replaced now is known by its n, PDF đợt 1a fdk-energy / longkai "Datasheet: Download")
    const sets = webSets(id, (t) => !keepOld(t) || reading.has(t.url) || oldSheets.has(t.n));
    const cand = new Map();
    log.notOnWeb = []; log.webDiff = []; log.ambiguous = []; log.reread = []; log.sameFile = [];
    // Two links of the SAME file (longkai: one PDF on two CDN hosts, n1062 / n1064 LG84C) are one sheet: the first link read keeps it,
    // the other is not a second candidate of the set (two candidates of one set + engine would keep neither).
    const textOf = new Map();
    for (const [, ls] of groups) for (const l of ls) {
      let d; try { d = await sheetText(l.url, opt("--text-cache")); } catch (e) { log.failed.push(`${l.url}\t${e.message}`); continue; }
      log.read++;
      if (textOf.has(d.text)) { log.sameFile.push(`${l.url}\t${textOf.get(d.text)}`); continue; }
      textOf.set(d.text, l.url);
      const o = C.sheetPick(id, d.text.split("\n"));
      if (!o || !o.genset || !o.engine || o.rows.length < 3) { log.noSheet.push(l.url); continue; }
      if (!l.fits(o.genset, o.engine, o)) { log.wrongName.push(`${l.url}\t${o.genset}`); continue; }
      const lk = linkAgrees(id, d.url, o);
      // (westinpower "50Hz/TP/TP220/TP220LS.pdf" is the very file of "60Hz/TP/TP220(220 380V)/TP220LS.pdf": the link whose folders
      // agree with the sheet must still be read, so a link left out here does not hold the text for `sameFile`.)
      if (lk) { (log.linkDiff = log.linkDiff || []).push(`${l.url}\t${o.genset}\t${o.engine}\t${lk}`); if (textOf.get(d.text) === l.url) textOf.delete(d.text); continue; }
      // catalog.js reads the sheet again from the kept rows only (sheetRecords): that reading must give the same figures.
      const sum = (x) => JSON.stringify(x && [x.genset, x.freq, x.setVolt, x.power, x.brand, x.engine, x.alt, x.ctl && x.ctl.value, x.specs, x.encSpecs || [], ...(x.also ? [x.also] : [])]);
      if (sum(C.sheetPick(id, o.rows)) !== sum(o)) { (log.reread = log.reread || []).push(`${l.url}\t${o.genset}`); continue; }
      const k = C.gensetKeyOf(o.genset) + "|" + C.keyOf(o.engine) + (SHEET_VARIANT[id] ? "|" + SHEET_VARIANT[id](o) : "");
      if (!cand.has(k)) cand.set(k, []);
      cand.get(k).push({ l, d, o, ...sheetTake(sets, o, d.text, id) });
    }
    // A sheet kept before keeps its n (sources, CUT_JOIN_LINES and the standard's ids name it); a sheet taken now for the first
    // time gets the next n after every n used (PDF câu 8: the sheets of (a) / (b) / (d) come after the 1,148 of PDF đợt 1).
    const oldN = new Map(old.filter((t) => !keepOld(t) && t.url).map((t) => [t.url, t.n]));
    const used = new Set([...keptN, ...oldN.values()]);
    let next = Math.max(n - 1, ...[...used].filter((x) => x >= FIRST && x <= LAST)) + 1;
    log.taken = { web: [], moi: [], "cau-hinh-rieng": [], "hai-dong-co": [] };
    log.sameText = []; log.sameRead = []; log.readDiff = [];
    for (let [, cs] of cand) {
      let fit = cs.filter((c) => c.take);
      // fdk-energy (fdk-ghep-ten, Khoa duyệt 13/12/2026; nghiem-thu/pdf-dot-1a-tiep.md câu 2 nhánh dieu-phoi): two sheets of one set +
      // engine uploaded in 2021 and again in 2026 ("…/uploads/2021/07/CG250-H1-QSL9-G2.pdf" ↔ "…/uploads/2026/03/CG250-H1-QSL9-G2.pdf",
      // the 2026 name maybe with WordPress's "-1") → the 2026 sheet. Another host (fudiankang.com) or two of one year: as before.
      if (id === "fdk-energy" && fit.length === 2) {
        const up = (u) => String(u).match(/^https:\/\/fdkenergy\.com\/wp-content\/uploads\/(2021|2026)\/\d\d\/(.+?)(?:-1)?\.pdf$/);
        const [a, b] = fit.map((c) => up(c.l.url));
        if (a && b && a[2] === b[2] && new Set([a[1], b[1]]).size === 2) fit = fit.filter((c) => up(c.l.url)[1] === "2026");
      }
      // Two or more sheets of one set + engine whose text is IDENTICAL, character for character (one sheet on two CDN hosts, a
      // re-upload: powerzoo, sanq, superwatt; Khoa duyệt 13/12/2026, nghiem-thu/pdf-dot-1b-tiep.md câu 2, pdf-dot-1b.md câu 3):
      // the same sheet, one is taken (the one whose URL already has an n, else the first link). A text that differs in any
      // character stays out as before ("đúng một tờ"), unless SAME_READ below.
      const same = sameTextPick(fit, oldN, id);
      if (same) {
        for (const c of same.dups) log.sameText.push(`${c.l.url}\t${c.o.genset}\t${c.o.engine}\tchữ giống hệt ${same.keep.l.url}${same.ignore ? ` (SAME_TEXT_IGNORE: ${same.ignore.why})` : ""}`);
        fit = [same.keep];
      }
      // SAME_READ (gfe-power, Khoa duyệt 13/12/2026): several sheets of one set + engine taken → ONE is kept (the first link) only
      // when every figure the reader gives is the same on all of them; any figure that differs, or a cell one has and another
      // has not, keeps none (listed with the fields that differ).
      if (fit.length > 1 && SAME_READ.has(id)) {
        const sums = fit.map((c) => readSum(c.o));
        if (new Set(sums).size === 1 && new Set(fit.map((c) => c.kind)).size === 1) {
          // The link that already has a stored table (an older crawl of the same URL) is the one read, so that table is replaced, not doubled.
          const pick = fit.find((c) => old.some((t) => t.url === c.l.url)) || fit[0];
          for (const c of fit) if (c !== pick) log.sameRead.push(`${c.l.url}\t${c.o.genset}\t${c.o.engine}\tcùng mọi số với ${pick.l.url}`);
          fit = [pick];
          cs = [pick, ...cs.filter((c) => !c.take)];
        } else if (SAME_CONTAINS.has(id) && new Set(fit.map((c) => c.kind)).size === 1 && containsPick(fit.map((c) => c.o)) >= 0) {
          const pick = fit[containsPick(fit.map((c) => c.o))];
          for (const c of fit) if (c !== pick) (log.containsRead = log.containsRead || []).push(`${c.l.url}\t${c.o.genset}\t${c.o.engine}\tbản ${pick.l.url} chứa trọn bản này (${readDiff([pick.o, c.o])})`);
          fit = [pick];
          cs = [pick, ...cs.filter((c) => !c.take)];
        } else log.readDiff.push(`${fit[0].o.genset}\t${fit[0].o.engine}\t${fit.map((c) => c.l.url).join(" ")}\t${readDiff(fit.map((c) => c.o))}`);
      }
      if (fit.length !== 1) {
        for (const c of cs) (c.why === "model chưa có trên web" ? log.notOnWeb : !c.take ? log.webDiff : log.ambiguous).push(`${c.l.url}\t${c.o.genset}\t${c.o.engine}\t${!c.take ? c.why : `${fit.length} tờ cùng model + động cơ nhận được${c.why ? ` (${c.why})` : ""}`}`);
        continue;
      }
      if (REPLACE_OLD[id]) {
        const { o, d } = fit[0], gk = C.gensetKeyOf(o.genset), ek = C.keyOf(o.engine);
        const recsOf = (t) => (sets.get(gk) || []).filter((x) => x.n === t.n && x.kind === "engine");
        const olds = kept.filter((t) => REPLACE_OLD[id].test(String(t.title || "").trim()) && t.url !== d.url && recsOf(t).some((x) => C.keyOf(x.model) === ek));
        const bad = [];
        for (const t of olds) {
          const rs = recsOf(t), src = path.join(ROOT, "sources", id, `${t.n}.md`);
          const f = rs.length === 1 ? rs[0].freq ?? (fs.existsSync(src) ? oldSheetFreq(fs.readFileSync(src, "utf8")) : null) : null;
          if (rs.length !== 1) bad.push(`n${t.n}: ${rs.length} bản ghi động cơ cùng tổ máy`);
          else if (f == null || o.freq == null || +f !== +o.freq) bad.push(`n${t.n}: tần số cũ ${f ?? "?"} ↔ tờ ${o.freq ?? "?"}`);
        }
        if (bad.length) {
          (log.keepOld = log.keepOld || []).push(`${d.url}\t${o.genset}\t${o.engine}\tgiữ bảng tờ cũ (${bad.join("; ")})`);
          continue;
        }
        // (one old n may be two tables: lees n1160 "Datasheet: PDF" page 1 + its derate-curve rows)
        for (const t of olds) {
          kept.splice(kept.indexOf(t), 1); keptN.delete(t.n);
          if (!oldSheets.has(t.n)) (log.replacedOld = log.replacedOld || []).push(`${t.n}\t${t.url}\t${d.url}\t${o.genset}\t${o.engine}\t${o.freq}`);
          oldSheets.add(t.n);
        }
      }
      for (const c of cs) if (c !== fit[0]) log.sameSet.push(`${c.l.url}\t${c.o.genset}\t${c.why}`);
      const { l, d, o, kind, why } = fit[0];
      const at = oldN.get(d.url) ?? next++;
      if (at > LAST) throw new Error(`vượt dải ${FIRST}–${LAST}: dừng, không ghi gì`);
      log.taken[kind].push(`${at}\t${d.url}\t${o.genset}\t${o.engine}\t${why || ""}`);
      saved.push({ n: at, body: `URL: ${d.url}\nAccessed: ${opt("--accessed") || new Date().toISOString().slice(0, 10)}\nFrom: ${l.from}\n\n${d.text}\n` });
      found.push({ n: at, url: d.url, title: `Datasheet: ${o.genset}`, from: l.from, header: [], rows: o.rows });
    }
    found.sort((a, b) => a.n - b.n);
    saved.sort((a, b) => a.n - b.n);
    groups.clear();
  }
  // multi formats (winco): every sheet that names a set, whether the web has the set or not; nothing else is compared.
  if (fmt.multi) {
    for (const [, ls] of groups) for (const l of ls) {
      let d; try { d = await sheetText(l.url, opt("--text-cache")); } catch (e) { log.failed.push(`${l.url}\t${e.message}`); continue; }
      log.read++;
      const o = C.sheetPick(id, d.text.split("\n"));
      if (!o || !o.genset || !o.ratings.length || o.rows.length < 3) { log.noSheet.push(l.url); continue; }
      if (!l.fits(o.genset)) { log.wrongName.push(`${l.url}\t${o.genset}`); continue; }
      if (JSON.stringify(C.sheetPick(id, o.rows)) !== JSON.stringify(o)) { (log.reread = log.reread || []).push(`${l.url}\t${o.genset}`); continue; }
      if (n > LAST) throw new Error(`vượt dải ${FIRST}–${LAST}: dừng, không ghi gì`);
      saved.push({ n, body: `URL: ${d.url}\nAccessed: ${opt("--accessed") || new Date().toISOString().slice(0, 10)}\nFrom: ${l.from}\n\n${d.text}\n` });
      found.push({ n, url: d.url, title: `Datasheet: ${o.genset}`, from: l.from, header: [], rows: o.rows });
      n++;
    }
    groups.clear();
  }
  for (const [g, ls] of groups) {
    ls.sort((a, b) => ORDER.indexOf(a.variant) - ORDER.indexOf(b.variant));
    let done = false;
    for (const l of ls) {
      let d; try { d = await sheetText(l.url, opt("--text-cache")); } catch (e) { log.failed.push(`${l.url}\t${e.message}`); continue; }
      log.read++;
      const o = C.sheetPick(id, d.text.split("\n"));
      if (!o || !o.genset || !o.engine || o.rows.length < 3) { log.noSheet.push(l.url); continue; }
      if (!l.fits(o.genset, o.engine, o)) { log.wrongName.push(`${l.url}\t${o.genset}`); continue; }
      // byText: the set is the one the sheet prints; a second sheet of the same set (another language, a re-upload) is not kept.
      const sk = C.gensetKeyOf(o.genset);
      if (setOf.has(sk)) { log.sameSet.push(`${l.url}\t${o.genset}\t${setOf.get(sk)}`); continue; }
      setOf.set(sk, l.url);
      if (n > LAST) throw new Error(`vượt dải ${FIRST}–${LAST}: dừng, không ghi gì`);
      saved.push({ n, body: `URL: ${d.url}\nAccessed: ${new Date().toISOString().slice(0, 10)}\nFrom: ${l.from}\n\n${d.text}\n` });
      found.push({ n, url: d.url, title: `Datasheet: ${o.genset}`, from: l.from, header: [], rows: o.rows });
      n++; done = true; break;
    }
    if (!done) (log.noGroup = log.noGroup || []).push(g);
  }
  if (!found.length) { console.log("Không tờ nào đọc được: không ghi gì.", JSON.stringify(log)); process.exit(1); }
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) { const x = parseInt(f, 10); if (/^\d+\.md$/.test(f) && x >= FIRST && x <= LAST && !keptN.has(x) && (oldSheets.has(x) || x >= Math.min(...found.map((t) => t.n)))) fs.rmSync(path.join(dir, f)); }
  for (const p of saved) fs.writeFileSync(path.join(dir, `${p.n}.md`), p.body, "utf8");
  fs.writeFileSync(outFile, JSON.stringify([...kept, ...found], null, 1) + "\n", "utf8");
  console.log(`${id}: ${links.length} link, ${log.other} PDF không phải tờ tổ máy, ${log.groups} tổ máy, ${log.read} tờ đọc, ${found.length} tờ lưu (n ${found[0].n}–${found[found.length - 1].n}), ${log.failed.length} link lỗi, ${log.noSheet.length} tờ không đọc được, ${log.wrongName.length} tên lệch, ${(log.noGroup || []).length} tổ máy không có tờ`);
  if (opt("--log")) fs.writeFileSync(opt("--log"), JSON.stringify(log, null, 1));
}
