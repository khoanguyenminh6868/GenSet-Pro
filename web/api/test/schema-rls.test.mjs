// R024 (Khoa 09/12/2026): RLS của public.docs ghi theo vai trò. Test đọc web/supabase/schema.sql (không chạy Postgres):
// không còn policy `for all` cho mọi thành viên, và danh sách `coll` thành viên được ghi KHỚP đúng các chỗ trang ghi thẳng
// trong index.html (thiếu = chức năng hỏng với thành viên; thừa = mở ghi không cần).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const sql = fs.readFileSync(path.join(WEB, "supabase", "schema.sql"), "utf8");
const page = fs.readFileSync(path.join(WEB, "index.html"), "utf8");
const docsPolicies = [...sql.matchAll(/create policy (\w+) on public\.docs\s+for (\w+)[^;]*;/gi)].map((m) => ({ name: m[1], cmd: m[2].toLowerCase(), text: m[0] }));

test("docs: không policy `for all`; đọc cho thành viên; insert / update / delete đòi superadmin hoặc danh sách cho phép", () => {
  assert.equal(docsPolicies.filter((p) => p.cmd === "all").length, 0, "còn policy for all");
  assert.deepEqual(docsPolicies.map((p) => p.cmd).sort(), ["delete", "insert", "select", "update"]);
  for (const p of docsPolicies.filter((x) => x.cmd !== "select")) {
    assert.match(p.text, /is_superadmin\(\)/, p.name);
    assert.match(p.text, /docs_member_can_write\(coll, id\)/, p.name);
  }
});

test("danh sách thành viên được ghi = các collection trang ghi thẳng (+ prefs, tlkt); translation chỉ id _edit", () => {
  const fn = sql.match(/function public\.docs_member_can_write[\s\S]*?\$\$([\s\S]*?)\$\$/)[1];
  const allowed = [...fn.match(/p_coll in \(([^)]*)\)/)[1].matchAll(/'(\w+)'/g)].map((m) => m[1]).sort();
  assert.match(fn, /p_coll = 'translation' and p_id like '%\\_edit'/);
  // Chỗ ghi trong trang: dbSet("x/…") / .doc("x/…").set|delete, viewDoc() = prefs/view, doc("tlkt/" + key).delete().
  const writes = new Set([...page.matchAll(/(?:dbSet|\.doc)\(\s*[`"'](\w+)\//g)].map((m) => m[1]));
  writes.add("prefs");
  for (const c of ["settings", "rowok", "analysis", "botstatus"]) writes.delete(c);
  writes.delete("translation"); // riêng: chỉ id _edit
  // collection chỉ ĐỌC qua .doc(…).get trong trang cũng khớp regex trên: bỏ những collection không có chỗ ghi.
  const written = [...writes].filter((c) => new RegExp(`(dbSet\\(\\s*[\`"']${c}/|\\.doc\\(\\s*[\`"']${c}/[^)]*\\)\\.(set|delete)\\()`).test(page) || c === "prefs");
  assert.deepEqual(allowed, written.sort());
  assert.ok(!allowed.includes("settings") && !allowed.includes("rowok"));
});
