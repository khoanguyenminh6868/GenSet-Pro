// cong-suat-c1 (16/12/2026): công suất động cơ Baudouin từ hai tờ PowerKit ESP / PRP của hãng (lô C1 codex-3lo-1612), nạp bằng
// maker-datasheets.mjs --brochure (tệp đã tải) thành nguồn 7009 / 7010 (chỉ nguồn + tệp, không specTables). `sourceRatings` đọc số bằng
// brochureRatings. Kiểm trên tệp nguồn thật: URL của hãng, số đúng model / mức / tốc độ, hàng tự mâu thuẫn của tờ bị bỏ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "./config-bot.mjs";
import { brochureRatings } from "./brochure-ratings.mjs";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const rec = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "baudouin.json"), "utf8"));
const read = (n) => {
  const s = rec.sources.find((x) => x.n === n);
  assert.ok(s, `thiếu nguồn ${n}`);
  const text = fs.readFileSync(path.join(ROOT, s.file), "utf8");
  assert.equal(text.split("\n", 1)[0], `URL: ${s.url}`);
  return { s, ...brochureRatings(text, { isModel: C.isCode }) };
};
const of = (ratings, m) => ratings.filter((r) => r.model === m).map((r) => `${r.rating} ${r.kW}@${r.rpm}`);

test("7009 4M10 PK.S.308: 4M10G4D0/S chỉ 60 Hz; hàng 50 Hz tự mâu thuẫn (ESP 80 kWm ≤ 88 kWe) bỏ", () => {
  const { s, ratings, dropped } = read(7009);
  assert.equal(s.url, "https://baudouin.com/wp-content/uploads/2021/05/4M10_10403D_PK.S.308.EN_.06.22.pdf");
  assert.equal(s.tier, "A");
  assert.deepEqual(of(ratings, "4M10G4D0/S"), ["standby 95@1800", "prime 85@1800"]);
  assert.deepEqual(of(ratings, "4M10G2D0/S"), ["standby 66@1500", "prime 60@1500", "standby 80@1800", "prime 72@1800"]);
  assert.equal(dropped.length, 1);
  assert.equal(dropped[0].model, "4M10G4D0/S");
  assert.equal(ratings.length, 10);
});

test("7010 8M33 revE (us.baudouin.com): ESP / PRP của 5 model, 60 Hz ở 1800 rpm", () => {
  const { s, ratings, dropped } = read(7010);
  assert.equal(new URL(s.url).hostname, "us.baudouin.com");
  assert.deepEqual(of(ratings, "8M33G800/6"), ["standby 909@1800", "prime 826@1800"]);
  assert.deepEqual(of(ratings, "8M33G900/6"), ["standby 1012@1800", "prime 910@1800"]);
  assert.deepEqual(of(ratings, "8M33G900/5"), ["standby 800@1500", "prime 730@1500"]);
  assert.equal(new Set(ratings.map((r) => r.model)).size, 5);
  assert.equal(dropped.length, 0);
});
