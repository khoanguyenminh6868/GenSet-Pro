import fs from "node:fs";
const R = JSON.parse(fs.readFileSync("dump.json","utf8"));
const toks = (s)=>new Set([...String(s).matchAll(/\d+(?:[.,]\d+)?/g)].map(m=>Number(m[0].replace(",","."))));
let items=0, miss=[], unitMis=[], both=0;
for (const r of R){
  const mk=new Set(r.makers);
  for (const [arr,col] of [[r.pk,"kwm"],[r.ph,"hp"]]) for (const it of arr||[]){
    items++; const x=it.value[col]; const ns = Array.isArray(x)?x:(x&&typeof x==="object"?[x.min,x.max]:[x]);
    const t=toks(it.raw);
    for (const n of ns) if (typeof n==="number" && !t.has(n)) miss.push([r.key,col,n,it.raw,it.src?.supplierId]);
    // đơn vị: raw nói hp/ps/马力 mà cột kwm, hay "kw" mà cột hp
    const raw=String(it.raw);
    if (col==="kwm" && /\b(hp|bhp|ps)\b|马力/i.test(raw) && !/kw/i.test(raw)) unitMis.push([r.key,col,raw]);
  }
  const hasOwn=[...(r.pk||[]),...(r.ph||[])].some(i=>i.maker&&(i.ids||[]).some(x=>mk.has(x))); const hasNcc=[...(r.pk||[]),...(r.ph||[])].some(i=>!(i.maker&&(i.ids||[]).some(x=>mk.has(x))));
  if(hasOwn&&hasNcc) both++;
}
console.log({items, missCount:miss.length, unitMis:unitMis.length, enginesWithBothMakerAndNcc:both});
console.log(JSON.stringify(miss.slice(0,25))); console.log(JSON.stringify(unitMis.slice(0,10)));
