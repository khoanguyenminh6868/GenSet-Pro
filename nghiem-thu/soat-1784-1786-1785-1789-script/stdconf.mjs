import fs from "node:fs"; import path from "node:path";
const [, , A, B] = process.argv; const out=[]; let n=0;
const num = (x) => { const m = String(x.raw ?? x.value ?? x).match(/\d+(\.\d+)?/); return m ? m[0] : String(x.raw ?? x.value); };
const items = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]);
for (const f of fs.readdirSync(B)) {
  if (!fs.existsSync(path.join(A, f))) continue;
  const ta = fs.readFileSync(path.join(A, f), "utf8"), tb = fs.readFileSync(path.join(B, f), "utf8"); if (ta === tb) continue;
  const a = JSON.parse(ta), b = JSON.parse(tb);
  for (const k of ["cylinders", "speed"]) {
    const da = new Set(items(a.fields?.[k]).map(num)), db = new Set(items(b.fields?.[k]).map(num));
    if (db.size > 1 && db.size > da.size) out.push(`${f}\t${k}\tA=${[...da]}\tB=${[...db]}\t${items(b.fields[k]).map((x)=>`${x.raw}@${(x.ids||[]).join("/")}`).join(" ; ").slice(0,200)}`);
  }
}
console.log(out.length); console.log(out.join("\n"));
