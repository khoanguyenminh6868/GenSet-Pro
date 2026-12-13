// node mktsv.mjs <out.tsv> — bảng chi tiết PDF đợt 4b: tờ nạp (theo loại), tờ không nạp (lý do), số một nguồn, ô bỏ (drop)
import fs from "node:fs";
const S = "/tmp/claude-0/s/954585241785/scratchpad";
const out = [["loai", "ncc", "pr", "n", "to_may", "dong_co", "khoa", "gia_tri", "ghi_chu_url"]];
const PR = { "biao-xiamen": "#1648", genlitec: "#1648", "younes-bros": "#1648", "genesal-energy": "#1650", "plus-power": "#1650" };
for (const id of Object.keys(PR)) {
  const l = JSON.parse(fs.readFileSync(`${S}/${id}-log.json`, "utf8"));
  for (const [k, v] of Object.entries(l.taken || {})) for (const x of v) { const [n, url, g, e, why] = x.split("\t"); out.push([`nap-${k}`, id, PR[id], n, g, e, "", "", `${why ? why + " · " : ""}${url}`]); }
  for (const x of l.sameText || []) { const [url, g, e, why] = x.split("\t"); out.push(["khong-nap-chu-giong-het", id, PR[id], "", g, e, "", "", `${why} · ${url}`]); }
  for (const x of [...(l.ambiguous || []), ...(l.notOnWeb || [])]) { const [url, g, e, why] = x.split("\t"); out.push(["khong-nap-nhieu-to", id, PR[id], "", g, e, "", "", `${why} · ${url}`]); }
  for (const x of [...(l.webDiff || []), ...(l.reread || []), ...(l.wrongName || [])]) { const [url, g, e, why] = x.split("\t"); out.push(["khong-nap-khac", id, PR[id], "", g || "", e || "", "", "", `${why || ""} · ${url}`]); }
}
// genlitec: lượt 1 (mọi URL) cho danh sách tờ không đọc được
const l1 = JSON.parse(fs.readFileSync(`${S}/genlitec-log1.json`, "utf8"));
for (const u of l1.noSheet) out.push(["khong-doc-duoc", "genlitec", "#1648", "", "", "", "", "", u]);
for (const id of ["biao-xiamen", "younes-bros", "genesal-energy", "plus-power"]) {
  const l = JSON.parse(fs.readFileSync(`${S}/${id}-log.json`, "utf8"));
  for (const u of l.noSheet) out.push(["khong-doc-duoc", id, PR[id], "", "", "", "", "", u]);
}
for (const f of ["conf-pr2.tsv", "conf-pr3.tsv"]) for (const r of fs.readFileSync(`${S}/${f}`, "utf8").split("\n").filter((x) => x.startsWith("mot-nguon"))) {
  const c = r.split("\t"); out.push(["mot-nguon", c[1], PR[c[1]], c[2], c[3], c[4], c[5], c[6], ""]);
}
for (const r of fs.readFileSync(`${S}/conf-gl.tsv`, "utf8").split("\n").filter((x) => x.startsWith("mau-thuan"))) { const c = r.split("\t"); out.push(["bo-o-drop", c[1], "#1648", c[2], c[3], c[4], c[5], c[6], c[7]]); }
fs.writeFileSync(process.argv[2], out.map((r) => r.join("\t")).join("\n") + "\n");
const cnt = {}; for (const r of out.slice(1)) cnt[r[0] + " " + r[1]] = (cnt[r[0] + " " + r[1]] || 0) + 1;
console.log(cnt);
