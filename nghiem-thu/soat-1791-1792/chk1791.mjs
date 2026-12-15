import fs from "node:fs";
const root = process.argv[2], d = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
const S = JSON.parse(fs.readFileSync(root + "/suppliers/cn/weichai-heavy-machinery.json", "utf8"));
const cells = (l) => l.trim().replace(/^\|/, "").replace(/\|\s*$/, "").split("|").map((c) => c.trim());
let ok = 0, bad = [], hdrs = new Set(), rating = {}, hz = {}, tsv = ["n\tline\theader_rating_col\tRating\tFrequency(Hz)\tpower_truoc\tpower_sau\tfreq_truoc\tfreq_sau\tdung"];
for (const r of d) {
  const o = r.b, p = r.a;
  const ts = S.specTables.filter((t) => t.n === o.n && t.rows.some((x) => cells(x).slice(1).join("|") === cells(o.line).join("|")));
  if (ts.length !== 1) { bad.push(["table?", ts.length, o.n, o.line]); continue; }
  const t = ts[0], h = cells(t.header[0]).slice(1); hdrs.add(t.n + ":" + t.header[0]);
  const ri = h.indexOf("Rating"), fi = h.indexOf("Frequency (Hz)"), pi = h.indexOf("Genset power(kW)");
  const c = cells(o.line);
  const pw = Number(c[pi]);
  // expected
  const lvl = c[ri] === "PRP" ? "prime" : c[ri] === "COP" ? "rated" : "?";
  const expPower = { [lvl]: { kW: pw } };
  const powerOK = JSON.stringify(o.power) === JSON.stringify(expPower);
  const freqOK = o.freq === Number(c[fi]) && /^(50|60)$/.test(c[fi]);
  const prevOK = p.freq == null; // before: no freq
  const unchangedOther = JSON.stringify({ ...p, power: 0, freq: 0 }) === JSON.stringify({ ...o, power: 0, freq: 0 });
  const prevPowerKw = Object.values(p.power || {})[0]?.kW === pw; // value preserved
  const good = powerOK && freqOK && prevOK && unchangedOther && prevPowerKw && lvl !== "?";
  rating[c[ri]] = (rating[c[ri]] || 0) + 1; hz[c[fi] + "|n" + o.n] = (hz[c[fi] + "|n" + o.n] || 0) + 1;
  tsv.push([o.n, c.slice(0, 3).join(" / "), t.header[0].slice(0, 60), c[ri], c[fi], JSON.stringify(p.power), JSON.stringify(o.power), p.freq, o.freq, good].join("\t"));
  good ? ok++ : bad.push([o.n, o.line, JSON.stringify(p.power), JSON.stringify(o.power), p.freq, o.freq, powerOK, freqOK, prevOK, unchangedOther, prevPowerKw]);
}
console.log({ ok, bad: bad.length, rating, hz }); console.log(bad.slice(0, 5)); console.log([...hdrs]);
fs.writeFileSync(process.argv[4], tsv.join("\n"));
