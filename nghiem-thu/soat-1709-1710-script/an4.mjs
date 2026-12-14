import fs from "node:fs";
const a = JSON.parse(fs.readFileSync("snap-ma.json","utf8"));
const ch = JSON.parse(fs.readFileSync("an1-changed.json","utf8"));
const cells = {}; for (const c of a.cells) (cells[c.k] ||= []).push(c);
const nf = (s)=>String(s).normalize("NFKC").replace(/​/g,"");
const toks = (s)=>[...nf(s).replace(/(\d),(\d{3})(?!\d)/g,"$1$2").matchAll(/\d+(?:[.,]\d+)?/g)].map(m=>parseFloat(m[0].replace(",",".")));
const EXC = new Set(["fdk-energy#1007","fdk-energy#1274"]);
let bad = 0, n = 0;
for (const [grp, ckey] of [["power","engPower"],["speed","speed"]]) for (const k of ch[grp].keys) {
  const cs = (cells[k]||[]).filter(c=>c.key===ckey);
  const e = a.engines[k]; const g = (e.groups[grp].split ? [...(e.groups[grp].split.mk?.values||[]), ...(e.groups[grp].split.ncc?.values||[])] : e.groups[grp].std.values);
  const all = new Set(cs.flatMap(c=>toks(c.value).concat(toks(c.label))));
  const std = e.groups[grp].std.values;
  // A: mọi số của giá trị chuẩn có trong ô nguồn (hoặc ngoại lệ)
  for (const v of std) { n++;
    const nums = (v.nums || (v.n!=null?[v.n]:[])).concat((v.conds||[]).flatMap(c=>toks(c.label).filter(x=>/rpm/.test(c.label))));
    for (const x of nums) if (!all.has(x)) { const ex = cs.some(c=>EXC.has(c.s+"#"+c.n)); if (!ex) { bad++; console.log("A thieu so", grp,k,v.label,x); } else console.log("A (ngoai le)", grp,k,v.label,x); }
    if (v.raw) { /* nguyên văn */ const t = v.label.replace(/ \(nguồn ghi như vậy.*$/,""); if (!cs.some(c=>nf(c.value).trim()===t)) { console.log("RAW khong khop", k, v.label); bad++; } }
  }
  // C: mỗi ô nguồn có số được đại diện
  const have = new Set(std.flatMap(v=>(v.nums||(v.n!=null?[v.n]:[])).concat((v.conds||[]).flatMap(c=>toks(c.label)))));
  for (const c of cs) { const tk = toks(c.value); if (!tk.length) continue; if (EXC.has(c.s+"#"+c.n)) continue; if (!tk.some(x=>have.has(x))) { bad++; console.log("C o khong co so", grp, k, c.s, c.n, c.label, "|", c.value, "std:", std.map(v=>v.label).join(";")); } }
}
console.log("giá trị kiểm", n, "lỗi", bad);
