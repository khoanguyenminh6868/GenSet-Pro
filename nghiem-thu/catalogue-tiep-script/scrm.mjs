// senci: bỏ 12 bảng một ô n2001 (0 bản ghi), giữ nguồn n2001 (quote, productLines, controllers)
import fs from "node:fs";
const F = "/home/user/wt-senci/suppliers/cn/senci.json";
const r = JSON.parse(fs.readFileSync(F, "utf8"));
const n = r.specTables.length;
r.specTables = r.specTables.filter((t) => t.n !== 2001);
console.log("bỏ", n - r.specTables.length, "bảng");
fs.writeFileSync(F, JSON.stringify(r, null, 2) + "\n");
