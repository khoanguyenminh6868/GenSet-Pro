// sinh mục CATALOG_TEXT.senci (dán bằng Edit)
import fs from "node:fs";
const lines = fs.readFileSync(process.argv[2], "utf8").split(/\r?\n/).map((l) => l.trim());
const blocks = fs.readFileSync(process.argv[3], "utf8").trim().split("\n").map((l) => JSON.parse(l));
const LABEL = ["DCEC 50Hz (trang 01)", "DCEC 50Hz | 60Hz (trang 03–04)", "CCEC 50Hz", "YUCHAI 50Hz | 60Hz", "WEICHAI 50Hz", "WEICHAI 60Hz", "SDEC 50Hz | 60Hz", "PERKINS 50Hz"];
const out = [];
blocks.slice(0, 8).forEach((b, k) => {
  const twin = b.hz.length === 2;
  out.push(`  sc("${LABEL[k]}", ${b.hz[0]}, ${twin ? 60 : "null"}, ${JSON.stringify(b.head)}${b.nth !== 1 ? `, ${b.nth}` : ""}),`);
});
const v = lines.indexOf("| 17. | .18"), f = lines.findIndex((l, i) => i > v && /^\| SC\d/.test(l));
out.push(`  sc("VOLVO PENTA 50Hz (trang 17–18)", 50, null, ${JSON.stringify(lines.slice(v, f))}),`);
console.log(out.join("\n"));
