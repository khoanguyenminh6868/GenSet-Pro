// Tải mọi configmatch (kết quả Gợi ý đã lưu) qua proxy, không header Authorization → configmatch.json. NODE_USE_ENV_PROXY=1.
import fs from "node:fs";
const B = "https://genset-pro-web.vercel.app/api/requests";
const st = await (await fetch(`${B}?kind=stamps&coll=configmatch`)).json();
const ids = st.map((s) => s.id), out = [];
for (let i = 0; i < ids.length; i += 20) {
  const r = await fetch(`${B}?kind=docs&coll=configmatch&ids=${ids.slice(i, i + 20).map(encodeURIComponent).join(",")}`);
  if (!r.ok) throw new Error(`HTTP ${r.status} at ${i}`);
  out.push(...(await r.json()));
}
fs.writeFileSync("configmatch.json", JSON.stringify(out));
console.log(ids.length, out.length, new Date().toISOString());
