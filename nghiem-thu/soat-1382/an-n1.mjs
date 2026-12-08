import fs from "node:fs";
const d = JSON.parse(fs.readFileSync("dbg.json", "utf8"));
const K = (m) => String(m).toUpperCase().replace(/[^A-Z0-9]/g, "");
const T = { "IB2600601829|80 kVA": ["6BTA5.9G5", "1104D-E44TAG1", "4M10G4D0/S"], "IB2600592684|30 kVA": ["4B3.9-G12", "4DW93-42D-YFD10W", "4DX21-45D-YFD10W"], "IB2600603983|": ["V20 TE2", "12V2000G63", "DC16 078A 02-43", "QSK19-G20"], "IB2600617747|": ["QSK78-G9"] };
for (const r of d) {
  const eng = T[`${r.key}|${r.size}`]; if (!eng) continue;
  const g = r.dbg[0];
  console.log(`\n== ${r.key} ${r.size}: count ${g.count}, whole ${g.whole}; fixFirst ${g.fixFirst.length}, fixNoAlt ${g.fixNoAlt.length}; order(${g.order.length}): ${g.order.slice(0, 14).join(" ")}`);
  console.log("  steps:", g.steps.slice(0, 16).join(" | "));
  for (const m of eng) {
    const k = K(m);
    const rows = g.topAll.filter((x) => K(x.split("|")[0]) === k);
    const pos = g.order.findIndex((x) => K(x.replace(/\(.*\)$/, "")) === k);
    const st = g.steps.filter((x) => K(x.split(":")[0]) === k);
    console.log(`  ${m}: top30 ${rows.length} dòng [${rows.join("; ")}]; fixFirst ${g.fixFirst.some((x) => K(x) === k)}, fixNoAlt ${g.fixNoAlt.some((x) => K(x) === k)}; vị trí ${pos}; ${st.join(", ") || "không xét"}`);
  }
}
