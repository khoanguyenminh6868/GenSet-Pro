// node --test suppliers/web-dot-6-supermaly-cong-suat.test.mjs — C6 (Khoa 15/12/2026, cau-hoi/web-dot-6-supermaly-61.md): trang supermaly,
// dòng "Power:" đứng sau "Model:" của động cơ / đầu phát là công suất của bộ phận đó, KHÔNG là công suất tổ máy (`ENGINE_POWER_AFTER_MODEL`).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const recs = C.fromSupplier(JSON.parse(fs.readFileSync(new URL("./cn/supermaly.json", import.meta.url), "utf8")));
const SRC = (n) => fs.readFileSync(new URL(`./sources/supermaly/${n}.md`, import.meta.url), "utf8").split("\n");
const sup = (id, rows) => ({ id, country: "CN", confidence: "medium", role: "genset_oem", specTables: [{ n: 999, title: "OEM Doosan Generator Set | Supermaly", header: [], rows }] });

test("khối liên quan không có dòng Power： của tổ máy: không lấy công suất động cơ làm công suất tổ máy", () => {
  const src = SRC(109);
  for (const l of ["| Genset Model：SN700GFS", "| Model: DP180LB", "| Power: 636.25KVA"]) assert.ok(src.includes(l), l);
  const sn = recs.filter((x) => x.n === 109 && x.genset === "SN700GFS" && x.kind === "engine").map((x) => x.power);
  assert.deepEqual(sn, [{ rated: { kVA: 625 } }, null], "tổ máy chính 625 (dòng Power：625KVA); khối liên quan: không công suất");
  for (const n of [116, 128, 186]) {
    const e = recs.find((x) => x.n === n && x.genset === "SP880GFS" && x.kind === "engine");
    assert.equal(e.model, "4006-23TAG3A");
    assert.equal(e.power, null, `n${n}: 881.25 là công suất động cơ`);
  }
});

test("công suất tổ máy ghi trước Model: giữ (n110 SP140GFS Power：140KVA)", () => {
  assert.ok(SRC(110).includes("| Power：140KVA"));
  assert.deepEqual(recs.find((x) => x.n === 110 && x.genset === "SP140GFS" && x.kind === "engine").power, { rated: { kVA: 140 } });
});

test("ca âm: NCC khác cùng các dòng vẫn đọc như cũ (Power: sau Model: là công suất tổ máy theo luật chung)", () => {
  const rows = ["| Genset Model：A1", "| Power：100KVA", "| Model: 1104C-44TAG2", "| Genset Model：B2", "| Size(mm):1*2*3", "| Model: 6CTA8.3-G2", "| Power: 200KVA"];
  const pw = (id) => C.fromSupplier(sup(id, rows)).filter((x) => x.kind === "engine").map((x) => [x.model, x.power?.rated?.kVA ?? null]);
  assert.deepEqual(pw("khac-ncc"), [["1104C-44TAG2", 100], ["6CTA8.3-G2", 200]]);
  assert.deepEqual(pw("supermaly"), [["1104C-44TAG2", 100], ["6CTA8.3-G2", null]]);
});
