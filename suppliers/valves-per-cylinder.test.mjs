// valves-per-cylinder (điều phối 15/12/2026, sua-1748 C1): "Valves per Cylinder | 4" (số xu páp mỗi xi lanh) của weichai-power n111 /
// n129 và weichai-heavy-machinery n102 / n103 không phải số xi lanh. Nhãn không có khoá; "N° of Cylinders / Valves" vẫn là `cyl`.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "./config-bot.mjs";

const CAT = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const cn = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));

test("nhãn xu páp mỗi xi lanh không có khoá; nhãn số xi lanh giữ `cyl`", () => {
  for (const l of ["Valves per Cylinder", "Number of valves per cylinder", "Valves/Cylinder", "valves per cyl."]) assert.equal(CAT.specKey(l), null, l);
  for (const l of ["N° of Cylinders / Valves", "Cylinders", "No. of cylinders", "Number of cylinders", "气缸数"]) assert.equal(CAT.specKey(l), "cyl", l);
});

test("bảng Weichai: tệp nguồn ghi nhãn 'Valves per Cylinder', bản ghi không còn `cyl` từ cột đó, dung tích giữ", () => {
  for (const [id, ns] of [["weichai-power", [111, 129]], ["weichai-heavy-machinery", [102, 103]]]) {
    const s = cn(id);
    for (const n of ns) {
      const src = fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8");
      assert.match(src, /Valves per Cylinder/, `${id} ${n}`);
      const recs = CAT.fromSupplier(s).filter((o) => o.n === n && o.kind === "engine");
      assert.equal(recs.length, 2, `${id} ${n}`);
      for (const o of recs) {
        assert.ok(!(o.specs || []).some((x) => x.key === "cyl"), `${id} ${n} ${o.model}`);
        assert.ok((o.specs || []).some((x) => x.key === "disp" && /^(193|257)$/.test(x.value)), `${id} ${n} ${o.model}`);
      }
    }
  }
});

test("Baudouin [1021] '6 / 24' vẫn là số xi lanh", () => {
  const o = CAT.fromSupplier(cn("baudouin")).find((r) => r.n === 1021 && (r.specs || []).some((x) => x.label === "N° of Cylinders / Valves"));
  assert.ok(o);
  assert.equal(o.specs.find((x) => x.label === "N° of Cylinders / Valves").key, "cyl");
});
