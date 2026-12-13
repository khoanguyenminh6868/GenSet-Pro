// #1645: tự so chữ từng cặp. node hai-to.mjs <cây PR> <out.tsv>
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
const [PR, OUT] = process.argv.slice(2); const S = "/tmp/claude-0/s/467494374319/scratchpad";
const caches = { powerzoo: `${S}/cache1b/pdf-dot-1b/text/powerzoo`, "superwatt-swt": `${S}/cache1b/pdf-dot-1b/text/superwatt-swt`, "agg-power": `${S}/cache1b/pdf-dot-1b/text/agg-power`, "landtop-fuzhou": `${S}/cache1a/pdf-dot-1/text/landtop-fuzhou` };
const sha = (x) => crypto.createHash("sha256").update(x).digest("hex");
const rows = [["NCC", "n nạp", "tờ", "URL nạp", "tệp chữ nạp", "bản trùng (tệp chữ)", "URL bản trùng", "chữ giống từng byte", "sha PDF nạp", "sha PDF bản trùng", "ghi chú"].join("\t")];
const loaded = []; let nSame = 0, nBad = 0;
for (const [id, dir] of Object.entries(caches)) {
  const idx = fs.readFileSync(`${dir}/_index.tsv`, "utf8").split("\n").filter(Boolean).map((l) => l.split("\t"));
  const byName = new Map(idx.map((r) => [r[6], r])); const byUrl = new Map(idx.map((r) => [r[0], r]));
  const text = new Map(); for (const r of idx) { const f = `${dir}/${r[6]}.txt`; if (fs.existsSync(f)) text.set(r[6], fs.readFileSync(f, "utf8")); }
  const bySha = new Map(); for (const [k, t] of text) { const h = sha(t); if (!bySha.has(h)) bySha.set(h, []); bySha.get(h).push(k); }
  const ds = JSON.parse(fs.readFileSync(`${PR}/suppliers/datasheets/${id}.json`, "utf8"));
  const base = JSON.parse(fs.readFileSync(`${S}/main/suppliers/datasheets/${id}.json`, "utf8"));
  const baseN = new Set(base.map((t) => t.n));
  for (const t of ds.filter((t) => !baseN.has(t.n))) {
    const r = byUrl.get(t.url) || byUrl.get(decodeURI(t.url)); const key = r && r[6];
    if (!key || !text.has(key)) { rows.push([id, t.n, t.title, t.url, "?", "", "", "KHÔNG TÌM THẤY chữ trong cache", "", "", ""].join("\t")); nBad++; continue; }
    const sibs = (bySha.get(sha(text.get(key))) || []).filter((k) => k !== key);
    // bản "gần": cùng tên tổ máy trong chữ nhưng khác chữ
    const nm = t.title.replace(/^Datasheet: /, ""); const near = [...text].filter(([k, tx]) => k !== key && !sibs.includes(k) && tx.includes(nm) && tx.slice(0, 400) === text.get(key).slice(0, 400)).map(([k]) => k);
    if (!sibs.length) rows.push([id, t.n, t.title, t.url, key, "", "", "KHÔNG có bản trùng chữ", r[3], "", `bản gần: ${near.join(" ; ")}`].join("\t"));
    for (const s of sibs) { const rs = byName.get(s); const same = text.get(s) === text.get(key); if (same) nSame++; rows.push([id, t.n, t.title, t.url, key, s, rs[0], same ? "có" : "KHÔNG", r[3], rs[3], r[3] === rs[3] ? "cùng sha PDF (cùng tệp, hai host)" : "PDF khác byte, chữ trích giống"].join("\t")); }
    loaded.push({ id, n: t.n, sibs: sibs.length });
  }
}
fs.writeFileSync(OUT, rows.join("\n") + "\n");
console.log("tờ nạp mới:", loaded.length, "| cặp trùng chữ xác nhận:", nSame, "| không tìm thấy chữ:", nBad, "| tờ không có bản trùng:", loaded.filter((x) => !x.sibs).length);
console.log(rows.slice(1).map((r) => r.split("\t").slice(0, 3).concat(r.split("\t").slice(7, 8)).join(" | ")).join("\n"));
