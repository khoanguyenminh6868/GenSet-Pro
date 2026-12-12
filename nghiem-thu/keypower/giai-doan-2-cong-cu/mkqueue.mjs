// Ghi queue.txt: 48 mã cũ giữ nguyên đầu tệp, rồi các mã mới trộn theo băm sha1 (cố định, chạy lại ra cùng thứ tự).
//   node mkqueue.mjs <queue.txt> <todo.txt>
import fs from "node:fs";
const [q, t] = process.argv.slice(2);
const old = fs.readFileSync(q, "utf8").split(/\r?\n/).filter(Boolean);
const todo = fs.readFileSync(t, "utf8").split(/\r?\n/).filter(Boolean).filter((id) => !old.includes(id));
import crypto from "node:crypto";
const h = (s) => parseInt(crypto.createHash("sha1").update(s).digest("hex").slice(0, 8), 16);
todo.sort((a, b) => h(a) - h(b) || (a < b ? -1 : 1));
fs.writeFileSync(q, [...old, "# giai đoạn 2 (12/12/2026): 920 trang máy phát diesel còn lại của _sitemap.tsv, thứ tự trộn cố định", ...todo].join("\n") + "\n");
console.log(old.length, todo.length);
