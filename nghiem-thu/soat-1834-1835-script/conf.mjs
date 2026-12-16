import fs from "node:fs";
const [mainf,mrgf]=process.argv.slice(2);
const A=JSON.parse(fs.readFileSync(mainf)),M=JSON.parse(fs.readFileSync(mrgf));
const rows=fs.readFileSync("out/mfdiff-merged.tsv","utf8").split("\n").filter(Boolean).map(l=>l.split("\t"));
const adds=rows.filter(r=>r[0]==='+');
let conflicts=0, agree=0, first=0;
const num=v=>String(v).split('/')[0];
for(const [s,k,f,v,rpm,sid,n,line] of adds){
  if(!/^eng/.test(f)) { // disp
    const others=(M[k]||[]).filter(x=>x.key===f&&!(x.supplierId===sid&&x.n==n&&x.line===line));
    const dv=s=>{const m=String(s).match(/[\d.]+/);let x=parseFloat(m[0]);if(/cc/i.test(s))x/=1000;return x};const diff=others.filter(x=>Math.abs(dv(x.value)-dv(v))/dv(v)>0.01);
    if(diff.length){conflicts++;console.log('DISP CONFLICT',k,f,v,'vs',diff.map(x=>x.value+'@'+x.supplierId+x.n).join(','))}
    else if(others.length)agree++; else first++;
    continue;}
  const others=(M[k]||[]).filter(x=>x.key===f&&String(x.rpm)===rpm&&!(x.supplierId===sid&&x.n==n&&x.line===line));
  const diff=others.filter(x=>num(x.value)!==num(v));
  if(diff.length){conflicts++;console.log('CONFLICT',k,f,v,'@'+rpm,'vs',diff.map(x=>x.value+'@'+x.supplierId+x.n).join(','))}
  else if(others.length)agree++; else first++;
}
console.log('added',adds.length,'conflict',conflicts,'agree with other source',agree,'only source',first);
// also pre-existing conflicts for the 8M33/others in merged from 7010? (brochure not in facts)
