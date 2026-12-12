// node --test suppliers/span-title.test.mjs — SPAN_TITLE_TABLES (soát #1555 F1, điều phối 12/12/2026): bảng máy khí CCEC của
// xingguang-jiangsu (starlightgenset.com) ghi "Efficiency（%）" trên hai ô "Electrical | Thermal", 7 tiêu đề trên 8 ô; trước sửa
// "Gas Consumption" của 11 động cơ đọc ra 45 (hiệu suất NHIỆT). Dòng lấy nguyên văn từ suppliers/cn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const cn = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", id + ".json"), "utf8"));
const HEAD = "| Model | Engine | Electrical Power KW | Efficiency（%） | Gas Consumption | Nox mg/m3 | Specifications";
// Trang CCEC tìm theo tiêu đề (số n đổi mỗi lượt cào).
const ccec = () => { const s = cn("xingguang-jiangsu"), tabs = s.specTables.filter((t) => String(t.header?.[0] ?? "").trim() === HEAD); assert.ok(tabs.length >= 1); return { ...s, specTables: tabs }; };
const spec = (o, key) => (o.specs || []).find((x) => x.key === key);

test("CCEC: Gas Consumption đọc ở cột của nó (Nm3/h), không lấy hiệu suất nhiệt 45; hiệu suất điện giữ nguyên", () => {
  const recs = C.fromSupplier(ccec()).filter((o) => o.kind === "engine");
  const want = { "K19N-G3": "95.4", "K19N-G4": "101.2", "K38N-G6": "158.5", "K38N-G8": "206.8", "K50N-G10H": "252.9", "K50N-G12H": "279.3", "K19N-G4S": "107.9", "K38N-G6S": "168.6", "K38N-G8S": "213.5", "K50N-G10S": "261.3", "K50N-G12HS": "279.3" };
  for (const [m, v] of Object.entries(want)) {
    const o = recs.find((x) => x.model === m);
    assert.ok(o, m);
    assert.equal(spec(o, "fuel")?.value, v, m);
    assert.match(spec(o, "fuel").label, /Gas Consumption \(Nm3\/h\)/);
    // Hiệu suất điện ở ô thứ 4 (38 / 42), dòng nguồn có cả hai ô.
    assert.match(o.line, new RegExp(`\\| ${spec(o, "eff").value} \\| 45 \\| ${v.replace(".", "\\.")} \\|`), m);
  }
  assert.ok(!recs.some((o) => spec(o, "fuel")?.value === "45"));
});

test("SPAN_TITLE_TABLES chỉ áp đúng NCC + hai dòng tiêu đề + đúng số ô", () => {
  const s = ccec();
  // NCC khác cùng bảng: đọc như trước (không áp danh sách).
  const other = C.fromSupplier({ ...s, id: "ncc-khac" }).filter((o) => o.kind === "engine");
  assert.ok(other.some((o) => spec(o, "fuel")?.value === "45"));
  // Dòng tiêu đề phụ khác: không áp.
  const sub = C.fromSupplier({ ...s, specTables: s.specTables.map((t) => ({ ...t, header: [t.header[0], "| Starlight | CCEC | Electrical | Thermal"] })) }).filter((o) => o.kind === "engine");
  assert.ok(!sub.some((o) => spec(o, "fuel")?.value && spec(o, "fuel").value !== "45" && /Nm3/.test(spec(o, "fuel").label)));
});
