import fs from "node:fs";
const A = JSON.parse(fs.readFileSync("main.json", "utf8")), B = JSON.parse(fs.readFileSync("pr2.json", "utf8"));
const key = (c) => [c.engine, c.alt, c.ctl, c.genset].join("|");
const T = (s) => String(s ?? "").replace(/[\t\r\n]+/g, " ").trim();
const rows = [["id", "kích cỡ", "cấu hình", "đầu phát", "BĐK", "main (#1634)", "PR #1642", "mục làm trượt / đổi", "luật", "phán"]];
for (const id of Object.keys(A)) for (let i = 0; i < A[id].runs.length; i++) {
  const a = A[id].runs[i], b = B[id].runs[i], ma = new Map(a.post.map((c) => [key(c), c])), mb = new Map(b.post.map((c) => [key(c), c]));
  for (const [k, c] of mb) if (!ma.has(k)) {
    const why = { IB2600574589: ["Bộ điều tốc: HSMT điện tử; nguồn WP13D385E200 ghi cơ khí (jet-power, haitai) lẫn điện tử (landtop-fuzhou, powerzoo, depco, longkai, jet-power WP-400)", "2 điều tốc", "ĐÚNG: nguồn thật sự khác nhau, giữ chưa rõ"], IB2600604739: ["Bộ điều khiển: chỉ có hãng Deep Sea, chưa tờ", "1 BĐK chưa nguồn", "ĐÚNG: ca Khoa nêu (Mitsubishi MB-M900 Deep Sea)"], IB2600609805: [`Model đầu phát: HSMT "Model:TAL-A44-J", cấu hình dùng ${c.alt}; hãng / xuất xứ / công suất đầu phát vẫn chưa rõ như cũ, không có not_met nào khác`, "3 model đầu phát", "ĐÚNG: ca Khoa nêu; không thông số nào trái HSMT"] }[id];
    rows.push([id, a.label, c.name + " / " + c.genset, c.alt, c.ctl, "bỏ", "GIỮ (chưa rõ)", why[0], why[1], why[2]]);
  }
  for (const d of b.dropped) rows.push([id, a.label, d.name, "", "", "bỏ", "VẪN BỎ", (d.fails || []).map((f) => `${f.item}: chào ${T(f.offered).slice(0, 60)} ↔ HSMT ${T(f.hsmt).slice(0, 60)}`).join(" || "), (d.fails || []).some((f) => /điều tốc/.test(f.item)) ? "2 điều tốc" : (d.fails || []).some((f) => /Bộ điều khiển của/.test(f.item)) ? "1 BĐK" : "-", (d.fails || []).some((f) => /điều tốc/.test(f.item)) ? "ĐÚNG: mọi nguồn trong dữ liệu ghi cơ khí (quét tay NCC: V3300, JE493ZLDB-02, Y4102ZD), HSMT điện tử" : (d.fails || []).some((f) => /Bộ điều khiển của/.test(f.item)) ? "ĐÚNG: cấu hình internet không ghi gì về BĐK" : "ngoài ba ca: không đổi"]);
}
fs.writeFileSync("soat-1642.tsv", rows.map((r) => r.map(T).join("\t")).join("\n") + "\n");
console.log(rows.length - 1, "dòng");
