// node tsvpz.mjs <out.tsv> <wt> <id> — bảng chi tiết: tờ nạp (loại), tờ không nạp (log sheet-datasheets) + số bị bỏ (ghi chú bộ đọc).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const [, , out, wt, id] = process.argv;
const S = "/tmp/claude-0/s/766762210342/scratchpad";
const rows = [["ncc", "loai", "url_hoac_n", "to_may", "dong_co", "chi_tiet"].join("\t")];
const log = JSON.parse(fs.readFileSync(path.join(S, `${id}-log.json`), "utf8"));
for (const [k, xs] of Object.entries(log.taken)) for (const x of xs) {
  if (k === "web") continue;
  const [n, url, set, eng, why] = x.split("\t");
  rows.push([id, `nạp: ${k}`, `${n} ${decodeURIComponent(url)}`, set, eng, why].join("\t"));
}
const kinds = { notOnWeb: "không nạp: model chưa có trên web (nhiều tờ)", webDiff: "không nạp: khác web", ambiguous: "không nạp: nhiều tờ cùng model + động cơ", wrongName: "không nạp: tên tệp khác tên tổ máy / động cơ tờ in", noSheet: "không nạp: không đúng mẫu tờ", failed: "không nạp: lỗi tách chữ", sameSet: "không nạp: tờ thứ hai cùng tổ máy", reread: "không nạp: đọc lại khác" };
for (const [k, label] of Object.entries(kinds)) for (const x of log[k] || []) {
  const [url, set = "", eng = "", why = ""] = x.split("\t");
  rows.push([id, label, decodeURIComponent(url), set, eng, why].join("\t"));
}
const t = execFileSync("node", [path.join(S, "notes.mjs"), wt, id], { encoding: "utf8", maxBuffer: 1 << 26 });
rows.push(...t.split("\n").filter(Boolean));
fs.writeFileSync(out, rows.join("\n") + "\n");
console.log(rows.length - 1, "dòng");
