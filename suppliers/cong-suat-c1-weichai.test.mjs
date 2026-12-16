// cong-suat-c1 (16/12/2026): công suất động cơ từ trang dòng máy Baudouin trên trang Weichai (weichai-power n1015–1020), lô C1 của
// codex-3lo-1612. Nạp bằng maker-datasheets.mjs --html (tệp đã tải), đọc qua CAT.makerAcrossFacts (B) "Engine Model | … | Prime Power/Speed
// (kWm/rpm) | Standby Power/Speed (kWm/rpm)". Kiểm trên dữ liệu thật cn/: nguồn là tên miền Weichai, mọi dòng bảng có nguyên văn trong tệp
// nguồn, sáu hàng "6M31G…/6" ghi 1500 rpm (mã /6 là bản 60 Hz) đã bỏ khỏi bảng n1017 (tệp nguồn giữ), số ra đúng model / mức / tốc độ,
// và bảng mới không dựng bản ghi danh mục.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NS = [1015, 1016, 1017, 1018, 1019, 1020];
const rec = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "weichai-power.json"), "utf8"));
const only = { ...rec, specTables: rec.specTables.filter((t) => NS.includes(t.n)) };
const sp = (s) => String(s).replace(/\s+/g, " ").trim();

test("nguồn tier A trên tên miền Weichai, tệp nguồn có thật, mọi dòng bảng có nguyên văn trong tệp", () => {
  for (const n of NS) {
    const s = rec.sources.find((x) => x.n === n);
    assert.ok(s, `n${n}: thiếu source`);
    assert.equal(s.tier, "A");
    assert.match(new URL(s.url).hostname, /^en\.weichaipower\.com$/, `n${n} ${s.url}`);
    const text = fs.readFileSync(path.join(ROOT, "sources", "weichai-power", `${n}.md`), "utf8"), lines = new Set(text.split(/\r?\n/).map(sp));
    assert.equal(text.split("\n", 1)[0], `URL: ${s.url}`);
    const ts = rec.specTables.filter((t) => t.n === n);
    assert.ok(ts.length, `n${n}: thiếu bảng`);
    for (const t of ts) for (const l of [...t.header, ...t.rows]) assert.ok(lines.has(sp(l)), `n${n}: "${l}" không có trong tệp nguồn`);
  }
});

test("6M31 n1017: hàng mã /6 ghi 1500 rpm đã bỏ khỏi bảng, vẫn có trong tệp nguồn", () => {
  const rows = rec.specTables.filter((t) => t.n === 1017).flatMap((t) => t.rows);
  assert.ok(!rows.some((r) => /^\| 6M31G\d+\/6 \|/.test(r)), "còn hàng 6M31…/6");
  assert.equal(rows.filter((r) => /^\| 6M31G\d+(D3)?\/5 \|/.test(r)).length, 6 + 6);
  const src = fs.readFileSync(path.join(ROOT, "sources", "weichai-power", "1017.md"), "utf8");
  assert.match(src, /\| 6M31G580\/6 \| 18\.5 \| 4 \| 580\/1500 \| 640\/1500 \|/);
});

test("bảng mới không dựng bản ghi danh mục", () => {
  const cat = C.build([only]);
  assert.deepEqual([...(cat.engines || []), ...(cat.alternators || []), ...(cat.gensets || [])].map((e) => e.key), []);
});

test("modelFacts: công suất prime / standby đúng hàng model, tốc độ của chính ô", () => {
  const facts = (model) => {
    const f = modelFacts({ engines: [{ key: C.keyOf(model), model, make: "Baudouin", uses: [] }], alternators: [] }, [only]);
    return (f.get(`engine:${C.keyOf(model)}`) || []).filter((x) => /^eng/.test(x.key)).map((x) => `${x.key}=${x.value}@${x.rpm}`).sort();
  };
  assert.deepEqual(facts("12M33G8D3/5"), ["engPrime=1130/1500@1500", "engStandby=1240/1500@1500"]);
  assert.deepEqual(facts("8M33G4D3/5"), ["engPrime=815/1500@1500", "engStandby=895/1500@1500"]);
  assert.deepEqual(facts("6M31G1000/5"), ["engPrime=800/1500@1500", "engStandby=880/1500@1500"]);
  assert.deepEqual(facts("6M33G8D2/6"), ["engPrime=610/1800@1800", "engStandby=670/1800@1800"]);
  assert.deepEqual(facts("16M33G0D3/5"), ["engPrime=1390/1500@1500", "engStandby=1530/1500@1500"]);
  // Bảng 6M33 đời cũ n1019 ghi số không kèm tốc độ ("| 6M33G660/5 | 19.6 | 4 | 536 | 587 |"): không biết tần số → không ra công suất.
  assert.deepEqual(facts("6M33G660/5"), []);
  // Mã /6 của 6M31 (bỏ khỏi bảng) không ra công suất.
  assert.deepEqual(facts("6M31G580/6"), []);
});
