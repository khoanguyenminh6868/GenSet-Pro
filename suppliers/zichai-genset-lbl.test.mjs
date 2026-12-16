// node --test suppliers/*.test.mjs — zichai n107 / n108 / n109 (soat-zichai-to-may C1, Khoa duyệt 16/12/2026): cột "Type of the sets"
// là mã TỔ MÁY (CCFJ600J-W600GF …, 1000GF, 400GF), bảng không có cột động cơ → không bản ghi động cơ nào. GENSET_LBL nhận
// "type of the sets" / "set model". Bảng động cơ thật của zichai ("| Model | （r/min） Rated speed | （kW） Continuous output …",
// n110 / n113–n115) vẫn đọc ô đầu là động cơ. Dữ liệu thật của suppliers/cn/zichai.json.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const zichai = JSON.parse(fs.readFileSync(new URL("./cn/zichai.json", import.meta.url), "utf8"));
const only = (ns) => ({ ...zichai, specTables: zichai.specTables.filter((t) => ns.includes(+t.n)) });

test("zichai n107–n109 'Type of the sets': 0 bản ghi động cơ (mã CCFJ… / …GF là tổ máy)", () => {
  const recs = C.fromSupplier(only([107, 108, 109]), []);
  assert.deepEqual(recs.filter((r) => r.kind === "engine").map((r) => r.model), []);
  const b = C.build([zichai]);
  assert.deepEqual(b.engines.filter((x) => /^CCFJ|^\d+GF$/.test(x.model)).map((x) => x.model), []);
});

test("zichai n110 / n113 (cột 'Model' = động cơ): ô đầu vẫn là động cơ của hãng", () => {
  const e = C.fromSupplier(only([110, 113]), []).filter((r) => r.kind === "engine");
  assert.ok(e.some((r) => r.model === "8300ZLCA" && r.own), e.map((r) => r.model).join(" "));
  assert.ok(e.some((r) => r.model === "Z8170ZLC" && r.own), e.map((r) => r.model).join(" "));
});

test("bảng hãng động cơ tiêu đề 'Set model' không phải bảng động cơ", () => {
  const sup = { id: "x-engine", country: "CN", confidence: "high", role: "engine_maker",
    specTables: [{ n: 101, title: "Sets", header: ["| Set model | Rated speed | Rated power"], rows: ["| CCFJ600J-W600GF | 600 | 630"] }] };
  assert.deepEqual(C.fromSupplier(sup, []).filter((r) => r.kind === "engine").map((r) => r.model), []);
});
