// agy-nap-lo5 (Khoa 16/12/2026): tờ chính hãng agy lô 5 / lô 6 + các lượt Firecrawl, nạp bằng maker-datasheets.mjs (tờ một model,
// trang hãng, --brochure) vào hồ sơ hãng. Kiểm trên dữ liệu thật cn/: mỗi dòng bảng có nguyên văn trong tệp nguồn, nguồn là tên miền
// của hãng, tờ một model ra đúng số của model đó trong modelFacts, các dòng soát tay đã bỏ (Cummins "Battery charging alternator"
// từng dựng bản ghi đầu phát "55 amps" trong danh mục; Yanmar "74 x | 77" ra đường kính = 77), và bảng mới không dựng bản ghi danh mục.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts } from "./config-bot.mjs";
import { brochureRatings } from "./brochure-ratings.mjs";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const read = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
// Tờ nạp ở PR này: hồ sơ → [n], và tên miền hãng của URL nguồn.
const SHEETS = {
  "cummins-engines": [[1011, 1012, 1016, 1017, 1018, 1019, 1020], /(^|\.)cummins\.com$/],
  perkins: [[1126, 1128, 1130, 1133, 1135, 1136, 1139, 1140, 1142], /^s7d2\.scene7\.com$/],
  yanmar: [[1003, 1004, 1005, 1006, 1007, 1008], /^yanmarengines\.com$/],
  "mitsubishi-engines": [[1012, 1014, 1015], /(^|\.)(mhi\.com|hubspotusercontent10\.net)$/],
  "john-deere-power": [[1003], /(^|\.)deere\.com$/],
  "ricardo-weifang": [[1001, 1002], /(^|\.)ricardoengine\.com$/],
  "weichai-power": [[1006, 1007, 1008, 1009, 1014], /(^|\.)(weichai\.com|weichaipower\.com)$/],
  yuchai: [[1024], /(^|\.)yuchaidiesel\.com$/],
};
const sp = (s) => String(s).replace(/\s+/g, " ").trim();
const tablesOf = (id, ns) => read(id).specTables.filter((t) => ns.includes(t.n));

test("mỗi tờ có nguồn tier A trên tên miền hãng, tệp nguồn có thật, mọi dòng bảng có nguyên văn trong tệp", () => {
  for (const [id, [ns, host]] of Object.entries(SHEETS)) {
    const r = read(id);
    for (const n of ns) {
      const s = r.sources.find((x) => x.n === n);
      assert.ok(s, `${id} n${n}: thiếu source`);
      assert.equal(s.tier, "A");
      assert.match(new URL(s.url).hostname.replace(/^www\./, ""), host, `${id} n${n} ${s.url}`);
      const file = path.join(ROOT, s.file);
      assert.ok(fs.existsSync(file), s.file);
      const text = fs.readFileSync(file, "utf8"), lines = new Set(text.split(/\r?\n/).map(sp));
      assert.equal(text.split("\n", 1)[0], `URL: ${s.url}`);
      const ts = r.specTables.filter((t) => t.n === n);
      assert.ok(ts.length, `${id} n${n}: thiếu bảng`);
      for (const t of ts) for (const l of [...t.header, ...t.rows]) assert.ok(lines.has(sp(l)), `${id} n${n}: "${l}" không có trong ${s.file}`);
    }
  }
});

test("dòng soát tay đã bỏ: Cummins 'Battery charging alternator', Yanmar ô đường kính × hành trình bị tách", () => {
  for (const t of tablesOf("cummins-engines", SHEETS["cummins-engines"][0])) assert.ok(!t.rows.some((l) => /Battery charging alternator/i.test(l)), t.title);
  for (const t of tablesOf("yanmar", [1003, 1004])) assert.ok(!t.rows.some((l) => /BORE X STROKE \(mm\) \| \d+ x \|/.test(l)), t.title);
  // Dòng vẫn có trong tệp nguồn (chỉ không vào bảng).
  assert.match(fs.readFileSync(path.join(ROOT, "sources/cummins-engines/1012.md"), "utf8"), /\| Battery charging alternator \| 55 amps/);
});

test("bảng mới không dựng bản ghi danh mục (trước khi bỏ dòng, Cummins ra bản ghi đầu phát '55 amps')", () => {
  for (const [id, [ns]] of Object.entries(SHEETS)) {
    const r = read(id), only = { ...r, specTables: r.specTables.filter((t) => ns.includes(t.n)) };
    const cat = C.build([only]);
    assert.deepEqual([...(cat.engines || []), ...(cat.alternators || [])].map((e) => e.key), [], id);
  }
});

test("modelFacts: tờ một model ra số của đúng model (bảng hãng engine_maker / genset_oem)", () => {
  const eng = (model, make) => ({ key: C.keyOf(model), model, make, uses: [] });
  const facts = (id, model, make) => {
    const r = read(id), [ns] = SHEETS[id], only = { ...r, specTables: r.specTables.filter((t) => ns.includes(t.n)) };
    const f = modelFacts({ engines: [eng(model, make)], alternators: [] }, [only]);
    return (f.get(`engine:${C.keyOf(model)}`) || []).map((x) => `${x.key}=${x.value}${x.rpm ? `@${x.rpm}` : ""}`).sort();
  };
  assert.deepEqual(facts("cummins-engines", "QSK50-G3", "Cummins"), ["bore=159 × 159", "cyl=16 cylinder", "disp=50.3", "fuelsys=Cummins direct injection MCRS", "oil=234.7"]);
  assert.deepEqual(facts("cummins-engines", "NT855-G6", "Cummins"), ["disp=14.0 litre (855 in.3)", "fuelsys=Direct injection", "oil=38.6"]);
  assert.ok(facts("perkins", "1103C-33TG3", "Perkins").includes("compr=18.23:1"));
  assert.deepEqual(facts("perkins", "2606A-E13TAG3", "Perkins").filter((x) => /^(cyl|compr|bore)=/.test(x)), ["bore=130 x 162 (5.1 x 6.4)", "compr=18:1", "cyl=6"]);
  // Yanmar 3TNM74F-NGGE: không còn đường kính "77" (ô tách), các số khác giữ.
  const y = facts("yanmar", "3TNM74F-NGGE", "Yanmar");
  assert.ok(!y.some((x) => x.startsWith("bore=")), y.join(", "));
  assert.ok(y.includes("disp=0.99") && y.includes("cyl=3"));
  // Weichai 16M33 khí: công suất "1280/1500" ở cột 常用功率/转速, cột 备用 "/" không ra số.
  assert.deepEqual(facts("weichai-power", "16M33D1280NG10", "Weichai").filter((x) => /^eng/.test(x)), ["engPrime=1280/1500@1500"]);
});

test("Baudouin 6M16 (n7008, --brochure): bảng ESP / PRP và bảng COP / PRP; COP không đọc thành prime", () => {
  const b = read("baudouin"), s = b.sources.find((x) => x.n === 7008);
  assert.equal(s.url, "https://baudouin.com/wp-content/uploads/2021/05/10403_6M16_Spec_Sheet_revB_.pdf");
  const { ratings } = brochureRatings(fs.readFileSync(path.join(ROOT, s.file), "utf8"), { isModel: C.isCode });
  const of = (m) => ratings.filter((r) => r.model === m).map((r) => `${r.rating} ${r.kW}@${r.rpm}`);
  assert.deepEqual(of("6M16G308/6"), ["standby 360@1800", "prime 327@1800"]);
  // "6M16G2D0/5 204 240 …" dưới tiêu đề "COP PRP": 204 là COP, chỉ 240 là prime.
  assert.deepEqual(of("6M16G2D0/5"), ["prime 240@1500"]);
  assert.equal(new Set(ratings.map((r) => r.model)).size, 10);
});
