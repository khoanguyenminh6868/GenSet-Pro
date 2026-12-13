import fs from "node:fs"; import crypto from "node:crypto";
const S = "/tmp/claude-0/s/467494374319/scratchpad", PR = process.argv[2];
const caches = { powerzoo: `${S}/cache1b/pdf-dot-1b/text/powerzoo`, "superwatt-swt": `${S}/cache1b/pdf-dot-1b/text/superwatt-swt`, "agg-power": `${S}/cache1b/pdf-dot-1b/text/agg-power`, "landtop-fuzhou": `${S}/cache1a/pdf-dot-1/text/landtop-fuzhou` };
const sha = (x) => crypto.createHash("sha256").update(x).digest("hex");
for (const [id, dir] of Object.entries(caches)) {
  const idx = fs.readFileSync(`${dir}/_index.tsv`, "utf8").split("\n").filter(Boolean).map((l) => l.split("\t"));
  const ds = JSON.parse(fs.readFileSync(`${PR}/suppliers/datasheets/${id}.json`, "utf8")); const urls = new Set(ds.map((t) => t.url));
  const g = new Map();
  for (const r of idx) { const f = `${dir}/${r[6]}.txt`; if (!fs.existsSync(f)) continue; const t = fs.readFileSync(f, "utf8"); if (t.length < 200) continue; const h = sha(t); if (!g.has(h)) g.set(h, []); g.get(h).push(r); }
  let multi = 0, loaded = 0, notLoaded = []; for (const [h, rs] of g) if (rs.length > 1) { multi++; const l = rs.filter((r) => urls.has(r[0]) || urls.has(decodeURI(r[0]))); if (l.length) loaded++; if (l.length !== 1) notLoaded.push(`${rs.length} bản, ${l.length} nạp: ${rs.map((r) => r[6].slice(0, 40)).join(" ; ")}`); }
  console.log(id, "nhóm chữ trùng ≥2:", multi, "| có đúng một bản nạp:", multi - notLoaded.length); for (const x of notLoaded) console.log("   ·", x);
}
