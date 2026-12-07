// Tải mọi doc Phân tích (analysis) qua proxy (không header Authorization) → analysis.json. Chạy với NODE_USE_ENV_PROXY=1.
import fs from "node:fs";
const B = "https://genset-pro-web.vercel.app/api/requests";
const st = await (await fetch(`${B}?kind=stamps&coll=analysis`)).json();
const ids = st.map((s) => s.id), out = [];
for (let i = 0; i < ids.length; i += 50) {
  const r = await fetch(`${B}?kind=docs&coll=analysis&ids=${ids.slice(i, i + 50).join(",")}`);
  if (!r.ok) throw new Error(`HTTP ${r.status} at ${i}`);
  out.push(...(await r.json()));
}
fs.writeFileSync("analysis.json", JSON.stringify(out));
console.log(ids.length, out.length, Math.max(...st.map((s) => Date.parse(s.updated_at))) && new Date(Math.max(...st.map((s) => Date.parse(s.updated_at)))).toISOString());
