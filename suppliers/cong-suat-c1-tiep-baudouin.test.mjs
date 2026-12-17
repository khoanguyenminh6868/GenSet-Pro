// cong-suat-c1-tiep (Khoa duyệt 17/12/2026, C3 + C4): hai tờ Baudouin trên baudouin.com.
// C4: Fiche-A4-4M11-2020 (n1026, PowerKit 4M11, chữ ghép từ toạ độ poppler -bbox như n1024 / n1025) đọc bằng CHÍNH mục Fiche của
// MAKER_LISTS.baudouin (không thêm mục thứ hai cùng `head`: bẫy (24)); mã 4M11 chỉ có HAI chữ số sau "G" ("4M11G70/5", "4M11G83/6").
// C3: tờ 6M21 PK.S.308 (n1011, đã có) — `pdfText` tách bảng ESP / PRP thành ô rời nên đường thường không ra số; chữ `pdftotext -table`
// của chính PDF đó lưu ở tệp cạnh `sources/baudouin/1011-brochure.md` (KHÔNG thêm nguồn thứ hai cùng URL), `sourceRatings` đọc bằng
// brochureRatings (`BROCHURE_TEXT`); số mà brochure 7006 (6M21 revC) đã ghi y hệt thì bỏ, chỉ còn 6M21G8D0/S.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts, sourceRatings } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const rec = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "baudouin.json"), "utf8"));
const sp = (s) => String(s).replace(/\s+/g, " ").trim();

test("C4: n1026 là tờ baudouin.com, mọi dòng bảng có nguyên văn trong tệp nguồn", () => {
  const s = rec.sources.find((x) => x.n === 1026);
  assert.ok(s, "thiếu source 1026");
  assert.match(new URL(s.url).hostname, /^(www\.)?baudouin\.com$/);
  assert.match(s.url, /Fiche-A4-4M11-2020\.pdf$/);
  const text = fs.readFileSync(path.join(ROOT, "sources", "baudouin", "1026.md"), "utf8"), lines = new Set(text.split(/\r?\n/).map(sp));
  assert.equal(text.split("\n", 1)[0], `URL: ${s.url}`);
  const ts = rec.specTables.filter((t) => t.n === 1026);
  assert.equal(ts.length, 1);
  for (const l of [...ts[0].header, ...ts[0].rows]) assert.ok(lines.has(sp(l)), `"${l}" không có trong tệp nguồn`);
});

test("C4: mục Fiche đọc 4M11 (mã hai chữ số sau G): công suất 1500 / 1800, xi lanh, dung tích, đường kính × hành trình", () => {
  const t = rec.specTables.find((x) => x.n === 1026);
  const got = C.makerAcrossFacts(rec, t).map((f) => `${f.model} ${f.key}=${f.value}${f.rating ? ` ${f.rating}` : ""}${f.rpm ? `@${f.rpm}` : ""}`).sort();
  const want = [];
  for (const [m, rpm, p, e] of [["4M11G70/5", 1500, 60, 66], ["4M11G90/5", 1500, 74, 81], ["4M11G120/5", 1500, 98, 108], ["4M11G83/6", 1800, 85, 93], ["4M11G106/6", 1800, 108, 118]])
    want.push(`${m} engPower=${p} prime@${rpm}`, `${m} engPower=${e} standby@${rpm}`, `${m} bore=105 x 130 mm`, `${m} disp=4.5 L`, `${m} cyl=4`);
  assert.deepEqual(got, want.sort());
  // Mục Fiche cũ vẫn chỉ một: n1024 (6M21) đọc như trước.
  assert.equal(C.makerAcrossFacts(rec, rec.specTables.find((x) => x.n === 1024)).length, 28);
});

test("C4: modelFacts gắn số của tờ cho đúng model", () => {
  const only = { ...rec, specTables: rec.specTables.filter((t) => t.n === 1026) };
  const facts = (model) => {
    const f = modelFacts({ engines: [{ key: C.keyOf(model), model, make: "Baudouin", uses: [] }], alternators: [] }, [only]);
    return (f.get(`engine:${C.keyOf(model)}`) || []).map((x) => `${x.key}=${x.value}${x.rpm ? `@${x.rpm}` : ""}`).sort();
  };
  const a = facts("4M11G70/5"), b = facts("4M11G106/6");
  for (const x of ["cyl=4", "disp=4.5 L", "bore=105 x 130 mm"]) { assert.ok(a.includes(x), `4M11G70/5 thiếu ${x}: ${a}`); assert.ok(b.includes(x), `4M11G106/6 thiếu ${x}: ${b}`); }
  assert.ok(a.some((x) => /^engPrime=60\b.*@1500$/.test(x)) && a.some((x) => /^engStandby=66\b.*@1500$/.test(x)), String(a));
  assert.ok(b.some((x) => /^engPrime=108\b.*@1800$/.test(x)) && b.some((x) => /^engStandby=118\b.*@1800$/.test(x)), String(b));
});

test("C3: tệp cạnh của n1011 cùng URL nguồn, không có nguồn thứ hai cùng URL", () => {
  const s = rec.sources.find((x) => x.n === 1011);
  assert.match(s.url, /6M21_10403E_PK\.S\.308\.EN_\.06\.22\.pdf$/);
  assert.equal(rec.sources.filter((x) => x.url === s.url).length, 1);
  const side = fs.readFileSync(path.join(ROOT, "sources", "baudouin", "1011-brochure.md"), "utf8");
  assert.equal(side.split("\n", 1)[0], `URL: ${s.url}`);
});

test("C3: sourceRatings đọc thêm ĐÚNG 4 số 6M21G8D0/S (n1011), mọi số khác của tờ trùng brochure 7006 thì bỏ", () => {
  const rt = sourceRatings([rec], path.join(ROOT, "sources"));
  const side = [];
  for (const [k, list] of rt.eng) for (const x of list) if (x.n === 1011) side.push(`${k} ${x.key}=${x.kW}@${x.rpm}/${x.hz}`);
  assert.deepEqual(side.sort(), ["6M21G8D0/S engPrime=450@1500/50", "6M21G8D0/S engPrime=460@1800/60", "6M21G8D0/S engStandby=490@1500/50", "6M21G8D0/S engStandby=510@1800/60"]);
  const text = fs.readFileSync(path.join(ROOT, "sources", "baudouin", "1011-brochure.md"), "utf8");
  for (const list of rt.eng.values()) for (const x of list) if (x.n === 1011) {
    assert.equal(x.brochure, true); assert.equal(x.maker, true);
    assert.ok(text.includes(x.line), `dòng không có trong tệp cạnh: ${x.line}`);
  }
});
