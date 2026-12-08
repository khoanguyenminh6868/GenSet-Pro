// Trang HTML của hãng (to-hang-html, 08/12/2026): maker-datasheets.mjs --html, hàm pageSheets. Chữ lấy từ chính các tệp nguồn đã lưu.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pageSheets } from "./maker-datasheets.mjs";

// Tệp nguồn = "URL / Accessed / (trống) / # tiêu đề / (trống) / các dòng bảng": dựng lại chữ trang (tiêu đề là dòng đầu).
const pageOf = (id, n) => {
  const lines = fs.readFileSync(new URL(`./sources/${id}/${n}.md`, import.meta.url), "utf8").split("\n");
  return [lines[3].replace(/^# /, ""), ...lines.slice(5)].join("\n");
};

test("trang một model (Lister Petter LP612G3): một bảng 'Datasheet: <tiêu đề>', chỉ dòng nhãn | giá trị", () => {
  const { sheets } = pageSheets(pageOf("lister-petter", 1014));
  assert.equal(sheets.length, 1);
  assert.equal(sheets[0].title, "Datasheet: Venus LP612G3 - Lister Petter");
  assert.deepEqual(sheets[0].header, []);
  assert.ok(sheets[0].rows.includes("| Compression Ratio | 17:1"));
  assert.ok(sheets[0].rows.every((l) => l.split("|").filter((c) => c.trim()).length >= 2));
});

test("trang dòng máy (Weichai 20M33 Series): bảng có tiêu đề cột, mỗi model một dòng, không thành tờ một model", () => {
  const { sheets } = pageSheets(pageOf("weichai-power", 1001));
  assert.ok(sheets.length >= 1);
  assert.ok(sheets.every((t) => !t.title.startsWith("Datasheet: ")));
  assert.ok(sheets.some((t) => t.header.some((h) => h.startsWith("| Engine Model |"))));
  assert.ok(sheets.flatMap((t) => t.rows).some((l) => l.startsWith("| 20M33G4D3/5 |")));
});

test("bảng ngang nhiều model (Yuchai YC6T/YC6TD): tiêu đề một mã nhóm vẫn không thành tờ một model", () => {
  const { sheets } = pageSheets(pageOf("yuchai", 1009));
  assert.equal(sheets.length, 1);
  assert.ok(!sheets[0].title.startsWith("Datasheet: "));
  assert.ok(sheets[0].header[0].startsWith("| Model | YC6T660-D31 |"));
});

test("trang không có bảng: không ra bảng nào", () => {
  assert.deepEqual(pageSheets("InteliNano | ComAp\nHome\nProducts").sheets, []);
});
