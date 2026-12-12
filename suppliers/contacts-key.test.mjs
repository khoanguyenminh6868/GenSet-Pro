// Khoá trùng của liên hệ (soát #1433 N1): số có máy lẻ ("ext 12") so theo chữ số + máy lẻ, không theo cả chuỗi.
import test from "node:test";
import assert from "node:assert/strict";
import { contactKey } from "./contacts.mjs";

test("số có máy lẻ: hai cách viết cùng số + máy lẻ là một khoá", () => {
  const k = (value, type = "phone") => contactKey({ type, value });
  assert.equal(k("+86 21 5555 1234 ext 12"), k("0086-21-5555-1234 Ext. 12"));
  assert.equal(k("+86 21 5555 1234 ext 12"), k("+86 (21) 5555 1234 x12"));
  assert.notEqual(k("+86 21 5555 1234 ext 12"), k("+86 21 5555 1234 ext 13"));
  // Không máy lẻ: như cũ (chữ số, bỏ mã nước 86).
  assert.equal(k("+86 138 0000 1234"), "phone:13800001234");
  // WeChat id / e-mail có chữ: giữ nguyên chuỗi chữ thường.
  assert.equal(k("Sales_Genset", "wechat"), "wechat:sales_genset");
  assert.equal(k("Info@X.com", "email"), "email:info@x.com");
});
