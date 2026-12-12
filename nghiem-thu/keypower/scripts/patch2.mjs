import fs from "node:fs";
const f = "C:/Projects/GenSet Pro/wt-crawl-luot/suppliers/crawl-specs.mjs";
let s = fs.readFileSync(f, "utf8"); const crlf = s.includes("\r\n"); s = s.replace(/\r\n/g, "\n");
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error("không đúng một chỗ: " + a.slice(0, 80)); s = s.replace(a, () => b); };
rep(`//   fewest pages read goes first (the older one when equal).
`, `//   fewest pages read goes first (the older one when equal), and inside it the page whose links were read least, so two
//   categories of one make share that make's turns.
`);
rep(`    if (!reads.has(group)) reads.set(group, { n: 0, seq: seq++ });
    items.set(u, { from, group, seq: seq++,`, `    const sub = group + " " + (from ?? "");
    for (const k of [group, sub]) if (!reads.has(k)) reads.set(k, { n: 0, seq: seq++ });
    items.set(u, { from, group, sub, seq: seq++,`);
rep(`      const open = new Set([...items.values()].map((x) => x.group)); open.delete("menu");
      const g = [...open].sort((a, b) => reads.get(a).n - reads.get(b).n || reads.get(a).seq - reads.get(b).seq)[0];
      pick = g === undefined ? menu : first((x) => x.group === g);`, `      const left = [...items.values()].filter((x) => x.group !== "menu"), linked = (x) => x.from !== null;
      const least = (keys) => [...new Set(keys)].sort((a, b) => reads.get(a).n - reads.get(b).n || reads.get(a).seq - reads.get(b).seq)[0];
      const g = least(left.map((x) => x.group)), mine = left.filter((x) => x.group === g);
      const sub = least((mine.some(linked) ? mine.filter(linked) : mine).map((x) => x.sub));
      pick = g === undefined ? menu : first((x) => x.sub === sub);`);
rep(`reads.get(pick.x.group).n++;`, `reads.get(pick.x.group).n++; reads.get(pick.x.sub).n++;`);
rep(`  for (let u; fetched < max && !stop.done && (u = q.next()); ) if`, `  // A site where most addresses fail does not go through its whole sitemap: four addresses for each page of the budget.
  for (let u; fetched < max && asked.size < max * 4 && !stop.done && (u = q.next()); ) if`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, "\r\n") : s);
