import { makeDb, installFetch, fresh, mkReq, call, ANON } from "./harness.mjs";
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { queryOf, rowOf } from "../specstd.js";

// Supabase giả: trả `rows` cho mọi GET spec_std, ghi lại URL / header để kiểm truy vấn.
let db, undo, rows, status;
beforeEach(() => {
  db = makeDb(); rows = []; status = 200;
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? new Response(JSON.stringify(rows), { status, headers: { "content-type": "application/json" } }) : null);
  undo = installFetch(db);
});
afterEach(() => undo());
const get = async (query, auth = "Bearer member-token") => call(await fresh("specstd.js"), mkReq({ query, headers: auth ? { authorization: auth } : {} }));
const reads = () => db.calls.filter((c) => c.path === "/rest/v1/spec_std");

test("Chỉ GET; part / fields / has / ids sai thì 400; thiếu token thì 401 và không đọc", async () => {
  assert.equal((await call(await fresh("specstd.js"), mkReq({ method: "POST", query: { part: "engine", fields: "cylinders" } }))).statusCode, 405);
  for (const query of [{ part: "x", fields: "cylinders" }, { part: "engine" }, { part: "engine", fields: "Cylinders" }, { part: "engine", fields: "a,a" },
    { part: "engine", fields: "a->b" }, { part: "engine", fields: "cylinders", has: "bore_stroke" }, { part: "engine", fields: "cylinders", ids: "engine:X" }, { part: "engine", fields: "cylinders", from: "100001" },
    { part: "engine", fields: Array.from({ length: 45 }, (_, i) => `f${i}`).join(",") }]) assert.equal((await get(query)).statusCode, 400, JSON.stringify(query));
  assert.equal((await get({ part: "engine", fields: "cylinders" }, null)).statusCode, 401);
  assert.equal(reads().length, 0);
});

test("Bộ điều khiển: 41 trường của nhóm Thông số (28 + 13 khối Bảo vệ, hiển thị), không `has`, nhận một lượt (man-thong-so-bdk, bdk-web-a)", async () => {
  const fields = ["usb", "rs232", "rs485", "ethernet", "can", "modbus_rtu", "modbus_tcp", "snmp", "remote_monitoring", "dc_supply", "front_ip", "operating_temp", "dimensions", "measure_voltage",
    "measure_frequency", "measure_current", "accuracy", "auto_start_stop", "mains_failure", "remote_start", "scheduler", "ecu_support", "synchronising", "load_sharing", "load_demand", "dead_bus", "data_logging", "plc",
    "protections", "prot_overcurrent", "prot_earth_fault", "prot_reverse_power", "prot_mains_decoupling", "emergency_stop", "alarms", "display", "languages", "event_log", "io", "max_sets", "ul"];
  assert.equal(fields.length, 41);
  rows = [{ id: "controller:DSE7320", hash: "h", model: "DSE7320", make: null, f_usb: [{ value: true, suppliers: 1, raw: "x", ids: ["a"] }], f_plc: null,
    f_max_sets: [{ value: 32, cond: { application: "Island power management" }, suppliers: 1, raw: "x", src: { n: 1 } }], f_io: [{ value: { kind: "digital_in", count: 8 }, suppliers: 1, raw: "x" }] }];
  const r = await get({ part: "controller", fields: fields.join(",") });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.jsonBody, [{ id: "controller:DSE7320", key: "DSE7320", hash: "h", model: "DSE7320", make: null, fields: { usb: [{ value: true, suppliers: 1 }],
    max_sets: [{ value: 32, cond: { application: "Island power management" }, suppliers: 1 }], io: [{ value: { kind: "digital_in", count: 8 }, suppliers: 1 }] } }]);
});

test("Truy vấn: chỉ các trường xin, bỏ doc gone, lọc has phía máy chủ, theo id, trang 1000; token của thành viên + khoá anon", async () => {
  rows = [{ id: "engine:6BT59G2", hash: "h1", model: "6BT5.9-G2", make: "Cummins", f_cylinders: [{ value: 6, suppliers: 33, raw: "6", src: { n: 1 } }], f_cyl_layout: null }];
  const r = await get({ part: "engine", fields: "cylinders,cyl_layout", has: "cylinders", from: "1000" });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.jsonBody, [{ id: "engine:6BT59G2", key: "6BT59G2", hash: "h1", model: "6BT5.9-G2", make: "Cummins", fields: { cylinders: [{ value: 6, suppliers: 33 }] } }]);
  const [c] = reads();
  const p = new URLSearchParams(c.search);
  assert.equal(p.get("select"), "id,hash,model:data->model,make:data->make,f_cylinders:data->fields->cylinders,f_cyl_layout:data->fields->cyl_layout");
  assert.equal(p.get("part"), "eq.engine");
  assert.equal(p.get("hash"), "neq.gone");
  assert.equal(p.get("order"), "id");
  assert.equal(p.get("data->fields->cylinders"), "not.is.null");
  assert.equal(p.get("id"), null, "không lọc theo id");
  assert.equal(c.headers.Range, "1000-1999");
  assert.equal(c.headers.Authorization, "Bearer member-token");
  assert.equal(c.headers.apikey, ANON);
  assert.equal(r.headers["cache-control"], "no-store");
});

test("Mục chỉ giữ value / unit / cond / missing / suppliers / origin; full=1 trả nguyên (raw, src)", async () => {
  const item = { value: 17.3, unit: null, cond: { load: 100 }, missing: ["x"], suppliers: 3, origin: "one-source", raw: "17.3:1", src: { supplierId: "a", n: 1 } };
  rows = [{ id: "engine:A", hash: "h", f_compression: [item] }];
  const slim = (await get({ part: "engine", fields: "compression" })).jsonBody[0].fields.compression[0];
  assert.deepEqual(slim, { value: 17.3, unit: null, cond: { load: 100 }, missing: ["x"], suppliers: 3, origin: "one-source" });
  assert.deepEqual((await get({ part: "engine", fields: "compression", full: "1" })).jsonBody[0].fields.compression[0], item);
});

test("ids (Q2 bước 5) và maker (man-dong-co-chinh-hang) chỉ trả khi sup=1", async () => {
  const item = { value: 18.2, suppliers: 2, ids: ["a", "b"], maker: true, raw: "18.2:1" };
  rows = [{ id: "engine:A", hash: "h", f_compression: [item] }];
  assert.deepEqual((await get({ part: "engine", fields: "compression" })).jsonBody[0].fields.compression[0], { value: 18.2, suppliers: 2 });
  assert.deepEqual((await get({ part: "engine", fields: "compression", sup: "1" })).jsonBody[0].fields.compression[0], { value: 18.2, suppliers: 2, ids: ["a", "b"], maker: true });
  assert.deepEqual((await get({ part: "engine", fields: "compression", full: "1" })).jsonBody[0].fields.compression[0], item);
});

test("cờ lá phiếu K2 (copy / geoBad / geoOk) chỉ trả khi vote=1", async () => {
  const item = { value: 9.36, unit: "L", suppliers: 3, ids: ["a", "b", "c"], copy: [["a", "b"]], geoBad: ["c"], geoOk: ["a"], raw: "9.36" };
  rows = [{ id: "engine:A", hash: "h", f_displacement: [item] }];
  assert.deepEqual((await get({ part: "engine", fields: "displacement", sup: "1" })).jsonBody[0].fields.displacement[0], { value: 9.36, unit: "L", suppliers: 3, ids: ["a", "b", "c"] });
  assert.deepEqual((await get({ part: "engine", fields: "displacement", sup: "1", vote: "1" })).jsonBody[0].fields.displacement[0], { value: 9.36, unit: "L", suppliers: 3, ids: ["a", "b", "c"], copy: [["a", "b"]], geoBad: ["c"], geoOk: ["a"] });
  assert.deepEqual((await get({ part: "engine", fields: "displacement", vote: "1" })).jsonBody[0].fields.displacement[0], { value: 9.36, unit: "L", suppliers: 3, copy: [["a", "b"]], geoBad: ["c"], geoOk: ["a"] });
});

test("unread (NCC bị bỏ vì không đọc chắc được số): chỉ trường dung tích, chỉ khi sup=1; dòng không có thì không có khoá", async () => {
  const select = async (query) => { db.calls.length = 0; await get(query); return new URLSearchParams(reads()[0].search).get("select"); };
  rows = [{ id: "engine:A", hash: "h", f_displacement: [], u_displacement: ["powerpack"] }, { id: "engine:B", hash: "h", f_displacement: [], u_displacement: null }];
  const r = await get({ part: "engine", fields: "displacement", sup: "1" });
  assert.deepEqual(r.jsonBody.map((x) => x.unread), [{ displacement: ["powerpack"] }, undefined]);
  assert.equal("unread" in r.jsonBody[1], false);
  assert.equal((await get({ part: "engine", fields: "displacement" })).jsonBody[0].unread, undefined);
  assert.equal(await select({ part: "engine", fields: "displacement", sup: "1" }), "id,hash,model:data->model,make:data->make,f_displacement:data->fields->displacement,u_displacement:data->unread->displacement");
  assert.equal(await select({ part: "engine", fields: "displacement" }), "id,hash,model:data->model,make:data->make,f_displacement:data->fields->displacement");
  assert.equal(await select({ part: "engine", fields: "compression", sup: "1" }), "id,hash,model:data->model,make:data->make,f_compression:data->fields->compression");
});

test("Supabase 401 → 401; lỗi khác hay thân không phải mảng → 502", async () => {
  status = 401; assert.equal((await get({ part: "engine", fields: "cylinders" })).statusCode, 401);
  status = 500; assert.equal((await get({ part: "engine", fields: "cylinders" })).statusCode, 502);
  status = 200; rows = { message: "x" }; assert.equal((await get({ part: "engine", fields: "cylinders" })).statusCode, 502);
});

test("queryOf / rowOf: trường không phải mảng thì bỏ, khoá là phần sau dấu ':' đầu tiên", () => {
  assert.equal(queryOf({ part: "engine", fields: "cylinders" }).range, "0-999");
  assert.deepEqual(rowOf({ id: "genset:aosif", hash: "h", f_power: [1], f_fuel: { x: 1 } }, ["power", "fuel"]), { id: "genset:aosif", key: "aosif", hash: "h", model: null, make: null, fields: { power: [1] } });
  assert.equal(rowOf({ id: "engine:A:B", hash: "h" }, []).key, "A:B");
});

test("Dấu phiên bản (Q1 bước 5): ?meta=1 → cả dấu, ?meta=head → state / at / commit; chưa có → null; meta lạ 400; thiếu token 401", async () => {
  const stamp = { v: 1, state: "done", at: "t", commit: "c", suppliers: { a: { u: "x", h: "y" } } };
  rows = [{ data: stamp }];
  let r = await get({ meta: "1" });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.jsonBody, stamp);
  let p = new URLSearchParams(reads().at(-1).search);
  assert.equal(p.get("id"), "eq.meta:current");
  assert.equal(p.get("select"), "data");
  assert.equal(reads().at(-1).headers.Authorization, "Bearer member-token", "token thành viên, không khoá dịch vụ");
  rows = [{ state: "writing", at: "t2", commit: null }];
  r = await get({ meta: "head" });
  assert.deepEqual(r.jsonBody, { state: "writing", at: "t2", commit: null });
  p = new URLSearchParams(reads().at(-1).search);
  assert.equal(p.get("select"), "state:data->state,at:data->at,commit:data->commit");
  rows = [];
  assert.equal((await get({ meta: "1" })).jsonBody, null);
  const n = reads().length;
  assert.equal((await get({ meta: "x" })).statusCode, 400);
  assert.equal((await get({ meta: "1" }, null)).statusCode, 401);
  assert.equal(reads().length, n);
  status = 500; assert.equal((await get({ meta: "1" })).statusCode, 502);
});

// Tab Tổ máy (tab-to-may, Khoa 12/12/2026): ?part=genset&sid=&key= → một model của doc genset:<NCC>.
const GDOC = { id: "genset:acepow-fuan", hash: "hg", models: { "APC-145": { model: "APC-145", fields: {
  power: [{ value: { rating: "prime", kva: 180, kw: 145, hz: 50 }, raw: "180", suppliers: 1, src: { supplierId: "acepow-fuan", n: 154, table: 72, row: 15 } }],
  voltage_adjust_range: [{ value: 5, unit: "%", cond: { op: "≥" }, raw: "≥5%", suppliers: 1, src: { supplierId: "acepow-fuan", n: 154, table: 72, row: 16 } }] } } } };
const WANT = { id: "genset:acepow-fuan", hash: "hg", key: "APC-145", model: "APC-145", fields: {
  power: [{ value: { rating: "prime", kva: 180, kw: 145, hz: 50 }, suppliers: 1, src: { n: 154, table: 72, row: 15 } }],
  voltage_adjust_range: [{ value: 5, unit: "%", cond: { op: "≥" }, suppliers: 1, src: { n: 154, table: 72, row: 16 } }] } };
test("Tổ máy: xin đúng nhánh của model (đường dẫn JSON khoá trong ngoặc kép), bỏ chữ nguồn, nguồn chỉ n / bảng / dòng", async () => {
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? new Response(JSON.stringify([{ id: GDOC.id, hash: GDOC.hash, m: GDOC.models["APC-145"] }]), { status: 200 }) : null);
  const r = await get({ part: "genset", sid: "acepow-fuan", key: "APC-145" });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.jsonBody, { ...WANT, via: "model" });
  const p = new URLSearchParams(reads().at(-1).search);
  assert.equal(p.get("select"), 'id,hash,m:data->models->"APC-145"');
  assert.equal(p.get("id"), "eq.genset:acepow-fuan");
  assert.equal(p.get("hash"), "neq.gone");
  assert.equal(reads().length, 1, "một lượt đọc");
  assert.equal(reads().at(-1).headers.Authorization, "Bearer member-token");
});
test("Tổ máy: PostgREST trả 400 hoặc null cho nhánh → đọc cả doc của NCC, lấy model (via: doc); NCC / model không có → null", async () => {
  for (const first of [() => new Response(JSON.stringify({ message: "bad path" }), { status: 400 }), () => new Response(JSON.stringify([{ id: GDOC.id, hash: GDOC.hash, m: null }]), { status: 200 })]) {
    db.calls.length = 0;
    db.override = async (req) => {
      if (req.u.pathname !== "/rest/v1/spec_std") return null;
      return req.u.searchParams.get("select").includes("models->") ? first() : new Response(JSON.stringify([{ id: GDOC.id, hash: GDOC.hash, models: GDOC.models }]), { status: 200 });
    };
    const r = await get({ part: "genset", sid: "acepow-fuan", key: "APC-145" });
    assert.deepEqual(r.jsonBody, { ...WANT, via: "doc" });
    assert.equal(new URLSearchParams(reads().at(-1).search).get("select"), "id,hash,models:data->models");
    assert.equal(reads().length, 2);
    assert.equal((await get({ part: "genset", sid: "acepow-fuan", key: "KHONG-CO" })).jsonBody, null);
  }
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? new Response("[]", { status: 200 }) : null);
  assert.equal((await get({ part: "genset", sid: "khong-co", key: "X" })).jsonBody, null);
});
test("Tổ máy: sid / key sai → 400 không đọc; thiếu token 401; Supabase lỗi → 502", async () => {
  for (const q of [{ part: "genset", sid: "A B", key: "X" }, { part: "genset", sid: "ok", key: "" }, { part: "genset", sid: "ok", key: 'a"b' }, { part: "genset", sid: "ok" }, { part: "genset", key: "X" }, { part: "genset", sid: "ok", key: "x".repeat(201) }])
    assert.equal((await get(q)).statusCode, 400, JSON.stringify(q));
  assert.equal((await get({ part: "genset", sid: "ok", key: "X" }, null)).statusCode, 401);
  assert.equal(reads().length, 0);
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? new Response("x", { status: 500 }) : null);
  assert.equal((await get({ part: "genset", sid: "ok", key: "X" })).statusCode, 502);
});

// Chi tiết tổ máy (to-may-tach-dong-co PR 2): MỘT doc động cơ / đầu phát / BĐK theo khoá, mọi trường, mục cắt như KEEP.
const EDOC = { id: "engine:4B39G1", hash: "he", model: "4B3.9-G1", make: "Cummins", suppliers: ["a", "b"],
  fields: { cylinders: [{ value: 4, suppliers: 21, ids: ["a"], raw: "4 SRCQ", src: { supplierId: "a", n: 1 }, maker: true }], displacement: [{ value: 3.9, unit: "L", suppliers: 11 }], bad: "x" } };
test("Bộ phận: ?part=engine&key= (không fields) → một doc theo id=eq., mọi trường, bỏ raw / src; động cơ giữ ids / maker (man-dong-co-3)", async () => {
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? new Response(JSON.stringify([EDOC]), { status: 200 }) : null);
  const r = await get({ part: "engine", key: "4B39G1" });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.jsonBody, { id: "engine:4B39G1", hash: "he", part: "engine", key: "4B39G1", model: "4B3.9-G1", make: "Cummins", suppliers: ["a", "b"],
    fields: { cylinders: [{ value: 4, suppliers: 21, ids: ["a"], maker: true }], displacement: [{ value: 3.9, unit: "L", suppliers: 11 }] } });
  const p = new URLSearchParams(reads().at(-1).search);
  assert.equal(p.get("select"), "id,hash,model:data->model,make:data->make,suppliers:data->suppliers,fields:data->fields");
  assert.equal(p.get("id"), "eq.engine:4B39G1");
  assert.equal(p.get("hash"), "neq.gone");
  assert.equal(reads().length, 1);
  // Khoá có dấu phẩy / "★" / "/": một id (eq.), không tách như in.().
  await get({ part: "controller", key: "HGM9510,X★/1" });
  assert.equal(new URLSearchParams(reads().at(-1).search).get("id"), "eq.controller:HGM9510,X★/1");
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? new Response("[]", { status: 200 }) : null);
  assert.equal((await get({ part: "alternator", key: "KHONG" })).jsonBody, null);
  // Đầu phát / BĐK: cắt như cũ (không ids / maker).
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? new Response(JSON.stringify([{ ...EDOC, id: "alternator:X" }]), { status: 200 }) : null);
  assert.deepEqual((await get({ part: "alternator", key: "X" })).jsonBody.fields.cylinders, [{ value: 4, suppliers: 21 }]);
});
test("Bộ phận: part / key sai → 400 không đọc; thiếu token 401; Supabase 401 / lỗi → 401 / 502; có fields thì vẫn là truy vấn nhóm", async () => {
  for (const q of [{ part: "genset2", key: "X" }, { part: "engine", key: "" }, { part: "engine", key: "x".repeat(201) }, { part: "engine", key: "a\u0001b" }])
    assert.equal((await get(q)).statusCode, 400, JSON.stringify(q));
  assert.equal((await get({ part: "engine", key: "X" }, null)).statusCode, 401);
  assert.equal(reads().length, 0);
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? new Response("x", { status: 401 }) : null);
  assert.equal((await get({ part: "engine", key: "X" })).statusCode, 401);
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? new Response("x", { status: 500 }) : null);
  assert.equal((await get({ part: "engine", key: "X" })).statusCode, 502);
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? new Response("[]", { status: 200 }) : null);
  assert.deepEqual((await get({ part: "engine", fields: "cylinders", key: "X" })).jsonBody, []);
});

test("NCC hãng của doc động cơ (makers=1, man-dong-co-chinh-hang): chỉ engine, chỉ doc có makers, trang 1000 dòng; sai → 400; thiếu token 401", async () => {
  for (const q of [{ part: "alternator", makers: "1" }, { part: "engine", makers: "2" }, { part: "engine", makers: "1", from: "100001" }]) assert.equal((await get(q)).statusCode, 400, JSON.stringify(q));
  assert.equal((await get({ part: "engine", makers: "1" }, null)).statusCode, 401);
  assert.equal(reads().length, 0);
  rows = [{ id: "engine:KTA50G3", makers: ["cummins-engines"], makerKeys: ["fuelsys", "oil"] }, { id: "engine:19,000MAX", makers: ["x", 5], makerKeys: null }];
  const r = await get({ part: "engine", makers: "1", from: "1000" });
  assert.deepEqual(r.jsonBody, [{ id: "engine:KTA50G3", key: "KTA50G3", makers: ["cummins-engines"], makerKeys: ["fuelsys", "oil"] }, { id: "engine:19,000MAX", key: "19,000MAX", makers: ["x"], makerKeys: [] }]);
  const c = reads().at(-1), p = new URLSearchParams(c.search);
  assert.equal(p.get("select"), "id,makers:data->makers,makerKeys:data->makerKeys,s_governor:data->fields->governor,s_cooling:data->fields->cooling,s_starting:data->fields->starting,s_aspiration:data->fields->aspiration,s_emission:data->fields->emission");
  assert.equal(p.get("data->makers"), "not.is.null");
  // Khí thải tờ hãng (loc-dong-co-cs): value [{ scale, level }] giữ nguyên cấu trúc, chỉ value / ids.
  rows = [{ id: "engine:LP612G3", makers: ["lister-petter"], makerKeys: ["emission"], s_emission: [{ value: [{ scale: null, level: "2" }], suppliers: 1, ids: ["lister-petter"], maker: true, raw: "Stage II" }] }];
  assert.deepEqual((await get({ part: "engine", makers: "1" })).jsonBody, [{ id: "engine:LP612G3", key: "LP612G3", makers: ["lister-petter"], makerKeys: ["emission"], sheet: { emission: [{ value: [{ scale: null, level: "2" }], ids: ["lister-petter"] }] } }]);
  // `sheet` (man-dong-co-3): chỉ mục có cờ maker + ids của bốn trường ô lọc đọc theo chữ; mục không cờ / thiếu ids bỏ; doc không có thì không có khoá.
  rows = [{ id: "engine:QSK60G4", makers: ["cummins-engines"], makerKeys: ["cooling"], s_cooling: [{ value: "Liquid", suppliers: 1, ids: ["cummins-engines"], maker: true, cond: { x: 1 } }, { value: "Water", suppliers: 2, ids: ["a", "b"] }, { value: "Air", maker: true }], s_governor: null }];
  assert.deepEqual((await get({ part: "engine", makers: "1" })).jsonBody, [{ id: "engine:QSK60G4", key: "QSK60G4", makers: ["cummins-engines"], makerKeys: ["cooling"], sheet: { cooling: [{ value: "Liquid", ids: ["cummins-engines"] }] } }]);
  assert.equal(p.get("hash"), "neq.gone");
  assert.equal(c.headers.Range, "1000-1999");
  status = 500; assert.equal((await get({ part: "engine", makers: "1" })).statusCode, 502);
});
