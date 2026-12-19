// cong-suat-c1-tiep (17/12/2026): Khoa duyệt yc-europe.com (YC-Europe GmbH, tổ chức bán hàng châu Âu của Yuchai) là trang hãng Yuchai
// (cau-hoi cong-suat-c1 C1). Bốn trang G-drive (YC6A, YC6C, YC6TD/YC6T, YC6G) nạp vào hồ sơ `yuchai` n1025–1028 bằng
// maker-datasheets.mjs --html trên tệp Firecrawl đã tải; bảng ngang "| Model | … |" đọc qua CAT.makerAcrossFacts (A) với ba nhãn mới của
// trang này ("Prime power / Speed (kW/r/min)", "Standby power / Speed (kW/r/min)", "Displacement of piston (L)", "No. of cylinders – Bore ×
// Stroke (mm)"). Trang YC6G chỉ một cột model: bảng dựng như n1014 YCA08 (tiêu đề "| Model | YC6G245L-D20", dòng = các dòng bảng còn lại).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NS = [1025, 1026, 1027, 1028];
const rec = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "yuchai.json"), "utf8"));
const only = { ...rec, specTables: rec.specTables.filter((t) => NS.includes(t.n)) };
const sp = (s) => String(s).replace(/\s+/g, " ").trim();

test("nguồn tier A trên yc-europe.com, mọi dòng bảng có nguyên văn trong tệp nguồn", () => {
  for (const n of NS) {
    const s = rec.sources.find((x) => x.n === n);
    assert.ok(s, `n${n}: thiếu source`);
    assert.equal(s.tier, "A");
    assert.match(new URL(s.url).hostname, /^www\.yc-europe\.com$/, `n${n} ${s.url}`);
    const text = fs.readFileSync(path.join(ROOT, "sources", "yuchai", `${n}.md`), "utf8"), lines = new Set(text.split(/\r?\n/).map(sp));
    assert.equal(text.split("\n", 1)[0], `URL: ${s.url}`);
    const ts = rec.specTables.filter((t) => t.n === n);
    assert.equal(ts.length, 1, `n${n}`);
    for (const l of [...ts[0].header, ...ts[0].rows]) assert.ok(lines.has(sp(l)), `n${n}: "${l}" không có trong tệp nguồn`);
  }
});

test("bảng mới không dựng bản ghi danh mục (makerAcrossFacts đọc)", () => {
  const cat = C.build([only]);
  assert.deepEqual([...(cat.engines || []), ...(cat.alternators || []), ...(cat.gensets || [])].map((e) => e.key), []);
});

test("nhãn mới khớp trọn, nhãn khác không đọc", () => {
  const t = { header: ["| Model | YC6G245L-D20"], rows: ["| Prime power / Speed (kW/r/min) | 165/1500", "| Prime power / Speed (r/min) | 1500", "| COP / Speed (kW/r/min) | 150/1500", "| Compression ratio | 16.8：1"] };
  assert.deepEqual(C.makerAcrossFacts({ id: "yuchai", role: "engine_maker" }, t).map((f) => `${f.key}=${f.value}`), ["engPower=165/1500"]);
});

test("modelFacts: công suất prime / standby, dung tích, xi lanh, đường kính × hành trình theo đúng cột model", () => {
  const facts = (model) => {
    const f = modelFacts({ engines: [{ key: C.keyOf(model), model, make: "Yuchai", uses: [] }], alternators: [] }, [only]);
    return (f.get(`engine:${C.keyOf(model)}`) || []).map((x) => `${x.key}=${x.value}${x.rpm ? `@${x.rpm}` : ""}`).sort();
  };
  assert.deepEqual(facts("YC6A200L-D20"), ["bore=108×132", "cyl=6", "disp=7.252", "engPrime=132/1500@1500", "engStandby=145/1500@1500"]);
  assert.deepEqual(facts("YC6A200Z-D20"), ["bore=108×132", "cyl=6", "disp=7.252", "engPrime=132/1800@1800", "engStandby=145/1800@1800"]);
  assert.deepEqual(facts("YC6C1020L-D20"), ["bore=200×210", "cyl=6", "disp=39.584", "engPrime=680/1500@1500", "engStandby=748/1500@1500"]);
  assert.deepEqual(facts("YC6G245L-D20"), ["bore=112×132", "cyl=6", "disp=7.8", "engPrime=165/1500@1500", "engStandby=181.5/1500@1500"]);
  // YC6T: dòng xi lanh / dung tích của trang gộp ô (2 ô cho 7 model) → không đọc, chỉ công suất.
  assert.deepEqual(facts("YC6T700L-D20"), ["engPrime=468/1500@1500", "engStandby=515/1500@1500"]);
});
