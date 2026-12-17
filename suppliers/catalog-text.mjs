// A supplier's catalog PDF (many models in one table) read from its saved text (pdftotext -table, PDF đợt 2, 13/12/2026):
//   node suppliers/catalog-text.mjs <id> --text <dir> --accessed <date> [--log <file>] [--dry]
// <dir> holds the text the download branch saved (pdf-dot-1b/text/<id>/: "<name>.txt" + "_index.tsv", URL in column 1,
// text name in column 7). Only the files and sections listed in CATALOG_TEXT are read, each by its own marker: the
// section's header lines, word for word, in the order the text has them (a re-extraction that changes them reads nothing).
// A row is kept only when (1) it has exactly as many cells as the section's header has titles (a label of the page run
// into the row, "| PLW SERIES | PLW206/B8 | …", or a row the PDF splits over two lines, "| PLW125/B1 | 125" + "| / | …",
// is LEFT OUT and listed: which cell is which is not known), (2) each cell has the shape its column needs (figures,
// codes, sizes), (3) the figure of the model fits its power (as catalog-pdf.mjs: the model "PLC700Q" over 3575 kVA is a
// row copied wrong, left out). Every cell is copied as printed: nothing is converted or worked out. A row whose model and
// every code are already on a row of the record (`known`, catalog-pdf.mjs) is not added again (Khoa 2026-11-11).
// Two tables side by side on one line (long-gen "DOOSAN 50Hz 3P | DOOSAN 60Hz 3P"): `twin` — the line must have twice the
// cells, each half read under its own frequency.
// The text is saved as sources/<id>/<n>.md (n from 5001, the n of the same URL kept), the rows go to specTables.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { known } from "./catalog-pdf.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const C = globalThis.GenbidCatalog;
const FIRST = 5001;

const NUM = /^\d+(\.\d+)?$/, NA = /^(N\/A|NA|\/|-)$/i;
const SHAPES = {
  model: (c, f) => f.model.test(c),
  num: (c) => NUM.test(c),
  numNa: (c) => NUM.test(c) || NA.test(c),
  code: (c) => /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9.\-/() ]{3,}$/.test(c),
  dims: (c) => /^\d{3,5}\s*[*xX×]\s*\d{3,5}\s*[*xX×]\s*\d{3,5}$/.test(c),
  // a figure printed with its unit in the cell (deman "41kVA" / "33kW"), copied as printed
  kva: (c) => /^\d+(\.\d+)?kVA$/.test(c),
  kw: (c) => /^\d+(\.\d+)?kW$/.test(c),
  // bore × stroke in one cell (deman "105/120", "100*115")
  bs: (c) => /^\d{2,3}\s*[/*×xX]\s*\d{2,3}$/.test(c),
  // a code that may print "*" for its "-" (senci Yuchai 60 Hz "YC4V35*D21"), copied as printed
  codeStar: (c) => /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9.\-/()* ]{3,}$/.test(c),
  // cylinders as the saonon 2023 catalogue prints them ("4L", "6L", "12V", "16V")
  cyl: (c) => /^\d{1,2}[LV]$/.test(c),
  // a figure that may carry the catalogue's note mark "*" (saonon 2023 "242*": "вместимостью только двигателя")
  numStar: (c) => /^\d+(\.\d+)?\*?$/.test(c),
  // cells of a row the PDF splits over lines, read only through a listed `joins` entry (catalogue-tiep-3): the catalogue prints "/"
  // or "—" where it gives no figure (saonon "| S450CC | S450CCS | 450 | 360" + "| / | / | 87 | …": no prime rating); copied as printed
  numNaD: (c) => NUM.test(c) || NA.test(c) || c === "—",
  dimsNa: (c) => SHAPES.dims(c) || NA.test(c) || c === "—",
  any: () => true,
};
// The figure of a power cell (a bare figure, or one with its unit "41kVA" / "33kW"), for `fits` only.
const figOf = (c) => { const m = String(c).match(/^(\d+(?:\.\d+)?)(kVA|kW)?$/); return m ? +m[1] : null; };
// The figure in the model fits one of the row's kVA / kW figures (catalog-pdf.mjs keptRow `fits`: 0.85–1.15).
const fits = (model, figs) => {
  const m = String(model).match(/\d+(\.\d+)?/);
  if (!m || !figs.length) return true;
  const v = +m[0], lo = Math.min(...figs), hi = Math.max(...figs);
  return v >= lo * 0.85 - 1 && v <= hi * 1.15 + 1;
};

// The catalogs read (supplier → file → sections). A section: `start` (its first header line, `nth` occurrence), `head`
// (every header line from `start` on, word for word: the marker), `header` (the one header line written, the PDF's own
// titles in the column order of the rows), `shape` (one per column), `power` (the columns read as kVA / kW, for `fits`),
// `freq`, `label` (the table title), `end` (a line that ends the section, else the next section's start).
const PL_HEAD = (a, b, c, d, e) => [a, b, c, d, e, "Soundproof Type"];
const PL_SHAPE = ["model", "num", "num", "code", "code", "dims", "any"];
const plHeader = (alt) => `| Penlucky Model | Standby(KVA) | Prime（KVA) | Engine Model | Alternator ${alt} | Dimension mm Open Type | Dimension mm Soundproof Type`;
export const CATALOG_TEXT = {
  penlucky: [{
    file: "PENLUCKY-POWER-CATALOG",
    model: /^PL-?[A-Z]*\d/,
    sections: [
      { label: "trang 7 — PLW SERIES", freq: 50, start: "| 50HZ/400V | Alternator", nth: 1, head: PL_HEAD("| 50HZ/400V | Alternator", "Dimension mm", "| Penlucky Model | Engine Model", "| Standby(KVA) | Prime（KVA)", "| Leroy-Somer | Open Type"), header: plHeader("Leroy-Somer"), shape: PL_SHAPE, power: [1, 2] },
      { label: "trang 8 — PLW SERIES", freq: 60, start: "| Penlucky Model | 60HZ/440V", nth: 1, head: PL_HEAD("| Penlucky Model | 60HZ/440V", "| Engine Model | Alternator", "Dimension mm", "| Standby(KVA) | Prime（KVA)", "| Leroy-Somer | Open Type"), header: plHeader("Leroy-Somer"), shape: PL_SHAPE, power: [1, 2] },
      { label: "trang 9–10 — PLC SERIES", freq: 50, start: "| Penlucky Model | 50HZ/400V", nth: 1, head: PL_HEAD("| Penlucky Model | 50HZ/400V", "| Engine Model | Alternator", "| Dimension | mm", "| Standby(KVA) | Prime（KVA)", "| Stamford | Open Type"), header: plHeader("Stamford"), shape: PL_SHAPE, power: [1, 2] },
      { label: "trang 11 — PLC SERIES", freq: 60, start: "| 60HZ/440V | Alternator", nth: 1, head: PL_HEAD("| 60HZ/440V | Alternator", "| Dimension | mm", "| Penlucky Model | Standby(KVA)", "| Prime（KVA) | Engine Model", "| Stamford | Open Type"), header: plHeader("Stamford"), shape: PL_SHAPE, power: [1, 2] },
      { label: "trang 12–13 — PLY SERIES", freq: 50, start: "| Penlucky | Model | 50HZ/400V", nth: 1, head: PL_HEAD("| Penlucky | Model | 50HZ/400V", "| Engine Model | Alternator", "Dimension mm", "| Standby(KVA) | Prime（KVA)", "| Leroy-Somer | Open Type"), header: plHeader("Leroy-Somer"), shape: PL_SHAPE, power: [1, 2] },
      { label: "trang 13 — PLR SERIES", freq: 50, start: "| 50HZ/400V | Alternator", nth: 2, head: ["| 50HZ/400V | Alternator", "Dimension mm", "| Penlucky | Model", "| Engine | Model", "| Standby(KVA) | Prime（KVA)", "| SURIRELLA | Open Type", "Soundproof Type"], header: plHeader("SURIRELLA"), shape: PL_SHAPE, power: [1, 2], end: "| PROTABLE | 10KVA----3750KVA" },
    ],
  }],
};

// senci (catalogue-tiep, 16/12/2026; test `catalogue-senci.test.mjs`): "SENCI 2025 Industrial Genset catalogue" (202504287584), the
// pages of ONE table each: "| SC21DCF | SC21DCE | 19 | 17 | 4B3.9-G11 | L4 | 3.9 | 1800*850*1300 | 710 | 2000*900*1250 | 900"
// (open model, soundproof model, ESP kW, PRP kW, engine, cylinders, displacement L, open dimensions mm / weight kg, soundproof
// dimensions / weight; the titles are bilingual and scattered over the lines of the marker). `keep`: the soundproof model is not
// written (read as the engine). The page's frequency is its heading ("| DCEC | 50Hz") and its footer note ("rotating speed
// 1500RPM, frequency 50Hz …"). The pages of TWO tables side by side ("| DCEC | 50Hz" + "| DCEC | 60Hz", DCEC, YUCHAI, SDEC): the
// text does not tell which half is which, the page images do (catalogue-tiep-2 C5: the sections at the end, `single`). Not read:
// the Pangu (other columns), gas and NG / LPG pages. These rows were the old
// one-cell tables n2001 (the `-layout` text, 12 tables, 0 records): the tables are removed, the source n2001 stays (its quote,
// `productLines`, `controllers`).
const SC_SHAPE = ["model", "model", "num", "num", "code", "any", "num", "dims", "num", "dims", "num"];
const SC_HEADER = "| Model (Open Type) | ESP kW | PRP kW | Engine Model | Cyl | Displacement (L) | Open Type Dimension (mm) | Open Type Weight (Kg) | Soundproof Type Dimension (mm) | Soundproof Type Weight (Kg)";
// WEICHAI 60Hz: five rows print the cylinder count of another engine (6M33… "8", 8M33… "12"), every other supplier writes 6 / 8 for
// the same code (jet-power "6L" / "8L", uleengen, wiseke…, aosif): left out, listed (`drop`, the row as printed); no cell is changed.
const SC_CYL = (row, cyl) => ({ line: row, why: `ô xi lanh "${cyl}" khác mọi NCC khác ghi cho cùng mã động cơ` });
// DCEC 50 Hz of page 05 (soát #1801 C1, Khoa duyệt 16/12/2026): the left table prints its first block of models again twice;
// three models + engines come back with OTHER figures (ESP 112 ↔ 110, 120 ↔ 110; enclosure / weights of SC188DCF) — both rows
// of each pair are left out, no row chosen (the 16 rows printed again word for word stay "dòng lặp").
const SC_TWIN_PAIR = "PDF in hai dòng cùng model + động cơ khác số";
const SC_DROP = {
  "DCEC trái | phải (trang 05–06)": [
    "| SC125DCF | SC125DCE | 112 | 100 | QSB5.9-G3 | L6 | 5.9 | 2350*950*1500 | 1280 | 2800*1100*1480 | 1700",
    "| SC125DCF | SC125DCE | 110 | 100 | QSB5.9-G3 | L6 | 5.9 | 2350*950*1500 | 1280 | 2800*1100*1480 | 1700",
    "| SC125DCF | SC125DCE | 120 | 100 | QSB5.9-G31 | L6 | 5.9 | 2350*950*1500 | 1280 | 2800*1100*1480 | 1700",
    "| SC125DCF | SC125DCE | 110 | 100 | QSB5.9-G31 | L6 | 5.9 | 2350*950*1500 | 1280 | 2800*1100*1480 | 1700",
    "| SC188DCF | SC188DCE | 165 | 150 | QSB6.7-G32 | L6 | 6.7 | 2400*950*1570 | 1680 | 2800*1100*1800 | 2300",
    "| SC188DCF | SC188DCE | 165 | 150 | QSB6.7-G32 | L6 | 6.7 | 2400*950*1570 | 1650 | 2800*1100*1700 | 2250",
  ].map((line) => ({ line, why: SC_TWIN_PAIR })),
  "WEICHAI 60Hz": [
    SC_CYL("| SC718WCF | SC718WCE | 633 | 575 | 6M33D710E201 | 8 | 19.6 | 3800*1600*1900 | 6000 | 5300*2200*2300 | 7100", 8),
    SC_CYL("| SC750WCF | SC750WCE | 660 | 600 | 6M33D740E311 | 8 | 19.6 | 3800*1600*1900 | 6200 | 5300*2200*2300 | 7300", 8),
    SC_CYL("| SC800WCF | SC800WCE | 700 | 640 | 8M33D845E201 | 12 | 26.14 | 4300*1800*2000 | 6500 | 5500*2200*2400 | 7500", 12),
    SC_CYL("| SC900WCF | SC900WCE | 800 | 720 | 8M33D909E201 | 12 | 26.14 | 4300*1800*2000 | 6200 | 5500*2200*2450 | 7600", 12),
    SC_CYL("| SC1000WCF | SC1000WCE | 900 | 800 | 8M33D1012E311 | 12 | 26.14 | 4300*1800*2000 | 6350 | 5500*2200*2450 | 7800", 12),
  ],
};
// Rows whose line begins with a label or a line of the page's text printed beside the table (catalogue-tiep-3 a, Khoa duyệt 16/12/2026
// cau-hoi soat-1783-1793-1795-1794 C1 "gỡ chữ dính khỏi ô đầu dòng": NGOẠI LỆ TƯỜNG MINH): "| 康明斯系列 | SC438DCF | …", "| 沃尔沃公司于1927年…
// | Founded in 1927, … | SC150VF | …". Each line word for word with the number of cells of that text in front of the row (`strip`); the row is
// the cells after them, checked as any row. A row whose cells fail (the size cell "40HQ" / "20ft container", SC675WCF printed without its
// cylinder cell) stays out, listed; nothing is filled in.
const SC_STRIP = {
  "DCEC 50Hz (trang 01)": [
    ["| 康明斯系列 | SC438DCF | SC438DCE | 375 | 350 | QSZ13-G2 | L6 | 13 | 3500*1350*2110 | 4200 | 4800*2100*2280 | 5400", 1],
    ["| CUMMINS SERIES | SC450DCF | SC450DCE | 400 | 360 | QSZ13-G5 | L6 | 13 | 3500*1350*2110 | 4300 | 4800*2100*2280 | 5500", 1],
  ],
  "WEICHAI 50Hz": [
    ["| 潍柴系列 | SC900WCF | SC900WCE | 800 | 720 | 8M33D890E200 | 8 | 26.14 | 4300*1800*2000 | 6200 | 5300*2200*2300 | 7100", 1],
    ["| WEICHAI SERIES | SC900WCF | SC900WCE | 800 | 720 | 12M26D902E200 | 12 | 31.8 | 4500*1800*2200 | 6700 | 5500*2200*2450 | 7600", 1],
  ],
  "PERKINS 50Hz": [
    ["| 珀金斯系列 | SC250PF | SC250PE | 220 | 200 | 1206A-E70TTAG3 | 6 | 7.01 | 2700*1100*1850 | 2300 | 3800*1300*2000 | 3380", 1],
    ["| PERKINS SERIES | SC306PF | SC306PE | 270 | 245 | 1706A-E93TAG1 | 6 | 9.3 | 2700*1100*1850 | 2700 | 4200*1500*2100 | 3810", 1],
    ["| 英国Perkins（珀金斯）发动机有限公司创建于1932 | Perkins Engines Company Limited, established in 1932, is | SC500PF | SC500PE | 440 | 400 | 2506C-E15TAG2 | 6 | 15.2 | 3500*1250*2120 | 3840 | 4800*1700*2280 | 5590", 2],
    ["| 年，是全球领先的发动机制造商之一。全球网络超过 | one of world‘s leading engine manufacturers. With more than | SC600PF | SC600PE | 528 | 480 | 2806C-E18TAG1A | 6 | 18.13 | 3500*1250*2120 | 3940 | 4800*1700*2280 | 5690", 2],
    ["| 118家，遍及180多个国家和地区，超过3,500个服务 | 118 global networks in more than 180 countries and regions, | SC650PF | SC650PE | 560 | 520 | 2806A-E18TAG2 | 6 | 18.13 | 3500*1250*2120 | 4150 | 4800*1700*2280 | 5900", 2],
    ["| 网点提供产品支持，所有网点均秉承最严格的标准， | more than 3,500 service outlets provide product support. All | SC750PF | SC750PE | 660 | 600 | 4006-23TAG2A | 6 | 22.921 | 4100*1750*2210 | 4750 | 5800*2250*2500 | 7250", 2],
    ["| 保证在世界每个角落的客户都可获得优质的服务。 | outlets adhere to the most stringent standards, ensuring | SC800PF | SC800PE | 720 | 640 | 4006-23TAG3A | 6 | 22.921 | 4100*1750*2210 | 4800 | 5800*2250*2500 | 7300", 2],
  ],
  "VOLVO PENTA 50Hz (trang 17–18)": [
    ["| VOLVO PENTA SERIES | SC100VF | SC100VE | 88 | 80 | TAD531GE | 4 | 4.76 | 2050*900*1600 | 1350 | 2800*1100*1800 | 1830", 1],
    ["| 沃尔沃系列 | SC150VF | SC150VE | 132 | 120 | TAD731GE | 6 | 7.15 | 2550*1050*1730 | 1800 | 3400*1100*1800 | 2500", 1],
    ["| 50Hz | SC188VF | SC188VE | 165 | 150 | TAD732GE | 6 | 7.15 | 2600*1050*1730 | 1850 | 3800*1300*2050 | 2700", 1],
    ["| 沃尔沃系列 | SC463VF | SC463VE | 407 | 370 | TAD16SOGE | 6 | 16.12 | 3200*1100*1900 | 3530 | 4200*1500*2100 | 4790", 1],
    ["| VOLVO PENTA SERIES | SC600VF | SC600VE | 528 | 480 | TWD1652GE | 6 | 16.12 | 3350*1230*2300 | 3950 | 4800*1700*2280 | 5150", 1],
    ["| 沃尔沃公司于1927年在瑞典哥德堡创建，是瑞典最大 | Founded in 1927, Volvo is Sweden‘s largest industrial com- | SC150VF | SC150VE | 132 | 120 | TAD88OVE | 6 | 7.7 | 2550*1050*1730 | 1800 | 3400x1100x1800 | 2500", 2],
    ["| 的工业企业。沃尔沃一直全力致力于降低柴油机的油 | pa-ny. Volvo has been fully committed to reducing the fuel | SC188VF | SC188VE | 165 | 150 | TAD882VE | 6 | 7.7 | 2600*1050*1730 | 1850 | 3800*1300*2050 | 2700", 2],
    ["| 耗和排放的研究。长期以来，它的三个核心价值 | consumption and emissions of diesel engines. For a long | SC250VF | SC250VE | 220 | 200 | TAD1181VE | 6 | 10.84 | 2660*1050*1730 | 2000 | 3800*1300*2050 | 2940", 2],
    ["| 观——质量、安全、环保，一直与它的品牌紧密联 | time, its three core values - quality, safety, and environmental | SC313VF | SC313VE | 275 | 250 | TAD1382VE | 6 | 12.78 | 3120*1150*1900 | 3270 | 4200*1500*2100 | 4620", 2],
    ["| 系。 | protection, have always been closely linked to its brand. | SC394VF | SC394VE | 347 | 315 | TAD1385VE | 6 | 12.78 | 3120*1150*1900 | 3400 | 4200*1500*2100 | 4720", 2],
    ["| 沃尔沃系列柴油发电机组属于环保型机组，排放标准 | Volvo diesel generator sets are environmentally friendly units | SC100VF | SC100VE | 86 | 80 | TAD58OVE | 4 | 5.13 | 2050*900*1600 | 1350 | 2800x1100*1800 | 1830", 2],
    ["| 达到欧川及EPA环保标准，其功率覆盖范围为80KW一 | with emission standards up to Euro Ill and EPA environmental | SC119VF | SC119VE | 104 | 95 | TAD581VE | 4 | 5.13 | 2200*920*1600 | 1450 | 3200*1100*1800 | 2080", 2],
    ["| 550KW，具有性能可靠、马力强劲、绿色环保、冷启 | standards. Power ranges from 80KW to 550KW. The advan- | SC135VF | SC135VE | 118 | 108 | TAD582VE | 4 | 5.13 | 2200*920*1600 | 1450 | 3200*1100*1800 | 2080", 2],
    ["| 动特性好、加载能力强、人性化的安全设计等优点， | tag es of reliable performance, strong horsepower, green | SC150VF | SC150VE | 132 | 120 | TAD880GE | 6 | 7.7 | 2550*1050*1730 | 1800 | 3400*1100*1800 | 2500", 2],
    ["| 深得全球客户的青睐。 | environmental protection, cold start characteristics, strong | SC200VF | SC200VE | 176 | 160 | TAD881GE | 6 | 7.7 | 2600*1050*1730 | 1850 | 3800*1300*2050 | 2700", 2],
    ["| loading capacity, humanized safety design and others have | SC250VF | SC250VE | 220 | 200 | TAD882GE | 6 | 7.7 | 2660*1050x1730 | 2000 | 3800*1300*2050 | 2940", 1],
    ["| won the favor of customers all over the world. | SC300VF | SC300VE | 264 | 240 | TAD1380GE | 6 | 12.78 | 3120x1150x1900 | 3270 | 4200*1500*2100 | 4620", 1],
  ],
};
const sc = (label, freq, head, end) => ({ label, freq, start: head[0], head, header: SC_HEADER, shape: SC_SHAPE, power: [2, 3], kwOnly: true, above: [2, 3], keep: [0, 2, 3, 4, 5, 6, 7, 8, 9, 10], drop: SC_DROP[label] || [], ...(SC_STRIP[label] ? { strip: SC_STRIP[label] } : {}), ...(end ? { end } : {}) });
// Marker of the pages of two tables (catalogue-tiep-2 C5): every heading line of the page, word for word.
const SC_H_DCEC = ["| DCEC | 50Hz","| DCEC | 60Hz","| 技术参数 Technical Parameters | 技术参数 Technical Parameters","| Open | Soundproof","| Engine | Cyl","| Displacement | Open TypeDimention","| Weight | Soundproof","| Weight | Open","| Soundproof | Engine","| Cyl | Displacement","| Open TypeDimention | Weight","| Soundproof | Weight","| Type | Type","| ESP | PRP","| Model | 缸","| 排量 | 开架尺寸","| 重量 | TypeDimention","| 重量 | Type | Type","| ESP | PRP","| Model | 缸","| 排量 | 开架尺寸","| 重量 | TypeDimention","重量","| 开架机型 | 静音机型","| 备用 | 常用","| 动力型号 | 数","| 静音尺寸 | 备用","| 常用 | 静音尺寸","| kW | kW","| L | mm","| Kg | mm","| Kg | 开架机型","| 静音机型 | kW | kW","| 动力型号 | 数","| L | mm","| Kg | mm","Kg"];
const SC_H_YUCHAI = ["| YUCHAI | 50Hz","| YUCHAI | 60Hz","| 技术参数 Technical Parameters | 技术参数 Technical Parameters","| Open | Soundproof","| Engine | Cyl","| Displacement | Open TypeDimention","| Weight | Soundproof","| Open | Soundproof","| Engine | Cyl","| Displacement | Open TypeDimention","| Weight | Soundproof","Weight","| Type | Type","| ESP | PRP","| Model | 缸","| 排量 | 开架尺寸","| 重量 | TypeDimention","| Weight 重量 | Type | Type","| ESP | PRP","| Model | 缸","| 排量 | 开架尺寸","| 重量 | TypeDimention","重量","| 开架机型 | 静音机型","| 备用 | 常用","| 动力型号 | 数","| 静音尺寸 | 开架机型","| 静音机型 | 备用","| 常用 | 动力型号","| 数 | 静音尺寸","| kW | kW","| L | mm","| Kg | mm","| Kg | kW | kW","| L | mm","| Kg | mm","Kg"];
const SC_H_SDEC = ["| SDEC | 50Hz","| SDEC | 60Hz","| 技术参数 Technical Parameters | 技术参数 Technical Parameters","| Open | Soundproof","| Engine | Cyl","| Displacement | Open TypeDimention","| Weight | Soundproof","| Weight | Open","| Soundproof | Engine","| Cyl | Displacement","| Open TypeDimention | Weight","| Soundproof | Weight","| Type | Type","| ESP | PRP","| Model | 缸","| 排量 | 开架尺寸","| 重量 | TypeDimention","| 重量 | Type | Type","| ESP | PRP","| Model | 缸","| 排量 | 开架尺寸","| 重量 | TypeDimention","重量","| 开架机型 | 静音机型","| 备用 | 常用","| 动力型号 | 数","| 静音尺寸 | 开架机型","| 静音机型 | 备用","| 常用 | 动力型号","| 数 | 静音尺寸","| kW | kW","| L | mm","| Kg | mm","| Kg | kW | kW","| L | mm","| Kg | mm","Kg"];
CATALOG_TEXT.senci = [{
  file: "202504287584",
  model: /^SC\d+[A-Z]+$/,
  sections: [
    sc("DCEC 50Hz (trang 01)", 50, ["| DCEC | 50Hz","| CUMMINS SERIES | 技术参数 Technical Parameters","| 康明斯系列DCEC | Soundproof","| Open | Soundproof","| ESP | PRP","| Engine | Cyl","| Displacement | Open TypeDimention","| Weight | TypeDimention","Weight","| Type | Type","| 备用 | 常用","| Model | 缸","| 排量 | 开架尺寸","| 重量 | 静音尺寸","重量","| 开架机型 | 静音机型","| kW | kW","| 动力型号 | 数","| L | mm","| Kg | mm","Kg"], "| 03. | .04"),
    sc("CCEC 50Hz", 50, ["| 康明斯系列CCEC | 50Hz","YUCHAI SERIES","| Soundproof | 玉柴系列","| Open | Soundproof","| ESP | PRP","| Engine | Cyl","| Displacement | Open TypeDimention","| Weight | TypeDimention","Weight","| Type | Type","| 备用 | 常用","| Model | 缸","| 排量 | 开架尺寸","| 重量 | 静音尺寸","重量","| 开架机型 | 静音机型","| kW | kW","| 动力型号 | 数","| L | mm","| Kg | mm","Kg"], "| YUCHAI | 50Hz"),
    sc("WEICHAI 50Hz", 50, ["| WEICHAI | 50Hz","| WEICHAI SERIES | 技术参数 Technical Parameters","| 潍柴系列 | Open","| Soundproof | Engine","| Cyl | Displacement","| Open TypeDimention | Weight","| Soundproof | Weight","| Type | Type","| ESP | PRP","| Model | 缸","| 排量 | 开架尺寸","| 重量 | TypeDimention","重量","| 开架机型 | 静音机型","| 备用 | 常用","| 动力型号 | 数","静音尺寸","| kW | kW","| L | mm","| Kg | mm","Kg"]),
    sc("WEICHAI 60Hz", 60, ["| WEICHAI | 60Hz","| 技术参数 Technical Parameters | SDEC SERIES","| Open | Soundproof","| Engine | Cyl","| Displacement | Open TypeDimention","| Weight | Soundproof","| Weight | 上柴系列","| Type | Type","| ESP | PRP","| Model | 缸","| 排量 | 开架尺寸","| 重量 | TypeDimention","重量","| 开架机型 | 静音机型","| 备用 | 常用","| 动力型号 | 数","静音尺寸","| kW | kW","| L | mm","| Kg | mm","Kg"], "| SDEC | 50Hz"),
    sc("PERKINS 50Hz", 50, ["| PERKINS SERIES | PERKINS | 50Hz","技术参数 Technical Parameters","| 珀金斯系列 | Open","| Soundproof | Engine","| Cyl | Displacement","| Open TypeDimention | Weight","| Soundproof | Weight","| Type | Type","| ESP | PRP","| Model | 缸","| 排量 | 开架尺寸","| 重量 | TypeDimention","重量","| 开架机型 | 静音机型","| 备用 | 常用","| 动力型号 | 数","静音尺寸","| kW | kW","| L | mm","| Kg | mm","Kg"]),
    sc("VOLVO PENTA 50Hz (trang 17–18)", 50, ["| 17. | .18","| Open | Soundproof","| Engine | Cyl","| Displacement | Open TypeDimention","| Weight | Soundproof","Weight","| Type | Type","| ESP | PRP","| Model | 缸","| 排量 | 开架尺寸","| 重量 | TypeDimention","重量","| 开架机型 | 静音机型","| 备用 | 常用","| 动力型号 | 数","静音尺寸","| kW | kW","| L | mm","| Kg | mm","Kg"], "| PANGU SERIES | PANGU | 50Hz"),
    // Pages of TWO tables 50 | 60 Hz (catalogue-tiep-2 C5, Khoa 16/12/2026 "theo đề xuất"; read from the page images rendered on
    // Actions, PDF pages 5 / 7 / 10 = printed 05–06, 09–10, 15–16): each page prints "50Hz" over the LEFT table (its note "rotating
    // speed 1500RPM, frequency 50Hz") and "60Hz" over the RIGHT one (Chinese note "转速为1800RPM，频率60Hz"; the SDEC English note
    // prints "1500RPM, frequency 60Hz"): `twin` left 50 / right 60. A line of one row only (`single`) is a row of the table the
    // image shows running on alone: DCEC and SDEC the left (50 Hz; DCEC's left also has rows where the right has none), YUCHAI the
    // right (60 Hz, 40 rows beside 25). Yuchai 60 Hz prints "*" for "-" in its engine codes ("YC4V35*D21"): copied as printed.
    { ...sc("DCEC trái | phải (trang 05–06)", 50, SC_H_DCEC), nth: 2, twin: 60, single: { half: 0, at: { 11: 0, 12: 0, 14: 0 } } },
    { ...sc("YUCHAI trái | phải (trang 09–10)", 50, SC_H_YUCHAI), twin: 60, shape: SC_SHAPE.map((x, i) => (i === 4 ? "codeStar" : x)), single: { half: 1, at: { 11: 0, 12: 1 } } },
    { ...sc("SDEC trái | phải (trang 15–16)", 50, SC_H_SDEC), twin: 60, single: { half: 0, at: { 12: 0 } } },
  ],
}];

// long-gen "Product-catalogue": KW | KVA under PrimePower then Standby Power; two alternator columns (the reader takes the
// one it knows, as on long-gen's web rows); "N/A" prime cells fail the figure shape (the row would read as one rating).
const LG_POW = ["PrimePower KW", "PrimePower KVA", "Standby Power KW", "Standby Power KVA"];
const lgHeader = (eng, alts, weight = true) => `| Model | ${LG_POW.join(" | ")} | Engine ${eng} | ${alts.map((a) => `Alternator ${a}`).join(" | ")} | ${weight ? "Dimension L*W*H(mm) (open) | Weight KG (open) | Dimension L*W*H(mm) (silent) | Weight KG (silent)" : "Dimension L*W*H(mm) (open) | Dimension L*W*H(mm) (silent)"}`;
const LG_SHAPE = (alts, weight = true) => ["model", "num", "num", "num", "num", "code", ...alts.map(() => "code"), ...(weight ? ["dims", "num", "any", "num"] : ["dims", "any"])];
const lg = (label, freq, head, eng, alts, o = {}) => ({ label, freq, start: head[0], head, header: lgHeader(eng, alts, o.weight !== false), shape: LG_SHAPE(alts, o.weight !== false), power: [1, 2, 3, 4], ...o });
const LG_TAIL = ["| (open) | (open)", "| (silent) | (silent)"];
CATALOG_TEXT["long-gen"] = [{
  file: "Product-catalogue",
  model: /^LG[A-Z]+-\d/,
  sections: [
    lg("trang 13–14 — CUMMINS", 50, ["| CUMMINS | 50Hz | 3P", "| Model | PrimePower", "| Standby | Power", "| Engine | Alternator", "| Dimension | &", "Weight", "| CUMMINS | KW", "| KVA | KW", "| KVA | CUMMINS", "| Stamford | Longen", "| L*W*H(mm) | KG", "| L*W*H(mm) | KG", ...LG_TAIL], "CUMMINS", ["Stamford", "Longen"]),
    lg("trang 15–16 — CUMMINS", 60, ["| CUMMINS | CUMMINS 60 Hz | 3P", "| Model | PrimePower", "| StandbyPower | Engine", "| Alternator | Dimension", "| & | Weight", "| GENERATOR | KW", "| KVA | KW", "| KVA | CUMMINS", "| Stamford | Longen", "| L*W*H(mm) | KG", "| L*W*H(mm) | KG", ...LG_TAIL], "CUMMINS", ["Stamford", "Longen"]),
    lg("trang 17–18 — PERKINS", 50, ["| PERKINS | PERKINS 50 Hz 3P", "| GENERATOR | Model", "| PrimePower | Standby", "| Power | Engine", "| Alternator | Dimension", "| & | Weight", "| KW | KVA", "| KW | KVA", "| PERKINS | Leroy Somer", "| Longen | L*W*H(mm)", "| KG | L*W*H(mm)", "KG", ...LG_TAIL], "PERKINS", ["Leroy Somer", "Longen"]),
    lg("trang 19–20 — PERKINS", 60, ["| PERKINS | PERKINS 60 Hz 3P", "| GENERATOR | Model", "| PrimePower | Standby", "| Power | Engine", "| Alternator | Dimension", "| & | Weight", "| KW | KVA", "| KW | KVA", "| PERKINS | Leroy Somer", "| Longen | L*W*H(mm)", "| KG | L*W*H(mm)", "KG", ...LG_TAIL], "PERKINS", ["Leroy Somer", "Longen"]),
    lg("trang 21–22 — DOOSAN", 50, ["| DOOSAN 50Hz 3P | DOOSAN 60Hz 3P", "| Model | PrimePower", "| Standby | Power", "| Engine | Alternator", "| Dimension | &", "| Weight | Model", "| PrimePower | Standby Power", "| Engine | Alternator", "Dimension & Weight", "| KW | KVA", "| KW | KVA", "| DOOSAN | Longen", "| TAL | L*W*H(mm)", "| KG | L*W*H(mm)", "| KG | KW", "| KVA | KW", "| KVA | DOOSAN", "| LONGEN | TAL", "| L*W*H(mm) | KG", "| L*W*H(mm) | KG", ...LG_TAIL, ...LG_TAIL], "DOOSAN", ["Longen", "TAL"], { twin: 60 }),
    lg("trang 23–24 — MTU", 50, ["| MTU | MTU 50Hz 3P", "| Model | PrimePower", "| Standby | Power", "| Engine | Alternator", "| Dimension | &", "Weight", "| GENERATOR | KW", "| KVA | KW", "| KVA | MTU", "| Stamford | Leroy Somer", "| L*W*H(mm) | KG", "| L*W*H(mm) | KG", ...LG_TAIL], "MTU", ["Stamford", "Leroy Somer"]),
    lg("trang 23–24 — MTU", 60, ["MTU 60Hz 3P", "| Powered by MTU. | Model", "| PrimePower | Standby", "| Power | Engine", "| Alternator | Dimension", "| & | Weight", "| Vibration isolators between the engine , alternator and base. | KW", "| KVA | KW", "| KVA | MTU", "| Stamford | Leroy Somer", "| L*W*H(mm) | KG", "| L*W*H(mm) | KG", ...LG_TAIL], "MTU", ["Stamford", "Leroy Somer"]),
    lg("trang 25–26 — MITSUBISHI Made in China", 50, ["| GENERATOR | MITSUBISHI | 50Hz | 3P", "| Model | PrimePower", "| Standby | Power", "| MITSUBISH | Alternator", "Dimension", "| KW | KVA", "| KW | KVA", "| Made in China | Stamford", "| Leroy Somer | L*W*H(mm) | L*W*H(mm)", "| (open) | (silent)"], "MITSUBISH", ["Stamford", "Leroy Somer"], { weight: false }),
    lg("trang 25–26 — MITSUBISHI Made in Japan", 50, ["| MITSUBISHI | 50Hz | 3P", "| Model | PrimePower", "| Standby | Power", "| MITSUBISH | Alternator", "Dimension", "| KW | KVA", "| KW | KVA", "| Made in Japan | Stamford", "| Leroy Somer | L*W*H(mm) | L*W*H(mm)", "| (open) | (silent)"], "MITSUBISH", ["Stamford", "Leroy Somer"], { weight: false }),
    // The Yanmar / Kubota / FPT pages: engine "Model | Brand" in two columns; the PDF splits nearly every row (all left out, listed).
    { label: "trang 27–28 — YANMAR / KUBOTA / FPT", freq: 50, twin: 60, start: "| 50Hz 3P | 60Hz 3P", head: ["| 50Hz 3P | 60Hz 3P", "| Model | PrimePower", "| Standby | Power", "| Engine | Alternator", "| Dimension | & Weight", "| Model | PrimePower", "| Standby | Power", "| Engine | Alternator", "| Dimension | & Weight", "| KW | KVA", "| KW | KVA", "| Model | Brand", "| Stamford | L*W*H(mm)", "| KG | L*W*H(mm)", "| KG | KW", "| KVA | KW", "| KVA | Model", "| Brand | Stamford", "| L*W*H(mm) | KG", "| L*W*H(mm) | KG", ...LG_TAIL, ...LG_TAIL],
      header: `| Model | ${LG_POW.join(" | ")} | Engine Model | Engine Brand | Alternator Stamford | Dimension L*W*H(mm) (open) | Weight KG (open) | Dimension L*W*H(mm) (silent) | Weight KG (silent)`, shape: ["model", "num", "num", "num", "num", "code", "any", "code", "dims", "num", "any", "num"], power: [1, 2, 3, 4] },
    lg("trang 29–30 — VOLVO", 50, ["| VOLVO | 50Hz | 3P", "| VOLVO | 60Hz | 3P", "| Model | PrimePower", "| Standby | Power", "| Engine | Alternator", "| Dimension | &", "| Weight | Model", "| PrimePower | Standby", "| Power | Engine", "| Alternator | Dimension", "| & | Weight", "| KW | KVA", "| KW | KVA", "| VOLVO | Stamford", "| Leroy Somer | L*W*H(mm)", "| KG | L*W*H(mm)", "| KG | KW", "| KVA | KW", "| KVA | VOLVO", "| Stamford | Leroy Somer", "| L*W*H(mm) | KG", "| L*W*H(mm) | KG", ...LG_TAIL, ...LG_TAIL], "VOLVO", ["Stamford", "Leroy Somer"], { twin: 60 }),
    lg("trang 31–32 — LONGEN", 50, ["| GENERATOR | LONGEN 50Hz 3P", "| Model | PrimePower", "| Standby | Power", "| Engine | Alternator", "| Dimension | &", "Weight", "| Powered by LONGEN. | KW", "| KVA | KW", "| KVA | LONGEN | LONGEN", "| L*W*H(mm) | KG", "| L*W*H(mm) | KG", ...LG_TAIL], "LONGEN", ["LONGEN"], { end: "| 35 | 36" }),
  ],
}];

// saonon (catalogue-tiep, 16/12/2026; test `catalogue-saonon.test.mjs`): the 2019 English series sheets (one PDF a make and
// frequency, each also printed in Chinese and in Russian with the same rows: read the English one). Every set is one line of
// 16 cells: "| S10JSP | S10JSPS | 10 | 8 | 9 | 7 | 2.6 | 1500×650×1225 | 2200×1033×1304 | 425 | 896 | 160 | 403A-11G1 | 4.9 |
// 5.2 | LSA40VS1" (open model, silent model, standby kVA / kW, prime kVA / kW, fuel L/h at 100 %, dimensions open / silent,
// weight open / silent, fuel tank, engine, lube oil, coolant, alternator; the order of the `-layout` text and of the Chinese
// sheet's titles "开式机组 | 静音机组 … 燃油箱 | 发动机型号 | 机油容量 | 冷却液容量"). The PDF scatters the titles over many
// lines (the marker is every one of them, word for word); the header written is one line in the row's order. `keep`: the
// silent model is not written (the reader would take it as the engine, the second model cell): the row is the open set's
// (its silent cells are the encSpecs). Two tables side by side (Cummins "POWERED BY CCEC | POWERED BY DCEC"): `side` — a line
// of 2 × 16 cells is two rows, each read whole (a line of any other count is left out, listed). Left out, listed: a row of
// another engine under a set printed with "/" for its cells ("| / | / | 87 | … | NTAA855-G7A |"), a row with the brand /
// emission cell of the first column ("| Shanghai | S1500SSM | …", "| National stageⅡ | S165YC | …"), a row cut over lines.
// The silent-canopy sheet (`…042612455`, Cummins | Perkins side by side, three alternator makes a row, the Perkins rows cut
// into the next line) is not read. A row whose model + every code is on a row of the record already (the 2023 catalogue
// n2001–2078) is not added (`known`).
// The editions do not agree (soát chéo EN ↔ CN ↔ RU, every row read): the COOLANT column differs in 58 rows (EN "98" ↔ CN / RU
// "67" for KTA19, "234" ↔ "149" / "162" for 4008TAG…) → that column is not written for any sheet (nothing chosen); a row whose
// other cells differ between editions is left out (`drop`, the row as the English sheet prints it, the edition's cells).
const SN_MODEL = /^S\d+[A-Z]+\d?[A-Z]*$/;
const SN_SHAPE = ["model", "model", "num", "num", "num", "num", "num", "dims", "dims", "num", "num", "num", "code", "num", "num", "code"];
const snHeader = (alt) => `| Model (Open Type) | Standby power kVA | Standby power kW | Prime Power kVA | Prime Power kW | Engine Model | Alternator Model ${alt} | Fuel Cons. 100% (L/h) | Dimension (Open Type) L×W×H(mm) | Weight (Open Type) (kg) | Dimension (Silent Canopy) L×W×H(mm) | Weight (Silent Canopy) (kg) | Fuel tank capacity (L) | Lube Capacity (L)`;
const SN_DROP = {
  "20190627034437862": [["| S90AC | S90ACS | 90 | 72 | 82 | 66 | 17.5 | 2200×830×1250 | 3200×1133×1766 | 1150 | 1978 | 374 | QSB5-G3 | 12.2 | 25 | UCI224G", "bản Nga 20190716044727617 in kích thước trần 1500×830×1250"]],
  "20190627035242674": [
    ["| S65HC | S65HCS | 63 | 50 | 56 | 45 | 13.8 | 1900×783×1257 | 2350×1133×1516 | 975 | 1540 | 267 | 4BTA3.9-G2 | 11 | 23 | UCI224E", "bản Nga 20190716044241180 in công suất 66 | 53 | 60 | 48"],
    ["| S115HC | S115HCS | 115 | 92 | 105 | 84 | 23.6 | 2200×830×1278 | 3200×1133×1766 | 1297 | 2084 | 374 | 6BT5.9-G2 | 16 | 24 | UCI274D", "bản Nga 20190716044241180 in prime 106 | 85"],
    ["| S125HC | S125HCS | 125 | 100 | 115 | 92 | 25.5 | 2200×830×1325 | 3200×1133×1766 | 1297 | 2130 | 374 | 6BTA5.9-G2 | 16 | 27 | UCI274D", "bản Nga 20190716044241180 in prime 112 | 90"],
    ["| S1000CC | S1000CCS | 1000 | 800 | 910 | 728 | 196 | 4200×1805×2383 | 6058×2438×2896 | 7140 | 12450 | 1800 | KTA38-G2A | 135 | 235 | HCI634H", "bản Nga 20190716044241180 in prime 900 | 720"],
  ],
};
// "S250CC" … "S1650CC" (CCEC, 50 Hz; 23 rows) were left out until the catalog's code reader took "250CC" for a displacement
// (catalogue-tiep-2 C3: `SAONON_CC` of web/catalog.js `isCode`); they are read as every other row.
// Rows the PDF splits over two to four lines (catalogue-tiep-3, Khoa duyệt 16/12/2026 cau-hoi soat-1783-1793-1795-1794 C1: NGOẠI LỆ
// TƯỜNG MINH, không phải luật): each entry is the lines word for word, one right under the other; the cells of the lines in order make one
// row of 16 cells, or two (a line of the CCEC | DCEC tables side by side, the right row cut onto the lines below: "| S800CC | … | LVI634B |
// S400HC | … | QSZ13-G6" + "| — | 75.3 | HCI444FS"). The catalogue prints "/" or "—" where it gives no figure (no prime rating, no
// fuel figure, no size): copied as printed (`numNaD` / `dimsNa`, these entries only), nothing worked out. Each row is checked as any
// row (shape, model figure ↔ power, `known`), and against the Chinese / Russian edition of the sheet (coolant aside, as for every row):
// a row an edition prints with other figures is left out (`SN_JOIN_DROP`). Any other split row is left out as before.
const SN_JOIN_SHAPE = SN_SHAPE.map((x) => (x === "num" ? "numNaD" : x === "dims" ? "dimsNa" : x));
const SN_JOINS = {
  "20190627034437862": [
    ["| S2500EC | S2500ECS | 2500 | 2000 | 2250 | 1800","| / | 6000*2660*2900 | 13000*3300*3400 | 16500 | 33500 | 3000 | QSK60-G21 | 280 | 242 | PI734H"],
    ["| S2750EC | S2750ECS | 2750 | 2200 | 2500 | 2000","| / | 7200*2900*3830 | 13000*3500*4350 | 20000 | 38000 | 3000 | QSK78-G18 | 466 | 295 | LVSI804S"],
    ["| S3000EC | S3000ECS | 3000 | 2400 | 2750 | 2200","| / | 7200*2900*3830 | 13000*3500*4350 | 20000 | 38000 | 3000 | QSK78-G9 | 466 | 295 | LVSI804S"],
  ],
  "20190627035242674": [
    ["| S450CC | S450CCS | 450 | 360","| / | / | 87 | 3250×1120×1721 | 4500×1583×2100 | 2880 | 5360 | 1100 | NTAA855-G7A | 39 | 78 | HCI444F"],
    ["| S650CC | S650CCS | 650 | 520","| / | / | 126 | 3350×1280×1934 | 4800×1683×2200 | 4150 | 6800 | 1200 | KTA19-G8 | 50 | 98 | HCI544E | S275HC | S275HCS | 275 | 220 | 250 | 200 | 54 | 2540×1018×1527 | 3600×1333×2040 | 2204 | 3619 | 573 | 6LTAA8.9-G3 | 28 | 35 | UCDI274K"],
    ["| S688CC | S688CCS | 688 | 550","| / | / | 128 | 3525×1550×2032 | 5000×1983×2371 | 4220 | 6700 | 1700 | KTAA19-G6A | 50 | 122 | HCI544FS | S300HC | S300HCS | 300 | 240 | 275 | 220 | 58","| / | / | / | / | / | 6LTAA9.5-G3","| / | / | HCI444D"],
    ["| S688CC | S688CCS | 688 | 550 | 625 | 500 | 140 | 4200×1805×2383 | 6058×2438×2896 | 6785 | 11900 | 1800 | KT38-G | 135 | 235 | HCI544FS | S350HC | S350HCS | 350 | 280 | 318 | 255 | 70","| / | / | / | / | / | 6LTAA9.5-G1","| / | / | HCI444ES"],
    ["| S715CC | S715CCS | 713 | 570 | 650 | 520 | 145 | 3525×1550×2032 | 5000×1983×2371 | 6600 | 9000 | 1700 | QSKTAA19-G4 NR2 | 84 | 133 | HCI544F | S330HC | S330HCS | 330 | 264","| / | / | 69 | 2940×1000×1555 | 4300×1483×2145 | 3165 | 4152 | 883 | QSM11-G2","| — | 36.7 | HCI444D"],
    ["| S800CC | S800CCS | 800 | 640 | 725 | 580 | 172 | 4200×1805×2383 | 6058×2438×2896 | 6785 | 11985 | 1800 | KT38-GA | 135 | 235 | LVI634B | S400HC | S400HCS | 400 | 320 | 360 | 288 | 82.1 | 3100×1360×2100 | 5000×1983×2371 | 3460 | 6345 | 1594 | QSZ13-G6","| — | 75.3 | HCI444FS"],
    ["| S880CC | S880CCS | 880 | 705 | 800 | 640 | 169 | 4200×1805×2383 | 6058×2438×2896 | 7140 | 12350 | 1800 | KTA38-G2B | 135 | 235 | HCI634G | S450HC | S450HCS | 450 | 360 | 400 | 320 | 89.7 | 3200×1360×2100 | 5000×1983×2371 | 3600 | 6420 | 1594 | QSZ13-G7","| — | 75.3 | HCI444F"],
    ["| S1250CC | S1250CCS | 1250 | 1000","| / | / | 210 | 4350×2090×2178 | 6058×2438×2896 | 8100 | 13417 | 1800 | KTA38-G9 | 135 | 283 | HCI634K"],
    ["| S500HC | S500HCS | 500 | 400 | 450 | 360 | 93.7 | 3250×1360×2100 | 5000×1983×2371 | 3700 | 6450 | 1594 | QSZ13-G5","| — | 75.3 | HCI544C"],
    ["| S88HC | S88HCS | 88 | 70 | 80 | 64","| / | / | / | / | / | / | QSB3.9-G3","| / | / | UCI224G"],
    ["| S138HC | S138HCS | 138 | 110 | 125 | 100","| / | / | / | / | / | / | QSB5.9-G3","| / | / | UCI274E"],
    ["| S1650CC | S1650CCS | 1650 | 1320","| / | / | 289 | 5200×2260×2510 | 12192×2438×2896 | 9522 | 18500 | 3000 | KTA50-G8 | 204 | 346 | PI734C | S198HC | S198HCS | 198 | 158 | 180 | 144","| / | / | / | / | / | / | QSB6.7-G4","| / | / | UCI274G"],
    ["| S1650CC | S1650CCS | 1650 | 1320 | 1500 | 1200 | 309 | 5200×2260×2510 | 12192×2438×2896 | 9900 | 18500 | 3000 | KTA50-GS8 | 204 | 371 | PI734C | S275HC | S275HCS | 275 | 220 | 250 | 200","| / | / | / | / | / | / | QSB8.9-G4","| / | / | UCDI274K"],
  ],
  "20190627035317330": [
    ["| S275JMI | S275JMIS | 275 | 220 | 250 | 200","| / | / | / | / | / | / | S6B-PTA","| / | / | UCDI274K"],
    ["| S330JMI | S330JMIS | 330 | 264 | 300 | 240","| / | / | / | / | / | / | S6B-PTA2","| / | / | HCI444D"],
    ["| S415JMI | S415JMIS | 413 | 330 | 375 | 300","| / | / | / | / | / | / | S6B3-PTA | 50 | 70 | HCI444FS"],
    ["| S550JMI | S550JMIS | 550 | 440 | 500 | 400","| / | / | / | / | / | / | S6A3-PTAA | 80 | 115 | HCI544C"],
    ["| S650JMI | S650JMIS | 650 | 520 | 575 | 460","| / | 3600×1610×2180 | 5000×1900×2500 | 5300 | 7000 | 1200 | S6R-PTA | 94 | 135 | HCI544E"],
    ["| S2500JMI | S2500JMIS | 2500 | 2000 | 2250 | 1800","| / | 5900×2200×2550 | 12192×2438×2896 | 15900 | 23900 | 3000 | S16R2-PTAW | 290 | 453 | PI734H"],
  ],
  "20190627042228893": [
    ["| S480YC | S480YCS","| / | / | 437.5 | 350 | 92.8 | 3500*1400*1800 | 4400*1600*2000 | 3261 | 3867 | 900 | YC6K570-D30 | 32 | 70 | HCI544C"],
  ],
  "20190627043534034": [
    ["| S275CC6 | S275CC6S | 275 | 220","| / | / | 60.4 | 3000×1054×1758 | 4300×1483×2145 | 2485 | 4120 | 960 | NT855-GA | 39 | 60.6 | UCI274H"],
    ["| S750CC6 | S750CC6S | 750 | 600","| / | / | 142 | 3525×1550×2032 | 5000×1983×2371 | 4100 | 6800 | 1700 | KTAA19-G6A | 50 | 122 | HCI544E"],
    ["| S375HC6 | S375HC6S | 375 | 300 | 344 | 275 | 77 | 2940×1000×1555 | 4300×1483×2145 | 3090 | 4127 | 883 | QSM11-G2","| — | 36.7 | HCI444D | S1030CC6 | S1030CC6S | 1030 | 825 | 938 | 750 | 206 | 4200×1805×2383 | 6058×2438×2896 | 7130 | 12834 | 1800 | KTA38-G2B | 135 | 235 | LVI634B"],
    ["| S440CC6 | S440CC6S | 438 | 350 | 395 | 315 | 89.2 | 3100×1360×2100 | 5000×1983×2371 | 3460 | 6345 | 1594 | QSZ13-G6","| — | 75.3 | HCI444ES"],
    ["| S460HC6 | S460HC6S | 460 | 368 | 450 | 360 | 95.2 | 3250×1360×2100 | 5000×1983×2371 | 3600 | 6400 | 1594 | 6ZTAA13-G4 | 45 | 55 | HCI444FS | S1375CC6 | S1375CC6S | 1375 | 1100","| / | / | 255.3 | 4200×1805×2244 | 6058×2438×2896 | 8610 | 15030 | 1800 | KTA38-G9 | 135 | 283 | HCI634J"],
    ["| S500HC6 | S500HC6S | 500 | 400 | 450 | 360 | 90.7 | 3200×1360×2100 | 5000×1983×2371 | 3600 | 6430 | 1594 | QSZ13-G2","| — | 75.3 | HCI444FS | S1575CC6 | S1575CC6S | 1575 | 1260 | 1375 | 1100 | 281.5 | 5000×1850×2343 | 12192×2438×2896 | 9150 | 17020 | 3000 | KTA50-G3 | 177 | 291 | HCI634K"],
    ["| S500HC6 | S500HC6S | 500 | 400 | 450 | 360 | 101.8 | 3200×1360×2100 | 5000×1983×2371 | 3600 | 6430 | 1594 | QSZ13-G7","| — | 75.3 | HCI444FS"],
    ["| S550HC6 | S550HC6S | 550 | 440 | 500 | 400 | 104.8 | 3200×1360×2100 | 5000×1983×2371 | 3600 | 6430 | 1594 | QSZ13-G3","| — | 75.3 | HCI444F"],
    ["| S1875CC6 | S1875CC6S | 1875 | 1500","| / | / | 327 | 5200×2260×2510 | 12192×2438×2896 | 9590 | 18200 | 3000 | KTA50-G9 | 204 | 291 | PI734C"],
    ["| S550HC6 | S550HC6S | 550 | 440 | 500 | 400 | 102.7 | 3200×1360×2100 | 5000×1983×2371 | 3600 | 6430 | 1594 | QSZ13-G5","| — | 75.3 | HCI444F"],
  ],
  "20190627043645877": [
    ["| S70EP6 | S70EP6S | 70 | 56","| / | / | 16.3 | 2240×850×1320 | 2500×1133×1566 | 925 | 1590 | 300 | 1104D-44TG1 | 8.4 | 13.2 | LSA42.3M8"],
    ["| S80EP6 | S80EP6S | 80 | 64","| / | / | 18.7 | 2240×850×1320 | 2700×1133×1666 | 940 | 1780 | 300 | 1104D-E44TG1 | 8.4 | 13.2 | LSA42.3L9"],
    ["| S100EP6 | S100EP6S | 100 | 80","| / | / | 23.69 | 2240×850×1320 | 2700×1133×1666 | 1014 | 1805 | 300 | 1104D-E44TAG1 | 8 | 17 | LSA44.3S3"],
    ["| S125EP6 | S125EP6S | 125 | 100","| / | / | 27.77 | 2240×850×1320 | 2700×1133×1666 | 1254 | 1805 | 300 | 1104D-E44TAG2 | 8 | 17 | LSA44.3S4"],
    ["| S438EP6 | S438EP6S | 438 | 350","| / | / | 90.3 | 3200×1206×1980 | 4500×1583×2200 | 2955 | 4774 | 1200 | 2206D-E13TAG2 | 40 | 51.4 | LSA46.3L10"],
    ["| S500EP6 | S500EP6S | 500 | 400","| / | / | 94 | 3200×1206×1980 | 4500×1583×2200 | 2985 | 4800 | 1200 | 2206D-E13TAG3 | 40 | 51.4 | LSA46.3L11"],
    ["| S550EP6 | S550EP6S | 550 | 440","| / | / | 97.8 | 3500×1540×1850 | 4700×1583×2200 | 3375 | 5089 | 1200 | 2506D-E15TAG1 | 62 | 58 | LSA47.2S4"],
    ["| S688EP6 | S688EP6S | 688 | 550","| / | / | 121.6 | 3500×1540×2050 | 4700×1983×2200 | 3680 | 5911 | 1450 | 2506C-E15TAG4 | 62 | 58 | LSA47.2M7"],
    ["| S688EP6 | S688EP6S | 688 | 550","| / | / | 121.6 | 3500×1540×2050 | 4700×1983×2200 | 3680 | 5911 | 1450 | 2806C-E18TAG1A | 87 | 61 | LSA47.2M7"],
    ["| S750EP6 | S750EP6S | 750 | 600","| / | / | 139.7 | 3500×1540×2050 | 4700×1983×2200 | 3769 | 5960 | 1450 | 2806C-E18TAG3 | 87 | 61 | LSA47.2M8"],
  ],
};
// Joined rows an edition prints otherwise (soát chéo EN ↔ CN ↔ RU of catalogue-tiep-3; coolant not compared): left out, nothing chosen.
const SN_JOIN_DROP = {
  "20190627035242674": [
    ["| S275HC | S275HCS | 275 | 220 | 250 | 200 | 54 | 2540×1018×1527 | 3600×1333×2040 | 2204 | 3619 | 573 | 6LTAA8.9-G3 | 28 | 35 | UCDI274K", "bản Nga 20190716044241180 in S275HC với 6LTAA8.9-G2, 53 L/h, 1985 / 3400 kg, dầu 24"],
    ["| S350HC | S350HCS | 350 | 280 | 318 | 255 | 70 | / | / | / | / | / | 6LTAA9.5-G1 | / | / | HCI444ES", "bản Nga 20190716044241180 in S350HC 350 | 280 | 312 | 250 | 69 với QSM11-G2"],
    ["| S330HC | S330HCS | 330 | 264 | / | / | 69 | 2940×1000×1555 | 4300×1483×2145 | 3165 | 4152 | 883 | QSM11-G2 | — | 36.7 | HCI444D", "bản Nga 20190716044241180 in cùng động cơ / tiêu hao / kích thước / khối lượng dưới tên S350HC 350 | 280 | 312 | 250"],
    ["| S275HC | S275HCS | 275 | 220 | 250 | 200 | / | / | / | / | / | / | QSB8.9-G4 | / | / | UCDI274K", "bản Nga 20190716044241180 in S275HC với 6LTAA8.9-G2 và đủ số"],
  ],
  "20190627043534034": [
    ["| S1875CC6 | S1875CC6S | 1875 | 1500 | / | / | 327 | 5200×2260×2510 | 12192×2438×2896 | 9590 | 18200 | 3000 | KTA50-G9 | 204 | 291 | PI734C", "bản Trung 20190627113837018 và bản Nga 20190716051021274 in đầu phát PI734B"],
  ],
  "20190627043645877": [
    ["| S688EP6 | S688EP6S | 688 | 550 | / | / | 121.6 | 3500×1540×2050 | 4700×1983×2200 | 3680 | 5911 | 1450 | 2506C-E15TAG4 | 62 | 58 | LSA47.2M7", "bản Trung 20190627113957127 và bản Nga 20190716051111102 in 146 L/h, cách âm 4700×1583×2200, 3617 / 5283 kg"],
  ],
};
const snFile = (file, label, freq, alt, head) => ({ file, model: SN_MODEL, sections: [{ label, freq, start: head[0], head, header: snHeader(alt), shape: SN_SHAPE,
  power: [2, 3, 4, 5], keep: [0, 2, 3, 4, 5, 12, 15, 6, 7, 9, 8, 10, 11, 13], side: true,
  drop: [...(SN_DROP[file] || []).map(([line, why]) => ({ line, why: `các bản in khác số: ${why}` })),
    ...(SN_JOIN_DROP[file] || []).map(([line, why]) => ({ line, why: `dòng ghép (PDF tách dòng), các bản in khác số: ${why}` }))] }],
  ...(SN_JOINS[file] ? { joins: SN_JOINS[file].map((lines) => ({ section: label, lines, shape: SN_JOIN_SHAPE })) } : {}) });
CATALOG_TEXT.saonon = [
  snFile("20190627034437862", "DIESEL GENSET POWERED BY IMPORTED CUMMINS", 50, "STAMFORD", ["DIESEL GENSET","POWERED BY IMPORTED CUMMINS","| General Specification | Engine Specification","Alternator Model","| Standby power | Prime Power","| Cons | Dimension | Dimension","| Weight | Weight","fuel tank","| Silent | Lube","Coolant","| Open Type | Silent Canopy | 100%","| （Open Type） | （Silent Canopy）","| Open Type | Canopy","| capacity | Engine Model","| Capacity | Capacity","STAMFORD","| kVA | kW","| kVA | kW","| （L/h） | L×W×H（mm）","| L×W×H(mm) | （kg） | （kg）","| （L） | (L) | (L)"]),
  snFile("20190627035137518", "DIESEL GENSET POWERED BY PERKINS", 50, "LEROYSOMER", ["DIESEL GENSET","POWERED BY PERKINS","| General | Specification","| Engine | Specification","Alternator Model","| Standby | Prime Power","| power | Cons","| Dimension | Dimension","| Weight | Weight","| fuel tank | Lube","Coolant","| Open Type | Silent | 100%","| （Open Type） | （Silent Canopy）","| Open Type | Silent","| capacity | Engine","| Model | Capacity","| capacity | LEROYSOMER","| Canopy | （L/h）","| L×W×H（mm） | L×W×H(mm)","| （kg） | Canopy","| （L） | (L) | (L)","| kVA | kW","| kVA | kW","（kg）"]),
  snFile("20190627035242674", "DIESEL GENSET POWERED BY CCEC | POWERED BY DCEC", 50, "STAMFORD", ["| DIESEL GENSET | DIESEL GENSET","| POWERED BY CCEC | POWERED BY DCEC","| General | Specification","| Engine Specification | Alternator","| General Specification | Engine","| Specification | Alternator","| Model | Model","| Standby | power","| Prime | Power","| Cons | Dimension | Dimension","| Weight | Weight","| fuel tank | Lube","| Coolant | Weight | Weight","| Open Type | Silent Canopy | 100%","| （Open Type） | （Silent Canopy）","| Open | Silent","| capacity | Engine Model","| Capacity | Capacity","| STAMFORD | Standby power","| Prime Power | Cons","| Dimension | Dimension","| fuel tank | Lube","Coolant","| Type | Canopy","| Open Type | Silent Canopy | 100%","| （Open Type） | （Silent Canopy）","| Open | Silent","| capacity | Engine Model","| Capacity | Capacity","STAMFORD","| kVA | kW","| kVA | kW","| （L/h） | L×W×H（mm）","| L×W×H(mm) | （kg） | （kg）","| （L） | (L) | (L)","| （L/h） | Type","| Canopy | （L）","| kVA | kW","| kVA | kW","| L×W×H（mm） | L×W×H(mm)","| （kg） | （kg）","| (L) | (L)"]),
  snFile("20190627035317330", "DIESEL GENSET POWERED BY MITSUBISHI", 50, "STAMFORD", ["DIESEL GENSET","POWERED BY MITSUBISHI","50Hz3Ph400VPf0.8","| General | Specification","| Engine | Specification","Alternator Model","| Standby | power","| Prime | Power","| Cons | Dimension | Dimension","| Weight | Weight","| Fuel tank | Lube","Coolant","| Brand | Open Type","| Silent Canopy | 100%","| （Open Type） | （Silent Canopy）","| Open Type | Silent","| Capacity | Engine Model","| Capacity | Capacity","STAMFORD","| （L/h） | （kg）","| Canopy | （L）","| (L) | (L)","| kVA | kW","| kVA | kW","| L×W×H（mm） | L×W×H(mm)","（kg）"]),
  snFile("20190627042228893", "DIESEL GENSET POWERED BY YUCHAI", 50, "STAMFORD", ["DIESEL GENSET","POWERED BY YUCHAI","| General | Specification","| Engine Spe | cifica","| tion | Alternator","Model","| Type | Standby","| Prime | Power","| Cons | Dimension | Dimension","| Weight | Weight","| fuel | Lube","| Open | Silent","| power | 100%","| （Open Type） | （Silent Canopy）","| Open | Silent","Coolant","| Type | Canopy","| Type | Canopy","| tank | Engine Model","| C | apaci","| ty | Capacity","STAMFORD","| kVA | kW","| kVA | kW","| （L/h） | L×W×H（mm）","| L×W×H(mm) | （kg） | （kg）","| c | apacity","| (L) | (L)"]),
  snFile("20190627043433565", "DIESEL GENSET POWERED BY IMPORTED CUMMINS", 60, "STAMFORD", ["DIESEL GENSET","| POWERED BY IMPORTED | CUMMINS","| General | Specification","| Engine Specification | Alternator Model","| Stand by | power","| Prime | Power","| Cons | Dimension | Dimension","| Weight | Weight","| Fuel tank | Lube","Coolant","| Open Type | Silent Canopy | 100%","| L×W×H(mm) | L×W×H(mm)","| (kg) | (kg)","| capacity | EngineModel","| Capacity | capacity","STAMFORD","| 开架型机组 | (L/h)","| Open Type | Silent Canopy","| Open Type | Silent","| (L) | (L) | (L)","Canopy"]),
  snFile("20190627043534034", "DIESEL GENSET POWERED BY DCEC | POWERED BY CCEC", 60, "STAMFORD", ["| DIESEL GENSET | DIESEL GENSET","| POWERED BY DCEC | POWERED BY CCEC","| Alternator | General","| Specification | Engine","| Specification | Alternator","| General | Specification","| Engine | Specification","| Model | Model","| Standby | Prime","| Power | Cons","| Dimension | Dimension","| Weight | Weight","| fuel tank | Lube","Coolant","| Standbypower | Prime Power","| Cons | Dimension | Dimension","| Weight | Weight","| fuel tank | Lube","| Coolant | Open Type","| Silent Canopy | power | 100%","| （Open Type） | （Silent Canopy）","| Open Type | Silent","| capacity | Engine","| Model | Capacity | Capacity","STAMFORD","| Open Type Silent Canopy | 100%","| （Open Type） | （Silent Canopy）","| Open Type | Silent","| capacity | Engine","| Model | Capacity | Capacity","| STAMFORD | （L/h）","| L×W×H（mm） | （kg）","| Canopy | （L）","| (L) | (L)","| Canopy | kVA","| kW | kVA","| kW | L×W×H(mm)","（kg）","| kVA | kW","| kVA | kW","| （L/h） | L×W×H（mm）","| L×W×H(mm) | （kg） | （kg）","| （L） | (L) | (L)"]),
  snFile("20190627043645877", "DIESEL GENSET POWERED BY PERKINS", 60, "LEROYSOMER", ["DIESEL GENSET","POWERED BY PERKINS","| General | Specification","| Engine Specification | Alternator Model","| Standby | Prime Power","Weight","| power | Cons","| Dimension | Dimension","| Weight | Silent","| fuel tank | Lube","Coolant","| Open Type Silent Canopy | 100%","| （Open Type） | （Silent Canopy）","| Open Type | Canopy","| capacity | EngineModel","| Capacity | Capacity","LEROYSOMER","| kVA | kW","| kVA | kW","| （L/h） | L×W×H（mm）","| L×W×H(mm) | （kg） | （kg）","| （L） | (L) | (L)"]),
];
// saonon catalogue 2023 (Russian, 20231220145229031; catalogue-tiep-2 C4, Khoa 16/12/2026 "theo đề xuất"; test
// `catalogue-saonon-2023.test.mjs`): four series tables, all "50Hz 3Ph 400V Pf0.8" — SC (Cummins / CCEC), S YC (Yuchai), SSM
// (Mitsubishi) and SYM (MTU) printed beside SSM on the same lines (`parts`: a line of 16 cells is an SSM row, 12 a SYM row, 28
// one of each). The marker is every heading line word for word (Russian); the header
// written gives the columns in English, in the words of the 2019 English sheets of the same series ("Резервная мощность" =
// Standby power, "Основная мощность" = Prime Power, "Расход топлив 100% (L/h)", "Стандартная форма." = Open Type, "Беззвучный
// режим." = Silent Canopy, "Модель двигателя", "объём", "Цилиндров", "Ёмкость машинного масла (L)", "Модель генератора"): the
// order of the columns is the order of the heading words in the `-layout` text, and the oil figure is the 2019 sheets' Lube
// Capacity for the same sets (S30HC 11, S45HC 11 …). Not written: the coolant column ("Ёмкость охлаждающей жидкости", as for the
// 2019 sheets: the editions print other figures). These tables replace the old one-row `-layout` tables n2001–2078 whose row
// they hold whole (`SN23_OLD` of the reading notes): an old table with no row read here stays.
const SN23 = "20231220145229031";
const SN23_HEADER = "| Model | Standby power kVA | Standby power kW | Prime Power kVA | Prime Power kW | Engine Model | Alternator Model | Fuel Cons. 100% (L/h) | Dimension (Open Type) L×W×H(mm) | Weight (Open Type) (kg) | Dimension (Silent Canopy) L×W×H(mm) | Weight (Silent Canopy) (kg) | Displacement (L) | Cylinders | Lube Capacity (L)";
const SN23_SHAPE = ["model", "num", "num", "num", "num", "num", "dims", "num", "dims", "num", "code", "num", "cyl", "num", "numStar", "code"];
const SN23_KEEP = [0, 1, 2, 3, 4, 10, 15, 5, 6, 7, 8, 9, 11, 12, 13];
const SN23_YM_HEADER = "| Model | Standby power kVA | Standby power kW | Prime Power kVA | Prime Power kW | Engine Model | Alternator Model | Fuel Cons. 100% (L/h) | Displacement (L) | Cylinders | Lube Capacity (L)";
const SN23_H_SC = ["| 50Hz 3Ph | 400V Pf0.8", "| Резервная | Основная", "| Расход | Стандартная форма.", "| Беззвучный режим. | Мотор!", "Генератор.", "| мощность | мощность", "| Стандартная | топлив", "| модель | 100%", "Ёмкость", "| Внешний размер | вес", "| Внешний размер | вес", "| Цилиндров Ёмкость охлаждающей | Модель", "| экипажа | kVA", "| kW | kVA", "| kW | Модель двигателя", "| объём | счита машинного жидкости", "| (L/h) | L×W×H (mm)", "| (kg) | L×W×H (mm)", "| (kg) | маслаL)", "генератора", "(L)", "SC Cер"];
const SN23_H_YC = ["50Hz 3Ph 400V Pf0.8", "| Резервная | Основная", "| Стандартная | форма.", "| Беззвучный режим. | Мотор!", "Генератор.", "| мощность | мощность", "Расход", "| Стандартная | топлив", "| модель | 100%", "| Внешний размер | вес | вес", "| Цилиндров | Ёмкость", "| S | YC Cер", "| экипажа | kVA", "| kW | kVA", "| kW | (L/h)", "| Внешний размер | Модель двигателя", "| объём | счита Ёмкостьохлаждающей", "Модель", "машинного жидкости", "| L×W×H (mm) | (kg)", "| L×W×H (mm) | (kg)", "| (L) | генератора", "маслаL)"];
const SN23_H_SM = ["| 50Hz | 3Ph 400V Pf0.8 | 50Hz 3Ph | 400V Pf0.8", "| Резервная | Основная", "| Расход | Стандартная", "| форма. | Беззвучный режим.", "| Мотор! | Генератор.", "| Резервная | Основная", "| Расход | Мото", "| р! | Генератор.", "| мощность | мощность | мощность | мощность", "| Стандартная | топлив", "| Стандартная | топлив", "| модель | 100%", "| Внешний размер | вес", "| Внешний размер | вес", "| Цилиндров Ёмкость | Ёмкость", "| Модель | модель | 100%", "| Ёмкость | Ёмкость", "Модель", "| экипажа | kVA", "| kW | kVA", "| kW | Модель двигателя", "| объём | счита машинногоохлаждающей", "| экипажа | kVA", "| kW | kVA", "| kW | (L/h)", "| Модель двигателя | объём", "| Цилиндров | машинного", "охлаждающей", "| (L/h) | L×W×H (mm)", "| (kg) | L×W×H (mm)", "| (kg) | маслаL)", "| жидкости генератора | счита", "| маслаL) | жидкости", "генератора", "| (L) | (L)"];
const sn23 = (label, head, extra) => ({ label, freq: 50, start: head[0], head, header: SN23_HEADER, shape: SN23_SHAPE, power: [1, 2, 3, 4], keep: SN23_KEEP, ...extra });
// Rows of the SC table the PDF splits in two (catalogue-tiep-3 b, Khoa duyệt 16/12/2026: NGOẠI LỆ TƯỜNG MINH, như `joins` deman): "| S650CC |
// 650 | 520" + "| / | / | 126 | …" (standby only: "/" in both prime cells, copied as printed) and "| S2750EC | … | 17000" + "| / | / |
// QSK60-G23 | …" ("/" in the silent size / weight cells). S2250EC / S2500EC print the model and its standby kVA in one cell ("S2500EC
// 2500", the old `-layout` tables n2036 / n2037 print the same two words) and the first line of S2250EC begins with a line of the
// page's list: `row` gives the cells written — the cells of the two lines in order, that cell split in two, the page text left out.
// The old one-row tables n2020 / 2021 / 2029 / 2036–2039 (`-layout`, same URL) are removed by hand as for C4 (every old cell is in
// the new row). S2000CC ("S2000CC 2000" on ONE line), S2500SSM (cells run together) and S1375SSM (fuel "2266") keep their old table.
const SN23_JOIN_CC = SN23_SHAPE.map((x, i) => (i === 3 || i === 4 ? "numNaD" : x));
const SN23_JOIN_EC = SN23_SHAPE.map((x, i) => (i === 8 ? "dimsNa" : i === 9 ? "numNaD" : x));
const sn23Join = (shape, lines, row) => ({ section: "SC Cер", lines, shape, ...(row ? { row } : {}) });
const SN23_JOINS = [
  sn23Join(SN23_JOIN_CC, ["| S650CC | 650 | 520", "| / | / | 126 | 3450*1380*1900 | 4000 | 4650*1744*2434 | 5680 | KTA19-G8 | 18.9 | 6L | 50 | 98 | S5L1D-E4"]),
  sn23Join(SN23_JOIN_CC, ["| S688CC | 688 | 550", "| / | / | 128 | 3650*1500*2105 | 4100 | 5000*1844*2534 | 5850 | KTAA19-G6A | 18.9 | 6L | 50 | 122 | S5L1D-F4"]),
  sn23Join(SN23_JOIN_CC, ["| S1250CC | 1250 | 1000", "| / | / | 210 | 4350*2035*2320 | 7200 | 6400*2294*2604 | 10500 | KTA38-G9 | 37.8 | 12V | 135 | 289 | S6L1D-F4"]),
  sn23Join(SN23_JOIN_EC, ["| комплектующих, поэтому продукция имеет низкую себестоимость | S2250EC 2250 | 1800 | 2000 | 1600 | 434 | 6000*2500*3000 | 16000", "| / | / | QSK60-G4 | 60 | 16V | 280 | 242* | S7L1D-G4"],
    "| S2250EC | 2250 | 1800 | 2000 | 1600 | 434 | 6000*2500*3000 | 16000 | / | / | QSK60-G4 | 60 | 16V | 280 | 242* | S7L1D-G4"),
  sn23Join(SN23_JOIN_EC, ["| S2500EC 2500 | 2000 | 2250 | 1800 | 449 | 6200*2500*3000 | 16500", "| / | / | QSK60-G8 | 60 | 16V | 280 | 242* | S7L1D-H4"],
    "| S2500EC | 2500 | 2000 | 2250 | 1800 | 449 | 6200*2500*3000 | 16500 | / | / | QSK60-G8 | 60 | 16V | 280 | 242* | S7L1D-H4"),
  sn23Join(SN23_JOIN_EC, ["| S2750EC | 2750 | 2200 | 2500 | 2000 | 497 | 6500*2568*2767 | 17000", "| / | / | QSK60-G23 | 60 | 16V | 280 | 242* | S7L1D-J4"]),
  sn23Join(SN23_JOIN_EC, ["| S3000EC | 3000 | 2400 | 2750 | 2200 | 528 | 6950*2744*3318 | 22000", "| / | / | QSK78-G9 | 78 | 18V | 466 | 295* | LVSI804S"]),
];
CATALOG_TEXT.saonon.push({ file: SN23, model: SN_MODEL, known: false, joins: SN23_JOINS, sections: [
  // page 01 prints its list "1 Международный известный бренд…" beside the last rows: the line is 1–2 cells of that text + the
  // 16 cells of the row (S1375CC … S1875CC); the row is the 16 cells at the end, checked as any row.
  sn23("SC Cер", SN23_H_SC, { parts: { 16: [0], 17: [1], 18: [2] } }),
  sn23("S YC Cер", SN23_H_YC),
  sn23("SSM Cep", SN23_H_SM, { parts: { 16: [0], 28: [0], 12: [] }, end: "| 05 | Точные данные определяются окончательной доставкой заказа",
    drop: [{ line: "| S1375SSM | 1375 | 1100 | 1250 | 1000 | 2266 | 4550*2200*2443 | 9000 | 12192*2438*2896 | 14400 | S12R-PTA-C | 49.03 | 12V | 180 | 391 | S6L1D-G4",
      why: "tiêu hao in \"2266\" L/h ở 1000 kW prime (gấp ~9 lần các dòng cùng cỡ; tờ 2019 n5004 ghi 257): ô in lỗi, không biết số đúng → bỏ cả dòng" }] }),
  { label: "SYM Cap", freq: 50, start: SN23_H_SM[0], head: SN23_H_SM, header: SN23_YM_HEADER, shape: ["model", "num", "num", "num", "num", "num", "code", "num", "num", "num", "numStar", "code"],
    power: [1, 2, 3, 4], keep: [0, 1, 2, 3, 4, 6, 11, 5, 7, 8, 9], parts: { 12: [0], 28: [16], 16: [] }, end: "| 05 | Точные данные определяются окончательной доставкой заказа" },
] });

// deman-power (deman-bang-du, Khoa duyệt 14/12/2026): three catalogs by power band (30kW-200kW, 200kW-600kW, 600kW-3000kW) and
// seven by engine make, every table under a heading "<make>" + "50 Hz Models" / "50Hz (Tier 2) Models" … (a page without its make
// line carries on the make of the page before: "Deman Power" + "60 Hz Models" after the Baudouin 50 Hz pages). The make is the one
// of the heading, written in the table title (read "tên trang", as the old one-row tables n2002–2457 did). Columns as the PDF
// titles them: "Standby Power (kVA/kW)" and "Prime Power (kVA/kW)" over two cells each ("41kVA | 33kW", copied as printed); the
// Deutz pages "Prime Power (kVA/kW)" over two bare figures; the Ricardo pages "Prime Power" with no unit (no power read from it);
// the "Details" column ("Contact us") is not a cell of the row. A row the PDF splits in two ("| DM250C | 250kVA | 200kW" +
// "| / | / | 6CTAA8.3-G9 | 6") is left out and listed, as any catalog's. `known: false`: no row is left out for a row already on
// the record (the old tables are one cell a row; each band PDF keeps all its rows, as the old tables did, even one another band
// PDF also prints). `after: true` (the seven make PDFs): a row whose model + every code + frequency is on a row of a PDF read
// before it (the band PDFs) is left out, "chỉ một dòng (PDF dải)"; when its other cells differ it is listed, nothing chosen.
const DM_MODEL = /^DMS?-?\d/;
const DM_STD = { header: "| Genset Model | Standby Power (kVA/kW) | Standby Power (kVA/kW) | Prime Power (kVA/kW) | Prime Power (kVA/kW) | Engine Model | No. of Cylinders", shape: ["model", "kva", "kw", "kva", "kw", "code", "num"], power: [1, 2, 3, 4] };
const DM_ALT = { header: "| Genset Model | Alternator Model | Standby Power (kVA/kW) | Standby Power (kVA/kW) | Prime Power (kVA/kW) | Prime Power (kVA/kW) | Engine Model | No. of Cylinders", shape: ["model", "code", "kva", "kw", "kva", "kw", "code", "num"], power: [2, 3, 4, 5] };
const DM_DEU = { header: "| Genset Model | Prime Power (kVA/kW) | Prime Power (kVA/kW) | Engine Model | No.of Cylinders | Bore × Stroke (mm) | Fuel Consumption (L/h) | Dimensions (L × W × H) (mm) | Weight (KG)", shape: ["model", "num", "num", "code", "num", "bs", "num", "dims", "num"], power: [1, 2] };
const DM_RIC = { header: "| Genset Model | Prime Power | Engine Model | No.of Cylinders | Bore × Stroke (mm) | Displacement (L) | Lube Oil Capacity (L) | Fuel Consumption (g/kWh) | Dimensions (L × W × H) (mm) | Weight (KG)", shape: ["model", "num", "code", "num", "bs", "num", "num", "num", "dims", "num"], power: [1] };
const dm = (label, freq, kind, start, nth, head) => ({ label, freq, start, nth, head: [start, ...head], ...kind });
const DM_H = ["| Genset Model | Standby Power", "| Prime Power | Engine Model", "| No. of | Details", "| (kVA/kW) | (kVA/kW)", "Cylinders"];
const DM_HC = ["| Genset Model | Standby Power", "| (kVA/kW) | Prime Power (kVA/kW)", "| Engine Model | No. of", "Details", "Cylinders"];
const DM_HB = ["| Genset Model | Standby Power", "| Prime Power (kVA/kW) | Engine Model", "| No. of | Details", "| (kVA/kW) | Cylinders"];
const DM_DEU_H = ["| Genset | Prime Power", "| No.of | Bore ×", "| Fuel | Dimensions", "Weight", "| Model | (kVA/kW)", "| Engine Model | Cylinder", "| Stroke (mm) | Consumption", "| (L × W × H) (mm) | (KG)", "Details", "(L/h)"];
const DM_END = "| All configurations can be tailored to | meet your", DM_END2 = "| All configurations can be tailored to meet your | specific project requirements.";
const dmFile = (file, after, sections, end, joins) => ({ file, model: DM_MODEL, fragments: true, known: false, after, sections, end, ...(joins ? { joins } : {}) });
// `joins` (sua-nho-1412-b, Khoa duyệt 14/12/2026: NGOẠI LỆ TƯỜNG MINH, không phải luật): the PDF splits these 9 rows of the band
// catalogs in two, "| DM250C | 250kVA | 200kW" + "| / | / | 6CTAA8.3-G9 | 6" (standby only, "/" in both prime cells). Each pair is
// listed word for word with its section; the two lines must stand one right under the other, and the row read is the two lines
// joined, cell for cell as printed ("/" kept: no prime figure). Any other split row is left out as before.
const DM_JOIN_SHAPE = ["model", "kva", "kw", "numNa", "numNa", "code", "num"];
const dmJoin = (section, first, second) => ({ section, first, second, shape: DM_JOIN_SHAPE });
const DM_JOINS_1 = [dmJoin("Cummins 50 Hz Models", "| DM250C | 250kVA | 200kW", "| / | / | 6CTAA8.3-G9 | 6")];
const DM_JOINS_2 = [
  dmJoin("Cummins 50 Hz Models", "| DM450C | 450kVA | 360kW", "| / | / | NTAA855-G7A | 6"),
  dmJoin("Cummins 50 Hz Models", "| DM650C | 650kVA | 520kW", "| / | / | KTA19-G8 | 6"),
  dmJoin("Cummins 50 Hz Models", "| DM688C | 688kVA | 550kW", "| / | / | KTAA19-G6A | 6"),
  dmJoin("Cummins 60 Hz Models", "| DM275C | 275kVA | 220kW", "| / | / | 6CTAA8.3-G9 | 6"),
  dmJoin("Cummins 60 Hz Models", "| DM275C | 275kVA | 220kW", "| / | / | NT855-GA | 6"),
  dmJoin("Cummins 60 Hz Models", "| DM750C | 750kVA | 600kW", "| / | / | KTAA19-G6A | 6"),
];
const DM_JOINS_3 = [
  dmJoin("Cummins 50 Hz Models", "| DM1250C | 1250kVA | 1000kW", "| / | / | KTA38-G9 | 12"),
  dmJoin("Cummins 60 Hz Models", "| DM1375C | 1375kVA | 1100kW", "| / | / | KTA38-G9 | 12"),
];
CATALOG_TEXT["deman-power"] = [
  dmFile("30kW-200kW", false, [
    dm("Cummins 50 Hz Models", 50, DM_STD, "Cummins", 1, ["50 Hz Models", ...DM_H]),
    dm("Cummins 60 Hz Models", 60, DM_STD, "60 Hz Models", 1, DM_H),
    dm("Deutz", null, DM_DEU, "Deutz", 1, DM_DEU_H),
    dm("Baudouin 50 Hz Models", 50, DM_STD, "Baudouin", 1, ["50 Hz Models", ...DM_H]),
    dm("Baudouin 50 Hz Models II", 50, DM_STD, "50 Hz Models II", 1, DM_H),
    dm("Baudouin 60 Hz Models", 60, DM_STD, "60 Hz Models", 2, DM_H),
    dm("Perkins 50 Hz Models", 50, DM_STD, "Perkins", 1, ["50 Hz Models", ...DM_H]),
    dm("Perkins 60 Hz Models", 60, DM_STD, "60 Hz Models", 3, DM_H),
    dm("Ricardo", null, DM_RIC, "Ricardo", 1, ["| Genset | Prime", "| No.of | Bore ×", "| Displacement | Lube Oil", "| Fuel | Dimensions", "Weight", "| Model | Power", "| Engine Model | Cylinder", "| Stroke | (L)", "| Capacity | Consumption", "| (L × W × H) | (KG)", "Details", "| (mm) | (L)", "| (g/kWh) | (mm)"]),
    dm("Yuchai 50Hz (Tier 2) Models", 50, DM_STD, "Yuchai", 1, ["50Hz (Tier 2) Models", ...DM_H]),
    dm("Yuchai 50Hz (Tier 3) Models", 50, DM_STD, "50Hz (Tier 3) Models", 1, ["| Standby Power | Prime Power", "No. of", "| Genset Model | (kVA/kW) | (kVA/kW)", "| Engine Model | Cylinder", "Details", "s"]),
    dm("Yuchai 60Hz (Tier 2) Models", 60, DM_STD, "60Hz (Tier 2) Models", 1, DM_H),
    dm("Yuchai 60Hz (Tier 3) Models", 60, DM_STD, "60Hz (Tier 3) Models", 1, DM_H),
  ], DM_END, DM_JOINS_1),
  dmFile("200kW-600kW", false, [
    dm("Cummins 50 Hz Models", 50, DM_STD, "Cummins", 1, ["50 Hz Models", ...DM_H]),
    dm("Cummins 60 Hz Models", 60, DM_STD, "60 Hz Models", 1, DM_H),
    dm("Deutz", null, DM_DEU, "Deutz", 1, DM_DEU_H),
    dm("Volvo 50Hz (Tier 2) Models", 50, DM_STD, "Volvo", 1, ["50Hz (Tier 2) Models", ...DM_H]),
    dm("Volvo 50Hz (Tier 3) Models", 50, DM_STD, "50Hz (Tier 3) Models", 1, DM_H),
    dm("Volvo 60Hz (Tier 2) Models", 60, DM_STD, "60Hz (Tier 2) Models", 1, DM_H),
    dm("Volvo 60Hz (Tier 3) Models", 60, DM_ALT, "| 60Hz | (Tier 3) Models", 1, ["| Genset Model | Alternator", "| Standby Power | Prime Power", "| Engine | No. of", "Details", "| Model | (kVA/kW) | (kVA/kW)", "| Model | Cylinders"]),
    dm("Baudouin 50 Hz Models", 50, DM_STD, "Baudouin", 1, ["50 Hz Models", ...DM_H]),
    dm("Baudouin 50 Hz Models II", 50, DM_STD, "50 Hz Models II", 1, DM_H),
    dm("Baudouin 60 Hz Models", 60, DM_STD, "60 Hz Models", 2, DM_H),
    dm("Perkins 50 Hz Models", 50, DM_STD, "Perkins", 1, ["50 Hz Models", ...DM_H]),
    dm("Perkins 60 Hz Models", 60, DM_STD, "60 Hz Models", 3, DM_H),
    dm("Yuchai 50Hz (Tier 2) Models", 50, DM_STD, "Yuchai", 1, ["50Hz (Tier 2) Models", ...DM_H]),
    dm("Yuchai 50Hz (Tier 3) Models", 50, DM_STD, "50Hz (Tier 3) Models", 2, DM_H),
    dm("Yuchai 60Hz (Tier 2) Models", 60, DM_STD, "60Hz (Tier 2) Models", 2, DM_H),
    dm("Yuchai 60Hz (Tier 3) Models", 60, DM_STD, "60Hz (Tier 3) Models", 1, DM_H),
  ], DM_END, DM_JOINS_2),
  dmFile("600kW-3000kW", false, [
    dm("Cummins 50 Hz Models", 50, DM_STD, "Cummins", 1, ["50 Hz Models", "| Genset Model | Standby Power", "| (kVA/kW) | Prime Power (kVA/kW)", "| Engine | No. of", "Details", "| Model | Cylinders"]),
    dm("Cummins 60 Hz Models", 60, DM_STD, "60 Hz Models", 1, ["| Engine | No. of", "| Genset Model | Standby Power", "| (kVA/kW) | Prime Power (kVA/kW)", "| Model | Cylinder", "Details", "s"]),
    dm("Baudouin 50 Hz Models", 50, DM_STD, "Baudouin", 1, ["50 Hz Models", ...DM_H]),
    dm("Baudouin 50 Hz Models II", 50, DM_STD, "50 Hz Models II", 1, DM_H),
    dm("Baudouin 60 Hz Models", 60, DM_STD, "60 Hz Models", 2, DM_H),
    dm("Perkins 50 Hz Models", 50, DM_STD, "Perkins", 1, ["50 Hz Models", ...DM_H]),
    dm("Perkins 60 Hz Models", 60, DM_STD, "60 Hz Models", 3, DM_H),
    dm("Yuchai 50Hz (Tier 3) Models", 50, DM_STD, "Yuchai", 1, ["50Hz (Tier 3) Models", ...DM_H]),
    dm("Yuchai 60Hz (Tier 3) Models", 60, DM_STD, "60Hz (Tier 3) Models", 1, DM_H),
  ], DM_END, DM_JOINS_3),
  dmFile("Baudouin Generator Set", true, [
    dm("Baudouin 50 Hz Models (khối 1)", 50, DM_STD, "Baudouin 50 Hz Models", 1, DM_HB),
    dm("Baudouin 50 Hz Models (khối 2)", 50, DM_STD, "Baudouin 50 Hz Models", 2, DM_HB),
    dm("Baudouin 50 Hz Models II (khối 1)", 50, DM_STD, "| Baudouin 50 | Hz Models", 1, ["II", "| Genset Model | Standby Power", "| Prime Power | (kVA/kW)", "| Engine Model | No. of", "Details", "| (kVA/kW) | Cylinders"]),
    dm("Baudouin 50 Hz Models II (khối 2)", 50, DM_STD, "| Baudouin 50 | Hz Models", 2, ["II", "| Genset Model | Standby Power", "| Prime Power | (kVA/kW)", "| Engine Model | No. of", "Details", "| (kVA/kW) | Cylinders"]),
    dm("Baudouin 60 Hz Models (khối 1)", 60, DM_STD, "Baudouin 60 Hz Models", 1, DM_HB),
    dm("Baudouin 60 Hz Models (khối 2)", 60, DM_STD, "Baudouin 60 Hz Models", 2, DM_HB),
  ], DM_END2),
  dmFile("Cummins Generator Set", true, [1, 2, 3, 4, 5].map((k) => dm(`Cummins 50 Hz Models (khối ${k})`, 50, DM_STD, "Cummins 50 Hz Models", k, DM_HC))
    .concat([1, 2, 3].map((k) => dm(`Cummins 60 Hz Models (khối ${k})`, 60, DM_STD, "Cummins 60 Hz Models", k, DM_HC))), DM_END),
  dmFile("Deutz Generator Set", true, [
    dm("Deutz", null, DM_DEU, "Deutz", 1, ["| Genset | Prime Power", "| No.of | Bore × Stroke", "| Fuel | Dimensions", "Weight", "| Model | (kVA/kW)", "| Engine Model | Cylinders", "| (mm) | Consumption", "| (L × W × H) | (KG)", "Details", "| (L/h) | (mm)"]),
  ], DM_END2),
  dmFile("Perkins Generator Set", true, [
    dm("Perkins 50 Hz Models", 50, DM_STD, "Perkins 50 Hz Models", 1, DM_H),
    dm("Perkins 60 Hz Models", 60, DM_STD, "Perkins 60 Hz Models", 1, DM_H),
  ], DM_END2),
  dmFile("Ricardo Generator Set", true, [
    dm("Ricardo", null, DM_RIC, "Ricardo", 1, ["| Genset | Prime", "| No.of | Bore × Stroke", "| Displacement | Lube Oil", "| Fuel | Dimensions", "Weight", "| Model | Power", "| Engine Model | Cylinders", "| (mm) | (L)", "| Capacity | Consumption", "| (L × W × H) | (KG)", "Details", "| (L) | (g/kWh)", "(mm)"]),
  ], DM_END2),
  dmFile("Volvo Generator Set", true, [
    dm("Volvo 50Hz (Tier 2) Models", 50, DM_STD, "Volvo 50Hz (Tier 2) Models", 1, DM_H),
    dm("Volvo 50Hz (Tier 3) Models", 50, DM_STD, "Volvo 50Hz (Tier 3) Models", 1, DM_H),
    dm("Volvo 60Hz (Tier 2) Models", 60, DM_STD, "Volvo 60Hz (Tier 2) Models", 1, DM_H),
    dm("Volvo 60Hz (Tier 3) Models", 60, DM_ALT, "Volvo 60Hz (Tier 3) Models", 1, ["| Genset | Alternator", "| Standby Power | Prime Power (kVA/kW)", "| Engine Model | No. of", "Details", "| Model | Model", "| (kVA/kW) | Cylinders"]),
  ], "All configurations can be tailored to meet your specific project requirements."),
  dmFile("Yuchai Generator Set", true, ["50Hz (Tier 2)", "50Hz (Tier 3)", "60Hz (Tier 2)", "60Hz (Tier 3)"].map((h) => dm(`Yuchai ${h} Models`, /^60/.test(h) ? 60 : 50, DM_STD, `| Yuchai ${h} | Models`, 1, DM_H)), DM_END2),
];

// tide-power (catalogue-5-ncc, 15/12/2026; test `catalogue-tide.test.mjs`): the "Diesel Genset Selector Sheets" 50 / 60 Hz print a
// set over two (or more) lines whose FIRST line always begins with the same eight cells, "| 200 | 250 | 220 | 275 | NT855-GA |
// 6L/TCW | DSE6120 | FB250-C | 430 | 53.4" (PRP kW, PRP kVA, ESP kW, ESP kVA, ENGINE, REG., CONTROL PANEL, MODEL of the open set,
// then "A" / "B" with no unit, sometimes pushed to the next line). `lead`: a row is a line whose first eight cells have those
// shapes (whatever follows them, which is not read: "A" / "B", emission, sizes, the canopy "FC…" / "HC…" sets of the next line
// shift from row to row); the page (from one "50Hz" / "60Hz" line to the next) must have every `mark` line (the column titles,
// word for word) above its rows: pages 1–2 print no title in the text, their rows are left out, listed. The row is written
// model first (the reader takes a set's model from the first cell), the titles in the same order.
SHAPES.tdReg = (c) => /^(\d{1,2}[LV]?|L\d)\/(NA|TC|TCA|TCW)$/.test(c);
SHAPES.tdCtl = (c) => /^DSE\d{4}$/.test(c);
const TD_LEAD = ["num", "num", "num", "num", "code", "tdReg", "tdCtl", "model"];
const TD_MARK = ["| PRP | PRP", "| ESP | ESP", "| ENGINE | REG.", "| CONTROL | MODEL", "| kW | kVA"];
// `borrow` (catalogue-tiep, điều phối duyệt 16/12/2026 theo cau-hoi/catalogue-5-ncc C4): pages 1–2 (FENOVA, no title line in the
// text, the titles are a picture) are read under the titles of page 3 of the same file, the page the titles stand on, only when
// EVERY row of the page passes `TD_ORDER`, the check that its eight cells stand in the order of page 3: the figure of the model is
// the PRP kVA cell ("FB12-SA" ↔ 12), each kW is 0.8 × its kVA (within the PDF's rounding: 0.5 kW or 2 %), ESP above PRP. The same
// check holds on every titled row (test). A row that fails is left out, listed.
const TD_ORDER = (c) => {
  const [pw, pa, ew, ea] = c.slice(0, 4).map(Number), m = String(c[7]).match(/\d+/);
  const pf = (kw, kva) => Math.abs(kva * 0.8 - kw) <= Math.max(0.5, kw * 0.02);
  return m && +m[0] === pa && pf(pw, pa) && pf(ew, ea) && ew > pw && ea > pa;
};
const tdFile = (file, freq) => ({ file, model: /^(FB|PC)-?\d+[A-Z0-9]*(-[A-Z0-9]+)?$/, known: false,
  lead: { freq, page: `${freq}Hz`, shape: TD_LEAD, keep: [7, 0, 1, 2, 3, 4, 5, 6], power: [0, 1, 2, 3], mark: TD_MARK,
    header: "| MODEL | PRP kW | PRP kVA | ESP kW | ESP kVA | ENGINE | REG. | CONTROL PANEL", borrow: { pages: [1, 2], from: 3, order: TD_ORDER } } });
CATALOG_TEXT["tide-power"] = [tdFile("50Hz-Diesel-Genset-Selector-Sheets-v2603", 50), tdFile("60Hz-Diesel-Genset-Selector-Sheets-v2603", 60)];

const cellsOf = (l) => String(l).trim().replace(/^\|/, "").split("|").map((c) => c.trim());

// `lead` (tide-power): { tables, dropped, missing } as readCatalog.
function readLead(spec, text, base) {
  const p = spec.lead, lines = text.split(/\r?\n/).map((l) => l.trim());
  const starts = lines.map((l, i) => (l === p.page ? i : -1)).filter((i) => i >= 0);
  const tables = [], dropped = [];
  // a line of four figures then a cell: the first line of a set (read or listed)
  const cand = (l) => /^\| [\d.]+ \| [\d.]+ \| [\d.]+ \| [\d.]+ \| \S/.test(l);
  starts.forEach((at, k) => {
    const body = lines.slice(at, starts[k + 1] ?? lines.length), title = `${base} — trang ${k + 1} (${p.freq}Hz)`;
    const first = body.findIndex(cand);
    if (first < 0) return;
    let lacks = p.mark.filter((m) => !body.slice(0, first).includes(m));
    // `borrow`: a listed page with no title line takes the titles of page `from` when that page has every one of them
    const bw = p.borrow && lacks.length === p.mark.length && p.borrow.pages.includes(k + 1) ? p.borrow : null;
    let lent = false;
    if (bw) {
      const fb = lines.slice(starts[bw.from - 1] ?? lines.length, starts[bw.from] ?? lines.length), ff = fb.findIndex(cand);
      if (ff >= 0 && p.mark.every((m) => fb.slice(0, ff).includes(m))) { lacks = []; lent = true; }
    }
    const rows = [];
    for (const l of body.filter(cand)) {
      const c = cellsOf(l), lead = c.slice(0, p.shape.length);
      const bad = c.length < p.shape.length ? [-1] : lead.map((x, i) => (SHAPES[p.shape[i]](x, spec) ? -1 : i)).filter((i) => i >= 0);
      const figs = p.power.map((j) => figOf(lead[j])).filter((v) => v != null);
      const why = lacks.length ? `trang không có tiêu đề cột (${lacks.join(" / ")})` : bad.length ? `ô không đúng dạng cột: ${bad.map((i) => (i < 0 ? `${c.length} ô` : `${i + 1} "${lead[i]}"`)).join(", ")}` : !fits(lead[7], figs) ? `số trong model ${lead[7]} không khớp công suất ${figs.join(" / ")}` : lent && !bw.order(lead) ? `trang không có tiêu đề cột: đọc theo tiêu đề trang ${bw.from} nhưng 8 ô không qua phép kiểm thứ tự cột` : null;
      if (why) { dropped.push({ section: title, line: l, why }); continue; }
      const row = `| ${p.keep.map((j) => lead[j]).join(" | ")}`;
      if (rows.includes(row)) dropped.push({ section: title, line: l, why: "dòng lặp" }); else rows.push(row);
    }
    if (rows.length) tables.push({ title: lent ? `${base} — trang ${k + 1}, tiêu đề cột theo trang ${bw.from} (${p.freq}Hz)` : title, header: [p.header], rows, freq: p.freq, file: spec.file });
  });
  return { tables, dropped, missing: starts.length ? [] : [`không thấy dòng trang "${p.page}"`] };
}

// genmac (catalogue-5-ncc, 15/12/2026; test `catalogue-genmac.test.mjs`): the two "Industrial" catalogs print EVERY model on two
// lines, the same two lines on every page: "| DUPLEX G10PO | 10 | 9 | 403A-11G1 | 1500" + "| diesel | 3 | 1131 | 100 | 50 |
// QFIA-G4500 | 1400 | 660 | 1360 | 358" (50 Hz: model, LTP kVA, PRP kVA, engine, RPM / fuel, cylinders, cm3, l, h, panel, L, W,
// H, Kg) and "| DUPLEX GU17PO | 12 | 15 | 13 | 17 | 403A-15G1" + "| Diesel | 3 | 1496 | …" (60 Hz: PRP kW, PRP kVA, LTP kW, LTP
// kVA). `pairs`: a row is a line of the first shape standing RIGHT above a line of the second shape (both whole, every cell of
// its column's shape); a model line that is not such a pair is left out and listed (nothing is joined across other lines).
// The pairs one after another make a block (a page's table); each block must have every `mark` line (the column titles, word
// for word) between the block before it and its first row, and its title takes the code legend printed under it ("| P | Motore
// PERKINS", word for word: the engine make of the page). Only the cells whose titles the reader knows are written (`keep`): the
// fuel cell has no title (50 Hz) / stands under "refrigeración / cool." (60 Hz), "cm3" is a bare unit, "l" / "h" (tank,
// autonomy at 75 % load) and the GENMAC panel code ("QFIA-G4500" would read as a controller) are not written. Only diesel rows
// (the gas pages' "GPL" / "Gas" rows are left out, listed).
// "gmPow": a power cell; "1.125" / "1.098" (a dot and three digits: the PDF's thousands, ≥ 1000 kVA, "ZEUS RGU1101PO | 796 | 995 |
// 878 | 1.098") is not read as a figure (1.098 kVA beside 878 kW passes `fits` and would read wrong): the row is left out,
// listed; no figure is changed. Only the rows of GM_THOUSANDS below (each listed word for word) are read, as Khoa decided.
SHAPES.gmPow = (c) => NUM.test(c) && !/^\d{1,3}\.\d{3}$/.test(c);
const GM_FIRST50 = ["model", "gmPow", "gmPow", "code", "num"], GM_FIRST60 = ["model", "gmPow", "gmPow", "gmPow", "gmPow", "code"];
const GM_SECOND = ["diesel", "num", "num", "num", "num", "code", "num", "num", "num", "num"];
const GM_LEGEND = /^\| [A-Z]{1,2} \| Motore? [A-Z][A-Z ]*[A-Z]$/;
SHAPES.diesel = (c) => /^diesel$/i.test(c);
const GM_MODEL = /^[A-Z]+(-[A-Z]+)? R?GU?\d+[A-Z]+(-[A-Z0-9]+)?\*?$/, GM_FUEL = /^(diesel|gas|gpl|gpl-lpg)$/i;
// Ngoại lệ TƯỜNG MINH (genmac-tiep, Khoa 16/12/2026, cau-hoi catalogue-5-ncc C1): các dòng ≥ 1000 kVA in số bằng dấu chấm hàng
// nghìn kiểu Ý ("1.125" = 1125 kVA). CHỈ đúng các dòng này của hai catalogue genmac, liệt kê nguyên văn (mọi dòng của mục, theo thứ
// tự trang: dòng model, dòng diesel, có khi dòng "n.a." của các ô kích thước / kg ngay dưới); phần tử cuối là dòng ghi vào bảng:
// từng ô như in, chỉ (1) bỏ dấu chấm của ô "d.ddd", (2) tách ô gộp hai số ("1.002 1.253" = PRP kW + PRP kVA, "1500 diesel" =
// RPM + nhiên liệu), (3) nối model gãy hai ô ("ZEUS | GU1001CO"), (4) đưa ô "n.a." của dòng ngay dưới vào cuối (không là số: không
// đọc), (5) tách model khỏi ô chấm nghìn dính sau nó ("PLATINUM G900DSS 1.000", soát #1798 C1). Không nới `gmPow` / NUM chung: dòng khác có "d.ddd" vẫn bị bỏ. Chữ trang đổi (một dòng khác một ký tự) → mục không áp, dòng
// bị bỏ như trước. Dòng vẫn qua mọi phép kiểm khác (dạng ô, số trong model khớp công suất: "GU13011CO" bị bỏ). Test
// `catalogue-genmac.test.mjs` kiểm (1)–(5).
export const GM_THOUSANDS = {
  "GENMAC_CG50Hz-Industrial": [
    ["| ZEUS G1000PO | 1.125 | 1.035 | 4008-TAG2A | 1500", "| diesel | 8 | 30560 | 400 | 3 | QTVA-7320 | 4900 | 2100 | 2300 | 8020", "| ZEUS G1000PO | 1125 | 1035 | 4008-TAG2A | 1500 | diesel | 8 | 30560 | 400 | 3 | QTVA-7320 | 4900 | 2100 | 2300 | 8020"],
    ["| ZEUS G1150PO | 1.250 | 1.130 | 4008-30TAG3 | 1500", "| diesel | 8 | 30560 | 400 | 2 | QTVA-7320 | 4810 | 2200 | 2100 | 8500", "| ZEUS G1150PO | 1250 | 1130 | 4008-30TAG3 | 1500 | diesel | 8 | 30560 | 400 | 2 | QTVA-7320 | 4810 | 2200 | 2100 | 8500"],
    ["| ZEUS G1260PO | 1.350 | 1.253 | 4012-46TWG2A | 1500", "| diesel | 12 | 45840 | 400 | 2 | QTV2A-7320 | 5300 | 2050 | 2400 | 10500", "| ZEUS G1260PO | 1350 | 1253 | 4012-46TWG2A | 1500 | diesel | 12 | 45840 | 400 | 2 | QTV2A-7320 | 5300 | 2050 | 2400 | 10500"],
    ["| ZEUS G1500PO | 1.656 | 1.505 | 4012-46TAG2A | 1500", "| diesel | 12 | 45840 | 400 | 2 | QTV2A-7320 | 5300 | 2100 | 2400 | 12150", "| ZEUS G1500PO | 1656 | 1505 | 4012-46TAG2A | 1500 | diesel | 12 | 45840 | 400 | 2 | QTV2A-7320 | 5300 | 2100 | 2400 | 12150"],
    ["| ZEUS G1700PO | 1.875 | 1.705 | 4012-46TAG3A | 1500", "| diesel | 12 | 45840 | 400 | 1 | QTV2A-7320 | 5300 | 2200 | 2400 | 12700", "| ZEUS G1700PO | 1875 | 1705 | 4012-46TAG3A | 1500 | diesel | 12 | 45840 | 400 | 1 | QTV2A-7320 | 5300 | 2200 | 2400 | 12700"],
    ["| ZEUS G2000PO | 2.250 | 2.000 | 4016-61TRG2 | 1500", "| diesel | 16 | 61120 | 400 | 1 | QTV2A-7320 | 6050 | 2150 | 2550 | 13920", "| ZEUS G2000PO | 2250 | 2000 | 4016-61TRG2 | 1500 | diesel | 16 | 61120 | 400 | 1 | QTV2A-7320 | 6050 | 2150 | 2550 | 13920"],
    ["| ZEUS G2250PO | 2.500 | 2.250 | 4016-61TRG3 | 1500", "| diesel | 16 | 61120 | 400 | 1 | QTV2A-7320 | 6400 | 2150 | 2550 | 16220", "| ZEUS G2250PO | 2500 | 2250 | 4016-61TRG3 | 1500 | diesel | 16 | 61120 | 400 | 1 | QTV2A-7320 | 6400 | 2150 | 2550 | 16220"],
    ["| EXTREME G1000PS | 1.125 | 1.035 | 4008-TAG2A | 1500", "| diesel | 8 | 30560 | 400 | 3 | QTVA-7320 | 8600 | 2200 | 3200 | 11450", "| EXTREME G1000PS | 1125 | 1035 | 4008-TAG2A | 1500 | diesel | 8 | 30560 | 400 | 3 | QTVA-7320 | 8600 | 2200 | 3200 | 11450"],
    ["| EXTREME G1150PS | 1.250 | 1.130 | 4008-30TAG3 | 1500", "| diesel | 8 | 30560 | 400 | 2 | QTVA-7320 | 8600 | 2200 | 3400 | 14100", "| EXTREME G1150PS | 1250 | 1130 | 4008-30TAG3 | 1500 | diesel | 8 | 30560 | 400 | 2 | QTVA-7320 | 8600 | 2200 | 3400 | 14100"],
    ["| EXTREME G1260PS | 1.350 | 1.253 | 4012-46TWG2A | 1500", "| diesel | 12 | 45840 | 400 | 2 | QTV2A-7320 | 8600 | 2200 | 3400 | 14100", "| EXTREME G1260PS | 1350 | 1253 | 4012-46TWG2A | 1500 | diesel | 12 | 45840 | 400 | 2 | QTV2A-7320 | 8600 | 2200 | 3400 | 14100"],
    ["| EXTREME G1500PS | 1.656 | 1.505 | 4012-46TAG2A | 1500", "| diesel | 12 | 45840 | 400 | 2 | QTV2A-7320 | 9380 | 2200 | 3400 | 14050", "| EXTREME G1500PS | 1656 | 1505 | 4012-46TAG2A | 1500 | diesel | 12 | 45840 | 400 | 2 | QTV2A-7320 | 9380 | 2200 | 3400 | 14050"],
    ["| EXTREME G1700PS | 1.875 | 1.705 | 4012-46TAG3A | 1500", "| diesel | 12 | 45840 | 400 | 1 | QTV2A-7320 | 9380 | 2900 | 3550 | 15500", "| EXTREME G1700PS | 1875 | 1705 | 4012-46TAG3A | 1500 | diesel | 12 | 45840 | 400 | 1 | QTV2A-7320 | 9380 | 2900 | 3550 | 15500"],
    ["| ZEUS G1010CO | 1.100 | 1.000 | KTA38G14 | 1500 diesel | 12 | 37800 | 400 | 2 | QTVA-7320 | 5000 | 2200 | 2400 | 9000", "| ZEUS G1010CO | 1100 | 1000 | KTA38G14 | 1500 | diesel | 12 | 37800 | 400 | 2 | QTVA-7320 | 5000 | 2200 | 2400 | 9000"],
    ["| ZEUS G1250CO | 1.350 | 1.260 | KTA50G3 | 1500 diesel | 16 | 50300 | 400 | 2 | QTV2A-7320 | 5500 | 2200 | 2400 | 11200", "| ZEUS G1250CO | 1350 | 1260 | KTA50G3 | 1500 | diesel | 16 | 50300 | 400 | 2 | QTV2A-7320 | 5500 | 2200 | 2400 | 11200"],
    ["| EXTREME G1010CS | 1.100 | 1.000 | KTA38G14 | 1500", "| diesel | 12 | 37800 | 400 | 2 | QTVA-7320 | 8600 | 2200 | 3400 | 12300", "| EXTREME G1010CS | 1100 | 1000 | KTA38G14 | 1500 | diesel | 12 | 37800 | 400 | 2 | QTVA-7320 | 8600 | 2200 | 3400 | 12300"],
    ["| EXTREME G1250CS | 1.350 | 1.260 | KTA50G3 | 1500", "| diesel | 16 | 50300 | 400 | 2 | QTV2A-7320 | 8600 | 2200 | 3400 | 14870", "| EXTREME G1250CS | 1350 | 1260 | KTA50G3 | 1500 | diesel | 16 | 50300 | 400 | 2 | QTV2A-7320 | 8600 | 2200 | 3400 | 14870"],
    ["| ZEUS G1000BO | 1.100 | 1.000 | 12M26G1100/5 | 1500", "| diesel | 12 | 3180 | 400 | 3 | QTVA-7320 | 4100 | 2100 | 2000 | 6500", "| ZEUS G1000BO | 1100 | 1000 | 12M26G1100/5 | 1500 | diesel | 12 | 3180 | 400 | 3 | QTVA-7320 | 4100 | 2100 | 2000 | 6500"],
    ["| ZEUS G1150BO | 1.250 | 1.150 | 12M33G1250/5 | 1500", "| diesel | 12 | 3920 | 400 | 2 | QTVA-7320 | 4900 | 2100 | 2530 | 9000", "| ZEUS G1150BO | 1250 | 1150 | 12M33G1250/5 | 1500 | diesel | 12 | 3920 | 400 | 2 | QTVA-7320 | 4900 | 2100 | 2530 | 9000"],
    ["| ZEUS G1250BO | 1.350 | 1.250 | 12M33G1400/5 | 1500", "| diesel | 12 | 3920 | 400 | 2 | QTVA-7320 | 4900 | 2100 | 2530 | 9100", "| ZEUS G1250BO | 1350 | 1250 | 12M33G1400/5 | 1500 | diesel | 12 | 3920 | 400 | 2 | QTVA-7320 | 4900 | 2100 | 2530 | 9100"],
    ["| ZEUS G1500BO | 1.650 | 1.500 | 12M33G1650/5 | 1500", "| diesel | 12 | 3920 | 400 | 2 | QTVA-7320 | 4900 | 2100 | 2530 | 9300", "| ZEUS G1500BO | 1650 | 1500 | 12M33G1650/5 | 1500 | diesel | 12 | 3920 | 400 | 2 | QTVA-7320 | 4900 | 2100 | 2530 | 9300"],
    ["| ZEUS G1700BO | 1.900 | 1.750 | 16M33G1900/5 | 1500", "| diesel | 16 | 5230 | 400 | 2 | QTVA-7320 | 5400 | 2220 | 2700", "n.a.", "| ZEUS G1700BO | 1900 | 1750 | 16M33G1900/5 | 1500 | diesel | 16 | 5230 | 400 | 2 | QTVA-7320 | 5400 | 2220 | 2700 | n.a."],
    ["| ZEUS G2000BO | 2.250 | 2.080 | 20M33G2250/5 | 1500", "| diesel | 20 | 6540 | 400 | 1 | QTVA-7320 | 5400 | 2220 | 2700 | 15930", "| ZEUS G2000BO | 2250 | 2080 | 20M33G2250/5 | 1500 | diesel | 20 | 6540 | 400 | 1 | QTVA-7320 | 5400 | 2220 | 2700 | 15930"],
    ["| ZEUS G2500BO | 2.750 | 2.500 | 12M55G2750/5 | 1500", "| diesel | 12 | 6565 | 400 | 1 | QTVA-7320", "| n.a. | n.a. | n.a. | n.a.", "| ZEUS G2500BO | 2750 | 2500 | 12M55G2750/5 | 1500 | diesel | 12 | 6565 | 400 | 1 | QTVA-7320 | n.a. | n.a. | n.a. | n.a."],
    ["| PLATINUM G1000BS | 1.100 | 1.000 | 12M26G1100/5 | 1500", "| diesel | 12 | 3180 | 400 | 3 | QTVA-7320 | 5800 | 1940 | 2550 | 8800", "| PLATINUM G1000BS | 1100 | 1000 | 12M26G1100/5 | 1500 | diesel | 12 | 3180 | 400 | 3 | QTVA-7320 | 5800 | 1940 | 2550 | 8800"],
    ["| EXTREME G1150BS | 1.250 | 1.150 | 12M33G1250/5 | 1500", "| diesel | 12 | 3920 | 400 | 2 | QTVA-7320 | 8600 | 2200 | 3400 | 14000", "| EXTREME G1150BS | 1250 | 1150 | 12M33G1250/5 | 1500 | diesel | 12 | 3920 | 400 | 2 | QTVA-7320 | 8600 | 2200 | 3400 | 14000"],
    ["| EXTREME G1250BS | 1.350 | 1.250 | 12M33G1400/5 | 1500", "| diesel | 12 | 3920 | 400 | 2 | QTVA-7320 | 8600 | 2200 | 3400 | 14000", "| EXTREME G1250BS | 1350 | 1250 | 12M33G1400/5 | 1500 | diesel | 12 | 3920 | 400 | 2 | QTVA-7320 | 8600 | 2200 | 3400 | 14000"],
    ["| EXTREME G1500BS | 1.650 | 1.500 | 12M33G1650/5 | 1500", "| diesel | 12 | 3920 | 400 | 2 | QTVA-7320 | 8600 | 2200 | 3400 | 14500", "| EXTREME G1500BS | 1650 | 1500 | 12M33G1650/5 | 1500 | diesel | 12 | 3920 | 400 | 2 | QTVA-7320 | 8600 | 2200 | 3400 | 14500"],
    ["| EXPERT G900DSO | 1.000 | 910 | DP222CC | 1500 diesel | 12 | 21927 | 900 | 7 | QTVA-7320 | 3640 | 1700 | 2440 | 5500", "| EXPERT G900DSO | 1000 | 910 | DP222CC | 1500 | diesel | 12 | 21927 | 900 | 7 | QTVA-7320 | 3640 | 1700 | 2440 | 5500"],
    // (5) model dính ô chấm nghìn "PLATINUM G900DSS 1.000" (soát #1798 C1, Khoa duyệt 16/12/2026): tách model + LTP 1000
    ["| PLATINUM G900DSS 1.000 | 910 | DP222CC | 1500", "| diesel | 12 | 21927 | 400 | 3 | QTVA-7320 | 5800 | 1940 | 2550 | 6900", "| PLATINUM G900DSS | 1000 | 910 | DP222CC | 1500 | diesel | 12 | 21927 | 400 | 3 | QTVA-7320 | 5800 | 1940 | 2550 | 6900"],
  ],
  "GENMAC_CG60Hz-Industrial": [
    ["| ZEUS RGU1101PO | 796 | 995 | 878 | 1.098 | 4008-TAG2", "| Diesel | 8 | 30560 | 400 | 2 | QTVA-7320 | 4900 | 2100 | 2300 | 8000", "| ZEUS RGU1101PO | 796 | 995 | 878 | 1098 | 4008-TAG2 | Diesel | 8 | 30560 | 400 | 2 | QTVA-7320 | 4900 | 2100 | 2300 | 8000"],
    ["| ZEUS RGU1301PO | 1.002 1.253 | 1.108 1.385 | 4012-46TWG2A", "| Diesel | 12 | 45480 | 400 | 2 | QTV2A-7320 | 5300 | 2050 | 2400 | 10290", "| ZEUS RGU1301PO | 1002 | 1253 | 1108 | 1385 | 4012-46TWG2A | Diesel | 12 | 45480 | 400 | 2 | QTV2A-7320 | 5300 | 2050 | 2400 | 10290"],
    ["| ZEUS GU1601PO | 1.208 1.510 | 1.329 1.661 | 4012-46TAG2A", "| Diesel | 12 | 45480 | 400 | 2 | QTV2A-7320 | 5230 | 2030 | 2352 | 12000", "| ZEUS GU1601PO | 1208 | 1510 | 1329 | 1661 | 4012-46TAG2A | Diesel | 12 | 45480 | 400 | 2 | QTV2A-7320 | 5230 | 2030 | 2352 | 12000"],
    ["| EXTREME GU1101PS | 796 | 995 | 878 | 1.098 | 4008-TAG2", "| Diesel | 8 | 30560 | 400 | 2 | QTVA-7320 | 8600 | 2200 | 3200 | 11450", "| EXTREME GU1101PS | 796 | 995 | 878 | 1098 | 4008-TAG2 | Diesel | 8 | 30560 | 400 | 2 | QTVA-7320 | 8600 | 2200 | 3200 | 11450"],
    ["| EXTREME RGU1301PS | 1.002 1.253 | 1.108 1.385 | 4012-46TWG2A", "| Diesel | 12 | 45840 | 400 | 2 | QTV2A-7320 | 9380 | 2900 | 3550 | 14900", "| EXTREME RGU1301PS | 1002 | 1253 | 1108 | 1385 | 4012-46TWG2A | Diesel | 12 | 45840 | 400 | 2 | QTV2A-7320 | 9380 | 2900 | 3550 | 14900"],
    ["| EXTREME GU1601PS | 1.208 1.510 | 1.329 1.661 | 4012-46TAG2A", "| Diesel | 12 | 45840 | 400 | 2 | QTV2A-7320 | 9380 | 2900 | 3550 | 14970", "| EXTREME GU1601PS | 1208 | 1510 | 1329 | 1661 | 4012-46TAG2A | Diesel | 12 | 45840 | 400 | 2 | QTV2A-7320 | 9380 | 2900 | 3550 | 14970"],
    ["| ZEUS | GU1001CO | 727 | 909 | 800 | 1.000 | QSK23G3", "| Diesel | 6 | 23100 | 400 | 3 | QTVA-7320 | 4500 | 2200 | 2400 | 3770", "| ZEUS GU1001CO | 727 | 909 | 800 | 1000 | QSK23G3 | Diesel | 6 | 23100 | 400 | 3 | QTVA-7320 | 4500 | 2200 | 2400 | 3770"],
    ["| ZEUS | GU13011CO | 910 | 1.138 | 1.000 1.250 | KTA38G14", "| Diesel | 12 | 37800 | 400 | 2 | QTV2A-7320 | 5000 | 2200 | 2400 | 9000", "| ZEUS GU13011CO | 910 | 1138 | 1000 | 1250 | KTA38G14 | Diesel | 12 | 37800 | 400 | 2 | QTV2A-7320 | 5000 | 2200 | 2400 | 9000"],
    ["| ZEUS | GU1601CO | 1.135 1.419 | 1.280 1.600 | KTA50G3", "| Diesel | 16 | 50000 | 400 | 2 | QTV2A-7320 | 5500 | 2200 | 2400 | 11200", "| ZEUS GU1601CO | 1135 | 1419 | 1280 | 1600 | KTA50G3 | Diesel | 16 | 50000 | 400 | 2 | QTV2A-7320 | 5500 | 2200 | 2400 | 11200"],
    ["| EXTREME | GU1001CS | 727 | 909 | 800 | 1.000 | QSK23G3", "| Diesel | 6 | 23100 | 400 | 3 | QTVA-7320 | 5700 | 2200 | 3400 | 9600", "| EXTREME GU1001CS | 727 | 909 | 800 | 1000 | QSK23G3 | Diesel | 6 | 23100 | 400 | 3 | QTVA-7320 | 5700 | 2200 | 3400 | 9600"],
    ["| EXTREME | GU1311CS | 910 | 1.138 | 1.000 1.250 | KTA38G14", "| Diesel | 12 | 37800 | 400 | 2 | QTV2A-7320 | 8600 | 2200 | 3400 | 12540", "| EXTREME GU1311CS | 910 | 1138 | 1000 | 1250 | KTA38G14 | Diesel | 12 | 37800 | 400 | 2 | QTV2A-7320 | 8600 | 2200 | 3400 | 12540"],
    ["| EXTREME | GU1601CS | 1.135 1.419 | 1.280 1.600 | KTA50G3", "| Diesel | 16 | 50000 | 400 | 2 | QTV2A-7320 | 8600 | 2200 | 3400 | 14870", "| EXTREME GU1601CS | 1135 | 1419 | 1280 | 1600 | KTA50G3 | Diesel | 16 | 50000 | 400 | 2 | QTV2A-7320 | 8600 | 2200 | 3400 | 14870"],
  ],
};
// Ngoại lệ TƯỜNG MINH thứ hai (genmac-tiep-2, Khoa 16/12/2026, cau-hoi genmac-tiep C1): dòng catalogue 50 Hz của các máy mà bảng Tìm NCC
// cũ còn giữ (bộ đọc bỏ vì dạng chữ PDF, không vì số). Cùng cách ghi GM_THOUSANDS (mọi dòng nguyên văn, phần tử cuối là dòng ghi),
// chỉ: (2) tách ô gộp "1500 diesel" (RPM + nhiên liệu) và "4TNV98T-GECS 1500 diesel" (mã động cơ + RPM + nhiên liệu), (3) nối model
// gãy hai ô ("| EXPERT | G250VO |"), (6) ô "h" (giờ chạy, không ghi vào bảng) in phẩy thập phân: chỉ đúng ô ở GM_H_COMMA được qua
// dạng ô. "INFINITY G11KS-M5 12 | 11" (model dính số) KHÔNG đọc (Khoa). Không nới dạng ô chung; dòng vẫn qua `fits`.
export const GM_ROWS = {
  "GENMAC_CG50Hz-Industrial": [
    ["| ZEUS G800CO | 860 | 810 | QSK23G3 | 1500 diesel | 6 | 23100 | 400 | 3 | QTVA-7320 | 4500 | 2200 | 2400 | 6710", "| ZEUS G800CO | 860 | 810 | QSK23G3 | 1500 | diesel | 6 | 23100 | 400 | 3 | QTVA-7320 | 4500 | 2200 | 2400 | 6710"],
    ["| GAMMA G180JO | 200 | 182 | 6068HFU20 | 1500", "| diesel | 6 | 6800 | 270 | 8,6 | QT2A-G4500 | 2388 | 1020 | 1700 | 1600", "| GAMMA G180JO | 200 | 182 | 6068HFU20 | 1500 | diesel | 6 | 6800 | 270 | 8,6 | QT2A-G4500 | 2388 | 1020 | 1700 | 1600"],
    ["| ALPHA G60DO | 65 | 62 | BF4M2011C | 1500", "| diesel | 4 | 3108 | 115 | 11,5 | QFIA-G4500 | 1680 | 723 | 1360 | 750", "| ALPHA G60DO | 65 | 62 | BF4M2011C | 1500 | diesel | 4 | 3108 | 115 | 11,5 | QFIA-G4500 | 1680 | 723 | 1360 | 750"],
    ["| EXPERT | G250VO | 275 | 250 | TAD841GE | 1500", "| diesel | 6 | 7150 | 900 | 21 | QTVA-7320 | 3000 | 1300 | 1950 | 2640", "| EXPERT G250VO | 275 | 250 | TAD841GE | 1500 | diesel | 6 | 7150 | 900 | 21 | QTVA-7320 | 3000 | 1300 | 1950 | 2640"],
    ["| EXPERT | G300VO | 334 | 303 | TAD842GE | 1500", "| diesel | 6 | 12780 | 900 | 21 | QTVA-7320 | 3000 | 1300 | 1950 | 2850", "| EXPERT G300VO | 334 | 303 | TAD842GE | 1500 | diesel | 6 | 12780 | 900 | 21 | QTVA-7320 | 3000 | 1300 | 1950 | 2850"],
    ["| EXPERT | G330VO | 359 | 326 | TAD843GE | 1500", "| diesel | 6 | 12780 | 900 | 17 | QTVA-7320 | 3000 | 1300 | 1950 | 2900", "| EXPERT G330VO | 359 | 326 | TAD843GE | 1500 | diesel | 6 | 12780 | 900 | 17 | QTVA-7320 | 3000 | 1300 | 1950 | 2900"],
    ["| EXPERT | G350VO | 387 | 352 | TAD1342GE-B | 1500", "| diesel | 6 | 12780 | 900 | 17 | QTVA-7320 | 3000 | 1300 | 2030 | 3160", "| EXPERT G350VO | 387 | 352 | TAD1342GE-B | 1500 | diesel | 6 | 12780 | 900 | 17 | QTVA-7320 | 3000 | 1300 | 2030 | 3160"],
    ["| EXPERT | G380VO | 414 | 378 | TAD1343GE-B | 1500", "| diesel | 6 | 12780 | 900 | 16 | QTVA-7320 | 3138 | 1275 | 2020 | 3300", "| EXPERT G380VO | 414 | 378 | TAD1343GE-B | 1500 | diesel | 6 | 12780 | 900 | 16 | QTVA-7320 | 3138 | 1275 | 2020 | 3300"],
    ["| EXPERT | G400VO | 452 | 412 | TAD1344GE-B | 1500", "| diesel | 6 | 12780 | 900 | 14 | QTVA-7320 | 3140 | 1280 | 2020 | 3310", "| EXPERT G400VO | 452 | 412 | TAD1344GE-B | 1500 | diesel | 6 | 12780 | 900 | 14 | QTVA-7320 | 3140 | 1280 | 2020 | 3310"],
    ["| EXPERT | G450VO | 500 | 450 | TAD1345GE-B | 1500", "| diesel | 6 | 12780 | 900 | 13 | QTVA-7320 | 3220 | 1280 | 2020 | 3250", "| EXPERT G450VO | 500 | 450 | TAD1345GE-B | 1500 | diesel | 6 | 12780 | 900 | 13 | QTVA-7320 | 3220 | 1280 | 2020 | 3250"],
    ["| EXPERT | G505VO | 520 | 500 | TAD1346GE | 1500", "| diesel | 6 | 16120 | 900 | 12 | QTVA-7320 | 3300 | 1300 | 2250 | 3950", "| EXPERT G505VO | 520 | 500 | TAD1346GE | 1500 | diesel | 6 | 16120 | 900 | 12 | QTVA-7320 | 3300 | 1300 | 2250 | 3950"],
    ["| EXPERT | G590VO | 651 | 591 | TAD1642GE-B | 1500", "| diesel | 6 | 16120 | 900 | 10 | QTVA-7320 | 3600 | 1390 | 2300 | 4240", "| EXPERT G590VO | 651 | 591 | TAD1642GE-B | 1500 | diesel | 6 | 16120 | 900 | 10 | QTVA-7320 | 3600 | 1390 | 2300 | 4240"],
    ["| EXPERT | G650VO | 717 | 650 | TWD1644GE | 1500", "| diesel | 6 | 16120 | 900 | 9 | QTVA-7320 | 3530 | 1350 | 2300 | 4550", "| EXPERT G650VO | 717 | 650 | TWD1644GE | 1500 | diesel | 6 | 16120 | 900 | 9 | QTVA-7320 | 3530 | 1350 | 2300 | 4550"],
    ["| EXPERT | G700VO | 770 | 700 | TWD1645GE | 1500", "| diesel | 6 | 16120 | 900 | 8 | QTVA-7320 | 3620 | 1350 | 2300 | 4770", "| EXPERT G700VO | 770 | 700 | TWD1645GE | 1500 | diesel | 6 | 16120 | 900 | 8 | QTVA-7320 | 3620 | 1350 | 2300 | 4770"],
    ["| EXPERT | G750VO | 833 | 758 | TWD1744GE | 1500", "| diesel | 6 | 17260 | 900 | 8 | QTVA-7320 | 3580 | 1390 | 2300 | 5150", "| EXPERT G750VO | 833 | 758 | TWD1744GE | 1500 | diesel | 6 | 17260 | 900 | 8 | QTVA-7320 | 3580 | 1390 | 2300 | 5150"],
    ["| DUPLEX G15YO | 15 | 13 | 3TNV88-BGMF | 1500 diesel | 3 | 1640 | 100 | 37 | QFIA-G4500 | 1400 | 660 | 1360 | 430", "| DUPLEX G15YO | 15 | 13 | 3TNV88-BGMF | 1500 | diesel | 3 | 1640 | 100 | 37 | QFIA-G4500 | 1400 | 660 | 1360 | 430"],
    ["| DUPLEX G20YO-E3 | 20 | 18 | 4TNV88-BGMF | 1500 diesel | 4 | 2190 | 100 | 28 | QFIA-G4500 | 1400 | 660 | 1360 | 459", "| DUPLEX G20YO-E3 | 20 | 18 | 4TNV88-BGMF | 1500 | diesel | 4 | 2190 | 100 | 28 | QFIA-G4500 | 1400 | 660 | 1360 | 459"],
    ["| ALPHA G30YO | 33 | 30 | 4TNV98-GECS | 1500 diesel | 4 | 3320 | 115 | 18 | QFIA-G4500 | 1650 | 700 | 1360 | 620", "| ALPHA G30YO | 33 | 30 | 4TNV98-GECS | 1500 | diesel | 4 | 3320 | 115 | 18 | QFIA-G4500 | 1650 | 700 | 1360 | 620"],
    ["| ALPHA G35YO | 38 | 34 | 4TNV98-GECS | 1500 diesel | 4 | 3320 | 115 | 18 | QFIA-G4500 | 1650 | 700 | 1360 | 630", "| ALPHA G35YO | 38 | 34 | 4TNV98-GECS | 1500 | diesel | 4 | 3320 | 115 | 18 | QFIA-G4500 | 1650 | 700 | 1360 | 630"],
    ["| ALPHA G40YO | 44 | 40 | 4TNV98T-GECS 1500 diesel | 4 | 3320 | 115 | 15 | QFIA-G4500 | 1650 | 700 | 1360 | 636", "| ALPHA G40YO | 44 | 40 | 4TNV98T-GECS | 1500 | diesel | 4 | 3320 | 115 | 15 | QFIA-G4500 | 1650 | 700 | 1360 | 636"],
    ["| ALPHA G45YO | 46 | 42 | 4TNV98T-GECS 1500 diesel | 4 | 3320 | 115 | 15 | QFIA-G4500 | 1650 | 700 | 1360 | 660", "| ALPHA G45YO | 46 | 42 | 4TNV98T-GECS | 1500 | diesel | 4 | 3320 | 115 | 15 | QFIA-G4500 | 1650 | 700 | 1360 | 660"],
    ["| EXPERT G308DSO | 340 | 308 | DP086CE | 1500 diesel | 6 | 11051 | 900 | 19 | QTVA-7320 | 3000 | 1250 | 2000 | 2670", "| EXPERT G308DSO | 340 | 308 | DP086CE | 1500 | diesel | 6 | 11051 | 900 | 19 | QTVA-7320 | 3000 | 1250 | 2000 | 2670"],
    ["| EXPERT G450DSO | 500 | 450 | DP158LC | 1500 diesel | 8 | 14618 | 900 | 12 | QTVA-7320 | 3010 | 1410 | 2110 | 3500", "| EXPERT G450DSO | 500 | 450 | DP158LC | 1500 | diesel | 8 | 14618 | 900 | 12 | QTVA-7320 | 3010 | 1410 | 2110 | 3500"],
    ["| EXPERT G500DSO | 550 | 500 | DP158LD | 1500 diesel | 8 | 14618 | 900 | 11 | QTVA-7320 | 3110 | 1410 | 2110 | 3500", "| EXPERT G500DSO | 550 | 500 | DP158LD | 1500 | diesel | 8 | 14618 | 900 | 11 | QTVA-7320 | 3110 | 1410 | 2110 | 3500"],
    ["| EXPERT G635DSO | 708 | 640 | DP180LB | 1500 diesel | 10 | 18273 | 900 | 9 | QTVA-7320 | 3440 | 1410 | 2150 | 4200", "| EXPERT G635DSO | 708 | 640 | DP180LB | 1500 | diesel | 10 | 18273 | 900 | 9 | QTVA-7320 | 3440 | 1410 | 2150 | 4200"],
    ["| EXPERT G750DSO | 830 | 750 | DP222LC | 1500 diesel | 12 | 21927 | 900 | 8 | QTVA-7320 | 3630 | 1410 | 2370 | 4640", "| EXPERT G750DSO | 830 | 750 | DP222LC | 1500 | diesel | 12 | 21927 | 900 | 8 | QTVA-7320 | 3630 | 1410 | 2370 | 4640"],
    ["| EXPERT G800DSO | 860 | 800 | DP222CB | 1500 diesel | 12 | 21927 | 900 | 7 | QTVA-7320 | 3640 | 1700 | 2440 | 4900", "| EXPERT G800DSO | 860 | 800 | DP222CB | 1500 | diesel | 12 | 21927 | 900 | 7 | QTVA-7320 | 3640 | 1700 | 2440 | 4900"],
    ["| DUPLEX G10PO-E3 | 10 | 9 | 403D-11G | 1500 diesel | 3 | 1130 | 100 | 47 | QFIA-G4500 | 1400 | 660 | 1360 | 358", "| DUPLEX G10PO-E3 | 10 | 9 | 403D-11G | 1500 | diesel | 3 | 1130 | 100 | 47 | QFIA-G4500 | 1400 | 660 | 1360 | 358"],
    ["| DUPLEX G13PO-E3 | 14 | 13 | 403D-15G | 1500 diesel | 3 | 1496 | 100 | 36 | QFIA-G4500 | 1400 | 660 | 1360 | 424", "| DUPLEX G13PO-E3 | 14 | 13 | 403D-15G | 1500 | diesel | 3 | 1496 | 100 | 36 | QFIA-G4500 | 1400 | 660 | 1360 | 424"],
    ["| DUPLEX G20PO-E3 | 22 | 20 | 404D-22G | 1500 diesel | 4 | 2216 | 100 | 25 | QFIA-G4500 | 1400 | 660 | 1360 | 474", "| DUPLEX G20PO-E3 | 22 | 20 | 404D-22G | 1500 | diesel | 4 | 2216 | 100 | 25 | QFIA-G4500 | 1400 | 660 | 1360 | 474"],
    ["| BETA G80PO-E3 | 88 | 80 | 1104D-E44TAG1 1500 diesel | 4 | 4400 | 150 | 9 | QT2A-G4500 | 2250 | 1020 | 1521 | 1007", "| BETA G80PO-E3 | 88 | 80 | 1104D-E44TAG1 | 1500 | diesel | 4 | 4400 | 150 | 9 | QT2A-G4500 | 2250 | 1020 | 1521 | 1007"],
    ["| GAMMA G100PO-E3 | 110 | 100 | 1104D-E44TAG2 1500 diesel | 4 | 4400 | 270 | 14 | QT2A-G4500 | 2250 | 1020 | 1601 | 1176", "| GAMMA G100PO-E3 | 110 | 100 | 1104D-E44TAG2 | 1500 | diesel | 4 | 4400 | 270 | 14 | QT2A-G4500 | 2250 | 1020 | 1601 | 1176"],
    ["| GAMMA G130PO-E3 | 154 | 140 | 1106D-E70TAG2 1500 diesel | 6 | 7010 | 270 | 10 | QT2A-G4500 | 2250 | 1020 | 1538 | 1427", "| GAMMA G130PO-E3 | 154 | 140 | 1106D-E70TAG2 | 1500 | diesel | 6 | 7010 | 270 | 10 | QT2A-G4500 | 2250 | 1020 | 1538 | 1427"],
    ["| GAMMA G150PO-E3 | 173 | 150 | 1106D-E70TAG3 | 1500 diesel | 6 | 7010 | 270 | 9 | QT2A-G4500 | 2274 | 1020 | 1601 | 1530", "| GAMMA G150PO-E3 | 173 | 150 | 1106D-E70TAG3 | 1500 | diesel | 6 | 7010 | 270 | 9 | QT2A-G4500 | 2274 | 1020 | 1601 | 1530"],
    ["| DUPLEX G20YO-E3 | 20 | 18 | 4TNV88-BIECS | 1500 diesel | 4 | 2190 | 100 | 26 | QFIA-G4500 | 1400 | 660 | 1360 | 459", "| DUPLEX G20YO-E3 | 20 | 18 | 4TNV88-BIECS | 1500 | diesel | 4 | 2190 | 100 | 26 | QFIA-G4500 | 1400 | 660 | 1360 | 459"],
    ["| ALPHA G30YO-E3 | 33 | 30 | 4TNV98-IGECS | 1500 diesel | 4 | 3320 | 115 | 18 | QFIA-G4500 | 1650 | 700 | 1360 | 620", "| ALPHA G30YO-E3 | 33 | 30 | 4TNV98-IGECS | 1500 | diesel | 4 | 3320 | 115 | 18 | QFIA-G4500 | 1650 | 700 | 1360 | 620"],
    ["| ALPHA G35YO-E3 | 38 | 34 | 4TNV98-IGECS | 1500 diesel | 4 | 3320 | 115 | 18 | QFIA-G4500 | 1650 | 700 | 1360 | 630", "| ALPHA G35YO-E3 | 38 | 34 | 4TNV98-IGECS | 1500 | diesel | 4 | 3320 | 115 | 18 | QFIA-G4500 | 1650 | 700 | 1360 | 630"],
    ["| ALPHA G40YO-E3 | 44 | 40 | 4TNV98T-ZGECS 1500 diesel | 4 | 3320 | 115 | 15 | QFIA-G4500 | 1650 | 700 | 1360 | 636", "| ALPHA G40YO-E3 | 44 | 40 | 4TNV98T-ZGECS | 1500 | diesel | 4 | 3320 | 115 | 15 | QFIA-G4500 | 1650 | 700 | 1360 | 636"],
    ["| ALPHA G45YO-E3 | 46 | 42 | 4TNV98T-ZGECS 1500 diesel | 4 | 3320 | 115 | 15 | QFIA-G4500 | 1650 | 700 | 1360 | 660", "| ALPHA G45YO-E3 | 46 | 42 | 4TNV98T-ZGECS | 1500 | diesel | 4 | 3320 | 115 | 15 | QFIA-G4500 | 1650 | 700 | 1360 | 660"],
  ],
};
// (6) ô "h" (dòng sau, ô 5) phẩy thập phân được qua dạng ô: CHỈ model này với đúng chữ này
export const GM_H_COMMA = { "GAMMA G180JO": "8,6", "ALPHA G60DO": "11,5" };
CATALOG_TEXT.genmac = [
  { file: "GENMAC_CG50Hz-Industrial", model: GM_MODEL, known: false,
    pairs: { freq: 50, first: GM_FIRST50, second: GM_SECOND, keep: [0, 1, 2, 3, 4, 6, 7, 14], power: [1, 2],
      header: "| MODEL | LTP kVA | PRP kVA | ENGINE model | RPM | cylinders | cm3 | Kg", mark: ["| LTP | PRP", "| kVA | kVA", "| model | RPM", "| cylinders | cm3"], legend: GM_LEGEND } },
  { file: "GENMAC_CG60Hz-Industrial", model: GM_MODEL, known: false,
    pairs: { freq: 60, first: GM_FIRST60, second: GM_SECOND, keep: [0, 1, 2, 3, 4, 5, 7, 8, 15], power: [1, 2, 3, 4],
      header: "| MODEL | PRP kW | PRP kVA | LTP kW | LTP kVA | ENGINE model | cylinders | cm3 | Kg", mark: ["| kW | kVA", "| PRP | PRP", "| LTP | LTP", "| cylinders | cm3"], legend: GM_LEGEND } },
];

// bobig-power (bobig-2026, 16/12/2026; test `catalogue-bobig-2026.test.mjs`): "BOBIG 2026 Catalogue" — Khoa gave the PDF (14 pages,
// every page a picture, no text layer). Pages 5–14 hold 25 tables, one per engine make (SDEC on two), each under its title line
// ("CUMMINS DIESEL GENERATING SETS TECHNICAL DATA"). The text read is the Tesseract OCR of each half page checked cell by cell
// against the page picture (genbid-work\bobig-2026: eye/*.tsv, xcheck.tsv), written as rows "| BC22 | 16 | 20 | 18 | 22 | …"
// under the English words of the printed header (3 lines, as the web tables n111 / n113 of the same supplier). 11 cells:
// model, prime kW / kVA, standby kW / kVA, engine (as printed: "403D-11G made in china", "JE493DB-04机械", "C87TE3*",
// "WP6D167E200^"), engine power prime / standby kW (BC250 prints none / "0"), BOBIG alternator, open / soundproof size ("**":
// none printed). Every row is kept, also those whose model and codes are on a web row (`known: false`): the catalogue gives
// the engine standby power and other sizes / alternators, and a figure that differs from the web stays as both (nothing chosen).
SHAPES.bbEng = (c) => /[A-Za-z]/.test(c) && /\d/.test(c);
SHAPES.bbNum = (c) => c === "" || NUM.test(c);
SHAPES.bbDims = (c) => c === "**" || SHAPES.dims(c);
const BB_HEAD = [
  "| Gensets | Technical Data of Diesel Engine(50hz/1500rpm) | Alternator(50hz/1500rpm) | Size",
  "| Model | Gensets power(KW/KVA) | Enginemodel | Engine power/kw | BOBIG | Open type (MM) | sounproof type (MM)",
  "| Prime | Standby | Prime | Standby",
];
const BB_SHAPE = ["model", "num", "num", "num", "num", "bbEng", "bbNum", "bbNum", "code", "dims", "bbDims"];
// Rows that contradict themselves (standby not above prime: "| BK8 | 6 | 8 | 7 | 8", "| BYN6 | 4 | 5 | 4 | 6"), as printed (seen on
// the page picture): left out, listed (as senci `above`); no figure is changed.
const BB_SELF = (line) => ({ line, why: "dòng tự mâu thuẫn: standby không lớn hơn prime (kVA hoặc kW), đúng như ảnh trang" });
const BB_DROP = {
  "trang 8 phải — KUBOTA": [BB_SELF("| BK8 | 6 | 8 | 7 | 8 | D1105 | 8.4 | 9 | BW-164A | 1400*610*1130 | 1750*850*1030")],
  "trang 8 phải — YANMAR": [
    BB_SELF("| BYN6 | 4 | 5 | 4 | 6 | 3TNM68-GGE | 5.545454545 | 6 | BW-164A | 1400*610*1130 | 1750*850*1030"),
    BB_SELF("| BYN8 | 6 | 8 | 7 | 8 | 3TNM72-GGE | 6.636363636 | 7 | BW-164A | 1400*610*1130 | 1750*850*1030"),
  ],
};
const bb = (label, title, nth = 1) => ({ label, freq: 50, start: title, nth, head: [title, ...BB_HEAD], header: BB_HEAD, shape: BB_SHAPE, power: [1, 2, 3, 4], drop: BB_DROP[label] || [] });
const BB_T = (make) => `${make} DIESEL GENERATING SETS TECHNICAL DATA`;
CATALOG_TEXT["bobig-power"] = [{
  file: "BOBIG-2026-Catalogue",
  model: /^B[A-Z]*\d+$/,
  known: false,
  end: "Note: Parameters of 60Hz/1800rpm are available.",
  via: "catalogue PDF do Khoa cung cấp 16/12/2026 (tệp BOBIG 2026 Catalogue.pdf, 14 trang ảnh, không có lớp chữ; URL là trang web in trên bìa catalogue, không phải địa chỉ tải tệp); chữ chép từ ảnh trang 150 dpi (trang 5–14, mỗi trang hai bảng), đối chiếu từng ô với OCR Tesseract 5 (eng, ảnh phóng 3 lần), ô OCR không xác nhận được soát lại trên ảnh phóng 1,6 lần; chỉ giữ dòng đủ ô đúng dạng cột (catalog-text.mjs)",
  sections: [
    bb("trang 5 trái — CUMMINS", BB_T("CUMMINS")), bb("trang 5 phải — PERKINS", BB_T("PERKINS")),
    bb("trang 6 trái — YUCHAI", BB_T("YUCHAI")), bb("trang 6 phải — WEICHAI", BB_T("WEICHAI")),
    bb("trang 7 trái — BAUDOUIN", BB_T("BAUDOUIN")), bb("trang 7 phải — FPT", BB_T("FPT")), bb("trang 7 phải — SCANIA", BB_T("SCANIA")),
    bb("trang 8 trái — YANGDONG", BB_T("YANGDONG")), bb("trang 8 trái — YTO", BB_T("YTO")),
    bb("trang 8 phải — KUBOTA", BB_T("KUBOTA")), bb("trang 8 phải — YANMAR", BB_T("YANMAR")), bb("trang 8 phải — ISUZU", BB_T("ISUZU")),
    bb("trang 9 trái — DOOSAN", BB_T("DOOSAN")), bb("trang 9 trái — SME", BB_T("SME")), bb("trang 9 phải — HUACHAI DEUTZ", BB_T("HUACHAI DEUTZ")),
    bb("trang 10 trái — DEUTZ", BB_T("DEUTZ")), bb("trang 10 phải — FAWDE", BB_T("FAWDE")),
    bb("trang 11 trái — SDEC", BB_T("SDEC"), 1), bb("trang 11 phải — SDEC", BB_T("SDEC"), 2),
    bb("trang 12 trái — QUANCHAI", BB_T("QUANCHAI")), bb("trang 12 phải — SHANGYAN", BB_T("SHANGYAN")),
    bb("trang 13 trái — WOLING", BB_T("WOLING")), bb("trang 13 phải — YUNNEI", BB_T("YUNNEI")),
    bb("trang 14 trái — RICARDO", BB_T("RICARDO")), bb("trang 14 phải — GOOGOL", BB_T("GOOGOL")),
  ],
}];

// `pairs` (genmac): { tables, dropped, missing } as readCatalog.
function readPairs(spec, text, base) {
  const p = spec.pairs, lines = text.split(/\r?\n/).map((l) => l.trim());
  const ok = (cells, shape) => cells.length === shape.length && cells.every((c, i) => SHAPES[shape[i]](c, spec));
  const dropped = [], blocks = [];
  // GM_THOUSANDS: a listed entry whose lines stand word for word from line i on is one row (its written cells); "n.a." (from the
  // line under it, listed) passes the figure shape of the size / kg cells only, and is not read (no figure)
  // GM_ROWS (genmac-tiep-2): the same, for the rows of other forms; GM_H_COMMA: the one "h" cell of that model passes as printed
  const listed = [...(GM_THOUSANDS[spec.file] || []), ...(GM_ROWS[spec.file] || [])];
  const naOk = (cells, shape, model) => cells.length === shape.length && cells.every((c, i) => SHAPES[shape[i]](c, spec) || (c === "n.a." && i >= 6 && shape[i] === "num") || (i === 4 && GM_H_COMMA[model] === c));
  let cur = null;
  for (let i = 0; i < lines.length; i++) {
    const hit = listed.find((x) => x.slice(0, -1).every((l, j) => lines[i + j] === l));
    if (hit) {
      const c = cellsOf(hit[hit.length - 1]), a = c.slice(0, p.first.length), b = c.slice(p.first.length);
      const why = !ok(a, p.first) ? `dòng model (ngoại lệ tường minh) không đúng dạng cột` : !naOk(b, p.second, a[0]) ? `dòng sau (ngoại lệ tường minh) không đúng dạng cột` : null;
      if (!cur || cur.end !== i) blocks.push((cur = { start: i, end: i, rows: [] }));
      cur.rows.push({ cells: c, line: hit.slice(0, -1).join(" ⏎ "), why, listed: true });
      cur.end = i + hit.length - 1;
      i += hit.length - 2;
      continue;
    }
    const a = lines[i].startsWith("|") ? cellsOf(lines[i]) : [];
    const b = (lines[i + 1] || "").startsWith("|") ? cellsOf(lines[i + 1]) : [];
    // a model line, or any line right above a fuel line ("| EXPERT | G250VO | …", "| MINICAGE | RGU10000KEO | …"): listed when not read
    if (!a.length || (!spec.model.test(a[0]) && !(b.length && GM_FUEL.test(b[0])))) continue;
    // Every such line (read or not) belongs to the block it stands in: a row left out in the middle of a page does not cut the
    // page's table in two (the code legend under the page names the make of the whole page, never of the page before).
    const two = b.length && GM_FUEL.test(b[0]), line = two ? `${lines[i]} ⏎ ${lines[i + 1]}` : lines[i];
    const why = !ok(a, p.first) ? `dòng model ${a.length} ô / không đúng dạng cột (cần ${p.first.length})` : !b.length ? "dòng sau không có ô" : b.length === p.second.length && !SHAPES.diesel(b[0]) ? `không phải diesel ("${b[0]}")` : !ok(b, p.second) ? `dòng sau ${b.length} ô / không đúng dạng cột (cần ${p.second.length})` : null;
    if (!cur || cur.end !== i) blocks.push((cur = { start: i, end: i, rows: [] }));
    cur.rows.push({ cells: [...a, ...b], line, why });
    cur.end = i + (two ? 2 : 1);
    if (two) i++;
  }
  const tables = [], missing = [];
  blocks.forEach((bk, k) => {
    const from = k ? blocks[k - 1].end : 0, to = blocks[k + 1] ? blocks[k + 1].start : lines.length;
    const head = lines.slice(from, bk.start), label = `khối ${k + 1}`;
    // The legend stands under the page, after its last table (a page of an open AND a silent table has one legend under
    // both): looked for up to the start of the block after next, and kept only when its code letter is the make letter of
    // EVERY model of the block ("| C | Motore CUMMINS" ↔ "EXTREME G800CS"; "GU460SO" ↔ "| S | Motor SCANIA"); else no make.
    for (const r of bk.rows.filter((x) => !x.why)) {
      const figs = p.power.map((j) => figOf(r.cells[j])).filter((v) => v != null);
      if (!fits(r.cells[0], figs)) r.why = `số trong model ${r.cells[0]} không khớp công suất ${figs.join(" / ")}`;
    }
    const read = bk.rows.filter((x) => !x.why);
    const codes = new Set(read.map((r) => (String(r.cells[0]).match(/\d+([A-Z]{1,2}?)[OS](?:-[A-Z0-9]+)?\*?$/) || [])[1] || "?"));
    const far = blocks[k + 2] ? blocks[k + 2].start : lines.length;
    const found = lines.slice(bk.end, far).filter((l) => p.legend.test(l)).map(cellsOf).filter((c) => codes.has(c[0]));
    const legend = read.length && [...codes].every((c) => found.some((f) => f[0] === c)) ? [...new Set(found.map((c) => c.join(" ")))] : [];
    const title = `${base} — ${label}${legend.length ? `: ${legend.join(" + ")}` : ""} (${p.freq}Hz)`;
    for (const r of bk.rows.filter((x) => x.why)) dropped.push({ section: title, line: r.line, why: r.why });
    if (!read.length) return;
    const lacks = p.mark.filter((m) => !head.includes(m));
    // a page whose column titles the text gives otherwise (60 Hz AIR COOLED: "| RP | PRP") is not read: its rows listed
    if (lacks.length) { for (const r of read) dropped.push({ section: title, line: r.line, why: `trang không có đủ tiêu đề cột (${lacks.join(" / ")})` }); return; }
    tables.push({ title, header: [p.header], rows: read.map((r) => `| ${p.keep.map((j) => r.cells[j]).join(" | ")}`), freq: p.freq, file: spec.file });
  });
  return { tables, dropped, missing };
}

// Read one catalog file: { tables: [{ title, header, rows }], dropped: [{ section, line, why }] }.
export function readCatalog(spec, text, base) {
  if (spec.lead) return readLead(spec, text, base);
  if (spec.pairs) return readPairs(spec, text, base);
  const lines = text.split(/\r?\n/);
  const starts = spec.sections.map((s) => {
    let k = 0;
    const at = lines.findIndex((l) => l.trim() === s.start && ++k === (s.nth || 1));
    return at;
  });
  const tables = [], dropped = [], missing = [];
  spec.sections.forEach((s, si) => {
    const at = starts[si];
    if (at < 0 || s.head.some((h, j) => (lines[at + j] || "").trim() !== h)) { missing.push(s.label); return; }
    const next = starts.filter((x) => x > at).sort((a, b) => a - b)[0] ?? lines.length;
    const end = s.end || spec.end, endAt = end ? lines.findIndex((l, i) => i > at && l.trim() === end) : -1;
    const stop = endAt > at ? Math.min(endAt, next) : next;
    const n = s.shape.length, halves = s.twin ? 2 : 1;
    const groups = s.twin ? [{ freq: s.freq, rows: [] }, { freq: s.twin, rows: [] }] : [{ freq: s.freq, rows: [] }];
    const body = lines.slice(at + s.head.length, stop);
    let last = null; // the row kept last ({ g, row, line }), for `fragments`
    let skip = -1, shape = s.shape; // `joins`: the lines after the first of a listed entry (read with it), and the entry's own shapes
    for (const [bi, raw] of body.entries()) {
      if (bi <= skip) continue;
      let l = raw.trim();
      shape = s.shape;
      // `lines` (catalogue-tiep-3): two to four lines, each word for word, one right under the other; the row(s) read are the cells of
      // the lines in order (a line of 2 × n cells is two rows, as `side`); `row` (saonon 2023): the cells written when the PDF prints
      // the model and its first figure in one cell ("S2250EC 2250"), listed word for word with the lines it comes from.
      const jn = (spec.joins || []).find((j) => j.section === s.label && (j.lines ? j.lines.every((x, k) => (body[bi + k] || "").trim() === x) : j.first === l && (body[bi + 1] || "").trim() === j.second));
      if (jn) {
        const ls = jn.lines || [jn.first, jn.second];
        l = jn.row || ls.map((x, k) => (k ? x.replace(/^\|\s*/, "") : x)).join(" | ");
        skip = bi + ls.length - 1; shape = jn.shape;
      }
      // `strip` (senci, catalogue-tiep-3): a listed line word for word, minus the cells of page text printed in front of its row
      const st = (s.strip || []).find(([x]) => x === l);
      if (st) l = `| ${cellsOf(l).slice(st[1]).join(" | ")}`;
      // `fragments` (deman "Yuchai Generator Set": "| DM1100YC | … | YC12VTD1350-D3 | 12" + "| Contact | us" + "0", where the
      // 600kW-3000kW PDF prints "YC12VTD1350-D30"): a line of one bare figure followed by a row (a page number is followed by
      // the page header, never by a row) is a piece of the row kept before it: that row is left out, listed (its cells are not
      // known whole).
      if (spec.fragments && /^\d+$/.test(l) && last && spec.model.test(cellsOf(body.slice(bi + 1).find((x) => x.trim()) || "")[0])) {
        const i = groups[last.g].rows.lastIndexOf(last.row);
        if (i >= 0) { groups[last.g].rows.splice(i, 1); dropped.push({ section: s.label, line: last.line, why: `mảnh "${l}" của dòng tách xuống dòng sau: ô không biết đủ chữ` }); }
        last = null;
        continue;
      }
      if (!l.startsWith("|")) { if (/\d/.test(l) && spec.model.test(l.split(/\s+/)[0] || "")) dropped.push({ section: s.label, line: l, why: "dòng không có ô" }); continue; }
      const cells = cellsOf(l);
      const hasModel = cells.some((c) => spec.model.test(c));
      if (!hasModel) { if (cells.some((c) => /\d/.test(c))) { last = null; dropped.push({ section: s.label, line: l, why: "dòng không có model (mảnh dòng tách / chữ trang)" }); } continue; }
      last = null;
      // `side` (saonon): two tables of the same frequency side by side — a line of one or two rows, each n cells
      // `parts` (saonon 2023 SSM | SYM): two tables of DIFFERENT widths side by side, each its own section over the same heading;
      // { <cells of the line>: [offset of this section's row] } — [] = a row of the other section only (passed over, the other
      // section reads or lists it); a line of a width not named is left out and listed.
      // `single` (senci pages of two tables 50 | 60 Hz, catalogue-tiep-2 C5): a line that holds ONE row (the other table has no row
      // at that height, or ended) — { half, at: { <cells of the line>: offset of the row } }; the half is the one the PAGE IMAGE shows
      // (soát mắt ảnh trang trên Actions: every such line of the page is a row of that table), the offset passes over a note cell
      // printed on the same line ("以上技术参数…", "Mecc Alte, Marathon…"). A line of another width is left out and listed.
      if (s.parts && s.parts[cells.length] && !s.parts[cells.length].length) continue;
      const one = s.twin && s.single && cells.length !== 2 * n ? s.single.at[cells.length] : undefined;
      const blocks = one != null ? 1 : s.parts ? (s.parts[cells.length] || []).length : s.side && cells.length === 2 * n ? 2 : halves;
      if (one == null && (s.parts ? !blocks : cells.length !== n * blocks)) { dropped.push({ section: s.label, line: l, why: `${cells.length} ô, tiêu đề ${n * halves} cột${s.side ? ` (hoặc ${2 * n} ô: hai dòng cạnh nhau)` : ""}${s.parts ? ` (dòng ${Object.keys(s.parts).join(" / ")} ô)` : ""}` }); continue; }
      for (let h = 0; h < blocks; h++) {
        const at0 = one != null ? one : s.parts ? s.parts[cells.length][h] : h * n, part = cells.slice(at0, at0 + n);
        const bad = part.map((c, i) => (SHAPES[shape[i]](c, spec) ? -1 : i)).filter((i) => i >= 0);
        if (bad.length) { dropped.push({ section: s.label, line: l, why: `ô không đúng dạng cột: ${bad.map((i) => `${i + 1} "${part[i]}"`).join(", ")}` }); continue; }
        let figs = (s.power || []).map((i) => figOf(part[i])).filter((v) => v != null);
        // `kwOnly` (senci): the power cells are kW, the model's figure is the kVA ("SC375WCF" over 320 / 300 kW): for `fits` only,
        // the kVA at pf 0.8 stands beside each kW (nothing written from it)
        if (s.kwOnly) figs = [...figs, ...figs.map((v) => v / 0.8)];
        if (!fits(part[0], figs)) { dropped.push({ section: s.label, line: l, why: `số trong model ${part[0]} không khớp công suất ${figs.join(" / ")}` }); continue; }
        // `above` (senci): the standby cell must be above the prime cell ("SC200WCF | … | 150 | 160": the row contradicts itself)
        if (s.above && !(+part[s.above[0]] > +part[s.above[1]])) { dropped.push({ section: s.label, line: l, why: `ESP ${part[s.above[0]]} không lớn hơn PRP ${part[s.above[1]]}` }); continue; }
        // `drop` (saonon): a row listed word for word (the n cells as printed) is left out with its reason
        const dr = (s.drop || []).find((d) => (d.model ? d.model.test(part[0]) : d.line === `| ${part.join(" | ")}`));
        if (dr) { dropped.push({ section: s.label, line: `| ${part.join(" | ")}`, why: dr.why }); continue; }
        // `keep` (saonon): the cells written, in the order of the header written (the others are only checked for shape)
        const row = `| ${(s.keep ? s.keep.map((i) => part[i]) : part).join(" | ")}`, g = s.twin ? (one != null ? s.single.half : h) : 0;
        groups[g].rows.push(row);
        last = { g, row, line: l };
      }
    }
    // `freq: null`: the section names no frequency (deman Deutz / Ricardo pages): none in the title either.
    for (const g of groups) if (g.rows.length) tables.push({ title: `${base} — ${s.label}${g.freq ? ` (${g.freq}Hz)` : ""}`, header: Array.isArray(s.header) ? s.header : [s.header], rows: g.rows, freq: g.freq, file: spec.file });
  });
  return { tables, dropped, missing };
}

// `after` (deman make PDFs): a row whose frequency + model + every code (cells of the code shape, not a "41kVA" / "33kW" figure)
// is on a row of `earlier` (the rows kept from the files read before) is left out: "đã có" when every cell is the same, else
// listed in `differ` with both rows (nothing chosen: the row read before stays). Returns the kept tables' rows in place.
const keyCell = (c) => String(c).toUpperCase().replace(/[^A-Z0-9]/g, "");
const rowKey = (r, freq) => { const c = cellsOf(r); return [freq, keyCell(c[0]), ...c.slice(1).filter((x) => SHAPES.code(x) && !SHAPES.kva(x) && !SHAPES.kw(x)).map(keyCell)].join("|"); };
export function afterRows(tables, earlier, dropped, differ) {
  for (const t of tables) {
    t.rows = t.rows.filter((r) => {
      const e = earlier.find((x) => x.key === rowKey(r, t.freq));
      if (!e) return true;
      const a = cellsOf(e.row), b = cellsOf(r);
      const diff = b.map((c, i) => (c === a[i] ? null : `ô ${i + 1}: "${a[i] ?? ""}" (${e.file}) ↔ "${c}"`)).filter(Boolean);
      if (a.length !== b.length) diff.push(`${a.length} ô (${e.file}) ↔ ${b.length} ô`);
      dropped.push({ section: t.title, line: r, why: diff.length ? `đã có ở ${e.file} (cùng model + mã + tần số), số khác: ${diff.join("; ")}` : `đã có ở ${e.file} (cùng model + mã + tần số, mọi ô giống)`, before: e.row, beforeTitle: e.title });
      if (diff.length) differ.push({ file: t.file, title: t.title, row: r, beforeFile: e.file, beforeTitle: e.title, before: e.row, diff });
      return false;
    });
  }
}
export const keepRows = (tables, earlier) => { for (const t of tables) for (const r of t.rows) earlier.push({ key: rowKey(r, t.freq), row: r, file: t.file, title: t.title }); };

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const id = args[0], dir = opt("--text"), accessed = opt("--accessed"), logFile = opt("--log"), dry = args.includes("--dry");
  const specs = CATALOG_TEXT[id];
  if (!id || !specs || !dir || !/^\d{4}-\d\d-\d\d$/.test(accessed || "")) { console.error("node suppliers/catalog-text.mjs <id> --text <dir> --accessed <yyyy-mm-dd> [--log <file>] [--dry]"); process.exit(2); }
  const index = fs.readFileSync(path.join(dir, "_index.tsv"), "utf8").split(/\r?\n/).filter(Boolean).map((l) => l.split("\t"));
  const recFile = path.join(ROOT, "cn", `${id}.json`);
  const rec = JSON.parse(fs.readFileSync(recFile, "utf8"));
  const log = [], earlier = [];
  for (const spec of specs) {
    const row = index.find((r) => r[6] === spec.file);
    if (!row) { console.error(`${id}: không thấy ${spec.file} trong _index.tsv`); process.exit(1); }
    const url = row[0], text = fs.readFileSync(path.join(dir, `${spec.file}.txt`), "utf8"), base = `Catalog ${spec.file}`;
    const old = (rec.sources || []).filter((s) => s.n >= FIRST && s.url === url).map((s) => s.n);
    rec.sources = (rec.sources || []).filter((s) => !old.includes(s.n));
    rec.specTables = (rec.specTables || []).filter((t) => !old.includes(t.n));
    // `known` = on the WEB pages (n < 5001): a row another catalog of the supplier also prints (saonon 2019 ↔ 2023 n5009) is kept —
    // reading the files again in another order must not drop rows (catalogue-tiep-3: S110HC / S200HC / S220HC of n5003)
    const have = rec.specTables.filter((t) => t.n < FIRST).flatMap((t) => t.rows).map((r) => new Set(C.cellsOf(r).map((c) => C.keyOf(c.trim()))));
    const { tables, dropped, missing } = readCatalog(spec, text, base);
    if (missing.length) { console.error(`${id}: không thấy mục ${missing.join("; ")} (dấu nhận không khớp chữ)`); process.exit(1); }
    let onWeb = 0;
    const differ = [];
    if (spec.after) afterRows(tables, earlier, dropped, differ);
    for (const t of tables) {
      const keep = [];
      for (const r of t.rows) { if (spec.known !== false && known(r, have)) { onWeb++; dropped.push({ section: t.title, line: r, why: "đã có trên web (cùng model + mọi mã)" }); } else if (!keep.includes(r)) keep.push(r); else dropped.push({ section: t.title, line: r, why: "dòng lặp" }); }
      t.rows = keep;
    }
    const kept = tables.filter((t) => t.rows.length), total = kept.reduce((a, t) => a + t.rows.length, 0);
    const n = old[0] ?? Math.max(FIRST - 1, ...rec.sources.map((s) => s.n).filter((x) => x >= FIRST)) + 1;
    keepRows(kept, earlier);
    log.push({ id, file: spec.file, url, n, tables: kept.length, rows: total, onWeb, dropped, differ });
    console.log(`${id} ${spec.file}: n ${n}, ${kept.length} bảng, ${total} dòng; bỏ ${dropped.length - onWeb}, đã có trên web ${onWeb}`);
    if (dry) continue;
    for (const o of old) fs.rmSync(path.join(ROOT, "sources", id, `${o}.md`), { force: true });
    if (!total) continue;
    fs.mkdirSync(path.join(ROOT, "sources", id), { recursive: true });
    const body = [`URL: ${url}`, `Accessed: ${accessed}`, `Via: ${spec.via || "catalog PDF trên trang NCC; pdftotext -table (xpdf); chỉ giữ dòng đủ ô đúng dạng cột (catalog-text.mjs)"}`, "", base,
      ...kept.flatMap((t) => ["", t.title, ...t.header, ...t.rows]), "", "--- Toàn bộ chữ của PDF ---", text].join("\n");
    fs.writeFileSync(path.join(ROOT, "sources", id, `${n}.md`), body, "utf8");
    rec.sources.push({ n, url, accessedAt: accessed, tier: "A", quote: [kept[0].rows[0]], file: `sources/${id}/${n}.md` });
    for (const t of kept) rec.specTables.push({ n, title: t.title, header: t.header, rows: t.rows });
  }
  if (logFile) fs.writeFileSync(logFile, JSON.stringify(log, null, 1));
  if (!dry) fs.writeFileSync(recFile, JSON.stringify(rec, null, 2) + "\n", "utf8");
}
