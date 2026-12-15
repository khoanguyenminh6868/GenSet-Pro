// Tải bidhist (chữ HSMT) qua API chỉ-đọc của web; lưu ngoài repo.
import fs from "node:fs";
const WEB = "https://genset-pro-web.vercel.app";
async function get(q) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(`${WEB}/api/requests?${q}`); if (!r.ok) throw new Error(`${q.slice(0, 60)}: HTTP ${r.status}`); return await r.json(); }
    catch (e) { if (i >= 3) throw e; await new Promise((ok) => setTimeout(ok, 2000 * 2 ** i)); }
  }
}
const stamps = await get("kind=stamps&coll=bidhist"), out = {};
const ids = stamps.map((s) => s.id);
for (let i = 0; i < ids.length; i += 100) for (const d of await get(`kind=docs&coll=bidhist&ids=${ids.slice(i, i + 100).map(encodeURIComponent).join(",")}`)) out[d.id] = { d: d.data };
fs.writeFileSync(process.argv[2], JSON.stringify({ fetchedAt: new Date().toISOString(), docs: out }));
console.error("docs", Object.keys(out).length, "of", ids.length);
