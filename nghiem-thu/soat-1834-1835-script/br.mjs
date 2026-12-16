import fs from "node:fs";
import { brochureRatings } from "/tmp/claude-0/s/719204560334/scratchpad/p1835/suppliers/brochure-ratings.mjs";
for (const n of [7009,7010]) {
  const text=fs.readFileSync(`p1835/suppliers/sources/baudouin/${n}.md`,"utf8");
  const r=brochureRatings(text,{isModel:(w)=>/^\d+M\d+G/.test(w)});
  console.log(n,'ratings',r.ratings.length,'dropped',JSON.stringify(r.dropped));
  // independent parse: rows "MODEL a b c d e f RPM"
  const rows=text.split("\n").map(l=>l.trim().split(/\s+/)).filter(w=>/^\d+M\d+G/.test(w[0])&&w.length>=8&&/^\d+$/.test(w[1]));
  const indep=[];
  for(const w of rows){ const rpmIdx=w.findIndex((x,i)=>i>3&&/^(1500|1800)$/.test(x)); if(rpmIdx<0)continue;
    const esp=+w[1], prp=+w[2], kweE=+w[3], kvaE=+w[4], kwePR=+w[5], kvaPR=+w[6], rpm=+w[rpmIdx];
    const ok = esp>=prp && esp>kweE && prp>kwePR && kvaE>=kweE && kvaPR>=kwePR;
    indep.push([w[0],esp,prp,rpm,ok]); }
  for(const x of indep) console.log('  indep',x.join(' '));
  const mine=new Set(r.ratings.map(x=>`${x.model} ${x.rating} ${x.kW} ${x.rpm}`));
  for(const [m,e,p,rpm,ok] of indep){ const a=mine.has(`${m} standby ${e} ${rpm}`), b=mine.has(`${m} prime ${p} ${rpm}`); console.log('  ',m,rpm,'reader has std/prime',a,b,'indep-consistent',ok, (a!==ok||b!==ok)?'<<< DIFF':''); }
}
