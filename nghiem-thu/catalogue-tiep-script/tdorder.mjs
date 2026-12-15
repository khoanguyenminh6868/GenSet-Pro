// phép kiểm thứ tự cột trên MỌI dòng (trang có tiêu đề + trang mượn); dòng trang 1–2 bị bỏ và lý do
import fs from "node:fs";
const { CATALOG_TEXT, readCatalog } = await import("/home/user/wt-tide/suppliers/catalog-text.mjs");
const T = { 50: "/tmp/claude-0/s/785748801937/scratchpad/td50.txt", 60: "/tmp/claude-0/s/785748801937/scratchpad/td60.txt" };
for (const spec of CATALOG_TEXT["tide-power"]) {
  const f = spec.lead.freq, { tables, dropped } = readCatalog(spec, fs.readFileSync(T[f], "utf8"), "C");
  for (const t of tables) {
    const fail = t.rows.filter((r) => { const c = r.replace(/^\|\s*/, "").split("|").map((x) => x.trim()); return !spec.lead.borrow.order([c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[0]]); });
    console.log(f, t.title.replace("C — ", ""), t.rows.length, "dòng, trượt kiểm thứ tự:", fail.length, fail.slice(0, 3).join(" ; "));
  }
  const by = {}; for (const d of dropped) by[d.section.replace("C — ", "") + " :: " + d.why.slice(0, 70)] = (by[d.section.replace("C — ", "") + " :: " + d.why.slice(0, 70)] || 0) + 1;
  console.log(by);
  for (const d of dropped.filter((d) => /trang [12] /.test(d.section))) console.log("   bỏ", d.section.replace("C — ", ""), d.line.slice(0, 90), "::", d.why.slice(0, 80));
}
