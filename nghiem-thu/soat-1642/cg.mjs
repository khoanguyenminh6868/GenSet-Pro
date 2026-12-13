import fs from "node:fs";
const src = fs.readFileSync(process.argv[2] + "/suppliers/config-bot.mjs", "utf8").split("\n");
// top-level definitions: lines starting at col 0 with function/const/let/export
const defs = []; // {name,start}
src.forEach((l, i) => { const m = l.match(/^(?:export\s+)?(?:async\s+)?(?:function\*?\s+([A-Za-z0-9_$]+)|(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=)/); if (m) defs.push({ name: m[1] || m[2], start: i }); });
defs.forEach((d, k) => { d.end = (defs[k + 1]?.start ?? src.length); d.body = src.slice(d.start, d.end).join("\n"); });
const names = new Set(defs.map((d) => d.name).filter((n) => n !== "find")); const by = new Map(defs.map((d) => [d.name, d]));
const callees = (d) => { const out = new Set(); for (const w of d.body.matchAll(/[A-Za-z_$][A-Za-z0-9_$]*/g)) if (names.has(w[0]) && w[0] !== d.name) out.add(w[0]); return out; };
const reach = (root) => { const seen = new Set([root]), q = [root]; while (q.length) { const n = q.pop(); for (const c of callees(by.get(n))) if (!seen.has(c)) { seen.add(c); q.push(c); } } return seen; };
const changed = ["check", "noController", "SHEET_CMP", "govWant", "govKind", "govChecks", "altModelChecks", "makerSheetChecks", "NO_CONTROLLER", "ALT_EQUIV_NOTE", "rankConfigs", "rankConfigsOf", "dropNotMet"];
for (const root of ["candidates", "modelFacts", "makerAlts"]) { if (!by.has(root)) { console.log(root, "không thấy"); continue; } const r = reach(root); console.log(root, "chạm tới", r.size, "hàm; giao với thay đổi:", changed.filter((c) => r.has(c)).join(",") || "(rỗng)"); }
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").map((l) => l.replace(/(^|[^:"'`\\])\/\/.*$/, "$1")).join("\n").replace(/`(?:\\.|\$\{[^}]*\}|[^`\\])*`/g, "``").replace(/"(?:\\.|[^"\\\n])*"/g, '""');
defs.forEach((d) => (d.body = strip(d.body)));
for (const root of ["candidates"]) {
  const prev = new Map([[root, null]]), q = [root];
  while (q.length) { const n = q.shift(); for (const c of callees(by.get(n))) if (!prev.has(c)) { prev.set(c, n); q.push(c); } }
  console.log("[bỏ chú thích/chuỗi]", root, "chạm", prev.size, "hàm");
  for (const t of changed) if (prev.has(t)) { const p = []; for (let x = t; x; x = prev.get(x)) p.push(x); console.log("  CHẠM", t, "qua", p.reverse().join(" → ")); }
  console.log("  không chạm:", changed.filter((t) => !prev.has(t)).join(","));
}
console.log("--- gọi trực tiếp từ candidates:", [...callees(by.get("candidates"))].join(", "));
const re = (n) => new RegExp(`(?<![.\\w$])${n}\\s*\\(`);
for (const n of ["find", "findPrep", "prep", "check"]) console.log(n, "gọi từ candidates (không phải .method):", re(n).test(by.get("candidates").body));
console.log("candidates dòng", by.get("candidates").start + 1, "→", by.get("candidates").end);
const callees2 = (d) => { const out = new Set(); for (const w of d.body.matchAll(/(?<![.\w$])([A-Za-z_$][A-Za-z0-9_$]*)/g)) if (names.has(w[1]) && w[1] !== d.name) out.add(w[1]); return out; };
const prev2 = new Map([["candidates", null]]), q2 = ["candidates"];
while (q2.length) { const n = q2.shift(); for (const c of callees2(by.get(n))) if (!prev2.has(c)) { prev2.set(c, n); q2.push(c); } }
console.log("[không đếm .method] candidates chạm", prev2.size, "hàm");
for (const t of changed) if (prev2.has(t)) { const p = []; for (let x = t; x; x = prev2.get(x)) p.push(x); console.log("  CHẠM", t, "qua", p.reverse().join(" → ")); }
console.log("  không chạm:", changed.filter((t) => !prev2.has(t)).join(", "));
