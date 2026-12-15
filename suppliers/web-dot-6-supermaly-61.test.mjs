// node --test suppliers/web-dot-6-supermaly-61.test.mjs — C3 + C4 của web-dot-6-bo-cuc (Khoa duyệt 15/12/2026, cau-hoi/web-dot-6-bo-cuc.md):
// C3: `PAIR_LABEL_ROWS` (catalog.js) mở cho 61 trang supermaly cùng bố cục hai cặp "nhãn：giá trị" (#1667). C4: tổ máy LIÊN QUAN (khối
// "Genset Model" thứ 2 trở đi) không nhận hãng theo tên trang (`RELATED_NO_TITLE_MAKE`); hãng chỉ từ chính ô / dòng / tiêu đề cột của nó.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync(new URL("./cn/supermaly.json", import.meta.url), "utf8"));
const recs = C.fromSupplier(s);
const SRC = (n) => fs.readFileSync(new URL(`./sources/supermaly/${n}.md`, import.meta.url), "utf8").split("\n");
const eng = (n, g) => recs.find((x) => x.n === n && x.genset === g && x.kind === "engine");
const sp = (r, k) => r.specs.find((x) => x.key === k)?.value;
const sup = (id, rows, n = 116, title = "OEM Perkins 250KVA Generator Set Supplier, Factory | Supermaly") =>
  ({ id, country: "CN", confidence: "medium", role: "genset_oem", specTables: [{ n, title, header: [], rows }] });

test("C3 n116: tổ máy chính SP275GFK đọc từ hàng hai cặp, số đúng nguyên văn trang", () => {
  const src = SRC(116);
  for (const l of ["| Genset Model：SP275GFK | Steady State Voltage Regulation： ≤±0.5%", "| Power：250KVA | Transient Voltage Regulation： ≤±15%"])
    assert.ok(src.includes(l), l);
  const e = eng(116, "SP275GFK");
  assert.deepEqual([e.model, e.power, e.freq], ["1206A-E70TTAG3", { rated: { kVA: 250 } }, 50]);
  assert.equal(sp(e, "disp"), "7.01L");
  assert.equal(sp(e, "compr"), "15.8:1");
  assert.deepEqual(e.makes.map((m) => [m.name, m.via]), [["Perkins", "tên trang"]], "tổ máy CHÍNH của trang vẫn nhận hãng tên trang");
});

test("C3 ô mâu thuẫn mọi nguồn bỏ riêng; ô khác giữ", () => {
  for (const [n, g] of [[176, "SP165GFK"], [188, "SP165GFS"]]) {
    const e = eng(n, g);
    assert.ok(SRC(n).includes("| Displacement:11.6L | Bore*Stroke: 105mm*135mm"));
    assert.equal(e.model, "1106A-70TAG2");
    assert.equal(sp(e, "disp"), undefined, `${g}: 11.6L (mọi NCC 7.01) bỏ`);
    assert.equal(sp(e, "compr"), "18.2:1");
  }
  const e = eng(185, "SP500GFS");
  assert.deepEqual([sp(e, "disp"), sp(e, "compr"), e.power.rated.kVA], [undefined, undefined, 450]);
});

test("C1 soát c7: dung tích dấu phẩy thập phân (30,561L / 22,921L) bỏ riêng 3 ô; ô khác của bản ghi giữ", () => {
  for (const [n, g, m, l] of [[171, "SP1000GFK", "4008TAG1A", "| Displacement:30,561L | Bore*Stroke: 160mm*190mm"],
    [183, "SP1000GFK", "4008TAG1A", "| Displacement:30,561L | Bore*Stroke: 160mm*190mm"],
    [186, "SP825GFS", "4006-23TAG2A", "| Displacement:22,921L | Bore*Stroke: 160mm*190mm"]]) {
    assert.ok(SRC(n).includes(l), `${n}: ${l}`);
    const e = eng(n, g);
    assert.equal(e.model, m);
    assert.equal(sp(e, "disp"), undefined, `${n} ${g}: ô disp bỏ`);
    assert.ok(e.specs.length > 0, `${n} ${g}: ô khác giữ`);
  }
  const k = recs.find((x) => x.n === 171 && x.genset === "SP880GFS" && x.kind === "engine");
  assert.equal(k.model, "4006-23TAG3A", "tổ máy liên quan cùng trang giữ");
});

test("C3 n128: tên tổ máy sai (SP825GFS cho máy 12.5 kVA) → không bản ghi; SP825GFS 825 kVA của n186 giữ", () => {
  assert.ok(SRC(128).includes("| Genset Model：SP825GFS | Steady State Voltage Regulation： ≤±0.5%"));
  assert.equal(recs.filter((x) => x.n === 128 && x.genset === "SP825GFS").length, 0);
  const e = eng(186, "SP825GFS");
  assert.equal(e.model, "4006-23TAG2A");
});

test("C4: tổ máy liên quan không nhận hãng tên trang (n104 SDEC: WP13D385E200 / WP2.3D25E200)", () => {
  for (const [n, g] of [[104, "SW450GFK"], [104, "SW28GFK"], [203, "SW450GFK"]]) {
    const e = eng(n, g);
    assert.ok(e, `${n} ${g}`);
    assert.deepEqual(e.makes, [], `${n} ${g} ${e.model}`);
  }
  assert.deepEqual(eng(104, "SN400GFK").makes.map((m) => m.name), ["SDEC"], "tổ máy chính trang SDEC giữ hãng");
});

test("C4 ca âm: NCC khác cùng bố cục nhiều khối vẫn nhận hãng tên trang; hãng ghi trong dòng của khối liên quan vẫn nhận", () => {
  const rows = ["| Genset Model：A100", "| Power：100KVA", "| Model: 1104C-44TAG2", "| Model: UC274C", "| Genset Model：B200", "| Power：200KVA", "| Model: Cummins 6CTA8.3-G2", "| Model: UC274E"];
  const other = C.fromSupplier(sup("khac-ncc", rows)).filter((x) => x.kind === "engine");
  assert.deepEqual(other.map((x) => [x.genset, x.makes.map((m) => m.name).join()]), [["A100", "Perkins"], ["B200", "Cummins"]]);
  const sm = C.fromSupplier(sup("supermaly", rows, 999)).filter((x) => x.kind === "engine");
  assert.deepEqual(sm.map((x) => [x.genset, x.makes.map((m) => m.name).join()]), [["A100", "Perkins"], ["B200", "Cummins"]], "B200: hãng Cummins ghi trong dòng");
  const sm2 = C.fromSupplier(sup("supermaly", [...rows.slice(0, 6), "| Model: 6CTA8.3-G2", "| Model: UC274E"], 999)).filter((x) => x.kind === "engine");
  assert.deepEqual(sm2.map((x) => [x.genset, x.makes.map((m) => m.name).join()]), [["A100", "Perkins"], ["B200", ""]], "B200 không ghi hãng: để trống");
});
