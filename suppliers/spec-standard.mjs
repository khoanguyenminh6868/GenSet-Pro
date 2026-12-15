// Bản chuẩn thông số theo suppliers/spec-fields.json (bước 2 của chuẩn hoá datasheet, Khoa chốt 24/11/2026).
//   node suppliers/spec-standard.mjs --stats             độ phủ theo trường, trường chưa có code đọc
//   node suppliers/spec-standard.mjs --out <thư mục>     ghi từng doc ra JSON để soát
//   node suppliers/spec-standard.mjs --post [--dry]      đăng vào bảng spec_std (chỉ doc đổi nội dung); xem post()
// KHÔNG có bộ đọc bảng mới: mọi giá trị đi từ CAT.build / gensetsOf + SN.normalizeRecord + sourceRatings. Không ngày giờ
// trong nội dung, khoá sắp xếp: cùng đầu vào ra cùng byte. Chưa nơi nào đọc collection này (web, config-bot là bước 5).
// Giá trị một nguồn internet (one-source.json, PR 3 của thiết kế gia-tri-mot-nguon): thêm SAU khi gộp số NCC + tờ hãng, mỗi
// bản ghi một dòng riêng có dấu `origin: "one-source"` (xem oneSourcePick / oneSourceItem). Đọc thẳng JSON; KHÔNG import
// one-source-check.mjs (nó nạp config-bot), luật chung lấy từ one-source-rules.mjs.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { sourceRatings, modelFacts, isEngineMakerOf, geoRows, engineDispVoters, rowsMapOf, titleModelKeys, RATED_KEY, ratingsFor, fgwOnePhase } from "./config-bot.mjs";
import { ONE_SOURCE_FILE, readOneSource, oneSourcePick } from "./one-source-rules.mjs";
import { controllerFeatures, ctlFeatureFields } from "./controllers-features.mjs";
import { manualIndex, manualFields } from "./ctl-manual.mjs";
import { norm } from "./verify.mjs";
import { hzSpeeds, sheetPoles, rowPoles } from "./ratings.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const CAT = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm;
export const FIELDS = JSON.parse(fs.readFileSync(path.join(ROOT, "spec-fields.json"), "utf8"));
export const COLL = "specstd";
const PARTS = ["genset", "engine", "alternator", "controller"];
const fieldOf = Object.fromEntries(PARTS.map((p) => [p, Object.fromEntries(FIELDS.parts[p].map((f) => [f.id, f]))]));
const byKey = Object.fromEntries(PARTS.map((p) => [p, Object.fromEntries(FIELDS.parts[p].filter((f) => f.key).map((f) => [f.key, f]))]));
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
// JSON with object keys sorted at every level: the byte-stable form of a doc and of a merge key.
export const stable = (v) => JSON.stringify(v, (_, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => cmp(a, b))) : x));
export const hashOf = (doc) => crypto.createHash("sha256").update(stable({ ...doc, hash: undefined })).digest("hex").slice(0, 16);

// ---------- Luật gộp cách viết (sameValue, same của spec-fields.json); mỗi luật có tên để kiểm chéo ----------
const NFKC = (s) => String(s ?? "").normalize("NFKC").replace(/\s+/g, " ").trim();
export function tidyText(s) {
  const rules = [];
  let t = NFKC(s);
  const x = t.replace(/(\d)\s*[×xX*]\s*(?=\d)/g, "$1 × ");
  if (x !== t) { rules.push("dau-nhan"); t = x; }
  return { text: t, rules };
}
// "& = and = + = / = dấu phẩy" when joining words (never between digits: "1500/1800" stays two figures).
export function joinKey(s) {
  return tidyText(s).text.toLowerCase().replace(/(?<=\p{L})\s*(?:&|\+|\/|,|\band\b)\s*(?=\p{L})/gu, " & ").replace(/\s+/g, " ").trim();
}
// Every standard value a spelling stands for (values first, then same); `enumOf` takes the first, the join needs exactly one.
function enumMatches(f, text) {
  const k = joinKey(text), out = [];
  for (const v of f.values || []) if (joinKey(v) === k) out.push({ value: v, rule: NFKC(text) === v ? null : "hoa-thuong" });
  for (const [v, list] of Object.entries(f.same || {})) if (list.some((w) => joinKey(w) === k) && !out.some((o) => o.value === v)) out.push({ value: v, rule: "same" });
  return out;
}
// Luật có tên (spec-standard-check.mjs phải giải thích được từng cái):
//   tien-to-o  ô dính cả dòng bảng "| Insulation class | H [| …]" (chỉ trường insulation): lấy ô cạnh nhãn.
//   chu-class  "H class" / "Class H" / "H 级" (chỉ insulation): chữ cái cấp là giá trị chuẩn.
//   ghep-o     chữ bị cắt ở "and" / "&" / "," / "+" / "/" ghép với ô KẾ TIẾP của cùng dòng nguồn (`next`), chỉ khi ghép ra ĐÚNG MỘT giá trị chuẩn.
// `joined` = ô kế tiếp đã ghép; `raw` vẫn là chữ nguồn của ô đầu.
// "Không chổi than" (Khoa 24/11/2026: tách khỏi hệ kích từ): chữ nguồn ghi brushless / brush less / 无刷. Chỉ nhận chữ ghi thẳng.
const BRUSHLESS = /brush\s*-?\s*less|无刷/i;
export const brushlessOf = (text) => BRUSHLESS.test(NFKC(text));
// A type cell that affirms brushless (Khoa 25/11/2026, buoc-4-h: "Brushless, Self-Exciting", "无刷三相交流同步发电机", "không chổi
// than"): the words written, never negated ("non-brushless", "not brushless", "无刷?" no; "brush type", "有刷" are not brushless).
const BRUSHLESS_TYPE = /brush\s*-?\s*less|无刷|không\s*chổi\s*than/i;
const BRUSHLESS_NOT = /\b(non|not|no|without)[\s-]*brush\s*-?\s*less|không\s+(phải\s+)?(loại\s+)?không\s*chổi\s*than|非\s*无刷/i;
export const brushlessTypeOf = (text) => { const t = NFKC(text); return BRUSHLESS_TYPE.test(t) && !BRUSHLESS_NOT.test(t); };
// The text without the brushless words and the separators they leave: "Brushless, self-excited" → "self-excited"; "Brushless," → "".
export const stripBrushless = (text) => NFKC(text).replace(new RegExp(BRUSHLESS.source, "gi"), " ").replace(/^[\s,;，、/&+]+|[\s,;，、/&+]+$/g, "").replace(/\s+/g, " ").trim();
export function enumOf(f, text, next = null) {
  let t = text, pre = null;
  if (f.id === "excitation" && brushlessOf(text)) {
    t = stripBrushless(text); pre = "tach-khong-choi-than";
    // "Brushless," + next cell of the same line ("self-exciting"): the join rule below.
    if (!t) {
      const nx = NFKC(next);
      const j = nx && /(?:\band\b|&|,|\+|\/)$/i.test(NFKC(text)) ? enumMatches(f, nx) : [];
      return j.length === 1 ? { value: j[0].value, rule: "ghep-o", joined: nx } : null;
    }
  }
  if (f.id === "insulation") {
    const m = /^\|\s*insulation\s+(?:class|system)\s*\|\s*([^|]+?)\s*(?:\||$)/i.exec(NFKC(text));
    if (m) { t = m[1]; pre = "tien-to-o"; }
  }
  const d = enumMatches(f, t)[0];
  if (d) return { value: d.value, rule: pre || d.rule };
  if (f.id === "insulation") {
    // "H 级" / "H级" (级 = cấp; chua-chuan-95 I1, Khoa 03/12/2026): như "Class H".
    const m = /^(?:class\s+([A-Z])|([A-Z])\s+class|([A-Z])\s*级)$/i.exec(NFKC(t));
    const c = m && enumMatches(f, m[1] || m[2] || m[3])[0];
    if (c) return { value: c.value, rule: pre || "chu-class" };
  }
  const nx = NFKC(next);
  if (nx && /(?:\band\b|&|,|\+|\/)$/i.test(NFKC(t))) {
    const j = enumMatches(f, `${NFKC(t)} ${nx}`);
    if (j.length === 1) return { value: j[0].value, rule: "ghep-o", joined: nx };
  }
  // Not for aspiration (K1, Khoa 30/11/2026): a cut aspiration cell is joined from the next source lines (CUT_JOIN_LINES) or
  // stays not standard; "Turbocharged and" never gives turbo by itself.
  const c = f.id === "aspiration" ? null : cutHead(f, t);
  if (c) return { value: c.value, rule: "o-cut" };
  return null;
}
// Ô bị cắt mà dòng nguồn không có ô kế tiếp để ghép (Khoa 24/11/2026: "chỉ nhận phần chắc chắn"): chữ kết thúc bằng nối từ
// ("Turbocharged and", "Turbo,"), hoặc chữ là phần đầu (trọn từ) của một cách viết đã biết mà bản thân không là cách viết nào
// ("Turbocharged and Air" ⊂ "Turbocharged and air-to-air charge cooled"). Chỉ lấy phần TRƯỚC nối từ đầu tiên, và chỉ khi phần đó
// ra ĐÚNG MỘT giá trị chuẩn: phần còn lại bị cắt nên không suy ra gì từ nó (không suy ra làm mát khí nạp).
const CUT_JOIN = /\s*(?:\band\b|&|,|\+|\/)/i;
function cutHead(f, text) {
  const t = NFKC(text);
  if (!t || enumMatches(f, t).length) return null;
  const k = joinKey(t);
  const spellings = [...(f.values || []), ...Object.values(f.same || {}).flat()].map(joinKey);
  const cut = /(?:\band\b|&|,|\+|\/)$/i.test(t) || spellings.some((w) => w.length > k.length && w.startsWith(k) && !/[\p{L}\p{N}]/u.test(w[k.length]));
  if (!cut) return null;
  const m = CUT_JOIN.exec(t);
  if (!m || m.index === 0) return null;
  const head = t.slice(0, m.index).trim();
  const j = enumMatches(f, head);
  return j.length === 1 ? { value: j[0].value, head } : null;
}
export const cutHeadOf = cutHead;
// Ô hai phương án cách điện + cấp bảo vệ ("H /IP22 or F/IP21", mingbang-mbkl): mỗi phương án một giá trị cách điện và một giá
// trị IP, không chọn phương án nào. Chỉ đúng dạng "<cấp> / IP<nn> or <cấp> / IP<nn>" (cấp là giá trị chuẩn của insulation).
export function insulOptions(f, text) {
  const m = /^([A-Za-z])\s*\/\s*(IP\s*\d{2})\s+or\s+([A-Za-z])\s*\/\s*(IP\s*\d{2})$/i.exec(NFKC(text));
  if (!m) return null;
  const out = [[m[1], m[2]], [m[3], m[4]]].map(([c, ip]) => ({ insulation: enumMatches(f, c)[0]?.value, ip: ip.replace(/\s+/g, "").toUpperCase() }));
  return out.every((o) => o.insulation) ? out : null;
}
// Ô điều tốc ghi hai kiểu ("Electronic / Mechanical", "Mechanical/ Electrical"; Khoa 30/11/2026 C1): mỗi phần tách theo "/" là một
// giá trị chuẩn → ghi CẢ HAI. Một phần không khớp → null (không đoán): ô "Electronic/M" của legapower n110 ("M" nguồn không giải
// nghĩa, cùng cột có "M" trơn) để CHƯA CHUẨN, không ghi riêng "electronic" (K2, Khoa 30/11/2026).
export function governorOptions(f, text) {
  const t = NFKC(text);
  if (!t.includes("/") || enumMatches(f, t).length) return null;
  const parts = t.split("/").map((x) => x.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  const values = [];
  for (const p of parts) {
    const m = enumMatches(f, p);
    if (m.length !== 1) return null;
    if (!values.includes(m[0].value)) values.push(m[0].value);
  }
  return { values, skipped: [] };
}
// Chữ hệ thống nhiên liệu dưới nhãn điều tốc ("Electronically Controlled Common Rail System", "Electric Unit Pump System",
// landtop-fuzhou n121; "Electronically-control high pressure common", westinpower; Khoa 30/11/2026 C2 "làm theo 1"): không là
// giá trị điều tốc → để trống; KHÔNG chuyển sang fuel_system, KHÔNG suy ra "điện tử".
export const FUEL_SYSTEM_TEXT = /common\s*-?\s*rail|unit\s*-?\s*pump|high\s*-?\s*pressure\s*common/i;
// Ô nạp khí chỉ ghi làm mát khí nạp ("Aftercooled", voltgent n1018 / n1019 / n1021 / n1028; Khoa 30/11/2026): nguồn không ghi
// tăng áp → giá trị của `charge_cooling`, KHÔNG suy ra `aspiration`. Chỉ khi cả ô là đúng chữ đó.
export const CHARGE_COOL_ONLY = /^after[\s-]*cooled$/i;
// Ô nạp khí bị cắt khi chuyển PDF mà phần còn lại nằm 1–3 dòng DƯỚI trong chính tệp nguồn (K1, Khoa 30/11/2026). DANH SÁCH TƯỜNG
// MINH, không phải luật: NCC + n + chữ ô + các dòng kế NGUYÊN VĂN (`lines`, liền sau dòng "| nhãn | ô") + phần ghép (`parts`, mỗi
// phần là trọn một ô / một dòng của `lines`, theo thứ tự). Chỉ ghép khi tệp nguồn có ĐÚNG MỘT dòng "| nhãn | ô" và các dòng sau nó y
// như `lines` (cào lại đổi chữ → hết hiệu lực, ô thành chưa chuẩn). Luật `o-cut` không còn áp cho nạp khí: ô cắt không có trong danh
// sách (aosif n1026 / n1032: dòng kế "| Air | Recommended minimum" xen chữ của ô khác, không ra một giá trị rõ) là CHƯA CHUẨN.
const AC = ["Aftercooled"], CAC = ["Charge Air Cooled"], BEND = "Max Allowable Static Bending Moment @";
const cj = (s, ns, cell, lines, parts) => ns.map((n) => ({ s, n, cell, lines, parts, value: "turbo_aftercooled" }));
export const CUT_JOIN_LINES = [
  ...cj("aosif", [1057, 1101, 1103], "Turbocharged and", ["Aftercooled"], AC),
  ...cj("aosif", [1097], "Turbocharged and", ["Charge Air Cooled"], CAC),
  ...cj("aosif", [1090], "Turbocharged and Air", ["to Air Aftercooled"], ["to Air Aftercooled"]),
  ...cj("aosif", [1031], "Turbocharged and Air", ["| Recommended minimum | inner", "| diameter | of", "| to Air cooled | the exhaust pipe | 102 mm"], ["to Air cooled"]),
  ...cj("aosif", [1054], "Turbocharged ,", ["| Aftercooled | Maximum Allowable Back Pressure | 10 kPa"], AC),
  ...cj("aosif", [1051], "Turbocharged ,", [BEND, "| Aftercooled | Exhaust Outlet Flange | 168 N.m"], AC),
  ...cj("aosif", [1053], "Turbocharged and", [BEND, "| Charge Air Cooled | Exhaust Outlet Flange | 168 N.m"], CAC),
  ...cj("aosif", [1055], "Turbocharged and", [`| ${BEND} | 168 N.m`, "| Charge Air Cooled | Exhaust Outlet Flang"], CAC),
  ...cj("aosif", [1056], "Turbocharged and", [`| ${BEND} | 168N.m`, "| Charge Air Cooled | Exhaust Outlet Flange"], CAC),
  ...cj("aosif", [1058], "Turbocharged and", [`| ${BEND} | 168 N.m`, "| Charge Air Cooled | Exhaust Outlet Flange"], CAC),
  ...cj("aosif", [1060], "Turbocharged and", ["| Max Back Pressure at | Standby", "Power", "| Charge Air Cooled | (Exhaust Outlet) | 10.1kPa"], CAC),
  ...cj("fdk-energy", [1015, 1016], "Turbocharged &", ["| Engine Manufacturer | Cummins (China", "| Charge | Air", "| Dongfeng) | Cooled"], ["Charge", "Air", "Cooled"]),
  ...cj("longkai-power", [1073, 1075, 1078], "Turbo,", ["| Air/Air Cooling | Prime power"], ["Air/Air Cooling"]),
  ...cj("longkai-power", [1091, 1093, 1095], "Turbo,", ["| Air/Air cooling | Prime power"], ["Air/Air cooling"]),
  ...cj("longkai-power", [1106], "Turbo,", ["| Air/Water cooling | Prime power"], ["Air/Water cooling"]),
  ...cj("longkai-power", [1115, 1116], "Turbo,", ["| W | ater/Air cooling"], ["W", "ater/Air cooling"]),
  // voltgent: the sheets as read by the PDF đợt 1 reader (12/12/2026, n of the new order; the old 14 were n1037–1050 of the
  // "[EN]" tables). Other cut cells of these sheets ("Turbocharger and" + "intercooled", "Turbocharged with" + "air to air
  // intercooled", …) are not on the list: not standard.
  ...cj("voltgent", [1035, 1036, 1037, 1038, 1039, 1040, 1041, 1042, 1043, 1044, 1045, 1046, 1047, 1048, 1049, 1050, 1051, 1109, 1113,
    1115, 1117, 1119, 1120, 1121, 1143, 1146, 1147, 1149, 1154, 1157, 1158, 1159, 1160, 1161, 1347, 1348, 1351, 1352, 1353, 1354, 1355,
    1356, 1357, 1358, 1359, 1360, 1361, 1362, 1363, 1364, 1365, 1366, 1367, 1368, 1369, 1370, 1371, 1372, 1373, 1374, 1375, 1376, 1377,
    1378, 1379, 1380, 1381, 1382, 1383, 1384, 1385, 1390, 1391, 1393, 1394, 1395, 1396, 1397, 1398, 1399, 1400, 1401, 1402, 1403, 1404,
    1405, 1406, 1407, 1408, 1409, 1410, 1411, 1412, 1413, 1414, 1415, 1416, 1417, 1418, 1419, 1420, 1421, 1422, 1423, 1424, 1425],
  "Turbocharged and", ["| Air filter | Dry", "Aftercooled"], AC),
  ...cj("voltgent", [1097, 1099, 1128, 1129, 1133, 1136, 1137, 1142, 1151, 1155, 1156], "Turbocharged &", ["| Air filter | Dry", "Aftercooled"], AC),
  ...cj("voltgent", [1100, 1101, 1102, 1103, 1104, 1105, 1106, 1107, 1108, 1111, 1112, 1134, 1138, 1139, 1140, 1144, 1145, 1150],
    "Turbocharged and", ["| Air filter | Dry", "Charge Air Cooled"], CAC),
  ...cj("voltgent", [1135, 1141, 1148], "Turbocharged &", ["| Air filter | Dry", "Charge Air Cooled"], CAC),
  // PDF câu 8 PR 3 (Khoa 13/12/2026): the other cut cells of the same sheets, the rest on the line after "| Air filter | Dry"
  // (scan of every voltgent sheet, 13/12/2026). n1130 "Turbochanger&" + "Aftercooler" (the sheet's own misspelling of the first
  // word) and n1230 "Turbo-Charged," + "Aircooler": listed too (điều phối 13/12/2026 theo soát #1618 câu 1, gop/keypower-voltgent).
  ...[["Turbocharger and", "intercooled", [1232, 1233, 1234, 1235, 1236, 1237, 1238, 1239, 1240, 1241, 1242, 1243, 1244, 1245, 1246,
    1247, 1248, 1249, 1250, 1251, 1252, 1253, 1254, 1255, 1256, 1257, 1258, 1259, 1260, 1261, 1262, 1263, 1264, 1265, 1266, 1267]],
  ["Turbocharged and", "intercooled", [1064, 1071, 1087, 1091, 1438, 1439, 1526, 1537]],
  ["Turbocharged &", "intercooled", [1286]],
  ["Turbocharged with", "air to air intercooled", [1450, 1451, 1452, 1453, 1454, 1455, 1456, 1457, 1458, 1459, 1460, 1461, 1462, 1463,
    1465, 1466, 1467, 1468, 1469, 1470, 1471]],
  ["Turbocharged with", "air-to-air intercooled", [1496, 1497, 1498, 1499, 1500, 1501, 1502, 1503, 1504, 1505]],
  ["Turbocharged and", "air-to-air intercooled", [1494, 1495]],
  ["Turbocharged and", "Charge Air Aftercooled", [1116]],
  ["Turbocharged and", "Air charge cooled", [1173, 1174, 1208, 1209]],
  ["Turbocharged,", "Aftercooled", [1211]],
  ["Turbocharged and", "aftercooler", [1224, 1225]],
  ["Turbocharged and", "air to air cooler", [1226, 1227, 1228, 1229]],
  ["Turbocharged &", "aftercooled air/air", [1285, 1287]],
  ["Turbocharged and", "Air to Air", [1310, 1311, 1315]],
  ["Turbocharged and", "charge air cooling", [1318]],
  ["Turbocharged and", "Charge air cooling", [1319, 1321, 1322, 1550]],
  ["Turbochanger&", "Aftercooler", [1130]],
  ["Turbo-Charged,", "Aircooler", [1230]],
  ].flatMap(([cell, rest, ns]) => cj("voltgent", ns, cell, ["| Air filter | Dry", rest], [rest])),
];
const srcLines = new Map();
const linesOfSource = (s, n) => {
  const k = `${s}/${n}`;
  if (!srcLines.has(k)) { const p = path.join(ROOT, "sources", s, `${n}.md`); srcLines.set(k, fs.existsSync(p) ? fs.readFileSync(p, "utf8").split(/\r?\n/).map((l) => l.trim()) : null); }
  return srcLines.get(k);
};
const cellsOf = (line) => String(line).split("|").map((c) => c.trim()).filter(Boolean);
// { value, joined } of a listed cut aspiration cell whose source lines still read as listed; null otherwise.
export function cutJoinOf(supplierId, n, label, cell) {
  const e = CUT_JOIN_LINES.find((x) => x.s === supplierId && x.n === n && x.cell === NFKC(cell));
  if (!e) return null;
  const L = linesOfSource(supplierId, n);
  if (!L) return null;
  const at = L.map((l, i) => (l === `| ${NFKC(label)} | ${e.cell}` ? i : -1)).filter((i) => i >= 0);
  if (at.length !== 1 || e.lines.some((l, k) => L[at[0] + 1 + k] !== l)) return null;
  // Every part is a whole cell (or the whole line) of a listed line, lines in order.
  let k = 0;
  for (const p of e.parts) {
    const j = e.lines.findIndex((l, i) => i >= k && (l === p || cellsOf(l).includes(p)));
    if (j < 0) return null;
    k = j;
  }
  return { value: e.value, joined: e.parts.join(" ") };
}
// Ô kích từ chỉ ghi ổ đỡ + không chổi than ("Single bearing, Brushless,", fdk-energy "Exciter type"; Khoa 24/11/2026: brushless
// không phải kích từ): phần còn lại sau khi bỏ chữ brushless đọc bằng bộ đọc ổ đỡ của spec-norm (số ổ). null khi không phải ổ đỡ.
export function bearingOfExcit(sp) {
  if (!brushlessOf(sp.value)) return null;
  const rest = stripBrushless(sp.value);
  if (!rest || !/bearing|轴承/i.test(rest)) return null;
  const n = SN.normalize({ key: "bearing", label: sp.label ?? "", value: rest }, {});
  return n && n.num != null && !(n.missing || []).length ? { num: n.num, rest } : null;
}
// The cell that follows `text` on the same source line (`line` = "| a | b | c |"), or null: the next cell only, never another line.
export function nextCellOf(line, text) {
  if (!line) return null;
  const cells = String(line).split("|").map((c) => NFKC(c));
  const i = cells.findIndex((c) => c && c === NFKC(text));
  if (i < 0) return null;
  const nx = cells.slice(i + 1).find((c) => c);
  return nx ?? null;
}
const LAYOUT = { V: "V", L: "inline" };
const plainNum = (s) => (/^\d+(\.\d+)?$/.test(NFKC(s)) ? Number(NFKC(s)) : null);
const COND_SKIP = new Set(["headerUnit", "unitFrom", "layout", "unitCell"]);
const condOf = (n) => { const c = Object.fromEntries(Object.entries(n?.cond || {}).filter(([k, v]) => !COND_SKIP.has(k) && v != null)); return Object.keys(c).length ? c : null; };

// Emission levels as spec-norm reads them ([{ scale, level, text }]): kept as structure, never turned into text (String()
// of an object gave "[object Object]" for every emission value). The scale stays null when the source names none (no
// guess); `text` is the source's spelling, left to `raw`, so "Tier 2" and "T2" of one scale are one value. Sorted, no repeats.
// Thang null (loc-dong-co-tiep C2, Khoa duyệt 15/12/2026): giữ CHỮ nguồn ghi, không gán thang — `word: "Tier"` khi chữ là "Tier" / "T3",
// `word: "Stage"` khi chữ là "Stage" (cùng luật emisOf của web/loc-dong-co.js), để ô lọc ra "Tier … / Stage … (không rõ thang)" như
// đường NCC. Chữ khác (mức trơn "II") thì không có `word`.
const levelWord = (t) => (/tier|^t\s*\d/i.test(String(t ?? "")) ? "Tier" : /stage/i.test(String(t ?? "")) ? "Stage" : null);
export function levelsOf(e) {
  const list = (Array.isArray(e) ? e : [e]).filter((x) => x && typeof x === "object").map((x) => {
    const o = { scale: x.scale ?? null, level: x.level ?? null }, w = o.scale == null ? (x.word === "Tier" || x.word === "Stage" ? x.word : levelWord(x.text)) : null;
    return w ? { ...o, word: w } : o;
  });
  const seen = new Map(list.map((x) => [stable(x), x]));
  return [...seen.keys()].sort(cmp).map((k) => seen.get(k));
}
// The standard value of one normalized reading, or { drop } when no figure could be read.
export function valueOf(f, n, sp, next = null) {
  const out = (value, rules = []) => ({ value, unit: n?.unit ?? null, cond: condOf(n), missing: [...(n?.missing || [])], rules });
  if (n) {
    if (!SN.hasValue(n)) return { drop: (n.missing || []).join("+") || "no-value" };
    if (n.count != null) { const o = out(n.count, /v/i.test(n.raw.value) ? ["xi-lanh-v"] : []); o.missing = o.missing.filter((m) => m !== "layout"); o.layout = n.cond?.layout || null; return o; }
    if (n.bore) { const { bore, stroke } = n.bore; return out(stroke != null ? `${bore} × ${stroke}` : `${bore}`, ["dau-nhan"]); }
    if (n.dims) { const d = n.dims.asWritten || Object.values(n.dims); return out(d.join(" × "), ["dau-nhan"]); }
    if (n.enum) return out(levelsOf(n.enum));
    // Engine power written in HP / PS: spec-norm turns it into kW; the standard keeps the source's figure (field power_hp).
    if (f.id === "power_kwm" && n.conv?.from) return { ...out(n.conv.from.num, ["hp-giu-nguyen"]), unit: n.conv.from.unit };
    if (n.num != null) return out(n.num, Number(n.raw.value) === n.num && String(n.num) === NFKC(n.raw.value) ? [] : ["so"]);
    // Ô khoảng công suất động cơ ("618-680"): HAI ĐẦU có cấu trúc, điều kiện nguồn ghi giữ nguyên; không trung bình, không chọn một đầu.
    if (n.range && f.id === "power_kwm" && n.range[0] > 0 && n.range[0] < n.range[1]) return out({ min: n.range[0], max: n.range[1] }, ["khoang-hai-dau"]);
    if (n.range) return out(`${n.range[0]}-${n.range[1]}`);
    if (n.options) return out(n.options);
    return { drop: "exempt" };
  }
  const raw = sp.value;
  // "Single bearing, Brushless,": no excitation system is written (the bearing and brushless fields take the cell).
  if (f.id === "excitation" && bearingOfExcit(sp)) return { drop: "o-do-khong-choi-than" };
  if (f.id === "governor" && FUEL_SYSTEM_TEXT.test(NFKC(raw))) return { drop: "he-thong-nhien-lieu" };
  if (f.type === "enum") {
    const e = enumOf(f, raw, next);
    if (e) return { value: e.value, unit: null, cond: null, missing: [], rules: e.rule ? [e.rule] : [], ...(e.joined ? { joined: e.joined } : {}) };
    // The cell says only "brushless": no excitation system is written, so no value (the brushless field takes it).
    if (f.id === "excitation" && brushlessOf(raw) && !stripBrushless(raw)) return { drop: "chi-khong-choi-than" };
    return { value: tidyText(raw).text, unit: null, cond: null, missing: ["enum"], rules: [] };
  }
  if (f.type === "number") {
    const v = plainNum(raw);
    if (v != null) return { value: v, unit: null, cond: null, missing: f.unit ? ["unit"] : [], rules: [] };
    return { value: tidyText(raw).text, unit: null, cond: null, missing: ["number-text"], rules: tidyText(raw).rules };
  }
  const t = tidyText(raw);
  return { value: t.text, unit: null, cond: null, missing: [], rules: t.rules };
}
// Which field a normalized fuel reading belongs to: by the load the source states; no load stays at the 100 % field
// with `missing: load` (Khoa 14/11: tiêu hao không ghi tải là số 100%, vẫn ghi chú thiếu).
function fieldFor(part, sp, n) {
  let f = byKey[part][sp.key];
  if (!f) return null;
  if (sp.key === "fuel" && n?.cond?.load != null && n.cond.load !== 100) {
    f = n.cond.load === 75 ? fieldOf.genset.fuel_75 : n.cond.load === 50 ? fieldOf.genset.fuel_50 : null;
  }
  return f;
}

// ---------- Gộp ----------
// `withIds` (doc động cơ / đầu phát / BĐK; Q2 của bước 5, Khoa duyệt 30/11/2026): mỗi giá trị ghi thêm `ids` = id các NCC ghi
// giá trị đó (sắp xếp; không có NCC thì không có khoá), để bên đọc tính được HỢP NCC khi gộp giá trị (một NCC ghi hai cách chỉ
// đếm một lần) và bỏ phiếu của NCC bị lọc. `suppliers` (= số id) giữ nguyên cho mã đang đọc. Doc tổ máy là của một NCC nên
// không ghi (`ids` luôn là chính NCC của doc).
// `unread` (doc động cơ; việc A bước 5, Khoa 30/11/2026): trường ở UNREAD_FIELDS mà ô nguồn có số nhưng bộ chuẩn hoá bỏ hẳn
// vì không đọc chắc được số ("22,921 L": phẩy là thập phân hay hàng nghìn) → id các NCC bị bỏ, để màn "Thông số" nói còn bao
// nhiêu nguồn chưa tính. Không phải giá trị (không vào `fields`). Mục thiếu ĐƠN VỊ vẫn nằm trong `fields` với missing "unit".
export const UNREAD_FIELDS = new Set(["displacement"]);
class Bag {
  // `excl(supplierId, n)` (chỉ doc có danh sách loại trừ cờ `maker`, MAKER_EXCLUDE): nguồn bị loại không tính vào cờ; mỗi giá trị
  // mang `_mk` (id NCC còn nguồn không bị loại) tới `markMaker`, nơi xoá nó trước khi tính băm.
  constructor({ withIds = false, excl = null } = {}) { this.m = new Map(); this.withIds = withIds; this.excl = excl; this.skipped = new Map(); }
  skip(fid, supplierId) { if (supplierId) (this.skipped.get(fid) || this.skipped.set(fid, new Set()).get(fid)).add(supplierId); }
  unread() { return this.skipped.size ? Object.fromEntries([...this.skipped.keys()].sort(cmp).map((f) => [f, [...this.skipped.get(f)].sort(cmp)])) : null; }
  // `geo` (K2, chỉ số xi lanh / dung tích của động cơ có cả dòng tự khớp lẫn dòng tự mâu thuẫn): "bad" | "good" | null của dòng
  // góp mục này; undefined = không ghi.
  add(fid, r, src, geo = undefined) {
    const key = stable([fid, typeof r.value === "string" ? joinKey(r.value) : r.value, r.unit, r.cond, [...r.missing].sort()]);
    let e = this.m.get(key);
    if (!e) this.m.set(key, (e = { fid, value: r.value, unit: r.unit, cond: r.cond, missing: [...r.missing].sort(), first: null, suppliers: new Set(), mk: new Set() }));
    if (geo !== undefined && src?.supplierId) {
      const g = (e.geo ||= new Map()).get(src.supplierId) || { keep: false, good: false };
      if (geo !== "bad") g.keep = true;
      if (geo === "good") g.good = true;
      e.geo.set(src.supplierId, g);
    }
    const pos = src ? stable([src.supplierId, src.n, src.table, src.row]) : "";
    if (src && (!e.first || pos < e.first.pos)) e.first = { pos, raw: r.raw ?? null, src, rawJoined: !!r.rawJoined, joinedLines: r.joinedLines ?? null, fixed: r.fixed ?? null };
    if (!src && !e.first) e.first = { pos: "", raw: r.raw ?? null, src: null };
    if (src?.supplierId) e.suppliers.add(src.supplierId);
    if (src?.supplierId && !(this.excl && this.excl(src.supplierId, src.n))) e.mk.add(src.supplierId);
  }
  // `extra` (so-hang-con-thieu): Bag RIÊNG của số tờ hãng mà Gợi ý cấu hình không đọc (makerExtUses / makerPowerItems). Gộp SAU khi
  // danh sách của Bag này đã sắp: mục cùng khoá nhận thêm id (`ext` = id chỉ góp qua extra; raw / src / thứ tự giữ nguyên), mục chỉ có ở
  // extra nối vào CUỐI danh sách của trường (`ext` = mọi id). Bỏ id `ext` (std-engine.mjs noExt) ra đúng danh sách như khi không có extra.
  fields(extra = null) {
    const res = this.listOf(), add = extra ? extra.listOf(true) : {};
    for (const [fid, xs] of Object.entries(add)) {
      const tail = [];
      for (const x of xs) {
        const o = (res[fid] || []).find((y) => y._key === x._key);
        if (!o) { x.ext = x.ids ? [...x.ids] : []; tail.push(x); continue; }
        const own = new Set(o.ids || []), ext = (x.ids || []).filter((id) => !own.has(id));
        if (!ext.length) continue;
        o.ids = [...own, ...ext].sort(cmp); o.suppliers = o.ids.length; o.ext = ext.sort(cmp);
        if (o._mk || x._mk) o._mk = [...new Set([...(o._mk || []), ...(x._mk || [])])].sort(cmp);
      }
      if (tail.length) res[fid] = [...(res[fid] || []), ...tail];
    }
    const out = {};
    for (const fid of Object.keys(res).sort()) out[fid] = res[fid].map((o) => { delete o._key; return o; });
    return out;
  }
  listOf() {
    const out = {};
    for (const [key, e] of this.m) (out[e.fid] ||= []).push({ ...e, _key: key });
    const res = {};
    for (const fid of Object.keys(out).sort()) {
      res[fid] = out[fid].map((e) => {
        const o = { value: e.value };
        if (e.unit) o.unit = e.unit;
        if (e.cond) o.cond = e.cond;
        if (e.missing.length) o.missing = e.missing;
        if (e.first?.raw != null) o.raw = e.first.raw;
        if (e.first?.rawJoined) o.rawJoined = true;
        // `raw` is the cut cell; `joinedLines` the text joined from the next source lines (CUT_JOIN_LINES, K1).
        if (e.first?.joinedLines) o.joinedLines = e.first.joinedLines;
        if (e.first?.src) o.src = e.first.src;
        // cong-suat-ghi-sai: công suất tổ máy đã sửa / bỏ trống ô theo ngoại lệ `fixpower` (`raw` là ô nguồn của số cũ).
        if (e.first?.fixed) o.fixed = e.first.fixed;
        o.suppliers = e.suppliers.size;
        if (this.withIds && e.suppliers.size) o.ids = [...e.suppliers].sort(cmp);
        // K2 (luật hình học 24/11/2026, geoKeep): `geoBad` = NCC mà MỌI dòng góp số này tự mâu thuẫn; `geoOk` = NCC có dòng tự
        // khớp ghi số này. Bên đọc (web/spec-std.js stdVotes) áp đúng geoKeep: chỉ khi các số mâu thuẫn.
        if (e.geo) {
          const bad = [...e.geo].filter(([, g]) => !g.keep).map(([s]) => s).sort(cmp), ok = [...e.geo].filter(([, g]) => g.good).map(([s]) => s).sort(cmp);
          if (bad.length) o.geoBad = bad;
          if (ok.length) o.geoOk = ok;
        }
        if (this.excl) o._mk = [...e.mk].sort(cmp);
        Object.defineProperty(o, "_key", { value: e._key, enumerable: false, configurable: true, writable: true });
        return o;
      }).sort((a, b) => b.suppliers - a.suppliers || cmp(stable(a.value), stable(b.value)) || cmp(stable(a.cond), stable(b.cond)) || cmp(stable(a.missing), stable(b.missing)));
    }
    return res;
  }
}
const srcOf = (u) => ({ supplierId: u.supplierId, n: u.n ?? null, table: u.table ?? null, row: u.row ?? null });
// The source cell holding a figure ("1,000" for 1000), so `raw` is text of the row and never a re-typed number.
function cellWith(line, num) {
  if (!line || num == null) return null;
  const want = String(num);
  for (const c of String(line).split("|").map((x) => x.trim())) if (c.replace(/,/g, "") === want || c === want) return c;
  return String(line).includes(want) ? want : null;
}

export const flatText = (s) => String(s).normalize("NFKC").replace(/[\s|]+/g, "");
// The power unit cell of a label-table line "| <label> | <unit> | <value>" (exactly three cells, label and value as the spec
// has them) for an engine power the normalizer read without unit. Only kW / kWm / HP / BHP / PS, one unit over every such
// line; never for a cell a listed exception marks unit-less (`unitMissing`, ettes unitspec), never a guess from the figure.
const POWER_UNIT_CELL = /^(?:kwm?|b?hp|ps)$/i;
export function unitCellOf(sp, n, lines) {
  if (!n || n.unit || !(n.missing || []).includes("unit") || sp.unitMissing || sp.unitCell) return null;
  const L = NFKC(sp.label), V = NFKC(sp.value), units = new Set();
  for (const line of lines || []) {
    const c = String(line).split("|").map(NFKC).filter((x, i, a) => !(x === "" && (i === 0 || i === a.length - 1)));
    if (c.length === 3 && c[0] === L && c[2] === V && POWER_UNIT_CELL.test(c[1])) units.add(c[1]);
  }
  const lower = new Set([...units].map((x) => x.toLowerCase()));
  return lower.size === 1 ? [...units][0] : null;
}
// Đơn vị cột công suất động cơ ghi ở dòng đơn vị của tiêu đề nhiều tầng mà luật chung (`soleUnit` của spec-norm) không gán được: NGOẠI LỆ
// TƯỜNG MINH từng bảng (NCC + n + nhãn + các dòng tiêu đề NGUYÊN VĂN), không luật chung (chua-chuan-95 P1, Khoa duyệt 03/12/2026). Nguồn đổi
// chữ tiêu đề → hết hiệu lực, số lại "chưa chuẩn". Chỉ cho số spec-norm đọc ra không đơn vị (`missing: unit`), không ô `unitMissing`.
export const UNIT_TABLE_EXCEPTIONS = [
  { supplierId: "xinhengxin-fujian", n: 105, label: "Engine Power", unit: "kW", khoa: "Khoa 03/12/2026 (chua-chuan-95 P1)",
    header: ["| Model | OUTPUT POWER | Frequency (HZ) | Engine Model | Engine Power | Cylinder No. | Open type | Soundproof type", "| (KW) | (mm/kg) | (mm/kg)"],
    why: "[xinhengxin-fujian n105] dòng đơn vị \"| (KW) | (mm/kg) | (mm/kg)\" có 3 ô ↔ 3 cột chưa có đơn vị theo thứ tự (Engine Power, Open type, Soundproof type); \"(mm/kg)\" là hai cột kích thước / khối lượng nên \"(KW)\" là của Engine Power. \"KW\" còn ở \"(KW/KVA)\" của Prime / Standby nên `soleUnit` không gán." },
];
export function unitTableOf(u, sp, n) {
  if (!n || n.unit || !(n.missing || []).includes("unit") || sp.unitMissing || sp.unitCell) return null;
  const head = [...(u.header || []), ...(u.lines?.header || [])].map((x) => NFKC(x));
  return UNIT_TABLE_EXCEPTIONS.find((x) => x.supplierId === u.supplierId && x.n === u.n && NFKC(sp.label) === x.label && x.header.every((h) => head.includes(NFKC(h)))) || null;
}
// ---------- Công suất động cơ: số HP của ô "kW/Hp", cặp kW / tốc độ (ban-chuan-hp, Khoa duyệt 01/12/2026) ----------
// Các mục THÊM vào power_kwm (moveEnginePower chuyển mục HP sang power_hp); mục đọc sẵn của ô không đổi.
// (a) Ô spec-norm đã đọc là kW + HP ("1380/1849" dưới nhãn "kW/Hp", "30.1/40/1500" dưới "kw/hp/rpm", "100kW/134hp"): `cond.hp` /
//     `cond.PS` là số NGUỒN GHI, ghi thêm một mục HP / PS đúng số đó (không quy đổi kW ↔ HP). Chỉ khi HP / kW trong 1,30–1,37
//     (1 kW = 1,341 hp, 1,360 PS): ô không chắc là cặp kW / HP thì không ghi. Điều kiện còn lại (mức, tốc độ) như mục kW.
export const HP_PER_KW = [1.3, 1.37];
export function hpOfPower(n) {
  if (!n || n.num == null || n.unit !== "kW" || n.conv) return null;
  const unit = n.cond?.hp != null ? "hp" : n.cond?.PS != null ? "PS" : null;
  if (!unit) return null;
  const hp = n.cond[unit], k = hp / n.num;
  if (!(typeof hp === "number" && n.num > 0 && k >= HP_PER_KW[0] && k <= HP_PER_KW[1])) return null;
  const cond = Object.fromEntries(Object.entries(condOf(n) || {}).filter(([c]) => c !== "hp" && c !== "PS"));
  return { value: hp, unit, cond: Object.keys(cond).length ? cond : null };
}
// (b) Ô nhiều cặp "kW / tốc độ" ("11/1500 13/1800" dưới "Rated power ( KW/rpm )", "39 kW / 2500 rpm, 42 kW / 2650 rpm"):
//     spec-norm đọc cả ô thành `options` + "ambiguous". Cả ô phải là ≥ 2 cặp "số / số" cách nhau bằng dấu cách / "," / ";"; mỗi cặp
//     đọc lại bằng CHÍNH spec-norm (cùng nhãn): phải ra một số kW và tốc độ = số sau "/" (nhãn hay ô ghi rpm), tốc độ các cặp
//     khác nhau. Một cặp không đọc được thì cả ô không ghi. "10 . 6/1500 …" (3M78), khoảng, "a/b" trơ: không phải dạng này.
const PAIR = /(\d+(?:[.,]\d+)?)\s*(?:kwm?)?\s*\/\s*(\d{3,4})\s*(?:rpm|r\/min)?/gi;
function pairsIn(label, V, min) {
  const segs = [...V.matchAll(PAIR)];
  if (segs.length < min || !/^#(?:\s*[,;]?\s*#)+$|^#$/.test(V.replace(PAIR, "#"))) return null;
  const out = [];
  for (const m of segs) {
    const n2 = SN.normalize({ key: "engPower", label: label ?? "", value: m[0] }, {});
    if (!n2 || n2.num == null || n2.unit !== "kW" || n2.cond?.rpm !== Number(m[2]) || (n2.missing || []).length) return null;
    out.push(n2);
  }
  return new Set(out.map((x) => x.cond.rpm)).size === out.length ? out : null;
}
export function speedPairsOf(sp, n) {
  if (!n || !n.options || !(n.missing || []).includes("ambiguous")) return null;
  return pairsIn(sp.label, NFKC(sp.value), 2);
}
// (c) Số vỡ dấu cách: "10 . 6/1500 12 . 8/1800" (yongcai-elecmama 3M78), "13 . 5/3000 15/3600" (EV80): trang ghi dấu chấm thập phân
//     giữa hai khoảng trắng nên spec-norm tách "10" và "6". `dotted(v)` = ô có "chữ số, cách, chấm, cách, chữ số". Chỉ khi CẢ Ô sau
//     khi gộp "N . N" thành "N.N" là các cặp "kW / tốc độ" rõ ràng (cùng luật `pairsIn`: mỗi cặp đọc lại bằng spec-norm cùng nhãn, ra
//     một số kW + tốc độ = số sau "/", tốc độ các cặp khác nhau) mới ghi, mỗi cặp một mục kWm kèm rpm. Không thì KHÔNG ghi gì cho ô:
//     mục đọc sẵn của ô ([10, 6, 1500, …]) là số sai nên bị bỏ (`so-vo-dau-cach`).
const DOT_GAP = /(\d)[\s ]+\.[\s ]+(\d)/;
export const dotted = (v) => DOT_GAP.test(NFKC(v));
export function dotPairsOf(sp) {
  if (!dotted(sp.value)) return undefined;
  return pairsIn(sp.label, NFKC(sp.value).replace(new RegExp(DOT_GAP.source, "g"), "$1.$2"), 1);
}
// (d) Ô "HP / tốc độ" (dong-co-chuan-hoa-43, Khoa 14/12/2026 "cặp công suất / tốc độ đọc thành số + rpm; HP giữ HP"): yangdong n109
//     "| Rated power (HP) | 75/3000 | …" — spec-norm không đọc (nhãn chỉ nêu HP, ô hai số: `ambiguous`, không số). Bản chuẩn đọc số
//     đầu là HP nguồn ghi, số sau là tốc độ CHỈ khi cùng luật spec-norm đã dùng cho ô "18kw/1500" (`kwSpeed`): nhãn nêu HP / PS và
//     không nêu kW / tốc độ, ô đúng "a/b", b là một tốc độ chuẩn (1000 / 1200 / 1500 / 1800 / 3000 / 3600) và b > 3a (không mức
//     công suất nào gấp 3 lần mức kia). Chỉ bản chuẩn (power_hp, không quy đổi); catalog / modelFacts (Gợi ý cấu hình) không đổi.
const STD_SPEEDS = [1000, 1200, 1500, 1800, 3000, 3600];
export function hpSpeedOf(sp, n) {
  if (!n || sp.key !== "engPower" || n.num != null || (n.unit !== "hp" && n.unit !== "PS") || !(n.missing || []).includes("ambiguous")) return null;
  const label = NFKC(sp.label ?? "");
  if (!/\b(?:hp|bhp|ps)\b/i.test(label) || /kw|rpm|r\/min|speed|转速/i.test(label)) return null;
  const m = NFKC(sp.value).match(/^\s*(\d+(?:\.\d+)?)\s*\/\s*(\d{4})\s*$/);
  if (!m) return null;
  const a = Number(m[1]), b = Number(m[2]);
  if (!(a > 0 && STD_SPEEDS.includes(b) && b > 3 * a)) return null;
  return { ...n, num: a, cond: { ...(n.cond || {}), rpm: b }, missing: (n.missing || []).filter((x) => x !== "ambiguous" && x !== "speed") };
}
// (e) Ô dính số (dong-co-chuan-hoa-43, Khoa 14/12/2026: "ô dính số sửa bằng ngoại lệ tường minh, chỉ khi chính trang nguồn chứng
//     minh"): fdk-energy in mất dấu "/" của cặp "kW / tốc độ". Mỗi ca: NCC + n + nhãn + ô nguyên văn, ô đọc lại, và các dòng của CHÍNH
//     tệp nguồn chứng minh (nhãn ghi "(KW/RPM)", dòng standby cùng tờ ghi "…/1500", tờ ghi tốc độ định mức 1500 rpm): ô = số kW +
//     "1500". Tách khác (961/500, 9615/00) trái tốc độ tờ ghi. Chỉ bản chuẩn; `raw` vẫn là ô nguồn. Dòng nguồn đổi → hết hiệu lực
//     (ô về nguyên văn, xem powerOf của web/spec-std.js).
export const POWER_CELL_FIX = [
  { s: "fdk-energy", n: 1007, model: "6BT5.9G2", label: "Prime power / Speed (KW/RPM)", cell: "961500", to: "96/1500",
    proof: ["| Prime power / Speed (KW/RPM) | 961500", "| Standby power/ Speed (KW/RPM) | 106/1500", "| Output Frequency / Rated speed | 50Hz/1500rpm", "| Rated speed | 1500 rpm"] },
  { s: "fdk-energy", n: 1274, model: "8M33D975E310", label: "Prime power / Speed (KW/RPM)", cell: "8901500", to: "890/1500",
    proof: ["| Prime power / Speed (KW/RPM) | 8901500", "| Standby power/ Speed (KW/RPM) | 975/1500", "| Output Frequency / Rated speed | 50Hz/1500rpm", "| Rated speed | 1500 rpm"] },
];
// → chữ ô đã sửa của một ca POWER_CELL_FIX còn đúng nguồn; null nếu không phải ca nào / nguồn không còn đủ dòng chứng minh.
export function powerCellFixOf(supplierId, n, sp) {
  if (sp.key !== "engPower") return null;
  const e = POWER_CELL_FIX.find((x) => x.s === supplierId && x.n === n && x.label === NFKC(sp.label ?? "") && x.cell === NFKC(sp.value ?? ""));
  const L = e && linesOfSource(supplierId, n);
  return L && e.proof.every((l) => L.filter((x) => x === l).length === 1) ? e.to : null;
}
// Ô / nhãn công suất động cơ ghi đúng chữ "kWm" ("kWm", "KWM", "kW m", "kW(m)"; man-dong-co-2 C1): flywheel / mechanical / bkW không
// tính (nguồn ghi chữ khác, đơn vị in vẫn là chữ "kW" nguồn ghi).
const KWM_WRITTEN = /kw\s*\(?\s*m\b\)?|kwm(?![a-z])/i;
export const kwmWritten = (sp) => KWM_WRITTEN.test(NFKC(`${sp.label ?? ""} | ${sp.value ?? ""}`));
export const bhpWritten = (sp) => /\bbhp\b/i.test(NFKC(`${sp.label ?? ""} | ${sp.value ?? ""}`));
// The extra engine power items of one reading, each { r, n } (n: the reading that gives the figure, for the audit).
function extraPower(f, n, sp, r, dot) {
  const need = (m, nn) => { if (f.cond?.includes("rating") && !nn?.cond?.rating && !nn?.cond?.ratings && !m.includes("rating")) m.push("rating"); return m; };
  const base = { raw: r.raw, rawJoined: r.rawJoined };
  if (dot) return dot.map((n2) => ({ n: n2, r: { value: n2.num, unit: "kW", cond: condOf(n2), missing: need([...(n2.missing || [])], n2), rules: ["cap-theo-toc-do", "so-vo-dau-cach"], ...base } }));
  const hp = hpOfPower(n);
  if (hp) return [{ n, r: { ...hp, missing: [...r.missing], rules: ["hp-tu-o-kw-hp"], ...base } }];
  return (speedPairsOf(sp, n) || []).map((n2) => ({ n: n2, r: { value: n2.num, unit: "kW", cond: condOf(n2), missing: need([...(n2.missing || [])], n2), rules: ["cap-theo-toc-do"], ...base } }));
}
// One use of a model: its normalized specs into the bag of `part`.
// `geo` (K2): "bad" / "good" / null = dòng u tự mâu thuẫn hình học / tự khớp (geoRows của config-bot), chỉ truyền khi động cơ có
// cả hai loại dòng; ghi theo NCC cho số xi lanh / dung tích (Bag.add).
const GEO_FIELDS = new Set(["cylinders", "displacement"]);
// `encSpecs` of a catalog record (tran-vo-du-hai-ban, Khoa duyệt 12/12/2026): the value of the other build (open / enclosed) that
// the one-value reading `specs` leaves out, and the build of a value `specs` has whose own title names none (`same`: header lines
// "Open Type | Silent Type" over "Dimension | Weight | …"). Only the standard reads them; `specs` stays what everyone else reads.
export function withEnc(u) {
  if (!u.encSpecs?.length) return u;
  const tag = u.encSpecs.filter((x) => x.same), add = u.encSpecs.filter((x) => !x.same);
  const specs = (u.specs || []).map((sp) => { const t = tag.find((x) => x.key === sp.key && x.label === sp.label && x.value === sp.value); return t ? { ...sp, build: t.build } : sp; });
  return { ...u, specs: [...specs, ...add.map(({ same, ...x }) => x)] };
}
const CAPACITY_TEXT = new Set(["coolant_capacity", "oil_capacity"]);
function addSpecs(bag, part, u0, rows, audit, ctx, geo = undefined) {
  const u = withEnc(u0);
  const norm = SN.normalizeRecord(u, rows);
  const nOf = new Map();
  for (const n of norm) { const k = `${n.key} ${n.raw.label} ${n.raw.value}`; if (!nOf.has(k)) nOf.set(k, n); }
  for (const sp of u.specs || []) {
    let n = nOf.get(`${sp.key} ${sp.label ?? ""} ${sp.value ?? ""}`) || null;
    // dong-co-chuan-hoa-43: ô dính số theo ngoại lệ tường minh (đọc lại ô đã sửa, `raw` vẫn là ô nguồn), rồi ô "HP / tốc độ".
    const cellFix = part === "engine" ? powerCellFixOf(u.supplierId, u.n, sp) : null;
    const pre = [];
    if (cellFix) { const n2 = SN.normalizeRecord({ ...u, specs: [{ ...sp, value: cellFix }] }, rows)[0]; if (n2 && n2.num != null) { n = { ...n2, raw: n ? n.raw : n2.raw }; pre.push("ngoai-le-o-dinh-so"); } }
    const hps = part === "engine" && !cellFix ? hpSpeedOf(sp, n) : null;
    if (hps) { n = hps; pre.push("hp-toc-do"); }
    let f = fieldFor(part, sp, n);
    if (!f) { if (byKey[part][sp.key]) audit?.({ part, ...ctx, u, sp, n, drop: "load-khac" }); continue; }
    // so-hang-tiep D: dung tích nước làm mát / dầu mà spec-norm (capacity) không đọc ra một số lít → giữ NGUYÊN VĂN ô như trước khi có
    // bộ đọc (valueOf không có n: chữ, missing "number-text"), không bỏ mục.
    if (n && CAPACITY_TEXT.has(f.id) && !SN.hasValue(n)) n = null;
    const coolOnly = part === "engine" && f.id === "aspiration" && !n && CHARGE_COOL_ONLY.test(NFKC(sp.value));
    if (coolOnly) f = fieldOf.engine.charge_cooling;
    // The catalog key aircool holds charge-air AND piston cooling; the field charge_cooling is the charge air only. "Piston Cooling |
    // Oil cooled" (aosif n1086; L1-B4, 24/11/2026) is the pistons', not a value of this field.
    if (f.id === "charge_cooling" && /piston|活塞/i.test(String(sp.label ?? ""))) { audit?.({ part, ...ctx, u, sp, n, fid: f.id, drop: "piston" }); continue; }
    // Engine power of a label table "| Engine Max.Output Power | kW | 58" (hosem), "| Max power(with fan) | Kw | 575" (longkai):
    // the unit is the cell between label and value of the same source line, which catalog.js does not keep for engPower.
    let extra = [];
    const uc = sp.key === "engPower" && n ? unitCellOf(sp, n, [...(u.lines?.rows || []), ...(u.line ? [u.line] : []), ...(rows || [])]) : null;
    if (uc) { const n2 = SN.normalizeRecord({ ...u, specs: [{ ...sp, unitCell: uc }] }, rows)[0]; if (n2?.unit) { n = n2; extra = ["o-don-vi-cung-dong"]; } }
    const ut = !uc && sp.key === "engPower" ? unitTableOf(u, sp, n) : null;
    if (ut) { const n2 = SN.normalizeRecord({ ...u, specs: [{ ...sp, unitCell: ut.unit }] }, rows)[0]; if (n2?.unit) { n = n2; extra = ["ngoai-le-don-vi-bang"]; } }
    // "H /IP22 or F/IP21": both options, each its insulation class and its IP; raw is the cell.
    const opts = part === "alternator" && f.id === "insulation" && !n ? insulOptions(f, sp.value) : null;
    if (opts) {
      for (const o of opts) for (const [fid, value] of [["insulation", o.insulation], ["ip", o.ip]]) {
        bag.add(fid, { value, unit: null, cond: null, missing: [], raw: sp.value, rawJoined: !u.line && !flatText([...(u.lines?.rows || []), ...(rows || [])].join("\n")).includes(flatText(sp.value)) }, srcOf(u));
        audit?.({ part, ...ctx, u, sp, n, fid, value, rules: ["hai-phuong-an"] });
      }
      continue;
    }
    // "Electronic / Mechanical": both governor kinds, each its own value; raw is the cell.
    const gov = f.id === "governor" && !n ? governorOptions(f, sp.value) : null;
    if (gov) {
      for (const value of gov.values) {
        bag.add(f.id, { value, unit: null, cond: null, missing: [], raw: sp.value, rawJoined: !u.line && !flatText([...(u.lines?.rows || []), ...(rows || [])].join("\n")).includes(flatText(sp.value)) }, srcOf(u));
        audit?.({ part, ...ctx, u, sp, n, fid: f.id, value, rules: [gov.values.length > 1 ? "hai-kieu" : "bo-chu-tat"] });
      }
      continue;
    }
    // A cut aspiration cell of CUT_JOIN_LINES: the rest of the cell from the next lines of the same source file (K1).
    const cut = part === "engine" && f.id === "aspiration" && !n ? cutJoinOf(u.supplierId, u.n, sp.label ?? "", sp.value) : null;
    const r = cut ? { value: cut.value, unit: null, cond: null, missing: [], rules: ["ghep-dong-ke"], joined: cut.joined, joinedLines: cut.joined }
      : valueOf(f, n, sp, f.type === "enum" && !n ? nextCellOf(u.line, sp.value) : null);
    if (coolOnly) extra = [...extra, "nap-khi-chi-lam-mat"];
    extra = [...pre, ...extra];
    if (extra.length) r.rules = [...(r.rules || []), ...extra];
    // A cell of the excitation system that also says brushless: a second value, in its own field; raw is the source text of both.
    // Same for a cell of the alternator TYPE that affirms brushless (Khoa 25/11/2026): the type stays as written, brushless is added.
    if (part === "alternator" && ((f.id === "excitation" && brushlessOf(sp.value)) || (f.id === "type" && brushlessTypeOf(sp.value))) && !n) {
      const raw = sp.fixed?.from ?? sp.value;
      const rawJoined = !u.line && !sp.fixed && !flatText([...(u.lines?.rows || []), ...(u.lines?.header || []), ...(rows || [])].join("\n")).includes(flatText(raw));
      bag.add("brushless", { value: true, unit: null, cond: null, missing: [], raw, rawJoined }, srcOf(u));
      audit?.({ part, ...ctx, u, sp, n, fid: "brushless", value: true, rules: ["co-chu-khong-choi-than"] });
      const b = f.id === "excitation" ? bearingOfExcit(sp) : null;
      if (b) {
        bag.add("bearing", { value: b.num, unit: null, cond: null, missing: [], raw, rawJoined }, srcOf(u));
        audit?.({ part, ...ctx, u, sp, n, fid: "bearing", value: b.num, rules: ["o-do-tu-o-kich-tu"] });
      }
    }
    // Số vỡ dấu cách ("10 . 6/1500 …"): ô đọc sẵn của spec-norm là số sai. Công suất động cơ đọc lại bằng `dotPairsOf` (chỉ cặp kW /
    // tốc độ rõ ràng, thay cho mục đọc sẵn); mọi trường số khác có ô dạng này, hoặc ô không rõ, thì KHÔNG ghi gì.
    const isDot = !!n && dotted(sp.value);
    const dot = isDot && part === "engine" && f.id === "power_kwm" ? dotPairsOf(sp) : undefined;
    if (isDot && !dot) { audit?.({ part, ...ctx, u, sp, n, fid: f.id, drop: "so-vo-dau-cach" }); continue; }
    if (r.drop) {
      if (UNREAD_FIELDS.has(f.id) && r.drop.split("+").includes("number")) bag.skip(f.id, u.supplierId);
      audit?.({ part, ...ctx, u, sp, n, fid: f.id, drop: r.drop }); continue;
    }
    // A value corrected by a listed exception (fixspec): raw is the text of the source, not the corrected figure.
    r.raw = sp.fixed?.from ?? sp.value;
    if (sp.fixed) r.rules = [...r.rules, "fixspec"];
    // A vertical sheet: the catalog joins cells into one value ("lt | 3,3" → "3,3 L", "105" + "127" → "105 × 127"), so the
    // text is not verbatim. Marked, and the check requires each of its figures in the table.
    if (!u.line && !sp.fixed) r.rawJoined = !flatText([...(u.lines?.rows || []), ...(u.lines?.header || []), ...(rows || [])].join("\n")).includes(flatText(r.raw));
    if (r.joined) r.rawJoined = true;
    // Bore and stroke written in two cells, joined by the catalog (boreStroke, duong-kinh-hanh-trinh): each figure stands in the table.
    if (sp.joinedCells && !sp.fixed) r.rawJoined = true;
    if (f.cond?.includes("rating") && !n?.cond?.rating && !n?.cond?.ratings && !r.missing.includes("rating")) r.missing.push("rating");
    if (!n) for (const c of f.cond || []) if (!r.missing.includes(c)) r.missing.push(c);
    // Đơn vị như nguồn ghi (man-dong-co-2 C1, Khoa 14/12/2026 "nguồn sao ghi vậy"): mục kW của ô / nhãn ghi CHỮ "kWm" lưu
    // unit "kWm"; còn lại giữ "kW". Hai đơn vị là hai mục (khoá Bag có đơn vị): cùng số khác đơn vị không gộp số NCC.
    const kwm = part === "engine" && f.id === "power_kwm" && kwmWritten(sp);
    if (kwm && r.unit === "kW") { r.unit = "kWm"; r.rules = [...(r.rules || []), "nguon-ghi-kwm"]; }
    // Cùng luật cho mã lực (so-hang-con-thieu, soát #1710): ô / nhãn ghi chữ "bhp" ("Gross bhp", Perkins 403D-15G n1027) → unit "bhp", màn
    // in "bhp" như nguồn, không in "HP". Mã lực không vào Gợi ý cấu hình (power_hp không là trường bot đọc).
    const bhp = part === "engine" && f.id === "power_kwm" && bhpWritten(sp);
    if (bhp && /^hp$/i.test(r.unit || "")) { r.unit = "bhp"; r.rules = [...(r.rules || []), "nguon-ghi-bhp"]; }
    if (!dot) {
      bag.add(f.id, r, srcOf(u), GEO_FIELDS.has(f.id) ? geo : undefined);
      audit?.({ part, ...ctx, u, sp, n, fid: f.id, value: r.value, rules: r.rules, joined: r.joined });
    }
    if (part === "engine" && f.id === "power_kwm") for (const x of extraPower(f, n, sp, r, dot)) {
      if (kwm && x.r.unit === "kW") x.r = { ...x.r, unit: "kWm", rules: [...(x.r.rules || []), "nguon-ghi-kwm"] };
      if (bhp && /^hp$/i.test(x.r.unit || "")) x.r = { ...x.r, unit: "bhp", rules: [...(x.r.rules || []), "nguon-ghi-bhp"] };
      bag.add(f.id, x.r, srcOf(u));
      audit?.({ part, ...ctx, u, sp, n: x.n, fid: f.id, value: x.r.value, rules: x.r.rules, extra: true });
    }
    if (part === "engine" && f.id === "cylinders" && r.layout) bag.add("cyl_layout", { value: LAYOUT[r.layout] || r.layout, unit: null, cond: null, missing: [], raw: sp.value, ...(sp.joinedCells && !sp.fixed ? { rawJoined: true } : {}) }, srcOf(u));
  }
}
// Engine power is a table: kWm by rating and speed, HP / PS in its own field; never turned into kVA or kW electric.
// A figure the source gives no unit for (unit null, missing "unit": ettes-power "kW/Hp" cells marked by unitspec, cells
// whose label names no unit) is neither kWm nor HP: it stays in power_kwm under the column `figure`, with missing "unit",
// so it is shown with its note and never read as kW. spec-fields.json is unchanged (`figure` is a cell, not a field).
export function moveEnginePower(fields) {
  const items = fields.power_kwm;
  if (!items) return;
  const kw = [], hp = [];
  for (const it of items) {
    const unit = String(it.unit || "");
    const isHp = /^(hp|bhp|ps)$/i.test(unit) || (!unit && /\b(hp|bhp|ps)\b/i.test(String(it.raw || "")));
    const col = isHp ? "hp" : unit ? "kwm" : "figure";
    const row = { rating: it.cond?.rating ?? null, rpm: it.cond?.speed ?? it.cond?.rpm ?? null, [col]: it.value };
    if (col === "figure" && !(it.missing || []).includes("unit")) it.missing = [...(it.missing || []), "unit"].sort();
    (isHp ? hp : kw).push({ ...it, value: row });
  }
  if (kw.length) fields.power_kwm = kw; else delete fields.power_kwm;
  if (hp.length) fields.power_hp = hp;
}

// ---------- Tờ của hãng động cơ (to-hang-ban-chuan, 08/12/2026; soát #1356 / #1357 mục 5) ----------
// Bảng "Datasheet: <model>" của NCC `engine_maker` không ra bản ghi CAT.build, nên trước đây chỉ vào `modelFacts` (Gợi ý). Bản chuẩn
// đọc ĐÚNG các fact `modelFacts` đã gắn cho model (cùng luật khoá đúng mã: tiêu đề ghi đúng một model, `titleModelKeys`; tờ dải chỉ cho
// model chính dòng của tờ liệt kê) và chuẩn hoá như dòng NCC (addSpecs: SN.normalizeRecord, luật gộp). Không bộ đọc nhãn mới.
// - Tờ một model (`sheet`): mọi fact. Tờ chung nhiều model (fact không `sheet`, "4016-61TRG1 | 4016-61TRG2 | 4016-61TRG3"): CHỈ dòng
//   đúng hai ô "nhãn | giá trị" (tờ in một giá trị cho cả họ); dòng nhiều ô (giá trị theo cột model, hay nhãn bị tách) bỏ.
// - Trường số (spec-fields type number) chỉ nhận ô bắt đầu bằng chữ số: "15W40 to API CG4" (cấp dầu dưới nhãn "Lubricating oil",
//   khoá oil, chặn SAE_GRADE) và "Max. 15.5 liters , Min. 12 liters" (hai số) không là dung tích.
// - Khoá bore chỉ nhận ô CẶP (nhãn có cả bore lẫn stroke, hoặc cặp makerConstCells ghép từ hai dòng): "| Stroke | 155mm" không vào.
// Giá trị mang `ids` = NCC hãng → cờ `maker` theo isPartMaker như mọi giá trị khác (hãng model khớp tên NCC).
const SAE_GRADE = /^\d+\s*W\s*-?\s*\d+/i; // "15W40 to API CG4": cấp nhớt, không là số của trường
const RATED_KEYS = new Set(Object.values(RATED_KEY));
const ENGINE_NUM_KEYS = new Set(FIELDS.parts.engine.filter((f) => f.key && f.type === "number").map((f) => f.key));
export function makerSheetUses(facts, byId, uses = [], key = null) {
  // Bảng đã có trong e.uses (CAT.build đọc được, như baudouin n1021) không đọc lần hai.
  const read = new Set(uses.map((u) => `${u.supplierId}|${u.table}`)), out = [];
  for (const f of facts || []) {
    const s = byId.get(f.supplierId);
    if (s?.role !== "engine_maker") continue;
    // Công suất của tờ (ratedFacts: engPrime / engStandby, soát #1361 N3): lọc TƯỜNG MINH. Hôm nay không có trường nào nhận hai khoá này
    // (addSpecs bỏ), nhưng khi thêm trường công suất sau này chúng không được tự vào bản chuẩn khi chưa soát (prime / standby, kWm / kWe).
    if (RATED_KEYS.has(f.key)) continue;
    // A bore × stroke pair of makerConstCells: its line is "<bore line> <stroke line>", two rows of the same table.
    const pairOf = (t) => (t.rows || []).flatMap((a) => (t.rows || []).filter((b) => `${a} ${b}` === f.line).map((b) => [a, b]))[0] || null;
    // Lớp ổn tần động cơ (`govClass`, lop-g-dong-co): fact `sheet` của modelFacts (tờ / trang của chính hãng, đúng một model) ở MỌI bảng
    // của nguồn đó, kể cả bảng có tiêu đề cột ("2806J-E18TAG1 — Product Specifications") và bảng CAT.build đã đọc (baudouin n1021):
    // CAT.build không bao giờ ra khoá này (nhãn NEVER), nên không đọc hai lần.
    const gcl = f.key === "govClass" && f.sheet;
    const ok = (t) => t.n === f.n && (gcl || (/^Datasheet: /.test(t.title || "") && !(t.header || []).length));
    // Several tables of one source n (Volvo Penta n1010: one table per model, the same "| Compression ratio | 18.1:1" in each): the
    // table whose title names THIS model first, then (a frame / series sheet) any table of that n holding the line.
    const has = (t) => ok(t) && ((t.rows || []).includes(f.line) || (f.makerConst && f.key === "bore" && pairOf(t)));
    const own = (s.specTables || []).findIndex((t) => has(t) && titleModelKeys(t.title, new Set([key])).includes(key));
    const ti = own >= 0 ? own : (s.specTables || []).findIndex(has);
    if (ti < 0 || (read.has(`${s.id}|${ti}`) && !gcl)) continue;
    const t = s.specTables[ti], parts = t.rows.includes(f.line) ? [f.line] : pairOf(t), row = t.rows.indexOf(parts[0]);
    if (!f.sheet && CAT.cellsOf(f.line).length !== 2) continue;
    if (ENGINE_NUM_KEYS.has(f.key) && (!/^\d/.test(String(f.value).trim()) || SAE_GRADE.test(String(f.value).trim()))) continue;
    if (f.key === "bore" && !f.makerConst && !(/bore/i.test(f.label) && /stroke/i.test(f.label))) continue;
    const joined = parts.length > 1;
    // Cặp makerConstCells ghép từ hai dòng "| Bore | 111mm" + "| Stroke | 139mm" (soát #1361 N1): `sheetMm` chỉ nhận ô ghi mm, nên CẢ HAI ô đã ghi
    // mm; giá trị ghép mang "mm" như nguồn ghi, để chuẩn hoá ra đơn vị mm và gộp với mục "111 × 139" mm sẵn có (không thành mục thiếu đơn vị).
    // Nhãn ghi mm ("| Bore mm | 159" + "| Stroke mm | 190", Cummins QSK60-G6, brochure-nhieu-model 09/12/2026) cũng là ô ghi mm.
    const value = joined && parts.every((p) => /\d\s*mm\s*$/i.test(String(p)) || /^\|\s*(?:bore|stroke)\s*\(?mm\)?\s*\|/i.test(String(p))) ? `${f.value} mm` : f.value;
    out.push({ kind: "engine", supplierId: s.id, n: t.n, table: ti, row, model: null, line: joined ? null : f.line,
      ...(joined ? { lines: { rows: parts, header: [] } } : {}), specs: [{ key: f.key, label: f.label, value, ...(joined ? { joinedCells: true } : {}) }], makerSheet: true });
  }
  return out;
}

// ---------- Số hãng mà modelFacts không mang (so-hang-con-thieu, điều phối 15/12/2026: "có số của hãng thì in đậm") ----------
// modelFacts (Gợi ý cấu hình) bỏ hẳn tốc độ và nước làm mát (ROW_ONLY của config-bot: số đi theo dòng tổ máy) và makerSheetUses bỏ công
// suất (RATED_KEYS), nên màn nói "Không có thông tin chính thức từ hãng" cho mục mà tờ hãng CÓ ghi (Perkins 1103A-33TG1: "| Total coolant
// capacity | 10.2 litres", n5001 "Prime kWm | Standby kWm" 41 / 46 ở 50 Hz). Các mục dưới vào bản chuẩn với cờ hãng (`maker` như mọi
// mục khác) và `ext` = id NCC chỉ góp qua đường này: Gợi ý cấu hình (std-engine.mjs) bỏ đúng phần đó, nên bot thấy bản chuẩn y như trước.
// Không quy đổi, không suy ra: số, đơn vị (kWm / kW), mức, tốc độ, tần số, gross / net đều là chữ in trên chính dòng / tiêu đề của nguồn.
export const ROW_ONLY_SHEET_KEYS = new Set(["speed", "coolant"]);
// (1) Tốc độ / nước làm mát trên TỜ MỘT MODEL của hãng: chỉ bảng mà modelFacts đã nhận là tờ riêng của model (fact `sheet` của NCC
// engine_maker, cùng chốt bảng với makerSheetUses: "Datasheet: …", không dòng tiêu đề cột, tiêu đề ghi model này); mỗi dòng đúng
// khoá catalog (specKey / lineKey), mỗi ô giá trị khớp mẫu của khoá và bắt đầu bằng chữ số là một số. Tờ mới (PR #1696) tự vào khi
// modelFacts nhận tờ. Bảng đã có trong e.uses (CAT.build đọc) không đọc lần hai.
export function makerExtUses(facts, byId, uses = [], key = null) {
  const read = new Set(uses.map((u) => `${u.supplierId}|${u.table}`)), tables = new Map();
  for (const f of facts || []) {
    const s = byId.get(f.supplierId);
    if (s?.role !== "engine_maker" || !f.sheet || f.makerConst || f.across) continue;
    const ti = (s.specTables || []).findIndex((t) => t.n === f.n && /^Datasheet: /.test(t.title || "") && !(t.header || []).length && (t.rows || []).includes(f.line) && titleModelKeys(t.title, new Set([key])).includes(key));
    if (ti >= 0 && !read.has(`${s.id}|${ti}`)) tables.set(`${s.id}|${ti}`, { s, ti });
  }
  const out = [];
  for (const { s, ti } of [...tables.values()].sort((a, b) => cmp(a.s.id, b.s.id) || a.ti - b.ti)) {
    const t = s.specTables[ti];
    // Tờ của một HỌ model ("Datasheet: 4008TAG1A/2A", "2806C-E18TAG/TTAG"): tiêu đề có "/" sau mã → số của tờ có thể là của model khác.
    if (/\S\/\S/.test(String(t.title).replace(/^Datasheet:\s*/, "").split(/\s+[—–-]\s+/)[0])) continue;
    t.rows.forEach((line, row) => {
      const c = CAT.cellsOf(line);
      if (c.length < 2) return;
      const k0 = CAT.specKey(c[0]), k = CAT.lineKey ? CAT.lineKey(k0, c) : k0;
      if (!ROW_ONLY_SHEET_KEYS.has(k) || CAT.SPEC[k]?.scope !== "engine") return;
      // Nước làm mát: chỉ DUNG TÍCH ("Total coolant capacity"); "Ambient coolant clearance TAG1A | 41˚C" (nhiệt độ) khoá catalog cũng
      // là coolant nhưng không phải trường này.
      if (k === "coolant" && (!/capacity|volume|容量|容积/i.test(c[0]) || /temp|clearance|ambient|pressure|flow|温度|压力|流量/i.test(c[0]))) return;
      // "| Total coolant capacity | 61 litres | 16.1 US gal" (tờ Perkins): MỘT dung tích ghi hai đơn vị → ô lít, như nguồn ghi.
      const lit = k === "coolant" && c.length === 3 && /^\d[\d.,]*\s*(litres?|liters?|l)$/i.test(String(c[1]).trim()) && /^\d[\d.,]*\s*(us\s*)?gal/i.test(String(c[2]).trim());
      const vs = lit ? [c[1]] : c.slice(1).filter((x) => CAT.SPEC[k].ok.test(x) && /^\d/.test(String(x).trim()));
      // Một ô một số; hai ô trở lên chỉ khi là các tốc độ KHÁC nhau của cùng tờ ("1500 rev/min | 1800 rev/min"): hai ô dung tích cạnh
      // nhau là số của hai model / hai cấu hình (tờ "4008TAG1A/2A": 143 | 149 litres), không biết ô nào của model này.
      if ((!lit && vs.length !== c.length - 1) || (vs.length > 1 && (k !== "speed" || new Set(vs.map((x) => String(x).trim())).size !== vs.length))) return;
      for (const v of vs)
        out.push({ kind: "engine", supplierId: s.id, n: t.n, table: ti, row, model: null, line, specs: [{ key: k, label: c[0], value: v }], makerSheet: true });
    });
  }
  return out;
}
// (1b) Dòng của TỆP NGUỒN tờ hãng mà bảng `specTables` bỏ (so-hang-tiep A, điều phối 15/12/2026; Perkins 1103A-33TG1 n1032: "| Number
// of cylinders | 3 vertical in-line", "Total lubrication system" + "| capacity | 7.9 litres", "12 volt starter motor …", "| Combustion
// system | Direct injection"). `maker-datasheets.mjs` (makerSheet) chỉ giữ dòng có ô khớp mẫu `SPEC[key].ok` của catalog, nên các dòng trên
// không bao giờ tới modelFacts / makerSheetUses. Đọc thẳng `sources/<id>/<n>.md` của tờ, chỉ khi:
//   - NCC vai engine_maker; MỌI bảng của nguồn n là "Datasheet: …" không dòng tiêu đề cột, tiêu đề ghi ĐÚNG một model = model này (một
//     nguồn một model; Volvo Penta n1010 nhiều model một nguồn thì bỏ), không phải tờ họ model ("/" sau mã); bảng chưa có trong e.uses;
//   - dòng "| nhãn | giá trị" đúng hai ô, chưa có trong bảng của nguồn (dòng đã có thì modelFacts / makerSheetUses đã đọc); nhãn vỡ hai
//     hàng: hàng trên không có "|", hàng dưới "| capacity | 7.9 litres" mà ô đầu một mình không là nhãn catalog → nhãn = hai hàng nối;
//   - khoá trong SOURCE_ROW_KEYS, giá trị qua kiểm riêng của khoá (dưới); khoá có hai giá trị khác nhau trong cùng tờ thì bỏ cả khoá;
//   - "Combustion system | Direct injection" (Perkins, Mitsubishi): nhãn catalog không biết, ô đúng mẫu hệ thống phun của catalog (fuelsys);
//   - dòng văn xuôi "12 volt starter motor and 12 volt 65 amp alternator …" (Perkins): CHỈ dòng ngay dưới (≤ 2 hàng) dòng ghi "Electrical
//     equipment" (phần thiết bị tiêu chuẩn; "24 volt starter motor" dưới "Optional equipment" của 1104C-44TAG2 n1035 là tuỳ chọn), một
//     điện áp một tờ → điện áp hệ thống điện (khoá elecv, như nhãn "Starting voltage"); raw = "12 volt" đúng chữ trong dòng;
//   - số xi lanh: tờ tự mâu thuẫn hình học (SN.selfCheck: xi lanh × bore² × hành trình lệch dung tích CỦA CHÍNH TỜ > 5 %; Mitsubishi
//     S12H-PTA n1003 "| Cylinder configuration | 16/60°V" với 150 x 175 mm, 37.11 l = 12 xi lanh) thì bỏ, như luật K2 của dòng NCC.
// Mục vào Bag RIÊNG (`ext`, như makerExtUses): Gợi ý cấu hình (std-engine.mjs noExt) không thấy; modelFacts không đổi (không đụng `cn/`).
export const SOURCE_ROW_KEYS = new Set(["cyl", "disp", "oil", "coolant", "elecv", "fuelsys", "chargeA"]);
const SOURCE_ROW_OK = {
  cyl: (v) => /^\d{1,2}\s+(?:vertical\s+)?(?:in-?line|vee)$/i.test(v) || /^\d{1,2}\/\d{2}°\s*V$/i.test(v),
  // "50.3 litre (3067 in.3)" (Cummins; dung-tich-in3 C2, điều phối 15/12/2026): nhận, spec-norm (litreIn3) đọc số lít khi số in³ đổi ra
  // khớp ≤ 2 %; ô có "in.3" mà spec-norm không ra số ("6.69 litre (275 in.3)" của QSB7-G5: 275 in³ = 4,51 L) thì KHÔNG thêm mục (dưới).
  disp: (v) => /^\d+(?:\.\d+)?\s*(?:litres?|liters?)?(?:\s*\(\d+(?:\.\d+)?(?:\s*in\.3)?\))?$/i.test(v),
  oil: (v) => /^\d+(?:\.\d+)?\s*(?:litres?|liters?|l)$/i.test(v),
  coolant: (v) => /^\d+(?:\.\d+)?\s*(?:litres?|liters?|l)$/i.test(v),
  elecv: (v) => /^(?:12|24)\s*-?\s*volts?(?:,\s*negative\s+ground)?$/i.test(v),
  fuelsys: (v) => CAT.SPEC.fuelsys.ok.test(v) && v.length <= 60,
  chargeA: (v) => /^\d+(?:\.\d+)?\s*amps?$|^\d+(?:\.\d+)?\s*V\s*x\s*\d+(?:\.\d+)?\s*A(?:\s+alternator)?$/i.test(v),
};
const LABEL_ALIAS = [[/^combustion system$/i, "fuelsys"]];
// Tờ của một HỌ model: một từ của tiêu đề có "/" mà phần nào là mã ("4008TAG1A/2A", "2806C-E18TAG/TTAG"). "| DP086CE | 50/60Hz" (HD
// Hyundai) là tần số, không phải họ model.
const familyTitle = (title) => String(title || "").replace(/^Datasheet:\s*/, "").split(/\s+[—–-]\s+/)[0].split(/[\s|,()]+/)
  .some((w) => w.includes("/") && (CAT.isCode(w) || w.split("/").some((x) => CAT.isCode(x))));
// Chỉ mục một lần: khoá động cơ → [{ s, n, ts: [[bảng, chỉ số]] }] các nguồn một-model của NCC hãng (luật chọn ở trên). `keys` = mọi
// khoá động cơ của danh mục (như partKeys của modelFacts: từ có "/" là model của danh mục thì giữ nguyên).
export function makerSourceIndex(suppliers, keys) {
  const idx = new Map();
  for (const s of (suppliers || []).filter((x) => x?.role === "engine_maker").sort((a, b) => cmp(a.id, b.id))) {
    const byN = new Map();
    (s.specTables || []).forEach((t, ti) => byN.set(t.n, [...(byN.get(t.n) || []), [t, ti]]));
    for (const [n, ts] of [...byN].sort((a, b) => a[0] - b[0])) {
      const ms = new Set();
      if (!ts.every(([t]) => { const m = titleModelKeys(t.title, keys); m.forEach((k) => ms.add(k)); return /^Datasheet: /.test(t.title || "") && !(t.header || []).length && m.length === 1; })) continue;
      if (ms.size !== 1 || ts.some(([t]) => familyTitle(t.title))) continue;
      const key = [...ms][0];
      if (keys.has(key)) idx.set(key, [...(idx.get(key) || []), { s, n, ts }]);
    }
  }
  return idx;
}
export function makerSourceUses(entries = [], uses = [], key = null, textOf = null) {
  const read = new Set(uses.map((u) => `${u.supplierId}|${u.table}`)), out = [];
  if (!textOf) return out;
  for (const { s, n, ts } of entries || []) {
    if (ts.some(([, ti]) => read.has(`${s.id}|${ti}`))) continue;
    const text = textOf(s.id, n);
    if (!text) continue;
    const have = new Set(ts.flatMap(([t]) => t.rows || [])), lines = text.split(/\r?\n/).map((l) => l.trim());
    const got = new Map(), put = (k, label, value, line, rule) => got.set(k, [...(got.get(k) || []), { label, value, line, rule }]);
    lines.forEach((l, i) => {
      const c = CAT.cellsOf(l);
      if (c.length !== 2 || have.has(l)) return;
      // Dòng tiêu đề cột của bảng công suất "| 1,500 RPM (50Hz) | 1,800 RPM (60Hz)" (HD Hyundai): hai tốc độ khác nhau, mỗi ô một tốc độ
      // kèm tần số; không nhãn → nhãn "Engine speed" để chuẩn hoá, raw = ô nguyên văn.
      const sp = /^\d,?\d{3}\s*RPM\s*\((?:50|60)\s*Hz\)$/i;
      if (c.every((x) => sp.test(String(x).trim())) && c[0] !== c[1]) { for (const x of c) put("speed", "Engine speed", String(x).trim(), l, "dong-toc-do"); return; }
      let label = String(c[0]), k = CAT.specKey(label), rule = "dong-nguon";
      const prev = lines[i - 1] || "";
      if (!k && prev && !prev.includes("|") && /[a-z]/i.test(prev) && prev.length <= 60) {
        const k2 = CAT.specKey(`${prev} ${label}`);
        if (k2) { k = k2; label = `${prev} ${label}`; rule = "nhan-vo-hai-hang"; }
      }
      if (!k) { const a = LABEL_ALIAS.find(([re]) => re.test(label)); if (a) { k = a[1]; rule = "nhan-khac"; } }
      if (!k || !SOURCE_ROW_KEYS.has(k) || CAT.SPEC[k]?.scope !== "engine") return;
      const v = String(c[1]).trim();
      if (!SOURCE_ROW_OK[k](v)) return;
      if (k === "disp" && /in\.3/i.test(v) && SN.normalize({ key: "disp", label, value: v }, { rows: [l] })?.num == null) return;
      put(k, label, v, l, rule);
    });
    lines.forEach((l, i) => {
      const m = l.replace(/^(?:\||l\t|l\s)\s*/, "").match(/^((?:12|24) volt) starter motor\b/i);
      if (m && [lines[i - 1], lines[i - 2]].some((p) => /electrical equipment/i.test(p || ""))) put("elecv", "starter motor", m[1], l, "dong-van-xuoi");
    });
    for (const [k, xs0] of [...got].sort((a, b) => cmp(a[0], b[0]))) {
      const xs = xs0.filter((x, i) => xs0.findIndex((y) => y.value === x.value) === i);
      // Hai tốc độ của dòng tiêu đề cột (cùng một dòng): mỗi tốc độ một mục. Mọi khoá khác: một giá trị một tờ.
      if (k === "speed" ? !(xs.length === 2 && xs.every((x) => x.rule === "dong-toc-do" && x.line === xs[0].line)) : new Set(xs.map((x) => x.value.toLowerCase())).size !== 1) continue;
      for (const x of k === "speed" ? xs : [xs[0]]) {
        if (k === "cyl") {
          const norm = SN.normalizeRecord({ specs: [{ key: "cyl", label: x.label, value: x.value }] }, [x.line]);
          for (const l of lines) { const c = CAT.cellsOf(l); if (c.length !== 2) continue; const kk = CAT.specKey(c[0]); if (kk === "bore" || kk === "disp") norm.push(...SN.normalizeRecord({ specs: [{ key: kk, label: c[0], value: c[1] }] }, [l])); }
          if (SN.selfCheck(norm)?.bad) continue;
        }
        // `table: null`: dòng không có trong bảng nào (như số brochure), src chỉ trỏ tệp nguồn n; raw nằm nguyên văn trong tệp đó.
        out.push({ kind: "engine", supplierId: s.id, n, table: null, row: null, model: null, line: x.line, specs: [{ key: k, label: x.label, value: x.value }], makerSheet: true, sourceRow: x.rule });
      }
    }
  }
  return out;
}
// (1c) Fact của BẢNG NHIỀU MODEL và TRANG SERIES của hãng (so-hang-tiep C, điều phối 15/12/2026): modelFacts (Gợi ý cấu hình) đã gắn
// cho model các số của bảng ngang (Yuchai "| Model | YCMK10350-G30 | …" + hàng "| Displacement (L) | 10.34 | …", makerAcrossFacts,
// cột `across`), bảng dòng máy (Weichai "| Engine Model | Displacement (L) | …", mỗi hàng một model) và trang series (Baudouin "6M21 -
// PowerKit": "| Cylinders: 6" của các model trang đó liệt kê), nhưng makerSheetUses chỉ nhận tờ "Datasheet:" không dòng tiêu đề cột →
// màn nói "Không có thông tin chính thức từ hãng". Đọc lại ĐÚNG fact đó (không bộ đọc bảng mới) vào Bag riêng (`ext`), mỗi fact phải:
//   - của NCC hãng của model (isPartMaker), không phải công suất (RATED_KEYS, đã có makerPowerItems), không phải cặp hằng số
//     (`makerConst`), bảng chưa có trong e.uses và không phải tờ "Datasheet:" không tiêu đề cột (makerSheetUses đọc);
//   - bảng ngang: dòng tiêu đề "Model | …", ô ở `cells.length − số model + across` CHỨA đúng chữ fact; bảng dòng máy: hàng có ô là model
//     này, cột tiêu đề đúng nhãn fact, ô đó chứa chữ fact; trang series: dòng chứa chữ fact;
//   - NCC không trong FACT_SKIP: perkins-wuxi, hanma-tech (bảng PDF chữ in đôi), jichai (bảng danh mục lệch cột "Cylinders = 750"),
//     quanchai (trang series lệch cột) — để riêng, không đoán (điều phối 15/12/2026).
export const FACT_SKIP = new Set(["perkins-wuxi", "hanma-tech", "jichai", "quanchai"]);
export function makerFactUses(e, facts, byId, uses = []) {
  const read = new Set(uses.map((u) => `${u.supplierId}|${u.table}`)), out = [], seen = new Set(), key = e.key;
  for (const f of facts || []) {
    const s = byId.get(f.supplierId);
    if (s?.role !== "engine_maker" || FACT_SKIP.has(s.id) || RATED_KEYS.has(f.key) || f.makerConst || !byKey.engine[f.key]) continue;
    if (!isPartMaker("engine", e, s)) continue;
    const tis = (s.specTables || []).map((t, i) => [t, i]).filter(([t]) => t.n === f.n && (t.rows || []).includes(f.line));
    if (!tis.length) continue;
    const [t, ti] = tis.find(([x]) => titleModelKeys(x.title, new Set([key])).includes(key)) || tis[0];
    if (read.has(`${s.id}|${ti}`) || (/^Datasheet: /.test(t.title || "") && !(t.header || []).length)) continue;
    const v = String(f.value ?? "").trim();
    if (!v || (ENGINE_NUM_KEYS.has(f.key) && (!/^\d/.test(v) || SAE_GRADE.test(v)))) continue;
    const c = CAT.cellsOf(f.line), head = CAT.cellsOf((t.header || [])[0] || "");
    let kind;
    if (f.across != null && /^model$/i.test(head[0] || "")) {
      const cell = c.length - (head.length - 1) + f.across;
      if (!String(c[cell] ?? "").includes(v)) continue;
      kind = "bang-ngang";
    } else if ((t.header || []).length) {
      const j = head.findIndex((h) => NFKC(h) === NFKC(f.label));
      if (j < 0 || head.length !== c.length || !String(c[j] ?? "").includes(v) || !c.some((x) => CAT.keyOf(x) === key)) continue;
      kind = "bang-dong";
    } else {
      if (!String(f.line).includes(v)) continue;
      kind = "trang-series";
    }
    const sig = `${s.id}|${f.n}|${f.key}|${v}`;
    if (seen.has(sig)) continue;
    seen.add(sig);
    // `line` null: hàng bảng ngang chứa ô của MỌI model; ô sau ô fact là của model khác, không được ghép (nextCellOf của trường enum).
    out.push({ kind: "engine", supplierId: s.id, n: f.n, table: ti, row: t.rows.indexOf(f.line), model: null, line: null, factLine: f.line, specs: [{ key: f.key, label: f.label, value: f.value }], makerSheet: true, factRow: kind });
  }
  return out;
}
// (2) Công suất cơ của động cơ (kWm / kW cơ; không bao giờ kWe / kVA của tổ máy) → [{ r, src }] cho Bag.add("power_kwm", …) TRƯỚC
// moveEnginePower. cond: rating (prime / standby: Prime, PRP → prime; Standby, ESP → standby — như ratedPower / brochureRatings;
// COP / DCP / continuous không là prime / standby, không ghi), rpm và hz CHỈ khi nguồn in, output "gross" / "net" khi nguồn in
// (khoá `output`, không dùng `basis`: `basis` là gross / net của KHỐI LƯỢNG ở web/to-may.js).
// Ba nguồn, mỗi nguồn một luật chặt:
//   a. fact engPrime / engStandby (ratedFacts) của NCC hãng: dòng tờ hãng "Net engine prime power kWm, 60 Hz / 1800 rpm | 344 kWm /
//      1800 rpm" (Volvo Penta), hàng bảng ngang Yuchai "PRP/Speed(kW/rpm) | 441/1500 …" (cột đúng model, makerAcrossFacts).
//   b. hàng bảng nhiều model có MỘT dòng tiêu đề cột (dòng catalog e.uses của NCC hãng, ô đầu là model này): cột "Prime kWm" /
//      "Standby kWm" / "ESP kWm" / "PRP kWm", hay cột "Gross kW (hp)" / "Net kW (hp)" / "Gross kWm" / "Net kWm" khi một cột của hàng ghi
//      đúng "Prime" / "Standby" / "Prime Power" / "Standby Power" (Perkins "Type of operation", ElectropaK 403D-15G); tốc độ = ô cột "Speed rpm" của hàng; tần số = "(50Hz)" / "(60Hz)" duy nhất trong tiêu đề bảng.
//      Bảng nhiều dòng tiêu đề (Baudouin series: dòng mức / đơn vị / tần số lệch cột) không đọc.
//   c. brochure / rating card của hãng (sourceRatings().eng, nguồn 7001–7999, brochureRatings): mức, kW, gross của bản ghi; đơn vị theo
//      dòng đơn vị của bảng (chỉ kWm hoặc chỉ kW cơ, lẫn cả hai thì bỏ); rpm / Hz chỉ khi chữ đó có trong các dòng của bản ghi.
const ROW_RATING = { prime: "prime", prp: "prime", standby: "standby", esp: "standby", "prime power": "prime", "standby power": "standby" };
const POWER_COL = /^(prime|standby|esp|prp)\s+kwm$/i, BASIS_COL = /^(gross|net)\s+kwm?\b(?!e)/i;
const numCell = (s) => { const m = String(s ?? "").trim().match(/^(\d+(?:\.\d+)?)(?:\s*\(\d+(?:\.\d+)?\))?$/); return m ? Number(m[1]) : null; };
const basisOf = (s) => (/\bgross\b/i.test(s) ? "gross" : /\bnett?\b/i.test(s) ? "net" : null);
const powerR = ({ kw, unit, rating, rpm = null, hz = null, basis = null, raw }) => ({ value: kw, unit, cond: { rating, ...(rpm ? { rpm } : {}), ...(hz ? { hz } : {}), ...(basis ? { output: basis } : {}) }, missing: [], raw, rules: ["to-hang-cong-suat"] });
export function makerPowerItems(e, facts, byId, engRatings = []) {
  const out = [], isMk = (id) => isPartMaker("engine", e, byId.get(id));
  // a. ratedFacts
  for (const f of facts || []) {
    if ((f.key !== RATED_KEY.prime && f.key !== RATED_KEY.standby) || !isMk(f.supplierId) || !(f.kW > 0)) continue;
    // Nhiều bảng cùng nguồn n chứa cùng dòng (Volvo Penta n1011: mỗi model một bảng, TAD1344GE-B và TAD1345GE-B cùng số): bảng có tiêu đề
    // ghi model này trước, như makerSheetUses.
    const s = byId.get(f.supplierId), has = (t) => t.n === f.n && (t.rows || []).includes(f.line);
    const own = (s.specTables || []).findIndex((t) => has(t) && titleModelKeys(t.title, new Set([e.key])).includes(e.key)), ti = own >= 0 ? own : (s.specTables || []).findIndex(has);
    if (ti < 0) continue;
    const text = `${f.label} | ${f.value}`, rating = f.key === RATED_KEY.prime ? "prime" : "standby";
    // Đơn vị: "kWm" khi nhãn / ô ghi chữ kWm, còn lại kW (ratedPower chỉ nhận chữ kW).
    const unit = /kwm/i.test(text) ? "kWm" : "kW";
    const hz = (text.match(/\b(50|60)\s*Hz\b/gi) || []).map((x) => Number(x.slice(0, 2)));
    // Bảng ngang (makerAcrossFacts A, tiêu đề "Model | <mã> | …"): `across` là cột model, ô nguồn ở vị trí c.length − số model + cột;
    // ô đó phải đúng là chữ của fact. Bảng dòng máy (B) và tờ: ô = f.value.
    const t = s.specTables[ti], h0 = CAT.cellsOf((t.header || [])[0] || ""), c = CAT.cellsOf(f.line);
    const cell = f.across != null && /^model$/i.test(h0[0] || "") ? c.length - (h0.length - 1) + f.across : null;
    if (cell != null && String(c[cell] ?? "").trim() !== String(f.value).trim()) continue;
    // Dòng tờ (không phải bảng ngang): đúng hai ô "nhãn | số", và tờ không phải tờ của một họ model (tiêu đề có "/" sau mã, như makerExtUses).
    if (f.across == null && (c.length !== 2 || /\S\/\S/.test(String(t.title).replace(/^Datasheet:\s*/, "").split(/\s+[—–-]\s+/)[0]))) continue;
    out.push({ r: powerR({ kw: f.kW, unit, rating, rpm: f.rpm && String(f.value).includes(String(f.rpm)) ? f.rpm : null, hz: new Set(hz).size === 1 ? hz[0] : null, basis: basisOf(f.label), raw: f.value }),
      src: { supplierId: s.id, n: f.n, table: ti, row: t.rows.indexOf(f.line) }, line: f.line, cell, label: f.label });
  }
  // b. hàng bảng một dòng tiêu đề
  for (const u of e.uses) {
    if (!isMk(u.supplierId) || (u.header || []).length !== 1 || !u.line) continue;
    const head = CAT.cellsOf(u.header[0]), cells = CAT.cellsOf(u.line);
    if (head.length !== cells.length || CAT.keyOf(cells[0]) !== e.key) continue;
    const hzs = [...String(u.title || "").matchAll(/\((50|60)\s*Hz\)/gi)].map((m) => Number(m[1])), hz = hzs.length === 1 ? hzs[0] : null;
    const si = head.findIndex((h) => /^speed\b.*\brpm$|^rpm$/i.test(h)), rpm = si > 0 && /^\d{3,4}$/.test(cells[si]) ? Number(cells[si]) : null;
    const rowRating = cells.map((c) => ROW_RATING[String(c).trim().toLowerCase()]).filter(Boolean);
    head.forEach((h, j) => {
      const kw = numCell(cells[j]);
      if (j === 0 || kw == null) return;
      const pm = h.match(POWER_COL), bm = h.match(BASIS_COL);
      const rating = pm ? ROW_RATING[pm[1].toLowerCase()] : bm && rowRating.length === 1 && !/^(prime|standby)$/i.test(h) ? rowRating[0] : null;
      if (!rating) return;
      out.push({ r: powerR({ kw, unit: /kwm/i.test(h) ? "kWm" : "kW", rating, rpm, hz, basis: basisOf(h), raw: cells[j] }), src: { supplierId: u.supplierId, n: u.n ?? null, table: u.table ?? null, row: u.row ?? null }, line: u.line });
    });
  }
  // c. brochure
  for (const r of engRatings || []) {
    if (!r.brochure || !r.maker || !isMk(r.supplierId) || !(r.kW > 0) || !(r.key === RATED_KEY.prime || r.key === RATED_KEY.standby)) continue;
    // Dòng model phải ghi ĐÚNG mã này (một từ của dòng có khoá = khoá động cơ): "4M06GT20/5a" (Baudouin 7007) không phải "4M06GT20/5".
    if (!String(r.line || "").split(/\s+/).some((w) => CAT.keyOf(w) === e.key)) continue;
    const lines = (r.lines || []).map(String), all = lines.join("\n");
    // Đơn vị: chữ của các dòng tiêu đề (mọi dòng của bản ghi trừ dòng model): có "kWm" và không có từ "kW" trơn → kWm; ngược lại → kW.
    const words = lines.filter((l) => l.trim() !== String(r.line).trim()).flatMap((l) => l.trim().split(/\s+/));
    const kwm = words.some((x) => /^kWm$/i.test(x)), kw = words.some((x) => /^kW$/i.test(x));
    if (kwm === kw) continue;
    const hz = r.hz && new RegExp(`(^|\\D)${r.hz}\\s*Hz`, "i").test(all) ? r.hz : null;
    const rpm = r.rpm && new RegExp(`(^|\\D)${r.rpm}(\\D|$)`).test(all) ? r.rpm : null;
    // Ô nguồn: số kW đúng như in trên dòng model.
    const raw = new RegExp(`(^|\\s)${String(r.kW).replace(".", "\\.")}(\\s|$)`).test(r.line) ? String(r.kW) : null;
    if (!raw) continue;
    out.push({ r: powerR({ kw: r.kW, unit: kwm ? "kWm" : "kW", rating: r.key === RATED_KEY.prime ? "prime" : "standby", rpm, hz, basis: r.label && /^Gross/.test(r.label) ? "gross" : /^Net/.test(r.label || "") ? "net" : null, raw }),
      src: { supplierId: r.supplierId, n: r.n, table: null, row: null }, line: r.line });
  }
  return out;
}

const groupsOf = (c) => {
  if (!c) return [];
  const g = Object.entries(CAT.COUNTRY_GROUP).filter(([, list]) => list.includes(c)).map(([k]) => k);
  if (c === "CN") g.push("cn");
  return g.sort();
};
function brandFields(bag, e) {
  const make = e.make || null;
  if (make) bag.add("brand", { value: make, unit: null, cond: null, missing: [], raw: make }, null);
  if (e.model) bag.add("model", { value: e.model, unit: null, cond: null, missing: [], raw: e.model }, null);
  // Engines only (ENGINE_COUNTRY, CN_MODEL through originOf). Alternator / controller: the maker's profile, step 4.
  // A make in NO_GROUP (Deutz) keeps its country and belongs to no group.
  const country = e.kind !== "engine" ? null : (make && CAT.ENGINE_COUNTRY[make]) || (CAT.originOf(e) === "cn" ? "CN" : null);
  if (country) bag.add("brand_country", { value: { country, groups: CAT.NO_GROUP.has(make) ? [] : groupsOf(country) }, unit: null, cond: null, missing: [], raw: make }, null);
  for (const at of CAT.madeOf(e).filter(Boolean).sort()) bag.add("made_in", { value: at, unit: null, cond: null, missing: [], raw: null }, null);
}
// Ratings (ban-chuan-winding, Khoa duyệt 02/12/2026 "Ok"):
// - `winding`: cuộn dây của bảng / tờ (ratings.mjs: hàng "Winding" của Ratings Book, tiêu đề tờ riêng "PI044G - Winding 14"), null khi
//   nguồn không ghi; `winding_note` chỉ có khi nguồn ghi lời khuyên cho đúng cuộn dây / điện áp / tần số đó ("Winding 13/14 is the
//   recommended option for 380V (60Hz)"), chữ nguồn, không dùng để chọn hay bỏ dòng.
// - RATING_COPY_OVER: tờ hãng thắng bản chép của NCC khác, CHỈ các cặp liệt kê (không luật chung): dòng của bản chép mà cùng điều
//   kiện với một dòng tờ hãng và khác kVA / kW thì bỏ; dòng bản chép không có dòng tờ hãng cùng điều kiện, hay cùng số, giữ.
// - Gộp làm tròn: hai dòng cùng điều kiện (tần số, điện áp, pha, chế độ, cách nối, cấp nhiệt, cuộn dây chung ít nhất một số), cùng kVA,
//   kW lệch ≤ 1 % (so với số lớn hơn): bỏ dòng có kW ghi ÍT chữ số hơn (đếm chữ số nguồn ghi: `kWText` của tờ Stamford, "409.6" > "410");
//   ghi cùng số chữ số thì giữ số của Ratings Book n2001 (`RATING_BOOK`), không có Ratings Book thì giữ cả hai (Khoa chốt 02/12/2026).
//   KHÔNG gộp khi dòng bị bỏ có hiệu suất mà dòng giữ không có (Khoa chốt 02/12/2026: giữ số hiệu suất có nguồn; hai dòng ở lại
//   thành nhóm "cùng điều kiện, khác số"; gồm HCI634K 904 ↔ 908.0).
// - `raw`: dòng model của Ratings Book (phần tử cuối của `lines`, bắt đầu bằng tên model) khi có; còn lại dòng đầu tiên chứa số kVA.
export const RATING_COPY_OVER = [
  { copy: { id: "gfe-power", n: [1025] }, maker: { id: "leroy-somer-fuzhou", n: [1018, 1020] },
    quote: "TAL046 - TAL047 - TAL049 Elec Mech Data.pdf", at: "Khoa 02/12/2026",
    why: "gfe-power 1025 là bản chép trên Shopify của tờ Leroy-Somer TAL046 / 047 / 049; leroy-somer-fuzhou 1018 / 1020 là tờ hãng (leroy-somer.com 5675 / 5677); 60 dòng cùng điều kiện khác số (điều tra L3 nhóm C2)" },
];
const wdgSet = (w) => (w == null ? null : /\(/.test(w) ? [w] : String(w).split("/"));
// Hai cuộn dây cùng điều kiện: một bên không ghi, hoặc chung ít nhất một số ("311" và "311/312/12", "14" và "13/14").
export const windingMeets = (a, b) => { const x = wdgSet(a), y = wdgSet(b); return !x || !y || x.some((w) => y.includes(w)); };
const ratingCond = (x) => stable([x.hz ?? null, x.volt ?? null, x.phase ?? null, x.duty == null ? null : /standb/i.test(x.duty) ? "standby" : "continuous", x.conn ?? null, x.rise ?? null]);
const digitsOf = (x) => (String(x.kWText ?? x.kW).match(/\d/g) || []).length;
// Ratings Book của Stamford (stamford-avk-china n2001): hoà chữ số thì giữ số của nó (Khoa chốt 02/12/2026).
export const RATING_BOOK = { id: "stamford-avk-china", n: 2001 };
const isBook = (x) => x.supplierId === RATING_BOOK.id && x.n === RATING_BOOK.n;
export function ratingRows(list) {
  const rows = (list || []).slice();
  const inPair = (x, side) => side.id === x.supplierId && side.n.includes(x.n);
  const copyDrop = new Set();
  for (const p of RATING_COPY_OVER) for (const x of rows) if (inPair(x, p.copy)) {
    if (rows.some((y) => inPair(y, p.maker) && ratingCond(y) === ratingCond(x) && windingMeets(y.winding, x.winding) && (y.kVA !== x.kVA || y.kW !== x.kW))) copyDrop.add(x);
  }
  const left = rows.filter((x) => !copyDrop.has(x));
  const roundDrop = new Set();
  for (const x of left) {
    if (x.kVA == null || x.kW == null) continue;
    if (left.some((y) => y !== x && y.kVA === x.kVA && y.kW != null && y.kW !== x.kW && ratingCond(y) === ratingCond(x) && windingMeets(y.winding, x.winding)
      && Math.abs(y.kW - x.kW) <= 0.01 * Math.max(y.kW, x.kW)
      && (digitsOf(y) > digitsOf(x) || (digitsOf(y) === digitsOf(x) && isBook(y) && !isBook(x)))
      && !(x.eff != null && y.eff == null))) roundDrop.add(x);
  }
  return { rows: left.filter((x) => !roundDrop.has(x)), copyDrop: [...copyDrop], roundDrop: [...roundDrop] };
}
// Số cực / tốc độ của tờ đầu phát (so-cuc-dau-phat, điều phối 08/12/2026; chưa nối Gợi ý). Theo TỪNG dòng định mức `rows` của
// một model, chữ tờ của dòng (`textOf(supplierId, n)`):
// - tốc độ (`rpm` của dòng ratings): cụm "tần số + tốc độ" (hzSpeeds) trong CHÍNH `lines` của dòng, đúng tần số của dòng, đúng một
//   số; dòng không mang cụm nào thì cả tờ ghi đúng một tốc độ cho tần số đó (Firstall "50Hz @ 1500rpm/ 60Hz @ 1800rpm"). Hai số
//   (Ratings Book: 50Hz/1000, /1500, /3000 rpm ở các bảng khác) → không ghi.
// - số cực (trường `poles`): dòng mục của bảng Ratings Book ("4 POLE Three Phase", rowPoles); không thì cả tờ ghi đúng MỘT số
//   (sheetPoles; tờ ghi 2, 4, 6 → không ghi).
// - Tờ ghi cả hai mà lệch n = 120 f / p (conversions rpm_from_poles, chỉ để KIỂM, không sinh số): Shangyan "GR180 4-Pole …" với
//   "50Hz (3000rpm)", "GR160 2-Pole …" với "50Hz (1500rpm)", Ratings Book "4 POLE High Voltage" với "60Hz/1500rpm" → bỏ cả tốc độ
//   lẫn số cực của tờ (số cực của bảng: của dòng đó). Không đoán bên nào đúng.
// Trả { speed: Map dòng → { rpm, line }, poles: [{ value, lines, supplierId, n }], conflicts: [...] }.
const CONV = globalThis.GenbidConversions;
const rpmOf = (hz, poles) => CONV.FORMULAS.rpm_from_poles.calc({ f_Hz: hz, poles });
export function speedPolesOf(rows, textOf) {
  const speed = new Map(), poles = [], conflicts = [];
  const bySheet = new Map();
  for (const x of rows || []) { const k = `${x.supplierId}|${x.n}`; bySheet.set(k, [...(bySheet.get(k) || []), x]); }
  for (const [k, list] of bySheet) {
    const { supplierId, n } = list[0];
    const text = textOf(supplierId, n) || "";
    const sheetSp = hzSpeeds(text.split("\n"));
    const pl = sheetPoles(text), plVals = [...new Set(pl.map((p) => p.value))];
    const sheetPl = plVals.length === 1 ? pl.find((p) => p.lines.length === 1 && /^\|/.test(p.lines[0].trim())) || pl[0] : null;
    let sheetBad = false;
    const mine = new Map(), rowPl = new Map();
    for (const x of list) {
      const own = hzSpeeds(x.lines).filter((s) => s.hz === x.hz), ownR = [...new Set(own.map((s) => s.rpm))];
      const all = sheetSp.filter((s) => s.hz === x.hz), allR = [...new Set(all.map((s) => s.rpm))];
      const sp = x.hz == null ? null : ownR.length === 1 ? own[0] : !own.length && allR.length === 1 ? all[0] : null;
      const rp = rowPoles(x.lines), p = rp || sheetPl;
      if (sp && p && rpmOf(x.hz, p.value) !== sp.rpm) {
        conflicts.push({ key: k, model: x.model, hz: x.hz, rpm: sp.rpm, poles: p.value, rpmLine: sp.line, polesLines: p.lines, scope: rp ? "row" : "sheet" });
        if (!rp) sheetBad = true;
        continue;
      }
      if (sp) mine.set(x, { rpm: sp.rpm, line: sp.line });
      if (rp) rowPl.set(x, rp);
    }
    if (sheetBad) continue;
    for (const [x, s] of mine) speed.set(x, s);
    const seen = new Set();
    for (const p of [...rowPl.values(), ...(sheetPl && list.some((x) => !rowPl.has(x)) ? [sheetPl] : [])]) {
      const id = stable([p.value, p.lines]);
      if (!seen.has(id)) { seen.add(id); poles.push({ ...p, supplierId, n }); }
    }
  }
  return { speed, poles, conflicts };
}
function addRatings(bag, list, attrs, report, textOf) {
  const kept = ratingRows(list);
  if (report) for (const k of ["copyDrop", "roundDrop"]) report[k].push(...kept[k].map((x) => ({ key: report.key, ...x })));
  const sp = textOf ? speedPolesOf(kept.rows, textOf) : { speed: new Map(), poles: [], conflicts: [] };
  if (report?.conflicts) report.conflicts.push(...sp.conflicts.map((c) => ({ ...c, docKey: report.key })));
  for (const p of sp.poles) bag.add("poles", { value: p.value, unit: null, cond: null, missing: [], raw: p.lines.join("\n") }, { supplierId: p.supplierId, n: p.n, table: null, row: null });
  const items = kept.rows.map((x) => {
    const last = (x.lines || []).at(-1), modelLine = last != null && String(last).trim().startsWith(x.model) && String(last).includes(String(x.kVA));
    const raw = modelLine ? last : (x.lines || []).find((l) => String(l).includes(String(x.kVA))) || null;
    const value = { voltage: x.volt ?? null, connection: x.conn ?? null, phases: x.phase ?? null, hz: x.hz ?? null, duty: x.duty == null ? null : /standb/i.test(x.duty) ? "standby" : "continuous", // tờ không ghi chế độ (Linz cấp H / F, Firstall): để trống
      insulation_rise: x.rise ?? null, kva: x.kVA ?? null, kw: x.kW ?? null, efficiency_pct: x.eff ?? null, winding: x.winding ?? null };
    if (x.windingNote) value.winding_note = x.windingNote;
    return { x, raw, value, key: stable(value) };
  });
  // Tốc độ theo dòng ĐÃ GỘP (cùng giá trị từ nhiều tờ là một dòng): các tờ ghi tốc độ cùng một số → ghi số đó, dòng nguyên văn của
  // tờ đứng đầu (thứ tự NCC, số nguồn như `src` của Bag); tờ không ghi không cản; hai số khác nhau → không ghi (báo `rpmSplit`).
  const rpmBy = new Map();
  for (const it of items) { const s = sp.speed.get(it.x); if (s) rpmBy.set(it.key, [...(rpmBy.get(it.key) || []), { ...s, src: { supplierId: it.x.supplierId, n: it.x.n }, pos: stable([it.x.supplierId, it.x.n]) }]); }
  for (const it of items) {
    const ss = rpmBy.get(it.key), rpms = ss ? [...new Set(ss.map((s) => s.rpm))] : [];
    // `rpm_src`: tờ của `rpm_raw` (có thể khác `src` của dòng khi dòng gộp từ tờ không ghi tốc độ).
    if (rpms.length === 1) { const s = ss.slice().sort((a, b) => cmp(a.pos, b.pos))[0]; it.value.rpm = s.rpm; it.value.rpm_raw = s.line; it.value.rpm_src = s.src; }
    else if (rpms.length > 1 && report?.conflicts) report.conflicts.push({ docKey: report.key, rpmSplit: rpms, value: it.key });
    bag.add("ratings", { value: it.value, unit: null, cond: null, missing: [], raw: it.raw }, { supplierId: it.x.supplierId, n: it.x.n, table: null, row: null });
  }
  for (const a of attrs || []) if (a.key === "insulation" && typeof a.value === "string") {
    bag.add("insulation", { value: a.value, unit: null, cond: null, missing: [], raw: (a.lines || [])[0] ?? null }, { supplierId: a.supplierId, n: a.n, table: null, row: null });
  }
}
const size = (d) => Buffer.byteLength(stable(d));

// ---------- Giá trị một nguồn internet ----------
// ONE_SOURCE_FILE, readOneSource, oneSourcePick: in one-source-rules.mjs since one-source-4 (config-bot uses the same pick).
export { ONE_SOURCE_FILE, readOneSource, oneSourcePick };
// One bản ghi as a value of the standard: its own line (never joined with a supplier's value, even the same figure), with the
// mark `origin: "one-source"`, `src` = the bản ghi id + url + level, `raw` = its first quote, `suppliers: 0` (no supplier wrote
// it, so it sorts after every supplier's value). `missing` as for a supplier value read without the normalizer: the unit the
// field has and the conditions it asks for, when the bản ghi does not give them.
export function oneSourceItem(rec, f) {
  const missing = [];
  if (f.unit && !rec.unit) missing.push("unit");
  for (const c of f.cond || []) if (rec.cond?.[c] == null) missing.push(c);
  const o = { value: rec.value };
  if (rec.unit) o.unit = rec.unit;
  if (rec.cond && Object.keys(rec.cond).length) o.cond = rec.cond;
  if (missing.length) o.missing = missing.sort();
  o.raw = (rec.quote || [])[0] ?? null;
  o.src = { oneSource: rec.id, url: rec.url, level: rec.level };
  o.origin = "one-source";
  o.suppliers = 0;
  return o;
}
// Kiểm chéo giá trị một nguồn của bản chuẩn (spec-standard-check.mjs, test): chúng không đi qua `audit` (không phải dòng
// catalog), nên kiểm riêng: bản ghi `src.oneSource` có trong one-source.json, cùng part / key / field / value / unit / cond /
// url / level, `raw` = câu trích đầu và nằm NGUYÊN VĂN (norm của verify.mjs) trong tệp nguồn của bản ghi; doc không có hai
// giá trị cùng một bản ghi. readSource(file) → chữ | null, file tính từ suppliers/. Trả về { checked, bad: [{ id, why }] }.
export function checkOneSourceValues(docs, records, readSource) {
  const byId = new Map((records || []).map((r) => [r.id, r]));
  const out = { checked: 0, bad: [] }, seen = new Set();
  const flat = norm;
  for (const d of docs) {
    if (d.part === "genset") { for (const m of Object.values(d.models)) for (const items of Object.values(m.fields)) if (items.some((x) => x.origin === "one-source")) out.bad.push({ id: d.id, why: "giá trị một nguồn ở doc tổ máy" }); continue; }
    for (const [fid, items] of Object.entries(d.fields)) for (const it of items) {
      if (it.origin !== "one-source" && it.src?.oneSource == null) continue;
      out.checked++;
      const bad = (why) => out.bad.push({ id: `${d.id} ${fid} ${it.src?.oneSource ?? "?"}`, why });
      const rec = byId.get(it.src?.oneSource);
      if (it.origin !== "one-source" || !rec) { bad(rec ? "thiếu origin one-source" : "không có bản ghi này trong one-source.json"); continue; }
      if (seen.has(rec.id)) bad("bản ghi hiện hai lần");
      seen.add(rec.id);
      if (rec.part !== d.part || rec.key !== d.key || rec.field !== fid) bad(`bản ghi là ${rec.part}:${rec.key} ${rec.field}`);
      if (stable(it.value) !== stable(rec.value) || (it.unit ?? null) !== (rec.unit ?? null) || stable(it.cond ?? null) !== stable(rec.cond && Object.keys(rec.cond).length ? rec.cond : null)) bad("value / unit / cond khác bản ghi");
      if (it.src.url !== rec.url || it.src.level !== rec.level) bad("url / level khác bản ghi");
      if (it.suppliers !== 0) bad(`suppliers ${it.suppliers}, phải là 0`);
      if (it.raw !== (rec.quote || [])[0]) bad("raw khác câu trích đầu của bản ghi");
      const text = readSource(rec.file);
      if (text == null) bad(`thiếu tệp nguồn ${rec.file}`);
      else if (!it.raw || !flat(text).includes(flat(it.raw))) bad(`raw không nằm nguyên văn trong ${rec.file}`);
    }
  }
  return out;
}
function addOneSource(fields, picked) {
  const items = picked.map((x) => ({ fid: x.f.id, it: oneSourceItem(x.rec, x.f) }))
    .sort((a, b) => cmp(a.fid, b.fid) || cmp(stable(a.it.value), stable(b.it.value)) || cmp(stable(a.it.cond), stable(b.it.cond)) || cmp(a.it.src.oneSource, b.it.src.oneSource));
  for (const { fid, it } of items) (fields[fid] ||= []).push(it);
  // Keys stay sorted, as Bag.fields() gives them.
  const out = {};
  for (const k of Object.keys(fields).sort()) out[k] = fields[k];
  return out;
}

// Cờ "có tờ của hãng ghi" (Q2 của bước 5, Khoa duyệt 30/11/2026): `maker: true` khi một NCC của `ids` là HÃNG của chính
// phần đó: role engine_maker / alternator_maker / controller_maker đúng loại của doc, VÀ model chưa rõ hãng (`make` rỗng,
// Khoa 30/11/2026) hoặc hãng của model có trong tên / thương hiệu / id của NCC (cùng luật `isEngineMakerOf` của config-bot,
// luật A; dấu "-" trong tên hãng coi như dấu cách: "Leroy-Somer" ↔ leroy-somer-fuzhou). NCC tổ máy / lắp ráp (kể cả bảng
// "Datasheet: …" họ lưu) và hãng ghi model ĐÃ RÕ là của hãng khác: không tính. Không có cờ = không có tờ của hãng (khoá chỉ
// ghi khi đúng, bớt dung lượng).
const MAKER_ROLE = { engine: "engine_maker", alternator: "alternator_maker", controller: "controller_maker" };
export function isPartMaker(part, e, s) {
  if (!s || !MAKER_ROLE[part] || s.role !== MAKER_ROLE[part]) return false;
  const make = String(e?.make || "").replace(/[-_]+/g, " ");
  if (!make.split(" / ").some((m) => m.trim())) return true;
  // Hãng "hãng tự SX" của MODEL_MAKES (catalog.js) ghi bằng ĐÚNG tên tiếng Trung của NCC ("潍坊市长松柴油机有限责任公司",
  // "河南柴油机重工有限责任公司"): vẫn là hãng của chính NCC đó (trước khi có hãng, cờ có nhờ "chưa rõ hãng").
  if (s.names?.zh && make.split(" / ").some((m) => m.trim() === s.names.zh)) return true;
  return isEngineMakerOf({ make }, { ...s, role: "engine_maker" });
}
// Ngoại lệ TƯỜNG MINH của cờ `maker` (Khoa 01/12/2026, soát độc lập PR #1289; luật chung `isPartMaker` giữ nguyên): nguồn
// (NCC + số nguồn n + loại doc) mà NCC vai hãng nhưng trang là trang của THỨ KHÁC, nên giá trị đọc từ nguồn đó KHÔNG tính vào cờ
// (giá trị vẫn ở bản chuẩn và vẫn có `ids`; chỉ không có `maker`). Giá trị còn nguồn khác của NCC đó không bị loại thì vẫn có cờ.
// Thêm mục: mở nguồn `suppliers/sources/<id>/<n>.md`, dán dòng nguyên văn, ghi ngày Khoa chốt. Test `maker-exclude.test.mjs`.
export const MAKER_EXCLUDE = [
  { id: "shengdong-dongying", n: 101, part: "engine", rows: "1FC6 455-6, 1FC6 457-6, JFG700-6 … JFG2000-6 (6300 / 10500 V)",
    quote: "1FC6系列、JFG系列三相交流同步发电机", why: "bảng của tờ ĐẦU PHÁT (máy phát điện đồng bộ ba pha 1FC6 / JFG) bị đọc thành động cơ; NCC vai engine_maker nhưng đây không phải thông số động cơ của hãng" },
  { id: "cameo-power", n: 108, part: "engine", rows: "WP2.3D33E20",
    quote: "Engine Model | WP2.3D33E20 | WP2.3D40E200 | WP2.3D48E200", why: "trang tổ máy 30 kVA (\"30 Kva Diesel Generator\", SC-28WC): cột Engine Model là động cơ WP của hãng khác, không phải động cơ của cameo" },
  { id: "cameo-power", n: 110, part: "engine", rows: "D2203, D3300",
    quote: "Engine Model | D2203 | D1703 | D3300", why: "trang tổ máy 20 kVA (\"20kva Diesel Generator\", SC20JS): cột Engine Model là động cơ của hãng khác, không phải động cơ của cameo" },
];
const makerExcl = (part) => {
  const list = MAKER_EXCLUDE.filter((x) => x.part === part);
  return list.length ? (sid, n) => list.some((x) => x.id === sid && x.n === n) : null;
};
// `out` (Set, tuỳ chọn): nhận id các NCC hãng đã làm một mục có cờ (chỉ nguồn không bị loại). standardOf ghi tập này thành
// `makers` của doc động cơ (man-dong-co-chinh-hang, Khoa 14/12/2026): màn Thông số động cơ tách số của hãng khỏi số NCC, cả ở
// nhóm đường cũ (giá trị catalog chỉ có id NCC, không có cờ).
// "Số của hãng" trên màn Thông số động cơ (`makers` của doc; Khoa 14/12/2026 C2 man-dong-co-chinh-hang): CHỈ khi động cơ là
// động cơ của chính NCC đó. Hãng model khớp NCC (isPartMaker theo tên) → tính. Model CHƯA RÕ HÃNG mà NCC vai engine_maker ghi →
// chỉ tính khi nguồn của NCC cho thấy đó là động cơ họ tự sản xuất: danh sách TƯỜNG MINH dưới đây (NCC + số nguồn n cho số của
// model + tệp nguồn `src` chứa câu trích nguyên văn). Không có căn cứ (cameo-power: trang tổ máy không ghi hãng động cơ, chỉ hồ sơ
// công ty nói làm động cơ nhỏ; hanma-tech n2001: trang của Senci jssenci.com) → số NCC. Luật RIÊNG của `makers` (chỉ màn dùng): cờ
// `maker` của mục và isPartMaker ở chỗ khác không đổi. Test `dong-co-chinh-hang.test.mjs` kiểm câu trích trong tệp nguồn.
export const OWN_ENGINE = [
  { id: "weichai-power", n: [126], src: 1, quote: "The 12M33 series diesel generator set is a new generation of high power density generator sets independently developed by Weichai", why: "trang chính thức Weichai, dòng 12M33 do Weichai phát triển (12M33G14N0/6)" },
  { id: "weichai-power", n: [125], src: 125, quote: "The 16M33NG series is a new generation of high power density engines independently developed by Weichai", why: "trang chính thức Weichai, dòng 16M33 do Weichai phát triển (16M33G4N2/6, 16M33G6N0/5, 16M33G6N0/6, 16M33G6N2/5)" },
  { id: "ricardo-weifang", n: [101], src: 101, quote: "41KW Weifang Ricardo Engine K4100ZD_Weifang Ricardo Diesel Power", why: "trang sản phẩm động cơ của chính hãng (K4100ZD)" },
  { id: "ricardo-weifang", n: [106], src: 106, quote: "18KW Weifang Ricardo Engine 2110D_Weifang Ricardo Diesel Power", why: "trang sản phẩm động cơ của chính hãng (2110D)" },
  { id: "mwm", n: [1007], src: 1007, quote: "| Engine type | TCG 3016 V16", why: "tờ MWM TCG 3016 trên mwm.net (3016 V16)" },
  { id: "mwm", n: [1008], src: 1008, quote: "| 发动机型号 | TCG 3016 V16", why: "tờ MWM TCG 3016 bản tiếng Trung trên mwm.net (3016 V16)" },
  { id: "mwm", n: [1040], src: 1040, quote: "| Engine type | TCG 2020 | V12 K | V12 | V16 K | V16", why: "tờ MWM TCG 2020 trên mwm.net (V12 K, V12 K1)" },
  { id: "changsong-weifang", n: [102], src: 102, quote: "R6105系列固定动力用柴油机", why: "trang sản phẩm động cơ của chính hãng trên changsongpower.com (6105AZLG)" },
  { id: "yunnei-power", n: [102], src: 102, quote: "云内动力型号新能源动力总成（德润）_道路发动机_云南云内动力集团有限公司", why: "trang sản phẩm động cơ của chính hãng (D20, D25Pro)" },
  { id: "yunnei-power", n: [103], src: 103, quote: "云内动力型号汽油发动机_道路发动机_云南云内动力集团有限公司", why: "trang sản phẩm động cơ của chính hãng (G16MPI, G16MPIV/G16MPIH)" },
  { id: "yunnei-power", n: [104], src: 104, quote: "云内动力型号YN系列柴油发动机_道路发动机_云南云内动力集团有限公司", why: "trang sản phẩm động cơ của chính hãng (YN25PLUS…)" },
  { id: "yunnei-power", n: [105, 106], src: 105, quote: "云内动力型号DEV系列柴油发动机_道路发动机_云南云内动力集团有限公司", why: "trang sản phẩm động cơ của chính hãng (D30TCIF…, D40TCIF…)" },
  { id: "power-hf", n: [108], src: 108, quote: "R系列燃气发动机 - 燃气发动机 - 华丰动力股份有限公司--官网", why: "trang sản phẩm động cơ khí của chính hãng (PHF…)" },
  // so-hang-tiep B (điều phối 15/12/2026, luật Khoa "động cơ của chính NCC đó sản xuất thì là số của hãng"): số của 5 model này tới bản
  // chuẩn qua brochure n7001 (makerPowerItems, không qua e.uses) → căn cứ theo MODEL (`models`, khoá danh mục), mỗi model một dòng trích
  // nguyên văn của bảng "Emission -     Unregulated | Medium Speed" (`rows`). Các tổ máy NCC chào ghi "S12U-PTA" không ghi hãng.
  { id: "mitsubishi-engines", n: [7001], src: 7001, quote: "The Mitsubishi diesel and gas engine line up for power generation",
    models: ["S6UPTA", "S6U2PTA", "S8UPTA", "S12UPTA", "S16UPTA"],
    rows: ["S6U-PTA                    1259           1495           1214                             1442  1000    50", "S6U2-PTA                   1395           1657           1306                             1551  1000    50", "S8U-PTA                    1678           1993           1619                             1923  1000    50", "S12U-PTA                   2518           2990           2429                             2885  1000    50", "S16U-PTA                   3357           3986           3238                             3845  1000    50"],
    why: "brochure \"Engines for Power Generation\" của chính hãng (Mitsubishi Turbocharger and Engine Europe B.V.): dòng động cơ Mitsubishi, bảng Medium Speed ghi S6U-PTA, S6U2-PTA, S8U-PTA, S12U-PTA, S16U-PTA" },
];
// Căn cứ theo nguồn (`n`: NCC có dòng của model ở nguồn đó) hoặc theo model (`models`: số của model tới từ nguồn không vào e.uses, như
// brochure n7001 của Mitsubishi).
const ownEngine = (id, e) => OWN_ENGINE.some((x) => x.id === id && ((x.models || []).includes(e.key) || (e.uses || []).some((u) => u.supplierId === id && x.n.includes(u.n))));
// Trường động cơ không có `key` ở spec-fields.json mà màn hiện chung nhóm của khoá danh mục khác (GROUPS của web/spec-std.js).
const MAKER_KEY_EXTRA = { power_hp: "engPower", cyl_layout: "cyl" };
export function markMaker(fields, part, e, byId, out = null) {
  const memo = new Map(), isMaker = (id) => (memo.has(id) ? memo.get(id) : memo.set(id, isPartMaker(part, e, byId.get(id))).get(id));
  for (const items of Object.values(fields)) for (const it of items) {
    const ids = it._mk ?? it.ids; // `_mk`: chỉ nguồn không bị MAKER_EXCLUDE loại (Bag có `excl`)
    delete it._mk;
    if (ids?.some(isMaker)) { it.maker = true; if (out) for (const id of ids) if (isMaker(id)) out.add(id); }
    // `extMaker` (so-hang-tiep A): cờ `maker` CHỈ nhờ id `ext` (số tờ hãng mà Gợi ý không đọc). std-engine.mjs noExt bỏ cờ cùng với id
    // đó, để mục cũ (số xi lanh của NCC mà tờ hãng cũng ghi) tới bot y như trước.
    // Mục chỉ có id `ext` thì noExt bỏ cả mục, không cần cờ này.
    if (it.maker && Array.isArray(it.ext) && it.ext.length && ids.some((id) => !it.ext.includes(id)) && !ids.some((id) => !it.ext.includes(id) && isMaker(id))) it.extMaker = true;
  }
  return fields;
}

// K2 (luật 19/11/2026, dispVoters của config-bot): NCC chép chung một bảng mẫu (cùng ô kích thước tổ máy + cùng tập dung tích)
// là MỘT phiếu. Mục dung tích ghi `copy` = các nhóm (≥ 2 NCC, đủ thành viên, sắp xếp) có thành viên trong `ids` của mục; bên
// đọc lấy NCC nhỏ nhất của nhóm làm người bỏ phiếu (như dispVoters). `votersOf()` → Map NCC → gốc nhóm; chỉ gọi khi ≥ 2 NCC.
export function markCopies(fields, votersOf) {
  const items = fields.displacement || [];
  if (new Set(items.flatMap((it) => it.ids || [])).size < 2) return fields;
  const groups = new Map();
  for (const [s, r] of votersOf()) groups.set(r, [...(groups.get(r) || []), s]);
  const multi = [...groups.values()].filter((g) => g.length > 1).map((g) => g.slice().sort(cmp));
  if (!multi.length) return fields;
  for (const it of items) {
    const ids = new Set(it.ids || []), gs = multi.filter((g) => g.some((s) => ids.has(s)));
    if (gs.length) it.copy = gs.sort((a, b) => cmp(a[0], b[0]));
  }
  return fields;
}

// standardOf(suppliers): every doc, sorted by id. engine / alternator / controller: one doc per model. genset: one doc per
// supplier (its models inside), so a supplier's change never rewrites another supplier's genset rows.
// opts.oneSource: the bản ghi of one-source.json (default: read the file); opts.oneSourceReport: an object filled with
// { records, used, skipped } (see oneSourcePick); opts.facts: modelFacts for the maker-sheet rule (default: computed);
// opts.ratingsReport: an object filled with { copyDrop: [dòng], roundDrop: [dòng] } of every alternator doc (see ratingRows).
// genset.phases = 1 theo ngoại lệ tường minh (sua-nho-1512-3 mục 2, Khoa 15/12/2026): MỘT danh sách cho cả bot và bản chuẩn,
// FGW_ONE_PHASE của config-bot.mjs (rowPhaseOf đã dùng). Thêm tờ thì thêm ở đó, kèm căn cứ.
export const STD_PHASE_ONE = (u) => fgwOnePhase(u);
export function standardOf(suppliers, opts = {}) {
  const rReport = opts.ratingsReport ? Object.assign(opts.ratingsReport, { copyDrop: [], roundDrop: [], conflicts: [] }) : null;
  const list = (suppliers || []).filter((s) => s && s.status !== "incomplete").slice().sort((a, b) => cmp(a.id, b.id));
  const byId = new Map(list.map((s) => [s.id, s]));
  const built = opts.built || CAT.build(list);
  const rt = sourceRatings(list, opts.sourcesDir || path.join(ROOT, "sources"));
  // Chữ tờ đã lưu cho số cực / tốc độ (speedPolesOf), đọc một lần mỗi tệp.
  const texts = new Map(), srcDir = opts.sourcesDir || path.join(ROOT, "sources");
  const textOf = (id, n) => { const f = path.join(srcDir, String(id), `${n}.md`); if (!texts.has(f)) texts.set(f, fs.existsSync(f) ? fs.readFileSync(f, "utf8") : ""); return texts.get(f); };
  const rowsOf = (u) => byId.get(u.supplierId)?.specTables?.[u.table]?.rows;
  const audit = opts.audit;
  const docs = [];
  // modelFacts (luật tờ hãng của one-source; người bỏ phiếu dung tích K2) và bảng dòng: tính một lần, khi cần.
  let factsMemo = null, rowsMemo = null;
  // `stdKeys`: kể cả khoá chỉ của bản chuẩn (them-truong-chuan, 12/12/2026), mà fact của Gợi ý cấu hình bỏ.
  const factsOf = () => (factsMemo ||= opts.facts || modelFacts(built, list, { stdKeys: true })), rowsMap = () => (rowsMemo ||= rowsMapOf(list));
  let srcIdxMemo = null;
  const srcIdx = () => (srcIdxMemo ||= makerSourceIndex(list, new Set(built.engines.map((e) => e.key))));
  const oneRecords = opts.oneSource ?? readOneSource();
  const partList = { engine: built.engines, alternator: built.alternators, controller: built.controllers };
  const keysOf = Object.fromEntries(Object.entries(partList).map(([p, l]) => [p, new Set(l.map((e) => e.key))]));
  const one = oneSourcePick(oneRecords, {
    has: (part, key) => !!keysOf[part]?.has(key),
    makerCtx: () => ({ facts: factsOf(), altRatings: rt.alt, altAttrs: rt.attr, engRatings: rt.eng, suppliers: new Map((suppliers || []).filter(Boolean).map((s) => [s.id, { role: s.role }])) }),
  });
  const oneByDoc = new Map();
  for (const x of one.keep) { const id = `${x.rec.part}:${x.rec.key}`; oneByDoc.set(id, [...(oneByDoc.get(id) || []), x]); }
  if (opts.oneSourceReport) Object.assign(opts.oneSourceReport, { records: Array.isArray(oneRecords) ? oneRecords.length : 0, used: one.keep.length, docs: oneByDoc.size, skipped: one.skipped });
  // Chức năng bộ điều khiển từ datasheet hãng của chính model (controllers-features.mjs, PR G): chỉ vào trường chưa có giá trị.
  const ctl = opts.ctlFeatures ?? controllerFeatures(list);
  // Kết luận đọc manual BĐK (ctl-manual.mjs, comap-manual-ket-luan): SAU datasheet, chỉ thêm vào chỗ datasheet chưa ghi, khoá đúng model.
  const manual = manualIndex(list);
  // Tên NCC viết khác khoá của tờ ("LSA47.2M7/400KW", "DPC404F/TAL-A49-E", "ECO40-2L" ↔ "ECO40-2L/4"): cùng tờ như Gợi ý (ratingsFor).
  const altOf = (map, e) => map.get(e.key) || ratingsFor(map, e.model);
  for (const [part, entries] of [["engine", built.engines], ["alternator", built.alternators], ["controller", built.controllers]]) {
    for (const e of entries) {
      const bag = new Bag({ withIds: true, excl: makerExcl(part) });
      brandFields(bag, e);
      // K2: dòng tự mâu thuẫn hình học của động cơ (geoRows / useGeo của config-bot, CHÍNH hàm Gợi ý dùng); chỉ khi có cả hai loại.
      const geo = part === "engine" ? geoRows(e.uses, rowsMap()) : null, geoBoth = geo && geo.bad && geo.good ? geo : null;
      // C7 web-dot-6 (catalog.js PART_CELLS_OWN): cells of the set's lines (or of the other part's) are the row's, not this model's.
      // (on-ap-on-tan-sua C4: ô δU_st của tờ kaihua cũng `rowOnly`.)
      for (const u0 of e.uses) { const u = u0.specs?.some((x) => x.rowOnly) ? { ...u0, specs: u0.specs.filter((x) => !x.rowOnly) } : u0; if (u.specs?.length || u.encSpecs?.length) addSpecs(bag, part, u, rowsOf(u), audit, { key: e.key }, geoBoth ? geoBoth.of(null, u) : undefined); }
      // Loại tàu (may-tau-phan-loai, đề xuất chờ Khoa duyệt tên trường): CHỈ dòng `use: "marine"` (marine[] của hồ sơ NCC); dòng máy phát điện
      // không ghi trường, nên doc không có dòng tàu giữ y băm cũ.
      // raw null (như fuel): câu căn cứ nằm ở marine[] / tệp nguồn của trang, không ở dòng bảng mà src trỏ tới.
      if (part === "engine") for (const u of e.uses) if (u.use === "marine") bag.add("application", { value: "marine", unit: null, cond: null, missing: [], raw: null }, srcOf(u));
      // Tờ của hãng động cơ (makerSheetUses): bảng "Datasheet:" không có trong e.uses.
      if (part === "engine") for (const u of makerSheetUses(factsOf().get(`engine:${e.key}`), byId, e.uses, e.key)) addSpecs(bag, part, u, rowsOf(u), audit, { key: e.key });
      // Số tờ hãng Gợi ý không đọc (so-hang-con-thieu): tốc độ / nước làm mát của tờ một model, công suất cơ của hãng. Bag riêng, mục mang `ext`.
      const xbag = part === "engine" ? new Bag({ withIds: true, excl: makerExcl(part) }) : null;
      if (xbag) {
        for (const u of makerExtUses(factsOf().get(`engine:${e.key}`), byId, e.uses, e.key)) addSpecs(xbag, part, u, rowsOf(u), audit && ((x) => audit({ ...x, ext: true })), { key: e.key });
        // so-hang-tiep A: dòng tệp nguồn của tờ hãng mà bảng bỏ (makerSourceUses).
        // so-hang-tiep C: fact bảng nhiều model / trang series của hãng (makerFactUses).
        for (const u of makerFactUses(e, factsOf().get(`engine:${e.key}`), byId, e.uses)) addSpecs(xbag, part, u, [u.factLine], audit && ((x) => audit({ ...x, ext: true, factRow: u.factRow })), { key: e.key });
        for (const u of makerSourceUses(srcIdx().get(e.key), e.uses, e.key, textOf)) addSpecs(xbag, part, u, [u.line], audit && ((x) => audit({ ...x, ext: true, sourceRow: u.sourceRow })), { key: e.key });
        for (const x of makerPowerItems(e, factsOf().get(`engine:${e.key}`), byId, rt.eng.get(e.key))) { xbag.add("power_kwm", x.r, x.src); audit?.({ part, key: e.key, fid: "power_kwm", value: x.r.value, unit: x.r.unit, cond: x.r.cond, raw: x.r.raw, src: x.src, line: x.line ?? null, cell: x.cell ?? null, label: x.label ?? null, ext: true }); }
      }
      if (part === "alternator") addRatings(bag, altOf(rt.alt, e), altOf(rt.attr, e), rReport && { ...rReport, key: e.key }, textOf);
      let fields = bag.fields(xbag);
      if (part === "engine") moveEnginePower(fields);
      if (part === "engine") markCopies(fields, () => engineDispVoters(e, factsOf().get(`engine:${e.key}`) || [], byId, rowsMap()));
      if (part === "controller" && ctl.byModel.has(e.key)) fields = ctlFeatureFields(fields, ctl.byModel.get(e.key));
      if (part === "controller" && manual.has(e.key)) fields = manualFields(fields, manual.get(e.key));
      const makers = new Set();
      markMaker(fields, part, e, byId, makers);
      if (oneByDoc.has(`${part}:${e.key}`)) fields = addOneSource(fields, oneByDoc.get(`${part}:${e.key}`));
      const doc = { id: `${part}:${e.key}`, part, key: e.key, model: e.model, make: e.make || null, suppliers: [...e.suppliers].sort(), fields };
      // `makers`: id NCC hãng (cờ `maker`) của doc ĐỘNG CƠ; `makerKeys`: khoá danh mục (catalog.js, `key` của spec-fields.json) của
      // các trường có mục mang cờ, để màn biết tờ hãng có ghi một nhóm đường cũ mà màn chưa hiện số của tờ. Chỉ ghi khi có.
      // Model chưa rõ hãng: chỉ NCC có căn cứ tự sản xuất (OWN_ENGINE).
      if (part === "engine" && !String(e.make || "").split(" / ").some((m) => m.trim())) for (const id of [...makers]) if (!ownEngine(id, e)) makers.delete(id);
      if (part === "engine" && makers.size) {
        doc.makers = [...makers].sort(cmp);
        doc.makerKeys = [...new Set(Object.entries(fields).filter(([, items]) => items.some((it) => it.maker && (it.ids || []).some((id) => makers.has(id)))).map(([f]) => fieldOf.engine[f]?.key || MAKER_KEY_EXTRA[f]).filter(Boolean))].sort(cmp);
      }
      const unread = bag.unread();
      if (unread) doc.unread = unread;
      doc.hash = hashOf(doc);
      docs.push(doc);
    }
  }
  // Genset rows: the rows naming a set (engine / alternator records of the same row count once) + gensetsOf.
  // One set = supplier + model + ENGINE (to-may-tach-dong-co, Khoa 12/12/2026): the engine of a source row is the set of
  // engine-record keys (catalog keyOf, ways of writing already merged) read from that very row, sorted and joined by "+" ("" =
  // none). A model with 2+ different engine keys gets one set per key, key `<model>@<engine>`, its rows without an engine
  // `<model>@-`; a model with one (or no) engine key keeps the key `<model>` and its rows stay together, as before.
  // COPY of web/to-may.js configsOf (the Tổ máy tab): change both, run suppliers/tab-to-may-so.mjs.
  const rowIdOf = (u, name) => JSON.stringify([u.supplierId, u.n ?? null, u.table ?? null, u.row ?? null, name]);
  const rowEng = new Map(), byModel = new Map();
  for (const e of built.engines) for (const u of e.uses) {
    if (!u.genset) continue;
    const id = rowIdOf(u, u.genset);
    if (!rowEng.has(id)) rowEng.set(id, new Set());
    rowEng.get(id).add(e.key);
  }
  const engOf = (id) => (rowEng.has(id) ? [...rowEng.get(id)].sort().join("+") : "");
  // A sheet of a web row naming two engine codes (PDF câu 8 (d), catalog.js sheetConfigs: `cfgRow`) takes that web row's engines.
  // COPY of cfgRowId of web/to-may.js.
  const cfgIdOf = (u, name) => (u.cfgRow ? rowIdOf({ supplierId: u.supplierId, ...u.cfgRow }, u.cfgRow.name) : rowIdOf(u, name));
  for (const list of [built.engines, built.alternators, built.gensets]) for (const e of list) for (const u of e.uses) {
    const name = u.kind === "genset" ? u.model : u.genset;
    if (!name) continue;
    const mk = `${u.supplierId}|${CAT.gensetKeyOf(name)}`;
    if (!byModel.has(mk)) byModel.set(mk, new Set());
    byModel.get(mk).add(engOf(cfgIdOf(u, name)));
  }
  const setKeyOf = (u, mkey, name) => {
    const engs = [...byModel.get(`${u.supplierId}|${mkey}`)].filter(Boolean);
    return engs.length <= 1 ? mkey : `${mkey}@${engOf(cfgIdOf(u, name)) || "-"}`;
  };
  const sets = new Map();
  const seen = new Map();
  const addSet = (u) => {
    const name = u.kind === "genset" ? u.model : u.genset;
    if (!name) return;
    const id = stable([u.supplierId, u.n, u.table, u.row, name]);
    const mkey = CAT.gensetKeyOf(name), key = setKeyOf(u, mkey, name);
    const k = `${u.supplierId}|${key}`;
    const role = u.kind !== "genset" && u.model ? (u.kind === "engine" ? "engine_model" : "alternator_model") : null;
    const addRole = (bag) => role && bag.add(role, { value: u.model, unit: null, cond: null, missing: [], raw: u.model }, srcOf(u));
    // The same row read again as the other part: the row is counted once, that part's model is still added.
    if (seen.has(id)) {
      if (role && !seen.get(id).has(role)) { seen.get(id).add(role); addRole(sets.get(k).bag); }
      return;
    }
    seen.set(id, new Set([role]));
    if (!sets.has(k)) sets.set(k, { supplierId: u.supplierId, key, model: name, bag: new Bag() });
    const { bag } = sets.get(k);
    addSpecs(bag, "genset", u, rowsOf(u), audit, { key: k });
    // Số pha 1 của 5 tờ fg-wilson (sua-nho-1512-3 mục 2, Khoa 15/12/2026 "ghi luôn"): NGOẠI LỆ TƯỜNG MINH, danh sách FGW_ONE_PHASE của
    // config-bot.mjs (tờ n1079 P26-3S, n1080 P40-4S, n1014 P26-6S, n1019 P40-3S, n1022 P50-5S; căn cứ brochure FG Wilson 24–220 kVA
    // [fg-wilson 7001] "The Leroy Somer alternator is available as standard on single phase models" + bảng brochure + tờ hệ số 1 chỉ có
    // số ở 220 / 230 / 240 V). Chỉ khi tờ còn y tiêu đề + dòng "Ratings at 1 power factor." (raw); tờ không ghi chữ pha, không suy từ
    // điện áp cho tờ khác.
    const ph1 = STD_PHASE_ONE(u);
    if (ph1) bag.add("phases", { value: 1, unit: null, cond: null, missing: [], raw: ph1.text }, srcOf(u));
    for (const [rating, p] of Object.entries(u.power || {})) {
      // cong-suat-ghi-sai (Khoa 14/12/2026): mức có ô sửa theo `fixpower` mang `fixed` (ô, số nguồn, số sửa, ai duyệt); `raw` là ô
      // nguồn của số cũ, không phải số đã sửa.
      const fx = (u.powerFixed || []).filter((f) => f.level === rating);
      const old = (unit) => fx.find((f) => f.unit === unit)?.from ?? p[unit];
      const raw = cellWith(u.line, old("kVA")) ?? cellWith(u.line, old("kW"));
      const fixed = fx.length ? { cells: fx.map((f) => ({ unit: f.unit, from: f.from, to: f.to })), khoa: fx[0].khoa } : null;
      bag.add("power", { value: { rating, kva: p.kVA ?? null, kw: p.kW ?? null, hz: u.freq ?? null }, unit: null, cond: null, missing: u.freq == null ? ["hz"] : [], raw, ...(fixed ? { fixed } : {}) }, srcOf(u));
    }
    if (u.freq != null) bag.add("frequency", { value: u.freq, unit: "Hz", cond: null, missing: [], raw: null }, srcOf(u));
    if (u.fuel) bag.add("fuel", { value: u.fuel, unit: null, cond: null, missing: [], raw: null }, srcOf(u));
    if (u.use === "marine") bag.add("application", { value: "marine", unit: null, cond: null, missing: [], raw: null }, srcOf(u));
    bag.add("model", { value: name, unit: null, cond: null, missing: [], raw: name }, srcOf(u));
    bag.add("supplier", { value: u.supplierId, unit: null, cond: null, missing: [], raw: null }, null);
    const home = byId.get(u.supplierId)?.country;
    if (home) bag.add("brand_country", { value: { country: home, groups: groupsOf(home) }, unit: null, cond: null, missing: [], raw: null }, null);
    addRole(bag);
  };
  for (const e of built.engines) e.uses.forEach(addSet);
  for (const e of built.alternators) e.uses.forEach(addSet);
  for (const e of built.gensets) e.uses.forEach(addSet);
  const perSupplier = new Map();
  for (const x of [...sets.values()].sort((a, b) => cmp(a.key, b.key))) {
    if (!perSupplier.has(x.supplierId)) perSupplier.set(x.supplierId, {});
    const fields = x.bag.fields();
    if (fields.power) { fields.power = dropHalfPower(fields.power, (it) => it.value); if (!fields.power.length) delete fields.power; }
    perSupplier.get(x.supplierId)[x.key] = { model: x.model, fields };
  }
  for (const [sid, models] of perSupplier) {
    const doc = { id: `genset:${sid}`, part: "genset", key: sid, supplierId: sid, models };
    doc.hash = hashOf(doc);
    docs.push(doc);
  }
  return docs.sort((a, b) => cmp(a.id, b.id));
}

// A genset rating read with kVA only (kw null) when another item of the same set gives the same rating, kVA and Hz WITH its kW is the
// same figure read short (no-nho-bo-doc 12/12/2026, soát #1523 N1: teksan "| Standby (ESP) | kVA | 16" whose "| kW | 12.8" line is not
// in the stored table): left out. BẢN SAO luật `dropHalfPower` của web/to-may.js (tab Tổ máy): sửa cả hai (test no-nho-bo-doc).
export function dropHalfPower(list, get) {
  const full = new Set(list.map(get).filter((p) => p && p.kva != null && p.kw != null).map((p) => `${p.rating} ${p.kva} ${p.hz}`));
  return list.filter((x) => { const p = get(x); return !(p && p.kva != null && p.kw == null && full.has(`${p.rating} ${p.kva} ${p.hz}`)); });
}

// ---------- Độ phủ ----------
export function statsOf(docs) {
  const out = {};
  // oneSource: values marked origin "one-source" (counted inside `values` too); oneSourceOnly: models whose ONLY values of the
  // field are one-source ones (counted inside `models`), so the coverage of supplier + maker sheets alone is models − oneSourceOnly.
  for (const p of PARTS) out[p] = Object.fromEntries(FIELDS.parts[p].map((f) => [f.id, { models: 0, values: 0, missing: 0, oneSource: 0, oneSourceOnly: 0 }]));
  let oneSource = 0;
  const count = (part, fields) => {
    for (const [id, items] of Object.entries(fields)) {
      const c = out[part][id];
      if (!c) throw new Error(`trường lạ ${part}.${id}`);
      const k = items.filter((x) => x.origin === "one-source").length;
      c.models++; c.values += items.length; c.missing += items.filter((x) => x.missing?.length).length;
      c.oneSource += k; oneSource += k;
      if (k && k === items.length) c.oneSourceOnly++;
    }
  };
  const n = { genset: 0, engine: 0, alternator: 0, controller: 0 };
  for (const d of docs) {
    if (d.part === "genset") for (const m of Object.values(d.models)) { n.genset++; count("genset", m.fields); }
    else { n[d.part]++; count(d.part, d.fields); }
  }
  return { models: n, fields: out, oneSource };
}

// ---------- Đăng ----------
// Ghi thẳng bảng RIÊNG spec_std (web/supabase/schema.sql; Khoa 24/11/2026, phương án A: không realtime, không activity_log,
// không ghi vào docs) bằng service key, mỗi lô ≤ 200 dòng / 2 MB, đổi updated_at, CHỈ doc khác hash trên web. Đọc `id + hash`
// (không đọc data) để so, nên so sánh gần như không tốn egress. Doc không còn sinh ra được ghi { gone: true } thay vì xoá.
// Chỉ ghi thật khi SPEC_STD_PUBLISH=1 (và bảng đã được tạo tay trên Supabase).
export const TABLE = "spec_std";
export const rowOf = (d) => ({ id: d.id, part: d.part, hash: d.hash, data: d });
export function batchesOf(rows) {
  const out = [];
  for (const row of rows) {
    const last = out[out.length - 1], bytes = Buffer.byteLength(JSON.stringify(row));
    if (!last || last.rows.length >= 200 || last.bytes + bytes > 2e6) out.push({ rows: [row], bytes });
    else { last.rows.push(row); last.bytes += bytes; }
  }
  return out;
}
export function planOf(docs, remote) {
  const ids = new Set(docs.map((d) => d.id));
  const write = docs.filter((d) => remote.get(d.id) !== d.hash);
  // Dòng "meta:*" (dấu phiên bản, suppliers/spec-stamp.mjs) không phải doc của bản chuẩn: không bao giờ đánh dấu gone.
  const gone = [...remote.entries()].filter(([id, h]) => !ids.has(id) && h !== "gone" && !id.startsWith("meta:")).map(([id]) => ({ id, part: id.split(":")[0], gone: true, hash: "gone" })).sort((a, b) => cmp(a.id, b.id));
  return { write, gone, same: docs.length - write.length };
}
async function remoteHashes(SB, H) {
  const m = new Map();
  for (let from = 0; ; from += 1000) {
    const r = await fetch(`${SB}/rest/v1/${TABLE}?select=id,hash&order=id&offset=${from}&limit=1000`, { headers: H });
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const rows = await r.json();
    for (const x of rows) m.set(x.id, x.hash);
    if (rows.length < 1000) return m;
  }
}
export async function post(docs, { dry }) {
  const SB = process.env.SUPABASE_URL, SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const H = SB && SERVICE ? { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` } : null;
  const remote = H ? await remoteHashes(SB, H) : new Map();
  const { write, gone, same } = planOf(docs, remote);
  const rows = [...write, ...gone].map(rowOf);
  const batches = batchesOf(rows), bytes = batches.reduce((a, b) => a + b.bytes, 0);
  console.log(`${TABLE}: ${docs.length} doc, ${write.length} sẽ ghi, ${gone.length} đánh dấu gone, ${same} giữ nguyên; ${batches.length} lô, ${(bytes / 1e6).toFixed(2)} MB${H ? "" : " (không có Supabase: tính như web chưa có doc nào)"}.`);
  if (dry || !rows.length) return { rows: rows.length, bytes };
  if (!H) throw new Error("thiếu SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  if (process.env.SPEC_STD_PUBLISH !== "1") { console.log("SPEC_STD_PUBLISH chưa bật: không ghi."); return { rows: 0, bytes: 0 }; }
  for (const b of batches) {
    const now = new Date().toISOString();
    const r = await fetch(`${SB}/rest/v1/${TABLE}?on_conflict=id`, { method: "POST", headers: { ...H, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(b.rows.map((x) => ({ ...x, updated_at: now }))) });
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 300)}`);
  }
  return { rows: rows.length, bytes };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
  const dir = path.join(ROOT, "cn");
  const all = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
  const report = {};
  const docs = standardOf(all, { oneSourceReport: report });
  const total = docs.reduce((a, d) => a + size(d), 0);
  console.log(`${docs.length} doc, ${(total / 1e6).toFixed(2)} MB, doc lớn nhất ${(Math.max(...docs.map(size)) / 1e3).toFixed(0)} KB`);
  const skippedText = Object.entries(report.skipped || {}).map(([k, ids]) => `${k} ${ids.length}`).join(", ");
  console.log(`one-source.json: ${report.records} bản ghi, ${report.used} giá trị vào ${report.docs} doc${skippedText ? `; không vào: ${skippedText}` : ""}`);
  if (opt("--out")) {
    fs.mkdirSync(opt("--out"), { recursive: true });
    // Model keys hold characters Windows refuses ("*") and differ only by case: the name carries a hash of the id.
    for (const d of docs) fs.writeFileSync(path.join(opt("--out"), `${d.part}-${d.key.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 60)}-${crypto.createHash("sha256").update(d.id).digest("hex").slice(0, 8)}.json`), `${stable(d)}\n`);
  }
  if (argv.includes("--stats")) {
    const s = statsOf(docs);
    console.log("model theo vai", JSON.stringify(s.models));
    console.log(`giá trị một nguồn internet (origin one-source): ${s.oneSource}`);
    for (const p of PARTS) {
      console.log(`\n[${p}] trường | model có giá trị | số giá trị | giá trị có missing | giá trị một nguồn | model chỉ có giá trị một nguồn`);
      for (const [id, c] of Object.entries(s.fields[p])) if (c.models) console.log(`${id} | ${c.models} | ${c.values} | ${c.missing} | ${c.oneSource} | ${c.oneSourceOnly}`);
      console.log(`chưa sinh: ${Object.entries(s.fields[p]).filter(([, c]) => !c.models).map(([id]) => id).join(", ") || "(không)"}`);
    }
  }
  if (argv.includes("--post")) await post(docs, { dry: argv.includes("--dry") });
}
