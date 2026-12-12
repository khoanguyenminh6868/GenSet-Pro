// node tsv.mjs <out.tsv> <wt:id>... — bảng chi tiết pdf-dot-1b: tờ chờ / không nạp (log sheet-datasheets) + số bị bỏ (ghi chú bộ đọc).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const [, , out, ...pairs] = process.argv;
const S = "/tmp/claude-0/s/625955545890/scratchpad";
const rows = [["ncc", "loai", "url_hoac_n", "to_may", "dong_co", "chi_tiet"].join("\t")];
const kinds = { notOnWeb: "cho: model chưa có trên web", webDiff: "cho: động cơ khác web / web ghi thêm động cơ", ambiguous: "không nạp: nhiều tờ cùng model + động cơ", wrongName: "không nạp: tên tệp khác tên tờ in", noSheet: "không nạp: không đúng mẫu tờ", failed: "không nạp: lỗi tách chữ", sameSet: "không nạp: tờ thứ hai cùng tổ máy", reread: "không nạp: đọc lại khác" };
const REASONS = ["tờ: số trái luật kiểm chéo", "tờ trong danh sách SHEET_FORMATS: kW / kVA không khớp một tổ máy", "tờ trong danh sách SHEET_FORMATS: giá trị không đúng dạng",
  "tờ trong danh sách SHEET_FORMATS: công suất đầu trang khác dòng định mức", "tờ trong danh sách SHEET_FORMATS: bảng điện áp khác công suất đầu trang", "tờ trong danh sách SHEET_FORMATS: model đầu phát không đọc được",
  "tờ trong danh sách SHEET_FORMATS: model đầu phát có ký tự lạ", "tờ trong danh sách SHEET_FORMATS: đầu phát khác dòng Generator:", "tờ trong danh sách SHEET_FORMATS: ô bị cắt", "tờ trong danh sách SHEET_FORMATS: hai ô model động cơ khác nhau",
  "tờ trong danh sách SHEET_FORMATS: không thấy dòng định mức", "tờ trong danh sách SHEET_FORMATS: dung tích không ghi đơn vị, không đọc", "tờ trong danh sách SHEET_FORMATS: không rõ bản trần / vỏ", "tờ trong danh sách SHEET_FORMATS: một nhãn hai giá trị: bỏ cả hai"];
for (const p of pairs) {
  const [wt, id] = p.split(":");
  const log = JSON.parse(fs.readFileSync(path.join(S, `${id}-log.json`), "utf8"));
  for (const [k, label] of Object.entries(kinds)) for (const x of log[k] || []) {
    const [url, set = "", eng = "", why = ""] = x.split("\t");
    rows.push([id, label, url, set, eng, why].join("\t"));
  }
  void REASONS;
  const t = execFileSync("node", [path.join(S, "..", "notes.mjs"), wt, id], { encoding: "utf8", maxBuffer: 1 << 26 });
  rows.push(...t.split("\n").filter(Boolean));
}
fs.writeFileSync(out, rows.join("\n") + "\n");
console.log(rows.length - 1, "dòng");
