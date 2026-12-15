import fs from "node:fs";
const WEB = "https://genset-pro-web.vercel.app", coll = process.argv[2];
async function get(q) { for (let i = 0; ; i++) { try { const r = await fetch(`${WEB}/api/requests?${q}`); if (!r.ok) throw new Error(`${q.slice(0, 60)}: HTTP ${r.status}`); return await r.json(); } catch (e) { if (i >= 3) throw e; await new Promise((ok) => setTimeout(ok, 2000 * 2 ** i)); } } }
const stamps = await get(`kind=stamps&coll=${coll}`); console.error(coll, "stamps", stamps.length);
const ids = stamps.map((s) => s.id), out = {};
for (let i = 0; i < ids.length && i < (+process.argv[4] || 1e9); i += 50) for (const d of await get(`kind=docs&coll=${coll}&ids=${ids.slice(i, i + 50).map(encodeURIComponent).join(",")}`)) out[d.id] = d.data;
fs.writeFileSync(process.argv[3], JSON.stringify(out)); console.error("docs", Object.keys(out).length);
