// node --test suppliers/vai-other.test.mjs — vai NCC `other` ("Khác", vai-other-bruno, Khoa 13/12/2026): bruno-generators bán tháp đèn.
// Vai mới khai ở schema / verify / discover / nhãn màn Nhà cung cấp; dòng của NCC vai này không là ứng viên tổ máy ở `candidates`
// (Gợi ý cấu hình); dữ liệu (cn/, bản ghi danh mục) giữ nguyên. Dòng thật của suppliers/cn/bruno-generators.json.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "../web/catalog.js";
import { candidates, hintsOf, NOT_GENSET_ROLES } from "./config-bot.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const C = globalThis.GenbidCatalog;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");

test("vai `other` khai đủ: schema, verify, discover, nhãn màn Nhà cung cấp", () => {
  assert.ok(JSON.parse(read("schema.json")).properties.role.enum.includes("other"));
  for (const f of ["verify.mjs", "discover.mjs"]) assert.match(read(f), /const ROLES = new Set\(\[[^\]]*"other"\]\)/, f);
  assert.match(read("..", "web", "index.html"), /const SUP_ROLE = \{[^}]*other: "Khác"/);
  assert.deepEqual([...NOT_GENSET_ROLES], ["other"]);
});

test("bruno-generators có vai other (cn + drafts), dữ liệu bảng giữ nguyên", () => {
  const s = sup("bruno-generators");
  assert.equal(s.role, "other");
  assert.equal(JSON.parse(read("drafts", "bruno-generators.json")).role, "other");
  const recs = C.fromSupplier(s, []);
  assert.ok(recs.some((o) => o.model === "403D-11G" && o.power?.prime?.kVA === 8), "bản ghi động cơ tháp đèn vẫn đọc");
});

test("candidates: dòng của NCC vai other không là ứng viên; cùng dòng với vai genset_oem thì là", () => {
  const hints = hintsOf("Chương V. Yêu cầu kỹ thuật\nMáy phát điện 8 kVA, tần số 50 Hz");
  const run = (role) => {
    const S = [{ ...sup("bruno-generators"), role }];
    const r = candidates(C.build(S), { value: 8, unit: "kVA" }, hints, { suppliers: S, makeCap: 0 });
    return [...r.top, ...(r.all || [])].filter((x) => x.u.supplierId === "bruno-generators").length;
  };
  assert.ok(run("genset_oem") > 0, "đối chứng: vai cũ thì dòng 403D-11G 8 kVA là ứng viên");
  assert.equal(run("other"), 0);
});
