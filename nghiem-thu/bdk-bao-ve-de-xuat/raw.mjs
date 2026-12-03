// node raw.mjs <repo> <ctl.json> <out.tsv> : quét MỌI dòng tờ hãng BĐK mà controllerSheetFacts gắn cho từng model (như bộ đọc),
// khớp từ điển khái niệm (EN + ANSI + 中文), đếm model có dòng; so với model bản chuẩn đã có giá trị.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, ctlJson, outTsv] = process.argv.slice(2);
const S = path.join(repo, "suppliers");
await import(pathToFileURL(path.join(repo, "web", "spec-std.js")).href);
await import(pathToFileURL(path.join(S, "spec-standard.mjs")).href); // nạp catalog
const { controllerSheetFacts } = await import(pathToFileURL(path.join(S, "config-bot.mjs")).href);
const { otherSheet, foreignSheet, skipOf } = await import(pathToFileURL(path.join(S, "controllers-features.mjs")).href);
const NFKC = (s) => String(s ?? "").normalize("NFKC").replace(/\s+/g, " ").trim();
// [id, nhóm, regex]
export const DICT = [
  ["overspeed", "bv-dong-co", /\bover[\s-]?speed\b|超速/i],
  ["underspeed", "bv-dong-co", /\bunder[\s-]?speed\b|欠速/i],
  ["low_oil_pressure", "bv-dong-co", /\blow\s+oil\s+pressure\b|\boil\s+pressure\s+(?:low|alarm|shutdown|warning)\b|低油压|油压低/i],
  ["high_coolant_temp", "bv-dong-co", /\bhigh\s+(?:coolant|water|engine|cooling\s+water)\s+temp|\b(?:coolant|water|engine)\s+temp(?:erature)?\s+(?:high|alarm|shutdown)\b|\bhigh\s+temp(?:erature)?\b|高水温|水温高|温度高/i],
  ["low_coolant_level", "bv-dong-co", /\b(?:low\s+)?coolant\s+level\b|低水位|水位低/i],
  ["low_fuel_level", "bv-dong-co", /\b(?:low\s+)?fuel\s+level\b|燃油位|油位低/i],
  ["fail_to_start", "bv-dong-co", /\bfail(?:ed|ure)?\s+to\s+start\b|\bstart(?:ing)?\s+fail(?:ure)?\b|\bcrank\s+fail|启动失败/i],
  ["fail_to_stop", "bv-dong-co", /\bfail(?:ed|ure)?\s+to\s+stop\b|\bstop\s+fail(?:ure)?\b|停机失败/i],
  ["charge_fail", "bv-dong-co", /\bcharg(?:e|ing)(?:\s+alternator)?\s+fail|\bD\+\s*fail|充电失败/i],
  ["loss_speed_signal", "bv-dong-co", /\bloss\s+of\s+(?:speed|mpu|magnetic\s+pick-?up)|\bspeed\s+signal\s+(?:loss|lost|fail)|速度信号丢失/i],
  ["battery_voltage", "bv-dong-co", /\b(?:low|high|under|over)[\s-]+battery\b|\bbattery\s+(?:under|over|low|high)[\s-]?volt|\baux(?:iliary)?\s+(?:supply|battery)|电池电压/i],
  ["emergency_stop", "bv-dong-co", /\bemergency[\s-]*stop\b|紧急停机|急停/i],
  ["ecu_fail", "bv-dong-co", /\bECU\s+(?:fail|alarm|warning|shutdown|comm)|\bCAN\s+(?:fail|error|comm)/i],
  ["sensor_open", "bv-dong-co", /\b(?:sensor|sender)\s+(?:open|fail|fault)|\bopen\s+circuit\b|断线|开路/i],
  ["maintenance", "bv-dong-co", /\bmaintenance\s+(?:alarm|due|warning|call)|维护/i],
  ["overvoltage", "bv-dien", /\bover[\s-]?voltage\b|\bANSI\s*59\b|过压/i],
  ["undervoltage", "bv-dien", /\bunder[\s-]?voltage\b|\bANSI\s*27\b|欠压/i],
  ["overfrequency", "bv-dien", /\bover[\s-]?freq(?:uency|uaency)?\b|过频/i],
  ["underfrequency", "bv-dien", /\bunder[\s-]?freq(?:uency)?\b|欠频/i],
  ["overcurrent", "bv-dien", /\bover[\s-]?current\b|\bIDMT\b|过流/i],
  ["short_circuit", "bv-dien", /\bshort[\s-]?circuit\b|短路/i],
  ["earth_fault", "bv-dien", /\bearth[\s-]*fault\b|\bground[\s-]*fault\b|\bearth\s+(?:over-?)?current\b|接地/i],
  ["reverse_power", "bv-dien", /\breverse[\s-]*power\b|\b32R\b|逆功率/i],
  ["overload", "bv-dien", /\bover[\s-]?load\b|\bexcess\s+power\b|过载|过功率/i],
  ["current_unbalance", "bv-dien", /\bcurrent\s+unbalance|\bunbalanced?\s+current|\bnegative\s+sequence\s+current|电流不平衡/i],
  ["voltage_unbalance", "bv-dien", /\bvoltage\s+(?:unbalance|asymmetr)|\bunbalanced?\s+voltage|\bnegative\s+sequence\s+voltage|电压不平衡/i],
  ["phase_sequence", "bv-dien", /\bphase\s+(?:sequence|rotation|order)\b|相序/i],
  ["loss_excitation", "bv-dien", /\b(?:loss\s+of\s+excitation|excitation\s+loss|under-?excitation|var\s+import)\b|失磁/i],
  ["rocof_vs", "bv-dien", /\bROCOF\b|\bdf\/dt\b|\bvector[\s-]*shift\b/i],
  ["breaker_fail", "bv-dien", /\bbreaker\s+fail|\b50BF\b|合闸失败|分闸失败/i],
  ["alarm_kind", "loai-canh-bao", /\b(?:warning|shutdown|electrical\s+trip|trip\s+and\s+stop|load[\s_-]?dump|controlled\s+shutdown)\b|警告|跳闸/i],
  ["display_lcd", "hien-thi", /\bLCD\b|\bTFT\b|\bOLED\b|\b\d{2,4}\s*[x×]\s*\d{2,4}\s*(?:px|pixels?|dots?)?\b|\bback-?lit\b|\bbacklight|\b\d-line\b|液晶/i],
  ["led", "hien-thi", /\bLEDs?\b|指示灯/i],
  ["languages", "hien-thi", /\blanguages?\b|\bmultilingual\b|语言/i],
  ["io_digital", "io", /\b(?:digital|binary|configurable|programmable)\s+(?:inputs?|outputs?)\b|\brelay\s+outputs?\b|数字输入|数字输出|继电器输出/i],
  ["io_analogue", "io", /\banalog(?:ue)?\s+(?:inputs?|outputs?)\b|模拟量/i],
  ["max_sets", "max_sets", /\bup\s+to\s+\d{1,3}\s+(?:gen[\s-]?sets|generators|generating\s+sets|sets|controllers|units)\b|\b\d{1,3}\s+(?:gen[\s-]?sets|generators)\s+in\s+parallel/i],
];
const FIELD_OF = { overcurrent: "prot_overcurrent", earth_fault: "prot_earth_fault", reverse_power: "prot_reverse_power", rocof_vs: "prot_mains_decoupling", emergency_stop: "emergency_stop",
  display_lcd: "display", languages: "languages", io_digital: "io", io_analogue: "io", max_sets: "max_sets" };
const dir = path.join(S, "cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const { docs } = JSON.parse(fs.readFileSync(ctlJson, "utf8"));
const catKeys = new Set(docs.filter((d) => d.inCat).map((d) => d.key));
const hit = new Map(DICT.map(([id]) => [id, { models: new Set(), modelsOk: new Set(), lines: 0, sample: null, brands: {} }]));
const brandOf = new Map(docs.map((d) => [d.key, d.brand]));
let nLines = 0;
const rowsOut = [];
for (const s of list) {
  if (s.role !== "controller_maker") continue;
  for (const t of s.specTables || []) {
    if (otherSheet(t.title) || foreignSheet(t)) continue;
    const seen = new Set();
    for (const { model, f } of controllerSheetFacts(s, t)) {
      const k = `${model}\u0000${f.line}`; if (seen.has(k)) continue; seen.add(k); nLines++;
      const l = NFKC(f.line), sk = skipOf(l);
      for (const [id, grp, re] of DICT) if (re.test(l)) {
        const h = hit.get(id); h.models.add(model); h.lines++; if (!sk) h.modelsOk.add(model);
        if (!h.sample && !sk && l.length < 160) h.sample = `${s.id} ${t.n}: ${l}`;
        rowsOut.push([id, grp, model, s.id, t.n, sk || "", l.slice(0, 300)].join("\t"));
      }
    }
  }
}
const have = (fid) => new Set(docs.filter((d) => d.f[fid]?.length).map((d) => d.key));
const prot = have("protections");
console.log(`dòng (model, dòng) đã quét: ${nLines}`);
console.log("id\tnhom\tmodel_co_dong\tmodel_co_dong_khong_bi_SKIP\tmodel_trong_danh_muc\tban_chuan_da_co(truong)\tmau");
for (const [id, grp] of DICT) {
  const h = hit.get(id), fid = FIELD_OF[id], hv = fid ? have(fid) : null;
  const inCat = [...h.modelsOk].filter((m) => catKeys.has(m)).length;
  console.log([id, grp, h.models.size, h.modelsOk.size, inCat, fid ? `${fid} ${[...h.modelsOk].filter((m) => hv.has(m)).length}/${hv.size}` : `protections ${[...h.modelsOk].filter((m) => prot.has(m)).length}`, h.sample || ""].join("\t"));
}
fs.writeFileSync(outTsv, "khai_niem\tnhom\tmodel\tncc\tn\tskip\tdong\n" + rowsOut.join("\n") + "\n");
