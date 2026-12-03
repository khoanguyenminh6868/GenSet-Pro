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

test("ids (Q2 bước 5) chỉ trả khi sup=1; maker chỉ full=1", async () => {
  const item = { value: 18.2, suppliers: 2, ids: ["a", "b"], maker: true, raw: "18.2:1" };
  rows = [{ id: "engine:A", hash: "h", f_compression: [item] }];
  assert.deepEqual((await get({ part: "engine", fields: "compression" })).jsonBody[0].fields.compression[0], { value: 18.2, suppliers: 2 });
  assert.deepEqual((await get({ part: "engine", fields: "compression", sup: "1" })).jsonBody[0].fields.compression[0], { value: 18.2, suppliers: 2, ids: ["a", "b"] });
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
