// agy-nap-lo5 đầu phát (Khoa 16/12/2026): 10 tờ Stamford (PI734B, PI144D / F / G, S5L1D-E4, S4L1D-F41, S4L1S-E4, UCI274H / E,
// S6L1D-G4) từ stamford-avk.com nạp bằng maker-datasheets.mjs vào stamford-avk-china n1100–1109. Soát tay bỏ khỏi bảng: câu văn xuôi
// lọt nhãn A.V.R. / ngắn mạch ("QUALITY ASSURANCE", "presence of certain radio…", "7)") và dòng tiêu đề hai cột "| 1 BEARING | 2 BEARING"
// (fact bearing = "2 BEARING" cho tờ ghi cả hai kiểu). Dòng vẫn có trong tệp nguồn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ID = "stamford-avk-china", NS = [1100, 1101, 1102, 1103, 1104, 1105, 1106, 1107, 1108, 1109];
const rec = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${ID}.json`), "utf8"));
const sp = (s) => String(s).replace(/\s+/g, " ").trim();
const only = { ...rec, specTables: rec.specTables.filter((t) => NS.includes(t.n)) };

test("mỗi tờ: nguồn tier A trên stamford-avk.com, mọi dòng bảng có nguyên văn trong tệp nguồn", () => {
  for (const n of NS) {
    const s = rec.sources.find((x) => x.n === n);
    assert.ok(s && s.tier === "A", `n${n}`);
    assert.equal(new URL(s.url).hostname, "www.stamford-avk.com");
    const lines = new Set(fs.readFileSync(path.join(ROOT, s.file), "utf8").split(/\r?\n/).map(sp));
    const ts = rec.specTables.filter((t) => t.n === n);
    assert.equal(ts.length, 1, `n${n}`);
    assert.match(ts[0].title, /^Datasheet: /);
    for (const l of ts[0].rows) assert.ok(lines.has(sp(l)), `n${n}: ${l}`);
  }
});

test("dòng soát tay đã bỏ khỏi bảng (vẫn còn trong tệp nguồn)", () => {
  const rows = only.specTables.flatMap((t) => t.rows);
  for (const re of [/^\| 1 BEARING \| 2 BEARING$/, /QUALITY ASSURANCE$/, /presence of certain radio/, /^\| VOLTAGE REGULATORS \|/, /DECREMENT CURVES \(page \| 7\)/, /^\| 300% sustained/])
    assert.ok(!rows.some((l) => re.test(l)), String(re));
  assert.match(fs.readFileSync(path.join(ROOT, "sources", ID, "1103.md"), "utf8"), /\| 1 BEARING \| 2 BEARING/);
});

test("bảng mới không dựng bản ghi danh mục; modelFacts gắn số cho đúng model của tiêu đề", () => {
  const cat = C.build([only]);
  assert.deepEqual([...(cat.engines || []), ...(cat.alternators || [])].map((e) => e.key), []);
  const alt = (m) => ({ key: C.keyOf(m), model: m, make: "Stamford", uses: [] });
  const f = modelFacts({ engines: [], alternators: [alt("PI144D"), alt("UCI274E")] }, [only]);
  const of = (m) => (f.get(`alternator:${C.keyOf(m)}`) || []).map((x) => `${x.key}=${x.value}`).sort();
  assert.ok(of("PI144D").includes("ip=IP23") && of("PI144D").includes("insul=CLASS H"));
  assert.ok(!of("PI144D").some((x) => /^bearing=|^avr=QUALITY/.test(x)), of("PI144D").join(", "));
  assert.ok(of("UCI274E").includes("avr=MX321") && !of("UCI274E").some((x) => /having a quality|2\/3 pitch/.test(x)));
});
