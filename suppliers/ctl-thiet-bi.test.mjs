// comap-bo-intelidrive (điều phối 15/12/2026, câu C4 của comap-khe-cam): "bộ điều khiển thấp nhất đủ" (lowestCtlRows) không chọn thiết bị
// không phải bộ điều khiển tổ máy (CTL_DEVICE / ctlDeviceOf, luật Khoa 11/12/2026): InteliDrive (động cơ), InteliMains (lưới), DSE8003
// (màn hình từ xa), DSE8660 (chuyển nguồn)… Dòng vẫn hiện, ghi rõ thiết bị và "không chọn".
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const bot = await import(pathToFileURL(path.join(ROOT, "config-bot.mjs")).href);
const CM = await import(pathToFileURL(path.join(ROOT, "ctl-module.mjs")).href);
const recs = ["comap", "deep-sea-electronics"].filter((id) => fs.existsSync(path.join(ROOT, "cn", `${id}.json`))).map((id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8")));
const facts = bot.modelFacts({ engines: [], alternators: [] }, recs), kinds = CM.ctlKinds(recs, { modelsIn: bot.ctlModelsIn });
// Chức năng truyền thông của gói IB2400503492 (chữ HSMT không vào repo): 4G, GSM/SMS, Internet, Ethernet, RS232.
const H = "Chương V. Yêu cầu kỹ thuật\nBộ điều khiển: kết nối 4G, nhắn tin GSM/SMS, giám sát qua Internet, cổng Ethernet, cổng RS232";

test("ctlDeviceOf nhận InteliDrive / InteliMains là thiết bị khác (theo tờ hãng [comap 1020] …)", () => {
  assert.equal(bot.ctlDeviceOf(facts, recs, "InteliDrive"), "bộ điều khiển động cơ");
  assert.equal(bot.ctlDeviceOf(facts, recs, "InteliMains NTC"), "bộ điều khiển lưới / chuyển nguồn");
  for (const m of ["InteliLite 4 AMF25", "InteliNano AMF5", "InteliGen 500 G2", "InteliSys Gas"]) assert.equal(bot.ctlDeviceOf(facts, recs, m), null, m);
});

test("lowestCtlRows: InteliDrive đạt đủ vẫn không là bộ chọn; dòng ghi rõ thiết bị", () => {
  const L = bot.lowestCtlRows(["InteliDrive", "InteliNano AMF5", "InteliLite 4 AMF25", "InteliMains NTC"], facts, recs, H, kinds);
  const c = L.byMake.get("ComAp"), drive = c.rows.find((r) => r.model === "InteliDrive");
  assert.ok(drive, "InteliDrive vẫn có dòng");
  assert.equal(drive.device, "bộ điều khiển động cơ");
  assert.notEqual(c.pick?.model, "InteliDrive");
  assert.notEqual(c.pick?.model, "InteliMains NTC");
  assert.equal(c.rows.find((r) => r.model === "InteliLite 4 AMF25").device, undefined);
  const md = bot.lowestCtlMd(["InteliDrive", "InteliLite 4 AMF25"], facts, recs, H, kinds);
  assert.match(md, /InteliDrive[^\n]*bộ điều khiển động cơ, không phải bộ điều khiển tổ máy: không chọn/);
  assert.doesNotMatch(md, /InteliDrive[^\n]*← thấp nhất/);
});

test("lowestCtlRows: hãng chỉ có thiết bị khác → không bộ chọn", () => {
  const L = bot.lowestCtlRows(["InteliDrive"], facts, recs, H, kinds);
  const c = L?.byMake.get("ComAp");
  if (c) assert.equal(c.pick, undefined);
});
