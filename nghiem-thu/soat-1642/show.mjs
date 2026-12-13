import fs from "node:fs";
const P = JSON.parse(fs.readFileSync("dump-pr.json", "utf8")), Mn = JSON.parse(fs.readFileSync("dump-main.json", "utf8"));
const keyOf = (c) => [c.engine?.model, c.alternator?.model, c.controller?.model, c.genset?.model].join("|");
for (const id of Object.keys(P)) for (let i = 0; i < P[id].runs.length; i++) {
  const b = P[id].runs[i], a = Mn[id].runs[i]; const ka = new Set(a.cfgs.map(keyOf));
  for (const c of b.cfgs) if (!ka.has(keyOf(c))) {
    console.log("\n=====", id, b.label, "|", c.engine?.make, c.engine?.model, "| alt", c.alternator?.make, c.alternator?.model, "| ctl", JSON.stringify(c.controller && { m: c.controller.model, mk: c.controller.make, unv: c.controller.unverified }), "| genset", c.genset?.model, "| rank", c.rank);
    for (const x of c.checks) if (x.status !== "met" && (x.byCode ? /điều khiển/i.test(x.item) : true) && (/Bộ điều khiển của|điều tốc|model đầu phát/i.test(x.item) || x.conflict || x.altEquiv || x.status === "not_met")) console.log(`  [${x.part}/${x.status}${x.byCode ? "/code" : ""}${x.conflict ? "/conflict" : ""}${x.altEquiv ? "/altEquiv" : ""}] ${x.item}\n     YC: ${String(x.requirement || "").slice(0, 200)}\n     chào: ${String(x.offered || "").slice(0, 160)}\n     note: ${String(x.note || "").slice(0, 700)}\n     src: ${String(x.sourceQuote || "").slice(0, 200)}`);
    const nm = c.checks.filter((x) => x.status === "not_met"); console.log("  not_met còn lại:", nm.length, nm.map((x) => x.item));
  }
}
