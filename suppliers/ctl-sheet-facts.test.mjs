// node --test suppliers/ctl-sheet-facts.test.mjs — ctl-sheet-facts (Khoa duyệt 07/12/2026, nghiem-thu/bdk-bo-doc-b.md câu 3,
// bdk-bo-doc-c.md câu B): controllerSheetFacts không còn gắn dòng chung của tờ cho model nhắc GẦN NHẤT.
// (1) "easYgen-3100XT/3200XT-P1(-LT)" là hai model (EASYGEN3200 trước chỉ có 1 dòng của chính tờ nó).
// (2) Mục của một số model kết thúc ở tiêu đề đánh số của manual ("4.3 AUTOMATIC START/STOP OPERATION"); tiêu đề đánh số nêu
//     model ("5.6.2 HGM9610 SWITCH CONTROL PROCEDURES") mở mục của model đó tới tiêu đề đánh số cùng / cao cấp hơn.
// (3) "HGM9620)" (đuôi "(unavailable for HGM9620)") không mở mục; "HGM7110N, especially …" nối câu "HGM7120N: … based on" là của HGM7120N.
// (4) Soát #1324 (điều phối 07/12): mục đánh số có nhãn model ("1) HGM420: …", "| 1) | HGM6120UC, …") giữ model tới mục kế; mục mới
//     ("| c) | …") không nối dòng trước; "NOTE: HGM9610 has no …" bỏ HGM9610 khỏi dòng ngay trước.
// (5) bdk-don-1324 (soát #1324 lần 2): đuôi "(unavailable for X)" / "(only suit for X)" ở dòng sau giới hạn model của phím ngay trên;
//     phím đôi Close ↔ Open không đuôi nhận cùng giới hạn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const C = await import("./config-bot.mjs");
const sup = (id) => JSON.parse(fs.readFileSync(path.join(here, "cn", `${id}.json`), "utf8"));
const facts = (id, n) => { const s = sup(id); return C.controllerSheetFacts(s, s.specTables.find((t) => t.n === n && /ata/.test(t.title || ""))); };
const linesOf = (f, m) => f.filter((x) => x.model === m).map((x) => x.f.line);
const has = (f, m, re) => f.some((x) => x.model === m && re.test(x.f.line));
const run = (title, rows) => C.controllerSheetFacts({ id: "x" }, { n: 1, title, rows });
const of = (out, m) => out.filter((x) => x.model === m).map((x) => x.f.line);

test("easYgen-3100XT/3200XT-P1: dòng đầu nêu cả hai model, EASYGEN3200 nhận các dòng chung như EASYGEN3100", () => {
  const f = facts("woodward", 1003), a = linesOf(f, "EASYGEN3100"), b = linesOf(f, "EASYGEN3200");
  assert.ok(b.length > 100, `EASYGEN3200 ${b.length} dòng`);
  assert.ok(has(f, "EASYGEN3200", /Proportional load sharing \(isochronous or droop\) of up to 32 generators/));
  assert.ok(has(f, "EASYGEN3200", /Phase rotation \(ANSI 47\)/));
  // dòng chỉ nêu 3200XT vẫn chỉ của EASYGEN3200
  assert.ok(!has(f, "EASYGEN3100", /Graphical overview of generators and mains on easYgen-3200XT/));
  for (const l of a) assert.ok(b.includes(l), `EASYGEN3200 thiếu dòng chung: ${l}`);
});

test("ctlNames dạng gạch chéo của Woodward: 'easYgen-1700/-1800', 'easYgen-3400XT/3500XT'", () => {
  const out = run("Woodward easYgen-1700 / easYgen-1800", ["Intro", "| Weight | easYgen-1700/-1800: 0.85 kg", "Other"]);
  assert.ok(of(out, "EASYGEN1700").includes("| Weight | easYgen-1700/-1800: 0.85 kg"));
  assert.ok(of(out, "EASYGEN1800").includes("| Weight | easYgen-1700/-1800: 0.85 kg"));
});

test("HGM9600: dòng chung sau 'HGM9620)' thuộc cả HGM9610; mục 5.6.1 HGM9620 / 5.6.2 HGM9610 đúng model", () => {
  const f = facts("smartgen", 1006);
  // trước: dòng 297 "HGM9620)" mở mục HGM9620 tới hết phần 6 → HGM9610 mất cả mục cảnh báo / dừng máy
  for (const m of ["HGM9610", "HGM9620"]) {
    assert.ok(has(f, m, /^\| Up\/Increase \| 1\) Screen scroll;/), `${m} phím Up`);
    assert.ok(has(f, m, /^\| 1 \| Emergency Stop$/), `${m} Emergency Stop`);
    assert.ok(has(f, m, /^\| 34 \| GSM Comm\. Fail$/), `${m} GSM Comm. Fail`);
  }
  // 5.6.1 HGM9620 SWITCH CONTROL PROCEDURES: chuyển nguồn lưới ↔ máy (AMF) chỉ của HGM9620
  assert.ok(has(f, "HGM9620", /^To transfer load from mains to generator|\| To transfer load from mains to generator/));
  assert.ok(!has(f, "HGM9610", /To transfer load from mains to generator need to press mains switch off key/));
  // 5.6.2 HGM9610 SWITCH CONTROL PROCEDURES: chỉ của HGM9610 (trước rơi vào HGM9620)
  assert.ok(has(f, "HGM9610", /^Generator off-load is transferred into generator load, close generator outputs\.$/));
  assert.ok(!has(f, "HGM9620", /^Generator off-load is transferred into generator load, close generator outputs\.$/));
  // dòng nêu riêng một model vẫn chỉ của model đó
  assert.ok(!has(f, "HGM9620", /NOTE: HGM9610 has no mains status screen/));
});

test("HGM7100N: 'HGM7110N, especially …' nối câu của HGM7120N; mục 5.1 HGM7120N / 5.2 HGM7110N; phần chung thuộc cả hai", () => {
  const f = facts("smartgen", 1007);
  assert.ok(has(f, "HGM7120N", /^HGM7110N, especially suitable for single unit automation/));
  assert.ok(!has(f, "HGM7110N", /^HGM7110N, especially suitable for single unit automation/));
  assert.ok(has(f, "HGM7120N", /^one way Mains\.$/) && !has(f, "HGM7110N", /^one way Mains\.$/));
  for (const m of ["HGM7110N", "HGM7120N"]) {
    assert.ok(has(f, m, /^Main features are as below:$/), `${m} Main features`);
    assert.ok(has(f, m, /^\| 1 \| Emergency Stop$/), `${m} Emergency Stop`);
  }
  // 5.1 HGM7120N BREAKER CONTROL PROCESS → 5.1.1 / 5.1.2 của HGM7120N (trước rơi vào HGM7110N)
  assert.ok(has(f, "HGM7120N", /^Operators control ATS load transfer by close\/open key\.$/));
  assert.ok(!has(f, "HGM7110N", /^Operators control ATS load transfer by close\/open key\.$/));
});

test("HGM400: mục 'HGM420 Panel Indicators' dừng ở '4.3 AUTOMATIC START/STOP OPERATION'; HGM410 nhận phần 5 PROTECTION", () => {
  const f = facts("smartgen", 1010);
  for (const m of ["HGM410", "HGM420"]) {
    assert.ok(has(f, m, /^4\.3 AUTOMATIC START\/STOP OPERATION$/), m);
    assert.ok(has(f, m, /^5\.1 WARNINGS$/), m);
    assert.ok(has(f, m, /^\| 4 \| Fail To Stop$/), m);
  }
  assert.ok(!has(f, "HGM410", /^1\) HGM420: when mains is abnormal/));
  assert.ok(!has(f, "HGM420", /^2\) HGM410: When “Remote Start” is active/));
});

test("bảng dựng tay: tiêu đề đánh số đóng mục của một model; dòng bảng / giá trị không phải tiêu đề", () => {
  const out = run("HGM7100N SERIES (HGM7110N/7120N)", [
    "HGM7120N Panel Indicators", "LED of mains", "4.3 AUTOMATIC START/STOP OPERATION", "Start delay begins.",
    "5.1 HGM7120N BREAKER CONTROL PROCESS", "| 5.1.1 | MANUAL SWITCHING PROCESS", "Mains breaker opens.",
    "| 42 | Mains Voltage L2", "15 V - 333 V AC (L-N)", "5.2 HGM7110N BREAKER CONTROL PROCESS", "Gen breaker closes.", "6 PROTECTION", "Over speed",
  ]);
  assert.deepEqual(of(out, "HGM7110N"), ["4.3 AUTOMATIC START/STOP OPERATION", "Start delay begins.", "5.2 HGM7110N BREAKER CONTROL PROCESS", "Gen breaker closes.", "6 PROTECTION", "Over speed"]);
  assert.deepEqual(of(out, "HGM7120N"), ["LED of mains", "4.3 AUTOMATIC START/STOP OPERATION", "Start delay begins.", "5.1 HGM7120N BREAKER CONTROL PROCESS", "| 5.1.1 | MANUAL SWITCHING PROCESS", "Mains breaker opens.", "| 42 | Mains Voltage L2", "15 V - 333 V AC (L-N)", "6 PROTECTION", "Over speed"]);
});

test("DSE6110 / DSE6120 MKIII: tiêu đề cắt hai dòng '| DSE6110 MKIII | Auto Start' + '| & | DSE6120' là của cả hai", () => {
  const f = facts("deep-sea-electronics", 1002);
  for (const m of ["DSE6110MKIII", "DSE6120MKIII"]) {
    assert.ok(has(f, m, /^\| CAN \| 1 Port$/), `${m} CAN`);
    assert.ok(has(f, m, /^\| Overall \(W x H x D\) \| 221 mm x 163 mm x 42\.5 mm/), `${m} kích thước`);
  }
});

test("DSE: tờ hai cột không đổi (đề mục 'DSEnnnn …' không đánh số giữ như cũ)", () => {
  const f = facts("deep-sea-electronics", 1001);
  assert.ok(has(f, "DSE7320MKII", /^Features$/) && !has(f, "DSE7310MKII", /^Features$/));
  assert.ok(has(f, "DSE7310MKII", /^\| Number \| DSE7310 MKII: 1$/) && !has(f, "DSE7320MKII", /^\| Number \| DSE7310 MKII: 1$/));
});

// Soát #1324 bảng B: 22 dòng (33 cặp) riêng của bản có lưới không gắn cho bản không lưới.
const SOAT_B = [
  // 1006: +1 from row 260 (R154 kept the repeat "Panel" of HGM9620 at 260).
  ["smartgen", 1006, ["HGM9610"], [335, 345, 505, 506, 530, 531]],
  ["smartgen", 1010, ["HGM410"], [211, 212, 238, 259, 260]],
  ["smartgen", 1002, ["HGM6110U", "HGM6110UC"], [196, 219, 233, 234, 235, 236, 237, 238, 239, 240, 241]],
];
test("soát #1324: dòng lưới của mục '1) HGM420: …' / '1. HGM9620: …' / '1) HGM6120UC, …' không thuộc bản không lưới", () => {
  for (const [id, n, bad, rows] of SOAT_B) {
    const s = sup(id), t = s.specTables.find((x) => x.n === n && /ata/.test(x.title || "")), f = C.controllerSheetFacts(s, t);
    for (const r of rows) {
      const ms = f.filter((x) => x.f.line === t.rows[r]).map((x) => x.model);
      assert.ok(ms.length, `${id} ${n}:${r} không còn model nào`);
      for (const m of bad) assert.ok(!ms.includes(m), `${id} ${n}:${r} ${m}: ${t.rows[r]}`);
    }
  }
});

test("mục đánh số có nhãn model: giữ tới mục kế; mục chữ cái mới không nối dòng trước; NOTE 'has no' bỏ model khỏi dòng trước", () => {
  const out = run("HGM7100N SERIES (HGM7110N/7120N)", [
    "Auto Start Sequence,", "| a) | HGM7120N: When Mains is abnormal, it enters", "“mains abnormal delay”.", "When mains abnormal delay is over, it starts.",
    "b) HGM7110N: It enters “start delay” as soon as “Remote Start” is active.", "| c) | Start Delay countdown is shown on LCD.",
    "★Mains, including as below,", "NOTE: HGM7110N has no this page.", "★Load, including as below,",
  ]);
  assert.deepEqual(of(out, "HGM7110N"), ["Auto Start Sequence,", "b) HGM7110N: It enters “start delay” as soon as “Remote Start” is active.", "| c) | Start Delay countdown is shown on LCD.", "NOTE: HGM7110N has no this page.", "★Load, including as below,"]);
  assert.deepEqual(of(out, "HGM7120N"), ["Auto Start Sequence,", "| a) | HGM7120N: When Mains is abnormal, it enters", "“mains abnormal delay”.", "When mains abnormal delay is over, it starts.", "| c) | Start Delay countdown is shown on LCD.", "★Mains, including as below,", "★Load, including as below,"]);
});

test("bdk-don-1324: phím có đuôi \"(unavailable for X)\" / \"(only suit for X)\" ở dòng sau; phím đôi Close ↔ Open không đuôi nhận cùng giới hạn", () => {
  const f = facts("smartgen", 1006), g = facts("smartgen", 1007);
  const at = (ff, re) => [...new Set(ff.filter((x) => re.test(x.f.line)).map((x) => x.model))].sort();
  // HGM9600 (1006): Close (4 dòng + đuôi "HGM9620)") và Open (đôi của Close) chỉ HGM9610; Gen Close/Open (đuôi "HGM9610)") chỉ HGM9620.
  for (const re of [/^\| Close \| Control close$/, /^\| breaker \| in$/, /^\| manual \| mode\.$/, /^\| \(unavailable \| for$/, /^\| Open \| Control open$/]) assert.deepEqual(at(f, re), ["HGM9610"], String(re));
  assert.deepEqual(at(f, /^\| Gen Close\/Open \|/), ["HGM9620"]);
  // Mains Close/Open: đuôi của nó mất trong bản PDF, không đôi với phím nào → giữ như cũ.
  assert.deepEqual(at(f, /^\| Mains Close\/Open \|/), ["HGM9610", "HGM9620"]);
  // Dòng đuôi giữ như cũ; phím sau đó chung.
  assert.deepEqual(at(f, /^HGM9620\)$/), ["HGM9620"]);
  assert.deepEqual(at(f, /^\| Up\/Increase \|/), ["HGM9610", "HGM9620"]);
  // HGM7100N (1007): C/O "(only suit for HGM7120N)"; Close "(only suit for HGM7110N)" và Open (đôi); dòng sau Open chung.
  assert.deepEqual(at(g, /^\| C\/O \|/), ["HGM7120N"]);
  assert.deepEqual(at(g, /^\| Close \| Press this key/), ["HGM7110N"]);
  assert.deepEqual(at(g, /^\| Open \| Press this key/), ["HGM7110N"]);
  assert.deepEqual(at(g, /^Pressing this key will enter Main Menu;$/), ["HGM7110N", "HGM7120N"]);
  // Bảng dựng tay: phím không phải đôi (Start sau Stop) không nhận giới hạn; dòng thiếu model nào thì giữ.
  const out = run("HGM9600 SERIES (HGM9610/9620)", ["| Stop | Control stop", "| (unavailable | for", "HGM9620)", "| Start | Control start", "| Close | Control close", "(only suit for HGM9999)", "| Open | Control open"]);
  assert.deepEqual(of(out, "HGM9610"), ["| Stop | Control stop", "| (unavailable | for", "| Start | Control start", "| Close | Control close", "| Open | Control open"]);
  assert.deepEqual(of(out, "HGM9620"), ["HGM9620)", "| Start | Control start", "| Close | Control close", "| Open | Control open"]);
});
