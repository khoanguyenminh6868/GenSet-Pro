import fs from "node:fs";const D=process.argv[2];
const b=JSON.parse(fs.readFileSync(D+"/rb.json")),h=JSON.parse(fs.readFileSync(D+"/rh.json"));
const key=o=>[o.genset,o.model,o.freq].join("|");
const strip=o=>{const {table,row,title,line,header,n,...r}=o;return r};
const sp=o=>Object.fromEntries((o.specs||[]).map(x=>[x.key,x.value]));
const hk=new Map();for(const o of h){(hk.get(key(o))||hk.set(key(o),[]).get(key(o))).push(o)}
const bk=new Map();for(const o of b){(bk.get(key(o))||bk.set(key(o),[]).get(key(o))).push(o)}
let rep=[];
// old records
for(const o of b.filter(o=>o.n<5000)){const m=(hk.get(key(o))||[]).filter(x=>x.n>=5001);
  if(!m.length){rep.push(["MAT",o.n,key(o)]);continue}
  const x=m[0];const so=sp(o),sx=sp(x);
  const lost=Object.keys(so).filter(k=>so[k]!==sx[k]);
  const pw=JSON.stringify(o.power), px=JSON.stringify(x.power);
  const pwLost=[];for(const r of Object.keys(o.power||{}))for(const u of Object.keys(o.power[r]))if((x.power?.[r]||{})[u]!==o.power[r][u])pwLost.push(r+u);
  const mk=JSON.stringify(o.makes.map(z=>z.name))!==JSON.stringify(x.makes.map(z=>z.name));
  rep.push([lost.length||pwLost.length||mk?"DIFF":"OK",o.n,key(o),"specLost:"+lost.join(","),"pw:"+pwLost.join(","),mk?"makes "+JSON.stringify(o.makes)+" -> "+JSON.stringify(x.makes):"", "newSpecs:"+Object.keys(sx).filter(k=>!(k in so)).join(","), "newPow:"+JSON.stringify(x.power)+" old:"+pw]);}
console.log(rep.map(r=>r.join("\t")).join("\n"));
// non-old records
const nonOldB=b.filter(o=>o.n>=5000), nonOldH=h.filter(o=>o.n>=5000);
const bset=new Map(nonOldB.map(o=>[key(o)+"#"+o.n+"#"+(o.line||""),o]));
let chg=0,miss=0,add=0;
const hset=new Map(nonOldH.map(o=>[key(o)+"#"+o.n+"#"+(o.line||""),o]));
for(const [k,o] of bset){const x=hset.get(k);if(!x){miss++;console.log("MISS5k",k.slice(0,150));continue}if(JSON.stringify(strip(o))!==JSON.stringify(strip(x))){chg++;console.log("CHG5k",k.slice(0,150))}}
for(const k of hset.keys())if(!bset.has(k)){add++;}
console.log({baseNonOld:nonOldB.length,headNonOld:nonOldH.length,miss,chg,add});
