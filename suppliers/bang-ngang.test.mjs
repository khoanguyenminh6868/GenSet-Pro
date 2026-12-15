// bang-ngang (điều phối 09/12/2026): bảng nhiều model của chính hãng động cơ (#1378: Yuchai ngang, Weichai dòng máy) →
// CAT.makerAcrossFacts (web/catalog.js) + modelFacts. Mỗi số đúng cột / hàng model, đúng mức và tốc độ; không chắc thì bỏ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const yuchai = (tables) => ({ id: "yuchai", role: "engine_maker", names: { en: "Guangxi Yuchai Machinery" }, specTables: tables });
const weichai = (tables) => ({ id: "weichai-power", role: "engine_maker", names: { en: "Weichai Power" }, specTables: tables });
const pick = (xs, model, key) => xs.filter((x) => x.model === model && x.key === key).map((x) => (x.key === "engPower" ? `${x.rating} ${x.kW}/${x.rpm}` : x.value));

// Dòng thật của sources/yuchai/1009.md (rút bớt cột: 3 model).
const T1009 = {
  n: 1009, title: "YC6T/YC6TD - Guangxi Yuchai Machinery Co., Ltd.",
  header: ["| Model | YC6T660-D31 | YC6TD900-D31 | YC6T660L-D21"],
  rows: [
    "| Cylinder quantity - bore/stroke (mm) | 6-145×165 | 6-152×180 | 6-145×165",
    "| Displacement (L) | 16.35 | 19.6 | 16.35",
    "| Number of valves per cylinder | 4 | 4 | 4",
    "| Aspiration | TAA | TAA | TAA",
    "| PRP/Speed(kW/rpm) | 441/1500 | 605/1500 | 441/1800",
    "| ESP/Speed(kW/rpm) | 485/1500 | 665/1500 | 485/1800",
    "| COP/Speed(kW/rpm) | / | 460/1500 | 350/1800",
    "| DCP/Speed(kW/rpm) | / | 605/1500 | /",
    "| Fuel System | EUP | EUP | Mechanical pump",
    "| Generator | PRP(kWe) | 400 | 550 | 400",
    "| ESP(kWe) | 440 | 600 | 440",
  ],
};

test("bảng ngang: số đúng cột, đúng mức và tốc độ; van, COP, DCP, kWe tổ máy không đọc", () => {
  const xs = C.makerAcrossFacts(yuchai([T1009]), T1009);
  assert.deepEqual(pick(xs, "YC6TD900-D31", "cyl"), ["6"]);
  assert.deepEqual(pick(xs, "YC6TD900-D31", "bore"), ["152×180"]);
  assert.deepEqual(pick(xs, "YC6TD900-D31", "disp"), ["19.6"]);
  assert.deepEqual(pick(xs, "YC6TD900-D31", "engPower"), ["prime 605/1500", "standby 665/1500"]);
  // 60 Hz: cột cuối ghi 1800 rpm, tốc độ đi cùng số.
  assert.deepEqual(pick(xs, "YC6T660L-D21", "engPower"), ["prime 441/1800", "standby 485/1800"]);
  assert.ok(!xs.some((x) => /valves|COP|DCP|Generator|ESP\(kWe\)|Aspiration|Fuel System/.test(x.label)));
  assert.ok(!xs.some((x) => x.value === "460/1500" || x.value === "550" || x.value === "600"));
});

test("ô gộp hàng: nhãn ghép không khớp trọn nên không đọc, hàng thiếu ô không đọc", () => {
  const t = { ...T1009, rows: ["| Generator | Displacement (L) | 1 | 2 | 3", "| Displacement (L) | 16.35 | 19.6", "| Cylinder quantity - bore/stroke (mm) | 6-145×165 | 6-152×180 | 6-145×165"] };
  const xs = C.makerAcrossFacts(yuchai([t]), t);
  // "Generator Displacement (L)" là nhãn ghép, không khớp trọn; hàng 2 ô cho 3 model: không biết ô nào của model nào.
  assert.equal(xs.filter((x) => x.key === "disp").length, 0);
  assert.deepEqual(xs.filter((x) => x.key === "cyl").map((x) => `${x.model}:${x.col}`), ["YC6T660-D31:0", "YC6TD900-D31:1", "YC6T660L-D21:2"]);
});

test("tên thứ hai trong ngoặc / dòng tiêu đề kế là cùng cột; ngoặc hai mã thì bỏ tên trong ngoặc", () => {
  const t = {
    n: 1003, title: "x",
    header: ["| Model | YCB6.9T130-G21 (YC6B130Z-D20) | YCB6.9T160-G21 (YC6B160Z-D20/ YC6B145Z-D20)"],
    rows: ["| Displacement (L) | 6.87 | 6.88"],
  };
  const xs = C.makerAcrossFacts(yuchai([t]), t);
  assert.deepEqual(xs.map((x) => `${x.model}=${x.value}`), ["YCB6.9T130-G21=6.87", "YC6B130Z-D20=6.87", "YCB6.9T160-G21=6.88"]);
  const t2 = { n: 1001, title: "x", header: ["| Model | YCA4.8140-G30 | YCA4.8205-G32", "| (YC4A140-D30) | (YC4A205-D32)"], rows: ["| Displacement (L) | 4.84 | 4.85"] };
  assert.deepEqual(C.makerAcrossFacts(yuchai([t2]), t2).map((x) => `${x.model}=${x.value}`), ["YCA4.8140-G30=4.84", "YC4A140-D30=4.84", "YCA4.8205-G32=4.85", "YC4A205-D32=4.85"]);
});

test("nhãn công suất không ghi kW (r/min) không đọc, không đoán đơn vị", () => {
  const t = { n: 1001, title: "x", header: ["| Model | YCA4.8140-G30 | YCA4.8155-G30"], rows: ["| PRP/Speed(r/min) | 95/1500 | 103/1500", "| ESP/Speed(r/min) | 105/1500 | 113/1500"] };
  assert.deepEqual(C.makerAcrossFacts(yuchai([t]), t), []);
});

test("bảng dòng máy (Weichai): theo tiêu đề cột; kWe tổ máy đề xuất không là công suất động cơ", () => {
  const t = {
    n: 1002, title: "16M55系列发电用发动机-潍柴动力官方网站",
    header: ["| 机型 | 排量(L) | 单缸气门数 | 常用功率/转速(kWm/rpm) | 备用功率/转速(kWm/rpm) | 建议机组常用功率(kWe) | 建议机组备用功率（kWe） | 技术路线"],
    rows: ["| 16M55D2750E310 | 87.5 | 4 | 2500 | 2750 | 2250 | 2500 | 电控高压共轨", "| 16M55D2900E310 | 87.5 | 4 | 2646 | 2900"],
  };
  const xs = C.makerAcrossFacts(weichai([t]), t);
  assert.deepEqual(pick(xs, "16M55D2750E310", "disp"), ["87.5"]);
  // Nhãn "kWm/rpm" mà ô chỉ một số: không có tốc độ → không biết tần số → không đọc.
  assert.deepEqual(pick(xs, "16M55D2750E310", "engPower"), []);
  assert.ok(!xs.some((x) => x.value === "2250" || x.label.includes("气门")));
  assert.equal(xs.filter((x) => x.model === "16M55D2900E310").length, 0); // hàng thiếu ô
  const t2 = { n: 1001, title: "20M33", header: ["| Engine Model | Displacement (L) | Valves per Cylinder | Prime Power/Speed (kWm/rpm) | Standby Power/Speed (kWm/rpm) | Recommended Prime Power of the genset (kWe)"], rows: ["| 20M33G2000/6 | 65.4 | 4 | 2027/1800 | 2230/1800 | 1800"] };
  assert.deepEqual(pick(C.makerAcrossFacts(weichai([t2]), t2), "20M33G2000/6", "engPower"), ["prime 2027/1800", "standby 2230/1800"]);
});

test("chỉ NCC engine_maker; bảng có tiêu đề khác không đọc", () => {
  assert.deepEqual(C.makerAcrossFacts({ id: "x", role: "genset_maker" }, T1009), []);
  const t = { ...T1009, header: ["| Genset Model | YC6T660-D31 | YC6TD900-D31 | YC6T660L-D21"] };
  assert.deepEqual(C.makerAcrossFacts(yuchai([t]), t), []);
});

test("modelFacts: gắn khoá động cơ của danh mục mà hãng là NCC này; engPrime / engStandby mang kW + tốc độ", () => {
  const eng = (model, make) => ({ key: C.keyOf(model), model, make, uses: [] });
  const cat = { engines: [eng("YC6TD900-D31", "Yuchai"), eng("YC6T660L-D21", "Cummins")], alternators: [] };
  const f = modelFacts(cat, [yuchai([T1009])]);
  const mine = f.get(`engine:${C.keyOf("YC6TD900-D31")}`) || [];
  assert.deepEqual(mine.map((x) => `${x.key}=${x.value}`).sort(), ["bore=152×180", "cyl=6", "disp=19.6", "engPrime=605/1500", "engStandby=665/1500"]);
  const p = mine.find((x) => x.key === "engPrime");
  assert.equal(p.kW, 605); assert.equal(p.rpm, 1500); assert.equal(p.line, T1009.rows[4]);
  assert.ok(mine.filter((x) => !/eng(Prime|Standby)/.test(x.key)).every((x) => x.sheet));
  assert.equal((f.get(`engine:${C.keyOf("YC6T660L-D21")}`) || []).length, 0); // hãng của khoá khác NCC
  assert.equal(f.get(`engine:${C.keyOf("YC6T660-D31")}`), undefined); // không có trong danh mục
});

test("dữ liệu thật cn/: mọi số của hàng nguồn nằm đúng cột model", () => {
  const read = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
  const y = read("yuchai"), t = y.specTables.find((x) => x.n === 1009);
  const xs = C.makerAcrossFacts(y, t);
  assert.deepEqual(pick(xs, "YC6TD940-D32", "engPower"), ["prime 628/1800", "standby 691/1800"]);
  assert.deepEqual(pick(xs, "YC6TD1000-D30", "disp"), ["19.6"]);
  const src = fs.readFileSync(path.join(ROOT, "sources", "yuchai", "1009.md"), "utf8").split("\n");
  for (const x of xs) {
    assert.ok(src.includes(x.line), x.line);
    const c = C.cellsOf(x.line), n = C.cellsOf(t.header[0]).length - 1;
    assert.ok(c[c.length - n + x.col].includes(x.key === "cyl" ? `${x.value}-` : x.value), `${x.model} ${x.key}`);
  }
  const w = read("weichai-power"), wt = w.specTables.find((x) => x.n === 1003);
  assert.deepEqual(pick(C.makerAcrossFacts(w, wt), "WP7D240E310", "engPower"), ["prime 218/1500", "standby 240/1500"]);
});

test("(C) Deutz FL 912 (deutz-ag n1001): mỗi model hai ô hệ mét | hệ Anh, PRP theo tốc độ của mục; COP / LTP không là prime / standby", () => {
  const s = JSON.parse(fs.readFileSync(new URL("./cn/deutz-ag.json", import.meta.url), "utf8")), t = s.specTables.find((x) => x.n === 1001);
  const got = (m, tt = t) => C.makerAcrossFacts(s, tt).filter((x) => x.model === m).map((x) => `${x.key}=${x.value}${x.rpm ? `@${x.rpm}` : ""}`);
  assert.deepEqual(got("F3L 912"), ["cyl=3", "bore=102 x 132", "disp=3.2", "engPower=27.5@1500", "engPower=32.0@1800"]);
  assert.deepEqual(got("F4L 912"), ["cyl=4", "bore=102 x 132", "disp=4.3", "engPower=37.0@1500", "engPower=43.5@1800"]);
  assert.deepEqual(got("F6L 912"), ["cyl=6", "bore=102 x 132", "disp=6.5", "engPower=55.0@1500", "engPower=65.5@1800"]);
  // Thiếu một ô thì cả hàng bỏ, không đoán cột.
  assert.equal(got("F6L 912", { ...t, rows: t.rows.map((l) => l.replace(" |73.8", "")) }).includes("engPower=55.0@1500"), false);
});
