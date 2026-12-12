import fs from "node:fs"; const D = "C:/Users/Khoa/AppData/Local/Temp/claude/s/704924207444/scratchpad/kp/";
const M = JSON.parse(fs.readFileSync(D + "machines.json")), by = {}; const mk = (x) => ({ Khole: "Kohler", Kholer: "Kohler", Mitsubushi: "Mitsubishi" })[x] || String(x).toUpperCase();
for (const m of M) if (m.pdf) (by[mk(m.make) + parseInt(m.hz)] ||= []).push(m);
const pick = []; for (const k of Object.keys(by).sort()) { const a = by[k]; pick.push(a[Math.floor(a.length * (k.endsWith("50") ? 0.66 : 0.33))]); }
fs.mkdirSync(D + "trial", { recursive: true }); fs.writeFileSync(D + "trial.json", JSON.stringify(pick, null, 1));
for (const m of pick) { const f = `${D}trial/${m.p}.pdf`; if (fs.existsSync(f)) continue; await new Promise((r) => setTimeout(r, 700)); const r = await fetch(m.pdf, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36" } }); if ([403, 429].includes(r.status)) { console.log("DỪNG", r.status); break; } console.log(m.p, m.make, m.hz, m.model, r.status); if (r.ok) fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); }
