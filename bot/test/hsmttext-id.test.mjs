// R321 (nhóm A, 09/12/2026): id đoạn chữ HSMT theo bộ `textSet` của hsmt/<TBMT>; danh sách cũ (không textSet) đọc id cũ.
// Cùng một luật ở bốn nơi: sync-pure.js (bot), web/index.html, suppliers/config-bot.mjs, Publish-GenBidHsmt.ps1.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const P = createRequire(import.meta.url)(path.join(ROOT, "bot/genbid-hsmt/sync-pure.js"));
const CASES = [["IB1", undefined, 0], ["IB1", {}, 2], ["IB1", { textChunks: 3 }, 1], ["IB1", { textSet: "tlq3x9k2a", textChunks: 2 }, 1]];

test("sync-pure: danh sách có textSet đọc <TBMT>_<textSet>_<i>, không có thì id cũ", () => {
  assert.equal(P.hsmtTextId("IB1", undefined, 0), "IB1_0");
  assert.equal(P.hsmtTextId("IB1", { textChunks: 2 }, 1), "IB1_1");
  assert.equal(P.hsmtTextId("IB1", { textSet: "tabc", textChunks: 2 }, 1), "IB1_tabc_1");
  assert.deepEqual(P.hsmtTextIds("IB1", { textSet: "tabc", textChunks: 2 }), ["IB1_tabc_0", "IB1_tabc_1"]);
  assert.equal(P.newTextSet(1765238400000), "t" + (1765238400000).toString(36));
  assert.match(P.newTextSet(), /^t[0-9a-z]+$/);
  assert.ok(/^[A-Za-z0-9_\-.~:@+]{1,200}$/.test(P.hsmtTextId("IB2600601829-00", { textSet: P.newTextSet() }, 12)), "id qua ID_RE của api/ingest.js");
});

test("web/index.html: hsmtTextId cùng luật; ghi chữ mới bằng bộ mới rồi mới lưu danh sách, xoá bộ cũ sau", () => {
  const html = fs.readFileSync(path.join(ROOT, "web/index.html"), "utf8");
  const src = html.match(/const hsmtTextId = (\(key, d, i\) => [^\n]+);/)[1];
  const web = (0, eval)(src);
  for (const [k, d, i] of CASES) assert.equal(web(k, d, i), P.hsmtTextId(k, d, i), JSON.stringify(d));
  assert.doesNotMatch(html, /`hsmttext\/\$\{key\}_\$\{i\}`/, "không còn đọc / ghi id cũ cứng");
  const save = html.slice(html.indexOf("async function saveProjectFiles"), html.indexOf("async function addProjectFiles"));
  assert.ok(save.indexOf("textSet:") < save.indexOf('dbSet("hsmttext/'), "bộ mới đặt trước khi ghi đoạn");
  assert.ok(save.indexOf('dbSet("hsmttext/') < save.indexOf('dbSet("hsmt/" + key'), "đoạn trước danh sách");
  assert.ok(save.indexOf('dbSet("hsmt/" + key') < save.indexOf(".delete()"), "xoá bộ cũ sau khi lưu danh sách");
  assert.match(save, /hsmtTextId\(key, cur, i\)\)\.delete\(\)/, "xoá theo id của danh sách CŨ");
});

test("genbid-sync.js, config-bot.mjs, Publish-GenBidHsmt.ps1 không còn id cũ cứng", () => {
  const sync = fs.readFileSync(path.join(ROOT, "bot/genbid-hsmt/genbid-sync.js"), "utf8");
  assert.doesNotMatch(sync, /"hsmttext", `\$\{key\}_\$\{i\}`/);
  assert.equal((sync.match(/hsmtTextId\(key, /g) || []).length, 4, "2 chỗ đọc + 2 chỗ ghi");
  const cb = fs.readFileSync(path.join(ROOT, "suppliers/config-bot.mjs"), "utf8");
  const m = cb.match(/read\("hsmttext", (hsmt\.textSet \? [^)]+?)\)\)/);
  assert.ok(m, "config-bot đọc theo textSet");
  const cbId = (key, hsmt, i) => (0, eval)(`(key, hsmt, i) => (${m[1]})`)(key, hsmt, i);
  for (const [k, d, i] of CASES.filter(([, d]) => d)) assert.equal(cbId(k, d, i), P.hsmtTextId(k, d, i));
  const ps = fs.readFileSync(path.join(ROOT, "bot/genbid-hsmt/Publish-GenBidHsmt.ps1"), "utf8");
  assert.match(ps, /id = "\$\{Key\}_\$\{textSet\}_\$_"/);
  assert.match(ps, /textChunks = \$parts\.Count; textSet = \$textSet/);
});

test("Publish-GenBidHsmt.ps1 Convert-Base36 = Number.toString(36) (chỉ chạy khi có powershell)", (t) => {
  const ps = fs.readFileSync(path.join(ROOT, "bot/genbid-hsmt/Publish-GenBidHsmt.ps1"), "utf8");
  const fn = ps.match(/function Convert-Base36[\s\S]*?\n\}/)[0];
  const n = 1765238400123;
  let out;
  try { out = execFileSync("powershell", ["-NoProfile", "-Command", `${fn}; Convert-Base36 ${n}`], { encoding: "utf8" }).trim(); }
  catch { t.skip("không có powershell"); return; }
  assert.equal(out, n.toString(36));
});
