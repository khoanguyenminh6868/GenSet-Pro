// Bộ điều khiển + mô-đun truyền thông, PR 2 (Khoa 20/11/2026, 6 câu: nghiem-thu/bdk-mo-dun-de-xuat.md, bộ nhớ config-suggest).
// The checks of "Truyền thông, giám sát từ xa" (code ctl_comm) are scored for the PAIR controller + communication module:
//  - Q5: a part that names a function (4G, Internet, RS485, BMS...) is "met" only when its quote has that function's words; a
//    function the quote lacks may be shown by another line of the controller's own datasheet, else the part is "unclear".
//  - Q2: RS232 / RS485 / USB / BMS / Modbus / SNMP / CAN come from the controller's datasheet only; 4G / 5G / GSM / SMS /
//    Internet / Ethernet may come from a module (Ethernet: Khoa 20/11/2026 "có", with the note ETH_NOTE; only a line of the
//    module that says it has Ethernet, not an optional extension).
//  - Q3: "BMS" is met by a line that says BMS / building management, or Modbus / BACnet / SNMP (note: NCC to confirm).
//  - Q4: a module the code adds (the supplier did not offer it) makes such a part "met" (`viaModule`), always labelled
//    "Mô-đun chọn theo tài liệu hãng, NCC chưa chào". Only when the module is compatible: the controller's datasheet names it,
//    or the module's datasheet names the controller.
//  - Q1: the other controllers the supplier's line offers, each with its modules, scored by the same code reading; those with
//    no "không đạt" are listed as "Phương án khác đạt tương đương".
// Pure functions: no import of config-bot.mjs (config-bot imports this file).
//  - Biến thể và phủ định (rà soát 09/12/2026): một dòng của tờ viết chung nhiều biến thể không cho chức năng mà biến thể đó
//    không có (`withLacks`, cùng luật ctl-variants.mjs của bản chuẩn), và câu nói KHÔNG có chức năng không bao giờ là "có".
import { NFKC, sharedManual, baseGC315Line, variantRestrict } from "./ctl-variants.mjs";

// The modules (fixed list): make, name as the maker writes it, a regex for it, the order code of the maker's datasheet.
// Order codes as saved: deep-sea-electronics n1012 / n1013, comap n1014–n1016 (bdk-mo-dun PR 1, #977).
export const COMM_MODULES = [
  { key: "DSE890MKII", make: "Deep Sea", model: "DSE890 MKII", re: /\bDSE\s?890\s?MK\s?II\b/i, order: "0890-04" },
  { key: "DSE891MKII", make: "Deep Sea", model: "DSE891 MKII", re: /\bDSE\s?891\s?MK\s?II\b/i, order: "0891-04" },
  { key: "DSE855", make: "Deep Sea", model: "DSE855", re: /\bDSE\s?855\b/i, order: "" },
  { key: "CM24GGPS", make: "ComAp", model: "CM2-4G-GPS", re: /\bCM2-?4G-?GPS\b/i, order: "CM24GGPSXBX" },
  { key: "CM4GGPS", make: "ComAp", model: "CM-4G-GPS", re: /\bCM-4G-GPS\b/i, order: "CM24GGPSXBX" },
  { key: "CM3ETHERNET", make: "ComAp", model: "CM3-Ethernet", re: /\bCM3-?Ethernet\b/i, order: "CM3ETHERXBX" },
  { key: "CMRS232485", make: "ComAp", model: "CM-RS232-485", re: /\bCM-?RS232-?485\b/i, order: "CM223248XBX" },
  { key: "INTERNETBRIDGENT", make: "ComAp", model: "InternetBridge-NT", re: /\bInternetBridge-?NT\b/i, order: "" },
];
export const moduleIn = (line) => COMM_MODULES.filter((m) => m.re.test(String(line || "")));

// The functions a part may name. `vi`: in the HSMT's words (the part's name); `src`: in a datasheet line; `mod`: a module may
// give it (Q2). BMS: `src` says it outright, `via` through a protocol (Q3).
export const SUBS = [
  // "Internet/5G" (IB2600601812), "4G/5G": internet over the cellular network, 4G or 5G either (bdk-ghep-dieu-kien-hsmt, Khoa
  // 11/12/2026 "Sao không xử lý luôn đi"; Khoa confirmed 12/12/2026 "4G hay 5G đều được"; to ask 5G itself again, empty CELL_EITHER).
  // Never read by `vi` (it never matches): subsOf puts it in place of 4G / 5G when the name writes them that way.
  { k: "4G/5G", vi: /(?!)/, src: /\b[45]G\b|\bLTE\b/i, mod: true, either: ["4G", "5G"] },
  { k: "5G", vi: /\b5G\b/i, src: /\b5G\b/i, mod: true },
  { k: "4G", vi: /\b4G\b|\bLTE\b/i, src: /\b4G\b|\bLTE\b/i, mod: true },
  { k: "GSM/SMS", vi: /\bGSM\b|\bGPRS\b|\bSMS\b|\b3G\b/i, src: /\bGSM\b|\bGPRS\b|\bSMS\b|\b3G\b|cellular/i, mod: true },
  // Not "web" alone: "in built web SCADA" (DSE7420 MKII) is a local web server on its Ethernet port, not the Internet; nor
  // "DSEWebNet" / "WebSupervisor" (the maker's remote system, reached through a gateway).
  { k: "Internet", vi: /internet|\bIoT\b|cloud|đám mây/i, src: /internet|\bIoT\b|\bcloud\b/i, mod: true },
  // Ethernet from a module (Khoa 20/11/2026 "có", điều phối): the gateway's port counts, with ETH_NOTE.
  { k: "Ethernet", vi: /ethernet|\bLAN\b|\bTCP/i, src: /ethernet|\bLAN\b|\bTCP/i, mod: true, modNote: true },
  { k: "RS485", vi: /RS-?485/i, src: /RS-?485/i, mod: false },
  { k: "RS232", vi: /RS-?232/i, src: /RS-?232/i, mod: false },
  { k: "USB", vi: /\bUSB/i, src: /\bUSB/i, mod: false },
  { k: "BMS", vi: /\bBMS\b|building management|quản lý tòa nhà/i, src: /\bBMS\b|building management/i, via: /modbus|bacnet|snmp/i, mod: false },
  { k: "Modbus", vi: /modbus/i, src: /modbus/i, mod: false },
  { k: "SNMP", vi: /\bSNMP\b/i, src: /\bSNMP\b/i, mod: false },
  { k: "CAN", vi: /\bCAN\b|J1939/, src: /\bCAN(?:bus)?\b|J1939/, mod: false },
];
export const CELL_EITHER = /internet\s*\/\s*5G\b|\b5G\s*\/\s*internet|\b4G\s*\/\s*5G\b|\b5G\s*\/\s*4G\b|^4G\/5G$/gi;
export const subsOf = (name) => {
  const t = String(name || "");
  CELL_EITHER.lastIndex = 0;
  if (!CELL_EITHER.test(t)) return SUBS.filter((s) => s.vi.test(t));
  // The words outside the "x/5G" pairs still count: "Internet/5G" asks Internet too; a 4G or 5G named on its own stays asked.
  const rest = t.replace(CELL_EITHER, (m) => (/internet/i.test(m) ? " internet " : " ")), out = SUBS.filter((s) => s.vi.test(rest));
  return out.some((s) => s.k === "4G" || s.k === "5G") ? out : SUBS.filter((s) => s.k === "4G/5G" || out.includes(s));
};
// A communication part that asks for remote monitoring / control and names no function ("Cổng kết nối với hệ thống kiểm soát
// từ xa"; Khoa 2026-11-21 "Có"): met when the controller has RS485 / Modbus on its own lines, or Ethernet / 4G on its lines or
// a module's. Not one tied to something else (dry contact, I/O, an app, a remote panel, a state "đang ở chế độ…").
const REMOTE_WORDS = /(?:gi[áa]m\s+s[áa]t|ki[ểe]m\s+so[áa]t|đi[ềe]u\s+khi[ểe]n)(?:\s*(?:,|v[àa])\s*(?:gi[áa]m\s+s[áa]t|ki[ểe]m\s+so[áa]t|đi[ềe]u\s+khi[ểe]n))?\s+t[ừu]\s+xa|remote\s+(?:monitoring|control)/i;
const REMOTE_OTHER = /t[ae]y\s+b[ấa]m|b[ảa]ng\s+đi[ềe]u\s+khi[ểe]n\s+t[ừu]|b[ộo]\s+đi[ềe]u\s+khi[ểe]n\s+t[ừu]|micro|nh[âa]n\s+c[ôo]ng|đi[ềe]u\s+h[òo]a|m[áa]y\s+in|remote\s+panel|d[ừu]ng\s+m[áa]y|kh[ởo]i\s+đ[ộo]ng|đ[óo]ng\s+m[ởo]|qua\s+c[ổồo]ng|th[ôo]ng\s+qua|ti[ếe]p\s+đi[ểe]m|dry\s+contact|\binput\b|\boutput\b|\bI\/O\b|smartphone|[ứu]ng\s+d[ụu]ng|ph[ầa]n\s+m[ềe]m|kh[ôo]ng\s+d[âa]y|\bHMI\b|m[àa]n\s+h[ìi]nh|(?<!\p{L})(?:đang|khi|t[ủu])(?!\p{L})|thi[ếe]t\s+b[ịi]|h[òo][àa]\s+đ[ồo]ng/iu;
export const isRemoteGeneric = (name) => !subsOf(name).length && REMOTE_WORDS.test(String(name || "")) && !REMOTE_OTHER.test(String(name || ""));
const REMOTE_PORTS = ["RS485", "Modbus", "Ethernet", "4G"].map((k) => SUBS.find((s) => s.k === k));
export const REMOTE_NOTE = "Tính đạt theo cổng kết nối (RS485 / Modbus / Ethernet / 4G), Khoa 21/11/2026.";
export const BMS_NOTE ="BMS qua Modbus/SNMP, cần NCC xác nhận.";
export const MODULE_LABEL = "Mô-đun chọn theo tài liệu hãng, NCC chưa chào";
export const ethNote = (models) => `Ethernet nằm trên mô-đun ${models.join(", ")}, không phải trên bộ điều khiển.`;

// A line of the controller's own datasheet that shows the function: not a module's line ("| DSE890 MKII | DSEWebNet® Gateway"
// is the gateway's), not an optional extension ("Extendable options including 4G/GPS, Ethernet and RS485/RS232": the
// plug-in modules, Q2). → { line, via } or null.
const EXT = /\bextend|\boptional\b|\boptions?\b|plug-?in/i;
// A line that says the function is NOT there: "No RS485 port", "GC315 has no CAN-BUS", "RS-232 terminal is not supported",
// "RS485 Interface (not available on GC315)", "(not J1939)". Only a negation next to the function's own words: "SNMPv3 traps
// not supported", "Non-isolated RS485", "CAN FD not supported", "No communication on CAN 0" do not deny the port.
const BETWEEN = String.raw`(?:\s|[()\[\]–—-]|\(J[A-Z]\)|\b(?:bus|port|ports|interface|connection|terminal|communications?|serial|function|is|are)\b)*`;
export function denies(line, re) {
  const l = NFKC(line), g = new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`);
  for (const m of l.matchAll(g)) {
    const before = l.slice(0, m.index), after = l.slice(m.index + m[0].length);
    // Not a denial of this line's function (soát #1445 N1): a parameter value ("0: no SMS …", "Default: … (not J1939)"), a general
    // sentence about other controllers ("controllers without RS485"), a clause that names an exception ("except for GC315 that has no …").
    if (/\bexcept(?:\s+for)?\b[^.;]*$/i.test(before) || /\b(?:controllers?|models?|versions?|units?|variants?)\s+(?:without|with\s+no)\b[^.;]*$/i.test(before)
      || /(?:^|[|;])\s*\d+\s*[:=]\s*(?:no|without)\b[^.;]*$/i.test(before) || /\bdefault\s*:[^.;]*$/i.test(before)) continue;
    if (/(?:\bno|\bwithout|\bnot\s+have|\bnot\s+equipped\s+with|\(\s*not|不支持|没有|无)\s*(?:an?\s+|any\s+|the\s+)?(?:built[\s-]in\s+|insulated\s+|serial\s+)?$/i.test(before)) return true;
    if (new RegExp(String.raw`^(?:bus)?${BETWEEN}not\s+(?:available|supported|fitted|present|equipped|included|provided)\b`, "i").test(after)) return true;
  }
  return false;
}
export function ctlShows(line, sub) {
  const l = String(line || "");
  // A table-of-contents line (dot leaders + page number) only names a chapter: no evidence (soát #1445 lần 2, N2).
  if (!l || moduleIn(l).length || EXT.test(l) || /(?:\.{4,}|…+|·{3,})[\s.…·]*\d+\s*$/.test(l)) return null;
  // A bare section heading in the body ("13.5 CUMMINS GCS-MODBUS": number + short capitals, no verb) only names a chapter either (E1/N2, soát #1457).
  if (/^\s*\d+(?:\.\d+)*\.?\s+[A-Z0-9][A-Z0-9 \-\/&()]{1,60}\s*$/.test(l)) return null;
  // "Cummins QSK-MODBUS / GCS-MODBUS" is the engine ECU's protocol name (an engine type the controller reads), not the controller's own port.
  // "WARNING: ELECTRICITY CAN KILL" (Datakom DKG307): the verb "can", not the CAN bus.
  const t = l.replace(/\b[A-Z0-9]{2,}-MODBUS\b/g, " ").replace(/\bCAN KILL\b/g, " ");
  if (sub.src.test(t) && !denies(t, sub.src)) return { line: l, via: null };
  if (sub.via && sub.via.test(t) && !denies(t, sub.via)) return { line: l, via: t.match(sub.via)[0] };
  return null;
}
// The same of a fact of the controller's datasheet: `lacks` = the functions this line cannot show for this model (withLacks).
export const factShows = (f, sub) => ((sub.either ? sub.either.every((k) => f?.lacks?.includes(k)) : f?.lacks?.includes(sub.k)) ? null : ctlShows(f?.line, sub));

// The functions a variant sheet gives to some models only (ctl-variants.mjs fids → the SUBS of this file).
const FID_SUBS = { rs485: ["RS485"], rs232: ["RS232"], can: ["CAN"], ethernet: ["Ethernet"], usb: ["USB"], cellular_sms: ["GSM/SMS", "4G", "5G"], modbus: ["Modbus"], snmp: ["SNMP"] };
const VARIANT_FEATURES = Object.entries(FID_SUBS).map(([id, ks]) => ({ id, re: new RegExp(SUBS.filter((s) => ks.includes(s.k)).map((s) => s.src.source).join("|"), "i") }));
// A model named in a maker's own text without the maker's name before it: "GC315 Plus version with RS232", "(Only GC315Plus
// and GC400x)", "Not available on GC315, GC315Link".
const said = (text) => NFKC(text).toUpperCase().replace(/\s+(PLUS|LINK|MAINS)\b/g, "$1").replace(/\b(GC\d{3})X\b/g, "$1");
// Explicit exception (Khoa 09/12/2026, Q1 of review #1445): GC315 (base) HAS CAN (J1939) per the current datasheet (sices 1002:
// "1 CANBUS port | GC315"); the sentences of the older Technical Manual GC315-GC400 ("As GC315 does not have CANBUS", "CAN-BUS (JO)
// connection – not available for GC315") do not apply.
const CAN_EXCEPT = [{ title: /\bGC315-GC400\b/i, model: "GC315", sub: "CAN" }];
const saysModel =(text, model) => new RegExp(`(?<![A-Z0-9])${model}(?![A-Z0-9])`).test(said(text));
// The facts of one controller maker, sheet by sheet ([{ t, facts: [{ model, f }] }], controllerSheetFacts) → [{ model, f }] in
// the same order, a fact that cannot show some functions copied with `lacks` (this line) and `hasNot` (the model has not got
// them, said by a sheet that names which variants have them: applies to every line of the model).
export function withLacks(sheets = []) {
  const not = new Map(), here = new Map();
  const add = (map, key, ks) => { const set = map.get(key) || new Set(); for (const k of ks) set.add(k); map.set(key, set); };
  sheets.forEach(({ t, facts }, i) => {
    if (!facts.length) return;
    const models = [...new Set(facts.map((x) => x.model))], { other, block, said } = variantRestrict(t, models, VARIANT_FEATURES);
    // (a) "X has RS485 port, Y without": only the models the sentence names as without lack it (soát #1457 lần 2: HGM6110CAN keeps RS485).
    for (const [fid, lack] of said) for (const m of lack) if (FID_SUBS[fid]) add(not, m, FID_SUBS[fid]);
    for (const [fid, have] of other) for (const m of models) if (!have.has(m) && FID_SUBS[fid]) add(have.size ? not : here, have.size ? m : `${i}|${m}`, FID_SUBS[fid]);
    for (const fid of block) for (const m of models) if (FID_SUBS[fid]) add(here, `${i}|${m}`, FID_SUBS[fid]);
  });
  // The maker saying which models have NOT got a port ("Ethernet (JS) – Not available on GC315, GC315Link and GC400Link",
  // "As GC315 does not have CANBUS"): the whole of what follows / precedes the negation names them.
  const all = new Set(sheets.flatMap(({ facts }) => facts.map((x) => x.model)));
  for (const { t } of sheets) for (const row of t.rows || []) {
    const l = NFKC(row);
    const after = l.match(/\bnot available (?:on|for)\b(.*)$/i), before = l.match(/^(.*?)\b(?:does not have|has no)\b/i);
    // "… GC315x/GC400x (except for GC315 that has no CAN-BUS interfaces)": only the clause right before the negation.
    const who = after ? after[1] : before ? before[1].split(/[(),;]|\bexcept(?:\s+for)?\b|\bas\b/i).pop() : null;
    if (!who) continue;
    for (const sub of SUBS.filter((s) => !s.mod || s.k === "Ethernet")) {
      if (!denies(row, sub.src)) continue;
      for (const m of all) if (saysModel(who, m) && !CAN_EXCEPT.some((x) => x.model === m && x.sub === sub.k && x.title.test(t.title || ""))) add(not, m, [sub.k]);
    }
  }
  // The maker naming which variant HAS a function ("Interface RS232 (Only GC315Plus)", "(Only GC315Plus and GC400x)", "(Only Link LTE)",
  // "GC315 Plus version with RS232 and RS485 …", "GC315 LINK version with in-built wireless 2G/5G"): the other variants of the same
  // family do not (soát #1445 lần 2, E1). Only the interface functions, only inside one family (GC315*): a clause that names no
  // GC315 variant ("(only GC400x)", the garbled "(Only and GC400x)") says nothing about GC315 / Plus / Link.
  const family = (m) => m.match(/^GC\d{3}/)?.[0];
  const IFACE = new Set(["RS232", "RS485", "Ethernet", "GSM/SMS", "4G", "5G"]);
  // A bare "Link" / "Plus" ("(Only Link LTE)") names that variant of the family too.
  const variantOf = (text) => [...all].filter((m) => family(m) === "GC315" && (saysModel(text, m)
    || (/(?<![A-Z0-9])LINK(?![A-Z0-9])/.test(said(text)) && /LINK$/.test(m))
    || (/(?<![A-Z0-9])PLUS(?![A-Z0-9])/.test(said(text)) && /PLUS$/.test(m))));
  for (const { t } of sheets) for (const row of t.rows || []) {
    const l = NFKC(row);
    const only = l.match(/\(\s*only\s+(?:for\s+)?([^)]*)\)/i), ver = l.match(/\b(GC\d{3}\s*(?:Plus|Link|Mains)?)\s+version\s+with\b(.*)$/i);
    let named = null, rest = l;
    if (only) { named = variantOf(only[1]); rest = l.slice(0, only.index); } else if (ver) { named = variantOf(ver[1]); rest = ver[2]; }
    if (!named?.length) continue;
    for (const sub of SUBS.filter((s) => IFACE.has(s.k))) {
      if (!sub.src.test(rest) || denies(rest, sub.src)) continue;
      for (const m of all) if (family(m) === "GC315" && !named.includes(m)) add(not, m, [sub.k]);
    }
  }
  return sheets.flatMap(({ t, facts }, i) => facts.map(({ model, f }) => {
    // A manual shared by variants (Mecc Alte GC315 / Plus / Link / GC400): a line gives a function only to a model it names.
    // Plus / Link are not bound by the "line must name the model" rule (soát #1445 C2: the datasheet's broken table puts the model name
    // on another line, so Plus lost Ethernet / SNMP / CAN / USB and Link GSM / CAN / USB): only the sentences that say "Not available on / Only …" (hasNot) apply.
    const shared = sharedManual(t.title) && !/^GC315(?:PLUS|LINK)$/.test(model) && !baseGC315Line(t.title, model, f.line) && !saysModel(f.line, model);
    const hasNot = [...(not.get(model) || [])];
    // Without an Ethernet port, what a line says goes over it (SNMP, "Modbus/TCP") is another variant's.
    const overIp = hasNot.includes("Ethernet") && /\bTCP\b|\/TCP|\bSNMP\b/i.test(f.line) && !/\bRTU\b|RS-?485/i.test(f.line) ? ["Modbus", "BMS", "SNMP", "Internet"] : [];
    const base = [...hasNot, ...overIp, ...(here.get(`${i}|${model}`) || [])];
    // No RS485 → what the line says goes over RS485 (Modbus RTU, BMS) is not there either (soát #1445 N2).
    // A sentence the PDF broke over two lines counts as one (no-nho-bo-doc 12/12/2026, soát #1457 lần 2 câu 2; smartgen 1002 HGM6110U /
    // 6120U: "- With RS485 communication port, can achieve “three remote” functions via" then "MODBUS protocol;"): the line before ends
    // with no stop and names RS485, so this line is over RS485 too.
    const prev = Number.isInteger(f.row) && f.row > 0 ? NFKC(t.rows?.[f.row - 1] ?? "").trim() : "";
    const wrapped = !!prev && /\bmodbus\b/i.test(f.line) && /RS-?485/i.test(prev) && !/[.;:!?。；：]$/.test(prev) && !String(f.line).trim().startsWith("|");
    const overRs = base.includes("RS485") && (/RS-?485/i.test(f.line) || wrapped) ? ["Modbus", "BMS"] : [];
    // Neither RS485 (Modbus RTU) nor Ethernet (Modbus TCP / SNMP): a line about Modbus / SNMP has no port to go over (E1: GC315 Link).
    const overNone = base.includes("RS485") && base.includes("Ethernet") && /\b(?:modbus|snmp)\b/i.test(f.line) ? ["Modbus", "BMS", "SNMP"] : [];
    const lacks = shared ? SUBS.map((s) => s.k) : [...new Set([...base, ...overRs, ...overNone])];
    return { model, f: lacks.length ? { ...f, lacks, ...(hasNot.length ? { hasNot } : {}) } : f };
  }));
}
// A line of a module (its own datasheet, or its name line in a controller's datasheet) that shows the function; not one
// about another product ("If you are using the DSE891 MKII as a temporary DSE890 MKII replacement ... a third party 4G / 5G
// router": the DSE891 sheet names 4G / 5G of another device).
const OTHER_DEVICE = /third[\s-]party|replacement/i;
export function modShows(line, sub, m) {
  const l = String(line || ""), named = moduleIn(l);
  if (!sub.mod || OTHER_DEVICE.test(l) || named.some((x) => x.key !== m.key) || denies(l, sub.src)) return null;
  // Ethernet only where the module's sheet says it has it, not an optional extension (the trap of Q2).
  if (sub.modNote && EXT.test(l)) return null;
  return sub.src.test(l) ? { line: l, via: null } : null;
}

// The facts of each module: every line of its own datasheet (a table of a controller maker whose title names it, PR 1
// "Datasheet: CM2-4G-GPS") and its name line in a controller's datasheet ("| DSE890 MKII | DSEWebNet® / IoT Gateway - 4G
// (GSM/Ethernet) | 0890-04"). key → [{ supplierId, n, line, own }].
export function moduleFacts(suppliers = []) {
  const out = new Map(), add = (m, f) => { const l = out.get(m.key) || []; if (!l.some((g) => g.supplierId === f.supplierId && g.n === f.n && g.line === f.line)) l.push(f); out.set(m.key, l); };
  for (const s of suppliers || []) {
    if (s?.role !== "controller_maker") continue;
    for (const t of s.specTables || []) {
      const own = moduleIn(t.title);
      if (own.length === 1) { for (const line of t.rows || []) add(own[0], { supplierId: s.id, n: t.n, line, own: true }); continue; }
      for (const line of t.rows || []) { const ms = moduleIn(line); if (ms.length === 1) add(ms[0], { supplierId: s.id, n: t.n, line, own: false }); }
    }
  }
  return out;
}
// The modules a controller may take: those its datasheet names (a line of its facts), or whose datasheet names it (one of
// `keys`, the controller's catalog key and the keys of its datasheets' models, through `ctlKeys` of config-bot).
export function compatModules(ctlFacts = [], keys = new Set(), modFacts = new Map(), ctlKeys = () => []) {
  const out = [];
  for (const m of COMM_MODULES) {
    const named = ctlFacts.find((f) => m.re.test(f.line));
    if (named) { out.push({ m, compat: { supplierId: named.supplierId, n: named.n, line: named.line, by: "controller" } }); continue; }
    const back = (modFacts.get(m.key) || []).find((f) => f.own && ctlKeys(f.line).some((k) => keys.has(k)));
    if (back) out.push({ m, compat: { supplierId: back.supplierId, n: back.n, line: back.line, by: "module" } });
  }
  return out;
}
// One part read by code: for each function it names, the controller's line, else (Q2) a module's line. `mods`: [{ m, facts }].
// → { subs, per: [{ sub, by: "controller" | "module" | null, line, f, m, via }] }.
export function commEval(name, ctlFacts = [], mods = []) {
  if (isRemoteGeneric(name)) {
    // Any one of the ports is enough; the controller's own line first, then a module's (Ethernet / 4G only).
    for (const sub of REMOTE_PORTS) for (const f of ctlFacts) { const r = factShows(f, sub); if (r) return { subs: [sub], per: [{ sub, by: "controller", line: f.line, f, via: r.via }] }; }
    for (const sub of REMOTE_PORTS) for (const { m, facts } of mods) for (const f of facts) { const r = modShows(f.line, sub, m); if (r) return { subs: [sub], per: [{ sub, by: "module", line: f.line, f, m, via: null }] }; }
    return { subs: REMOTE_PORTS, per: REMOTE_PORTS.map((sub) => ({ sub, by: null })) };
  }
  const subs = subsOf(name), per = [];
  for (const sub of subs) {
    let hit = null;
    for (const f of ctlFacts) { const r = factShows(f, sub); if (r) { hit ={ sub, by: "controller", line: f.line, f, via: r.via }; break; } }
    if (!hit) for (const { m, facts } of mods) {
      for (const f of facts) { const r = modShows(f.line, sub, m); if (r) { hit = { sub, by: "module", line: f.line, f, m, via: null }; break; } }
      if (hit) break;
    }
    per.push(hit || { sub, by: null });
  }
  return { subs, per };
}

// Q5 on a part the agent marked "met": every function it names must be in its quote (as a controller line: not a module's
// line), or on another line of the controller's own datasheet (kept in `alsoQuotes`). A function missing from both → the
// part is "unclear" (a module may still make it met: commModules). A BMS met through a protocol gets the note of Q3.
export function commWords(x, ctlFacts = []) {
  // The same yardstick for every controller, whatever the agent wrote; a module may still turn it met (commModules).
  if (isRemoteGeneric(x.name || x.item) && x.status !== "not_met") {
    const hit = commEval(x.name || x.item, ctlFacts, []).per.find((p) => p.by);
    stash(x);
    if (hit) {
      x.status = "met"; x.offered = `Có ${hit.sub.k}`; x.sourceQuote = hit.line;
      x.factSrc = { supplierId: hit.f.supplierId, n: hit.f.n, line: hit.f.line }; x.note = REMOTE_NOTE;
    } else {
      x.status = "unclear"; x.offered = ""; delete x.sourceQuote; delete x.factSrc;
      x.note = "Datasheet bộ điều khiển không ghi RS485 / Modbus / Ethernet / 4G.";
    }
    return;
  }
  if (x.status !== "met") return;
  const subs = subsOf(x.name || x.item);
  if (!subs.length) return;
  const q = String(x.sourceQuote || ""), missing = [], also = [];
  let via = null;
  // The quote is no proof when the model has not got the function (every line says so), or it is a datasheet line that cannot
  // show it for this model (a line about another variant).
  const quoted = ctlFacts.filter((f) => q && f.line === q);
  const voided = (sub) => (ctlFacts.length && ctlFacts.every((f) => f.hasNot?.includes(sub.k))) || (quoted.length && quoted.every((f) => f.lacks?.includes(sub.k)));
  for (const sub of subs) {
    const r = voided(sub) ? null : ctlShows(q, sub);
    if (r) { if (r.via && sub.k === "BMS") via = r.via; continue; }
    const f = ctlFacts.map((g) => ({ g, r: factShows(g, sub) })).find((y) => y.r);
    if (f) { also.push({ sub: sub.k, supplierId: f.g.supplierId, n: f.g.n, line: f.g.line }); if (f.r.via && sub.k === "BMS") via = f.r.via; continue; }
    missing.push(sub.k);
  }
  if (missing.length) {
    stash(x);
    x.status = "unclear"; x.wordsMissing = missing;
    const mod = moduleIn(q);
    x.note = [x.note, `Code: câu trích không ghi ${missing.join(", ")}${mod.length ? ` (dòng của mô-đun ${mod.map((m) => m.model).join(", ")}, không phải của bộ điều khiển)` : ""} và datasheet bộ điều khiển không có dòng nào ghi, nên chưa tính là đạt.`].filter(Boolean).join(" ");
    return;
  }
  if (also.length || via) {
    stash(x);
    if (also.length) x.alsoQuotes = also;
    // The agent writes the same sentence (config-prompt.md, Khoa Q3): once is enough (mk-lap-3, IB2600603983 21/11/2026: 7 notes had it twice).
    if (via) { x.bmsVia = via; if (!String(x.note || "").includes(BMS_NOTE)) x.note = [x.note, BMS_NOTE].filter(Boolean).join(" "); }
  }
}
// The agent's own answer, kept once before the code changes a part; restored when check runs again (idempotent).
const CODE_FIELDS = ["status", "offered", "note", "sourceQuote", "factSrc"];
export function stash(x) { if (!x.codeWas) x.codeWas = Object.fromEntries(CODE_FIELDS.map((k) => [k, x[k] ?? null])); }
// Phần chấm theo bản chuẩn BĐK (ctl-req.mjs, `ctlStd`): code đặt "cần xác nhận" (x.confirm) và gỡ cờ `unverified` của agent
// (`codeWas.unverifiedWas`): trả lại cả hai.
export function commRestore(x) {
  if (x?.codeWas) {
    for (const k of CODE_FIELDS) { if (x.codeWas[k] == null) delete x[k]; else x[k] = x.codeWas[k]; }
    if (x.ctlStd || x.ctlManual) delete x.confirm;
    if (x.codeWas.unverifiedWas) x.unverified = true;
  }
  for (const k of ["codeWas", "viaModule", "wordsMissing", "alsoQuotes", "bmsVia", "moduleNote", "ctlOption", "ctlStd", "ctlManual"]) delete x?.[k];
}

// Chức năng manual ghi là TUỲ CHỌN / tuỳ cấu hình (bdk-manual-2, Khoa 21/11/2026: chỉ chấm đạt phần có sẵn, tuỳ chọn → "cần
// xác nhận"). Danh sách tường minh, không phải luật: mỗi mục là một chức năng HSMT và ĐÚNG dòng nguyên văn nói chức năng đó ở
// bảng "Options and configuration-dependent lines" cùng số nguồn với datasheet của bộ điều khiển. "Hết nhiên liệu", "sai lệch
// điện áp giữa các pha", "lệch pha", "mức nước làm mát thấp" (Engine Coolant Level* chỉ là số hiển thị, không phải bảo vệ dừng
// máy) không có ở đây: manual không nói đúng nghĩa đó nên giữ "chưa rõ".
export const OPTION_TITLE = /^Options and configuration-dependent lines\b/;
export const CTL_OPTION_FNS = [
  { id: "oil_temp", vi: /nhiệt độ.{0,25}(?:dầu|nhớt|bôi trơn)/i, not: /nước|làm mát/i, line: "Oil Temperature*", has: ["Oil Pressure"],
    offered: "Nhiệt độ dầu: tuỳ động cơ điện tử", note: "Áp suất dầu có sẵn; nhiệt độ dầu manual đánh dấu là tuỳ động cơ điện tử được hỗ trợ, cần NCC xác nhận." },
  { id: "freq_adjust", vi: /(?:cài đặt|hiệu chỉnh|điều chỉnh).{0,20}tần số.{0,30}(?:điều tốc|governor)/i, line: "Frequency Adjust | 0.0 %",
    offered: "Hiệu chỉnh tần số: tuỳ cấu hình", note: "Manual ghi thông số này khi máy đang chạy và nói có thể không có tuỳ cấu hình bộ điều khiển. Cần NCC xác nhận." },
];
export const ctlOptionFn = (name) => { const s = String(name || "").normalize("NFC"); return CTL_OPTION_FNS.find((f) => f.vi.test(s) && !f.not?.test(s)) || null; };
// supplierId|n → the rows of its options table.
export function optionRows(suppliers = []) {
  const out = new Map();
  for (const s of suppliers) if (s?.role === "controller_maker") for (const t of s.specTables || []) if (OPTION_TITLE.test(t.title || "")) out.set(`${s.id}|${t.n}`, t.rows || []);
  return out;
}
// An "unclear" part naming one of those functions → "confirm", with the manual's line as its quote. Only from a sheet of this very
// controller (a fact with `version` is another generation's sheet: the options of a MKII say nothing of a "DSE7320" unnamed).
export function ctlOptions(parts = [], ctlFacts = [], rows = new Map()) {
  const own = ctlFacts.filter((f) => !f.version), sheets = [...new Set(own.map((f) => `${f.supplierId}|${f.n}`))].filter((k) => rows.has(k));
  if (!sheets.length) return;
  for (const x of parts) {
    if (x.status !== "unclear" || x.unverified || x.conflict || x.version || x.byCode) continue;
    const fn = ctlOptionFn(x.name || x.item);
    const key = fn && sheets.find((k) => rows.get(k).includes(fn.line) && (fn.has || []).every((l) => own.some((f) => `${f.supplierId}|${f.n}` === k && f.line === l)));
    if (!key) continue;
    const [supplierId, n] = [key.slice(0, key.lastIndexOf("|")), Number(key.slice(key.lastIndexOf("|") + 1))];
    stash(x);
    Object.assign(x, { status: "confirm", confirm: "order", ctlOption: fn.id, offered: fn.offered, sourceQuote: fn.line, factSrc: { supplierId, n, line: fn.line }, note: fn.note });
    delete x.hint;
  }
}

// Q4: the modules that make the configuration's not-met parts met. Parts: the ctl_comm parts of one configuration (already
// verified, commWords applied). A part is made met only when every function it names is shown (by the controller or a
// module) and at least one by a module; at most 2 modules (the one that turns most parts first, then COMM_MODULES order).
// Writes c.controller.modules ([] removed) and returns them. `fits(models)` (ctl-manual.mjs slotFit, comap-khe-cam): "no" = the maker's
// manual says these modules do not go into the controller together (more than its slots): never chosen together.
export function commModules(c, parts = [], ctlFacts = [], compat = [], modFacts = new Map(), fits = null) {
  delete c.controller?.modules;
  if (!c.controller || !compat.length) return [];
  const cands = compat.map(({ m, compat }) => ({ m, compat, facts: modFacts.get(m.key) || [] })).filter((x) => x.facts.length);
  const open = parts.filter((x) => x.status !== "met" && (subsOf(x.name || x.item).length || isRemoteGeneric(x.name || x.item)));
  const turns = (mods) => open.filter((x) => { const e = commEval(x.name || x.item, ctlFacts, mods); return e.per.every((p) => p.by) && e.per.some((p) => p.by === "module"); });
  const chosen = [];
  for (let i = 0; i < 2; i++) {
    const base = turns(chosen).length;
    const best = cands.filter((x) => !chosen.includes(x) && fits?.([...chosen, x].map((y) => y.m.model)) !== "no").map((x) => ({ x, n: turns([...chosen, x]).length - base })).filter((y) => y.n > 0).sort((a, b) => b.n - a.n)[0];
    if (!best) break;
    chosen.push(best.x);
  }
  if (!chosen.length) return [];
  const used = new Set();
  for (const x of turns(chosen)) {
    const e = commEval(x.name || x.item, ctlFacts, chosen), mods = [...new Set(e.per.filter((p) => p.by === "module").map((p) => p.m))];
    const first = e.per.find((p) => p.by === "module");
    stash(x);
    mods.forEach((m) => used.add(m.key));
    x.status = "met";
    x.viaModule = mods.map((m) => m.model);
    x.offered = `Qua mô-đun ${mods.map((m) => `${m.model}${m.order ? ` (mã ${m.order})` : ""}`).join(" + ")}: ${e.per.map((p) => `${p.sub.k} (${p.by === "module" ? p.m.model : "bộ điều khiển"})`).join(", ")}`;
    x.sourceQuote = first.line;
    x.factSrc = { supplierId: first.f.supplierId, n: first.f.n, line: first.f.line };
    x.alsoQuotes = e.per.filter((p) => p !== first).map((p) => ({ sub: p.sub.k, supplierId: p.f.supplierId, n: p.f.n, line: p.line }));
    if (!x.alsoQuotes.length) delete x.alsoQuotes;
    x.moduleNote = MODULE_LABEL;
    const eth = [...new Set(e.per.filter((p) => p.by === "module" && p.sub.modNote).map((p) => p.m.model))];
    x.note = `${MODULE_LABEL}.${eth.length ? ` ${ethNote(eth)}` : ""}${e.per.some((p) => p.via) ? ` ${BMS_NOTE}` : ""}${isRemoteGeneric(x.name || x.item) ? ` ${REMOTE_NOTE}` : ""}`;
    delete x.hint; delete x.unverified; delete x.wordsMissing;
  }
  const mods = chosen.filter((x) => used.has(x.m.key)).map(({ m, compat }) => ({ model: m.model, make: m.make, ...(m.order ? { order: m.order } : {}), compat, offeredBy: null, label: MODULE_LABEL,
    why: [...new Set(parts.filter((x) => x.viaModule?.includes(m.model)).flatMap((x) => subsOf(x.name || x.item).filter((s) => s.mod).map((s) => s.k)))] }));
  if (mods.length) c.controller.modules = mods;
  return mods;
}
// A pair scored by code alone (Q1): every ctl_comm part name → "met" when each function it names is shown (controller or a
// module of the pair), else "unclear" (a datasheet that does not say a function is no proof it lacks it: never "not_met").
// `manual` (ctl-manual.mjs manualPairOf, comap-manual-ket-luan): tên phần → kết luận manual của đúng tờ (yes / module / confirm / no / null):
// yes → đạt; module → chỉ đạt qua mô-đun của cặp; confirm / no → dòng datasheet không đủ (chưa rõ). null / không truyền: như trước.
export function pairScore(names = [], ctlFacts = [], mods = [], manual = null) {
  const res = names.map((n) => {
    const e = commEval(n, ctlFacts, mods), mv = manual ? manual(n) : null, viaMods = [...new Set(e.per.filter((p) => p.by === "module").map((p) => p.m.model))];
    let met = !!(e.subs.length && e.per.every((p) => p.by)), used = viaMods, byManual = [], slot = false;
    // Cổng Q2 manual ghi có nhờ mô-đun nêu tên (ctl-manual.mjs moduleRoute, comap-mo-dun): đạt khi cặp có mô-đun đó cho mọi chức năng cần
    // mô-đun; cặp ≥ 2 mô-đun chỉ đạt khi manual ghi chúng cắm cùng lúc được (`manual.fits` = slotFit "ok"), không thì chưa rõ (cần xác nhận).
    const route = mv === "module" && manual.route ? manual.route(n, new Map(mods.map((x) => [x.m.key, x.facts]))) : null;
    if (mv === "yes") { met = true; used = []; }
    else if (route) {
      const inPair = new Set(mods.map((x) => x.m.key)), pick = (g) => g.mods.find((m) => inPair.has(m.key));
      const ok = route.groups.every((g) => g.how === "yes" || pick(g));
      used = ok ? [...new Set(route.groups.filter((g) => g.how !== "yes").map((g) => pick(g).model))] : [];
      slot = ok && mods.length >= 2 && manual.fits?.(mods.map((x) => x.m.model)) !== "ok";
      met = ok && !slot;
      byManual = met ? used : [];
    } else if (mv === "module") {
      // Manual: chức năng chỉ có qua mô-đun → chỉ mô-đun của cặp được tính (dòng datasheet của bộ không đủ), theo luật mô-đun (Q2).
      const m = commEval(n, [], mods);
      met = !!(m.subs.length && m.per.every((p) => p.by));
      used = met ? [...new Set(m.per.map((p) => p.m.model))] : [];
    } else if (mv) met = false;
    // Hết khe (comap-khe-cam C1, Khoa 15/12/2026): manual ghi cần mô-đun mà mọi mô-đun đó quá khe bên cạnh mô-đun của cặp → không đạt.
    const full = !met && mods.length > 0 && !!manual?.noSlot?.(n, mods.map((x) => x.m.model));
    // Không có kết luận manual: `modules` như trước PR (mọi mô-đun của cặp có dòng, kể cả phần chưa đạt; soát #1695 (c)).
    return { item: n, status: met ? "met" : full ? "not_met" : "unclear", modules: mv ? (met ? used : []) : viaMods, ...(mv ? { manual: mv } : {}), ...(byManual.length ? { byManual } : {}), ...(slot ? { slot: true } : {}), ...(full ? { full: true } : {}) };
  });
  const byManual = [...new Set(res.flatMap((r) => r.byManual || []))];
  return { met: res.filter((r) => r.status === "met").length, total: res.length, unclear: res.filter((r) => r.status === "unclear").map((r) => r.item), notMet: res.filter((r) => r.status === "not_met").map((r) => r.item), parts: res,
    modules: [...new Set(res.flatMap((r) => r.modules))], ...(byManual.length ? { manualModules: byManual } : {}) };
}
// The best pair of one controller: its compatible modules added one at a time (at most 2) while they turn a part met.
export function bestPair(names = [], ctlFacts = [], compat = [], modFacts = new Map(), manual = null) {
  const cands = compat.map(({ m }) => ({ m, facts: modFacts.get(m.key) || [] })).filter((x) => x.facts.length), chosen = [];
  // Mô-đun manual của chính bộ nêu tên cho cổng Q2 (comap-mo-dun): ghép được dù datasheet không nêu, sau các mô-đun datasheet nêu.
  for (const m of manual?.mods ? manual.mods(names, modFacts) : []) if (!cands.some((x) => x.m.key === m.key)) cands.push({ m, facts: modFacts.get(m.key) || [] });
  let cur = pairScore(names, ctlFacts, chosen, manual);
  for (let i = 0; i < 2; i++) {
    const best = cands.filter((x) => !chosen.includes(x) && manual?.fits?.([...chosen, x].map((y) => y.m.model)) !== "no").map((x) => ({ x, s: pairScore(names, ctlFacts, [...chosen, x], manual) })).filter((y) => y.s.met > cur.met).sort((a, b) => b.s.met - a.s.met)[0];
    if (!best) break;
    chosen.push(best.x); cur = best.s;
  }
  const used = new Set(cur.modules);
  return { ...cur, modules: chosen.filter((x) => used.has(x.m.model)).map((x) => ({ model: x.m.model, make: x.m.make, ...(x.m.order ? { order: x.m.order } : {}) })) };
}
// ---------- Bộ điều khiển theo datasheet hãng, AMF, thay bộ chính (Khoa 20/11/2026, IB2600603983: "1. Có 2. Có 3. Có") ----------
// A controller the configuration's suppliers do not offer, chosen from its maker's datasheet.
export const CTL_ALT_LABEL = "Bộ điều khiển chọn theo tài liệu hãng, NCC chưa chào";
// The kind of each controller as its maker's datasheet writes it: "amf" (auto mains (utility) failure), "sync"
// (synchronising / paralleling), "start" (auto start only). Only from the lines of a controller_maker's tables, never from
// the model's name. Three ways a datasheet writes it (bdk-loai, Khoa 20/11/2026 "2. Ok làm đi"):
//  (a) the words right after a model in a line, up to the next model ("The DSE7310 MKII is an auto start control module
//      and the DSE7320 MKII is an auto mains (utility) failure control module"; Woodward "easYgen-1800, advanced AMF
//      controller"); words before the model are another's;
//  (b) a line "models: what they are" and the lines it runs on to, up to the next such line (SmartGen "HGM6110N/6110NC/
//      6110CAN: Automatic Start Module", "HGM6120N/6120NC/6120CAN: Based on HGM6110N/6110NC, it adds mains AC monitoring
//      and mains/generator automatic switching control (AMF)");
//  (c) a table of one model (its title names one): the phrases that say what the whole unit is (ComAp "3 applications in
//      1 HW: AMF (Stand-by) – default", "Comprehensive paralleling gen-set controller"; Datakom "MAINS FAILURE UNIT").
// A model read as two kinds takes amf, then sync (DSE8610 MKII "Synchronising Auto Start"; a paralleling unit with an AMF
// mode can do AMF). `modelsIn(text)` → the controller models a text names (config-bot passes catalog.js controllersIn); the
// default knows Deep Sea only. Keys: ctlKey (letters and digits, upper case, without the MK generation).
export const ctlKey = (m) => String(m || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/MK(?:I{1,3}|\d)$/, "");
const DSE_RE = /\bDSE\s?\d{4}(?:\s?MK\s?I{1,3})?\b/gi;
const dseModels = (t) => [...String(t || "").matchAll(DSE_RE)].map((h) => h[0]);
// "Auto Main Failure" (SmartGen HGM7X20) is the AMF unit too; "controls generator to start/stop by remote start signal"
// (SmartGen HGM7110N) is the auto start unit (bdk-bac-theo-so-model, Khoa 11/12/2026 "3 kiểu, DSE7220 ghi tay").
const SEG = (seg) => (/mains\W+(?:\(?utility\)?\W+)?failure|\bauto(?:matic)?\W+main\W+failure|\bAMF\b|mains\/generator automatic switching/i.test(seg) ? "amf"
  : /synchroni[sz]|paralleling/i.test(seg) ? "sync"
  : /auto(?:matic)?\W+start|\bstart\W*(?:\/|or)\W*stop\b[^.;]{0,40}?\bremote\W+start\W+signal/i.test(seg) ? "start" : null);
const UNIT = [["amf", /applications in 1 HW:\s*AMF\b|\bAMF\s+(?:unit|controller|genset controller)\b|mains failure unit|auto(?:matic)?\s+mains\s+(?:\(utility\)\s+)?failure\s+(?:control\s+)?(?:module|controller|unit)|automatic mains failure \(AMF\)/i],
  ["sync", /paralleling\s+(?:gen-?set\s+)?(?:controller|control unit)|common paralleling|paralleling operations|parallel operation up to|synchronising\s+(?:&\s+load sharing\s+)?(?:auto start\s+)?control module|parallel\s+(?:\(with genset\)\s+)?controller|mains parallel|island parallel|peer-to-peer system with up to \d+ synchronous/i],
  ["start", /applications in 1 HW:\s*MRS\b|automatic start module|auto start control module|remote\W+start\W+unit/i]];
// "HGM6110N/6110NC/6110CAN:" → HGM6110N, HGM6110NC, HGM6110CAN. "HGM9420N_HGM9420LT:" (one SmartGen manual for two models,
// joined by "_") → HGM9420N, HGM9420LT. "HGM7X10:" — the sheet's own shorthand for a range ("HGM7X10 | All HGM7200 series ASM
// controllers") → the models of the table title it fits, "HGM7200 SERIES (HGM7210/7220/7210CAN/7220CAN)" → HGM7210, HGM7210CAN.
const COLON = /^\W*((?:HGM|DSE)\s?\d[\dX]{3}[A-Z]*)((?:(?:\/|_(?:HGM|DSE)\s?)\d{4}[A-Z]*)*)\s*:\s*(.*)$/i;
const titleModels = (title) => [...String(title || "").matchAll(/\b(HGM|DSE)\s?(\d{4}[A-Z]*(?:\/\d{4}[A-Z]*)*)/gi)].flatMap((h) => h[2].split("/").map((x) => h[1].toUpperCase() + x.toUpperCase()));
const wildModels = (m, title) => {
  const w = m.toUpperCase().replace(/\s/g, "").match(/^([A-Z]+)(\d[\dX]{3})$/);
  if (!w || !w[2].includes("X")) return [m];
  const re = new RegExp(`^${w[1]}${w[2].replace(/X/g, "\\d")}(?:CAN)?$`);
  return [...new Set(titleModels(title).filter((x) => re.test(x)))];
};
// Words right after a model that make it a reference, not the line's subject ("HGM9320 MPU(CAN), has all functions of HGM9310
// MPU(CAN) as well as automatic"): rule (a) does not end the subject's words there.
const REF_BEFORE = /(?:functions\s+of|based\s+on)\s*$/i;
// A controller whose maker's sheet writes its kind in a layout no rule reads, entered by hand (Khoa 11/12/2026 "3 kiểu, DSE7220
// ghi tay"): only while the table holds every quoted line part, so the kind always rests on the sheet's own words. The DSE7210/20
// sheet runs two text columns through one cell: "| The DSE7210 is an Auto Start | The modules can be easily |", "| Control Module
// and the DSE7220 | configured using the DSE |", "| is an Auto Mains (Utility) Failure | …".
export const CTL_KIND_BY_HAND = [{ maker: "deep-sea-electronics", n: 1011, model: "DSE7220", kind: "amf", quotes: ["Control Module and the DSE7220", "is an Auto Mains (Utility) Failure"] }];
const MULTI_MODE = new Set(["AGC4", "AGC200"]);
export function ctlKinds(suppliers = [], { modelsIn = dseModels } = {}) {
  const votes = new Map(), vote = (m, k) => { const key = ctlKey(m); if (key && k) votes.set(key, new Set([...(votes.get(key) || []), k])); };
  for (const s of suppliers || []) {
    if (s?.role !== "controller_maker") continue;
    for (const t of s.specTables || []) {
      const rows = (t.rows || []).map((l) => String(l || "")), lines = [String(t.title || ""), ...rows], own = new Map();
      // (a)
      lines.forEach((l, li) => {
        // A cross-reference names another document, it does not say what the model is ("refer to HGM9500 Synchronization Plan List").
        if (/\brefer to\b/i.test(l)) return;
        const all = [];
        for (const m of [...new Set(modelsIn(l))]) { let i = -1; while ((i = l.toUpperCase().indexOf(m.toUpperCase(), i + 1)) >= 0) all.push({ m, i, e: i + m.length }); }
        const hits = all.sort((a, b) => a.i - b.i).filter((h, j) => j === 0 || !REF_BEFORE.test(l.slice(0, h.i)));
        hits.forEach((h, j) => {
          const last = j + 1 === hits.length;
          let seg = l.slice(h.e, last ? l.length : hits[j + 1].i);
          // A sentence the sheet wrapped onto the next rows ("HGM9320 MPU(CAN), has all functions of HGM9310 MPU(CAN) as well as
          // automatic" / "mains failure function (AMF), …"): for the model that starts the line and has no kind in it, the next
          // rows (at most 2) while the sentence runs on. Only for this "X has all functions of Y as well as …" sentence (the line
          // names another model as a reference): a sheet's opening paragraph ("HGM9520 controller is designed for … The controller"
          // / "allows automatic start/stop, …") says what every controller does, not the unit's kind. The line stops mid-sentence;
          // next rows start in lower case and name no model.
          if (!SEG(seg) && last && j === 0 && all.length > hits.length && /^\s*$/.test(l.slice(0, h.i)) && /[a-z,]\s*$/.test(l))
            for (let n = li + 1; n < Math.min(lines.length, li + 3) && /^\s*[a-z]/.test(lines[n]) && !modelsIn(lines[n]).length; n++) seg += ` ${lines[n]}`;
          const k = SEG(seg);
          if (k) own.set(ctlKey(h.m), new Set([...(own.get(ctlKey(h.m)) || []), k]));
        });
      });
      // (b)
      rows.forEach((l, i) => {
        const c = l.match(COLON);
        if (!c) return;
        const pre = c[1].match(/^[A-Z]+/i)[0];
        const models = [c[1], ...(c[2] ? c[2].split(/[/_]/).filter(Boolean).map((x) => pre + x.replace(/^(?:HGM|DSE)\s?/i, "")) : [])].flatMap((m) => wildModels(m, t.title));
        let seg = c[3];
        for (let j = i + 1; j < Math.min(rows.length, i + 4) && !COLON.test(rows[j]); j++) seg += ` ${rows[j]}`;
        const k = SEG(seg);
        for (const m of models) if (k) own.set(ctlKey(m), new Set([...(own.get(ctlKey(m)) || []), k]));
      });
      // (c)
      // A table whose title names several models none of the lines above tells apart (Woodward easYgen-3400XT /
      // 3500XT): the whole table's kind for each of them. A model of the title the lines above did not tell apart takes it
      // too when its sibling models got a kind (bdk-ds-3: easYgen-1700 beside 1400 / 1600 / 1800, whose sheet says "easYgen-1000
      // Series of AMF genset controllers"; the 1700 line itself names no kind).
      // DEIF AGC-4 / AGC-200 are multi-mode platforms: one feature line of the manual ("island paralleling") is not their kind.
      const titled = [...new Set(modelsIn(t.title).map(ctlKey))].filter((m) => !own.has(m) && !MULTI_MODE.has(m));
      if (titled.length && (own.size === 0 || titled.length < new Set(modelsIn(t.title).map(ctlKey)).size)) {
        const ks = new Set(UNIT.filter(([, re]) => rows.some((l) => re.test(l))).map(([k]) => k));
        if (ks.size) for (const m of titled) own.set(m, ks);
      }
      // (d) A two-column datasheet the PDF reader split row by row (Khoa 11/12/2026, bdk-bac-theo-so-model: the shared DSE4310/20
      // sheet reads "| The DSE4310 Auto Start Control | …", "| Module and the DSE4320 Auto | …", "| Mains (Utility) Failure Control
      // | …"): the first cell of each "| a | b" row, run together, is the left column's sentence. Only for a model the lines above
      // did not read in this table, and only words right after it that name the unit ("[MKII] [is a(n)] Auto Mains (Utility)
      // Failure Control Module"); a shared title ("DSE4310/20 AUTO START AND AUTO MAINS FAILURE …") is not one model's.
      const col = rows.filter((l) => /^\s*\|/.test(l) && l.split("|").length >= 3).map((l) => l.split("|")[1].trim()).join(" ");
      const ch = [];
      for (const m of [...new Set(modelsIn(col))]) { let i = -1; while ((i = col.toUpperCase().indexOf(m.toUpperCase(), i + 1)) >= 0) ch.push({ m, i, e: i + m.length }); }
      ch.sort((a, b) => a.i - b.i).forEach((h, j) => {
        if (own.has(ctlKey(h.m))) return;
        const raw = col.slice(h.e, j + 1 < ch.length ? ch[j + 1].i : col.length);
        if (/^\s*\//.test(raw)) return;
        const seg = raw.replace(/^\s*(?:MK\s?I{1,3}\b)?\s*(?:is\s+an?\s+)?/i, "").replace(/\*?AVAILABLE\s+/g, "");
        const unit = seg.match(/^((?:[\w(][\w()&-]*\s+){0,6}?)(?:control\s+)?module\b/i)?.[1];
        // "AUTO START LOAD SHARE MODULE" (DSE8810) shares load: a synchronising unit, not auto start only.
        const k = unit == null ? null : /load\s*shar/i.test(unit) ? "sync" : SEG(unit);
        if (k) own.set(ctlKey(h.m), new Set([k]));
      });
      const text = rows.join("\n");
      for (const e of CTL_KIND_BY_HAND)
        if (e.maker === s.id && e.n === t.n && !own.has(ctlKey(e.model)) && e.quotes.every((q) => text.includes(q))) own.set(ctlKey(e.model), new Set([e.kind]));
      for (const [m, ks] of own) for (const k of ks) vote(m, k);
    }
  }
  return new Map([...votes].map(([n, ks]) => [n, ["amf", "sync", "start"].find((k) => ks.has(k))]));
}
export const dseNum = (model) => String(model || "").match(/\bDSE\s?(\d{4})\b/i)?.[1] || null;
export const KIND_VI = { amf: "tự động khi mất lưới (AMF)", sync: "hòa đồng bộ", start: "chỉ tự khởi động" };
// The kind of `model`: its own key, else the one key it ends (a supplier's "AMF25" for ComAp's "InteliLite 4 AMF25").
export const kindOf = (kinds, model) => {
  const k = ctlKey(model);
  if (!k) return null;
  if (kinds.has(k)) return kinds.get(k);
  // SmartGen "HGM9320MPU" / "HGM9320CAN": the sheet writes "HGM9320 MPU(CAN)" and its kind sentence names HGM9320; the MPU and
  // CAN builds are the same unit with another engine interface.
  const b = k.match(/^(HGM\d{4}[A-Z]*?)(?:MPU|CAN)$/);
  if (b && kinds.has(b[1])) return kinds.get(b[1]);
  // Woodward "easYgen-3500XT": catalog.js reads the sheet's "3400XT/3500XT" as easYgen-3500 (bdk-ds-3).
  if (/\d{4}XT$/.test(k) && kinds.has(k.slice(0, -2))) return kinds.get(k.slice(0, -2));
  const ends = k.length >= 4 ? [...kinds.keys()].filter((x) => x.endsWith(k)) : [];
  return ends.length === 1 ? kinds.get(ends[0]) : null;
};
// The step of a Deep Sea controller in its maker's range, for the order of equal alternatives: the series, the first two
// digits (61xx < 73xx < 74xx < 86xx). Inferred from the maker's numbering (DSE7320 MKII / DSE7420 MKII, DSE8610 MKII), not
// written by the maker as an order; null for a controller with no such number.
// SmartGen the same way (HGM6120 61 < HGM9510 95). ComAp by family word (InteliNano < InteliLite, its "AMF9 / AMF25 / MRS"
// models < InteliGen < InteliSys): also inferred, from ComAp's own product line names. Steps compare within one make only.
const COMAP_STEP = [[/intelinano/i, 1], [/intelilite|^\s*(?:amf|mrs)\s?\d+/i, 2], [/inteligen/i, 3], [/intelisys/i, 4]];
export const ctlStep = (model) => {
  const m = String(model || ""), n = dseNum(m) || m.match(/\bHGM\s?(\d{4})/i)?.[1];
  if (n) return Math.floor(Number(n) / 100);
  return COMAP_STEP.find(([re]) => re.test(m))?.[1] ?? null;
};
// The step used to order "thấp nhất đủ" (bdk-bac-theo-so-model, việc 2 of the coordination log, 11/12/2026; Khoa kept all three
// rules the same day; the log's direction "không cho bộ loại sync làm bản thấp hơn khi HSMT không đòi hoà đồng bộ"). ctlStep, with two
// corrections where the model number alone misleads:
//  (1) a controller whose maker's datasheet calls it synchronising / paralleling (`kind` "sync", CM.ctlKinds) comes after EVERY
//      controller of its make that is not, unless the HSMT asks for synchronising (`need` "sync"): Deep Sea's numbers are no
//      order across its product lines (DSE5510, a synchronising / load sharing module, is 55 < DSE7320 73);
//  (2) one step, the newer generation first (DSE4520 MKII before the older DSE4520 of the shared DSE4510/20 sheet): a hundredth
//      per generation, so it never crosses to another step.
// null when ctlStep is null. Like ctlStep, ranks compare within one make only.
export const SYNC_UP = 100;
const genOf = (model) => { const g = String(model || "").match(/MK\s?(I{1,3}|\d)\b/i)?.[1]; return !g ? 0 : /^\d$/.test(g) ? Number(g) : g.length; };
export const ctlRank = (model, kind = null, need = null) => {
  const s = ctlStep(model);
  if (s == null) return null;
  return (kind === "sync" && need !== "sync" ? SYNC_UP : 0) + s - genOf(model) / 100;
};
// The HSMT asks the GENSET CONTROLLER to watch the mains / drive the ATS / start when the mains fail (Khoa 20/11/2026,
// "ATS: 1"; before: any ATS or "mất lưới" in the HSMT): (1) AMF / auto(matic) mains failure named outright; (2) an ATS,
// "chuyển (đổi) nguồn tự động" or "mất (điện) lưới" on the line of a mention of the genset's controller ("bộ / bảng /
// chức năng / module điều khiển", "controller"), on the line before it, or in the 8 lines after it until a numbered
// heading ("6. Tủ chuyển đổi nguồn tự động (ATS):"): the controller's block of the HSMT ("Có tính năng kết nối với ATS"
// under "Bộ điều khiển"). Not the ATS's own controller ("bộ điều khiển (của tủ) ATS"), not the controller as one item of a
// list of parts ("Động cơ, đầu phát, bộ điều khiển, tủ chuyển đổi nguồn tự động ATS: sản xuất từ năm 2023"), not a panel
// ("tủ điều khiển"). Not a tender for maintenance, repair or parts (its name in the HSMT's first lines). The abbreviations
// in capitals only.
export const AMF_RE = /chuy[ểe]n\s+(?:đổi\s+)?ngu[ồo]n\s+t[ựu]\s+đ[ộo]ng|m[ấa]t\s+(?:đi[ệe]n\s+)?l[ưu][ớo]i|mains\s+failure/i, AMF_ABBR = /\bATS\b|\bAMF\b/;
const AMF_NAMED = (l) => /\bAMF\b/.test(l) || /auto(?:matic)?\s+mains\s+(?:\(utility\)\s+)?failure/i.test(l);
const CTL_WORD = /(?<!t[ủu]\s)(?:b[ộo]|b[ảa]ng|ch[ứu]c\s+n[ăa]ng|module|m[ôo]-?đun)\s+đi[ềe]u\s+khi[ểe]n(?!\s+(?:c[ủu]a\s+)?(?:t[ủu]\s+)?(?:ATS|chuy[ểe]n))(?!\s*(?:[,;]|v[àa]\s+t[ủu]\s))|\bcontroller\b(?!\s*(?:[,;]|v[àa]\s+t[ủu]\s))/i;
const HEADING = /^\s*(?:\d+(?:\.\d+)*[.)]|[a-zđ]\)|[IVX]+\.)\s+\S/;
// The tender's name starts with the work on an existing set ("Tên gói thầu: Gói thầu số 06: Sửa chữa máy phát điện…",
// "Dịch vụ bảo trì", "Thay vật tư"); not "Mua sắm và lắp đặt máy phát điện thay thế", "Máy phát điện và thiết bị vật tư".
const MAINT_TENDER = /g[óo]i\s+th[ầa]u\s*(?:(?:s[ốo]|th[ứu])\s*)?\d*\s*:\s*(?:g[óo]i\s+th[ầa]u\s*(?:(?:s[ốo]|th[ứu])\s*)?\d*\s*:\s*)?(?:\d{3,}\/\S+\s*)?(?:thi\s+c[ôo]ng\s+x[âa]y\s+d[ựu]ng\s+c[ôo]ng\s+tr[ìi]nh\s*)?["“]?\s*(?:cung\s+c[ấa]p\s+(?:d[ịi]ch\s+v[ụu]\s+)?(?:v[àa]\s+)?)?(?:d[ịi]ch\s+v[ụu]\s+)?(?:s[ửu]a\s+ch[ữu]a|b[ảa]o\s+d[ưu][ỡo]ng|b[ảa]o\s+tr[ìi]|thay\s+th[ếe](?![,\s]+(?:l[ắa]p\s+đ[ặa]t\s+)?m[áa]y\s+ph[áa]t)|thay\s+v[ậa]t\s+t[ưu]|đ[ạa]i\s+tu)/i;
const OTHER_ITEM = /^\W*(?:\d+\W+)?(?:l[ắa]p\s+đ[ặa]t|chi\s+ph[íi]|v[ậa]n\s+chuy[ểe]n|t[ủu]\s|b[ộo]\s+s[ạa]c|d[âa]y\s|c[áa]p\s|ph[ụu]\s+ki[ệe]n|h[ưu][ớo]ng\s+d[ẫa]n|đ[àa]o\s+t[ạa]o)/i;
export function amfWhy(text, { head = "" } = {}) {
  const t = String(text || "");
  if (MAINT_TENDER.test(head || t.slice(0, 3000))) return null;
  // A table flattened into one long line holds many requirements: read it sentence by sentence (IB2600592658: "Lắp đặt máy
  // phát điện, tủ ATS" in the same line as the controller's row).
  const lines = t.split("\n").flatMap((l) => (l.length > 200 ? l.split(/\t|\s[-–•+]\s|;\s|\.\s/) : [l])), hit = (l) => AMF_RE.test(l) || AMF_ABBR.test(l);
  let ctlAt = -99;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (AMF_NAMED(l)) return { why: "named", line: l.trim() };
    // Work on the site, another item of the goods, or the ATS cabinet in a list of goods: not the controller's requirement.
    if (OTHER_ITEM.test(l) || /t[ủu]\s+ATS\s*,|\bATS\)?\s+s[ảa]n\s+xu[ấa]t|^\W*b[ộo]\s+ATS\s+\d/i.test(l)) { ctlAt = -99; continue; }
    if (CTL_WORD.test(l)) ctlAt = i;
    else if (HEADING.test(l)) ctlAt = -99;
    if (!hit(l)) continue;
    if (i - ctlAt <= 8 || CTL_WORD.test(lines[i + 1] || "")) return { why: "controller", line: l.trim() };
  }
  return null;
}
export const needsAmf = (text, opts) => !!amfWhy(text, opts);

// The line of Q1: "Phương án khác đạt tương đương: DSE7320 MKII + DSE890 MKII (đạt 5/7 ...)".
export const altLineOf = (alts = []) => (alts.length ? `Phương án khác đạt tương đương: ${alts.map((a) => `${[a.model, ...a.modules.map((m) => m.model)].join(" + ")} (${a.notOffered ? `${CTL_ALT_LABEL}; ` : a.offeredBy ? `NCC ${a.offeredBy} chào; ` : ""}${a.kind ? `${KIND_VI[a.kind]} theo datasheet hãng; ` : ""}truyền thông: code dò datasheet đạt ${a.met}/${a.total}${a.unclear.length ? `, chưa rõ: ${a.unclear.join(", ")}` : ""}${a.notMet?.length ? `, không đạt (hết khe cắm mô-đun theo manual): ${a.notMet.join(", ")}` : ""})`).join("; ")}` : "");
