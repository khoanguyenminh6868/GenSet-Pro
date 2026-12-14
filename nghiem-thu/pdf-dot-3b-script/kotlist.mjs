// node kotlist.mjs <kot.json> [lọc tên] — dòng nhận theo trang: model prime / standby | động cơ | xi lanh | điều tốc | dung tích; dòng bỏ vì công suất
import fs from "node:fs";
const [, , f, flt] = process.argv;
for (const x of JSON.parse(fs.readFileSync(f, "utf8"))) {
  if (x.kind !== "catalogue" || (flt && !x.name.includes(flt))) continue;
  let pg = 0;
  for (const r of x.rows) {
    if (r.page !== pg) { pg = r.page; console.log(`== ${x.name.replace(/ Silent Diesel Generator Set/, "")} p${pg}`); }
    const k = r.keep;
    if (k.engine) console.log(`  ${r.model} ${k.prime.join("/")} ${k.standby.join("/")} | ${k.engine} | ${k.cyl ?? "-"} | ${k.gov ?? "-"} | ${k.disp ?? "-"}`);
    else console.log(`  x ${r.model} ${k.prime ? k.prime.join("/") + " " + k.standby.join("/") : ""} ${JSON.stringify(r.why).slice(0, 160)}`);
  }
}
