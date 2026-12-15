// sinh khối CATALOG_TEXT.saonon từ heads.txt (dán vào catalog-text.mjs bằng Edit)
import fs from "node:fs";
const NAME = {
  "20190627034437862": ["DIESEL GENSET POWERED BY IMPORTED CUMMINS", 50, "STAMFORD"],
  "20190627035137518": ["DIESEL GENSET POWERED BY PERKINS", 50, "LEROYSOMER"],
  "20190627035242674": ["DIESEL GENSET POWERED BY CCEC | POWERED BY DCEC", 50, "STAMFORD"],
  "20190627035317330": ["DIESEL GENSET POWERED BY MITSUBISHI", 50, "STAMFORD"],
  "20190627042228893": ["DIESEL GENSET POWERED BY YUCHAI", 50, "STAMFORD"],
  "20190627043433565": ["DIESEL GENSET POWERED BY IMPORTED CUMMINS", 60, "STAMFORD"],
  "20190627043534034": ["DIESEL GENSET POWERED BY DCEC | POWERED BY CCEC", 60, "STAMFORD"],
  "20190627043645877": ["DIESEL GENSET POWERED BY PERKINS", 60, "LEROYSOMER"],
};
const out = [];
for (const l of fs.readFileSync(process.argv[2], "utf8").split("\n").filter(Boolean)) {
  const [f, , nth, json] = l.split(/ (?=\S)/);
  const head = JSON.parse(l.slice(l.indexOf("[")));
  const [label, freq, alt] = NAME[f];
  out.push(`  snFile("${f}", "${label}", ${freq}, "${alt}", ${JSON.stringify(head)}${head.length && nth !== "1" ? `, ${nth}` : ""}),`);
}
console.log(out.join("\n"));
