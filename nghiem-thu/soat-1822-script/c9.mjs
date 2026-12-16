import fs from "node:fs";const D="/tmp/claude-0/s/278245308256/scratchpad";
const B=JSON.parse(fs.readFileSync(D+"/gop-base.json","utf8")),H=JSON.parse(fs.readFileSync(D+"/gop-head.json","utf8"));
const m=fs.readFileSync(D+"/top30-soat.tsv","utf8").trim().split("\n").map(l=>l.split("\t"));
const eng=r=>r.split("|")[0]+"|"+r.split("|")[1];
const gm=new Set(JSON.parse(fs.readFileSync(D+"/gm39.json","utf8")));
let ok=0,bad=0;const byL={};for(const r of m){(byL[r[0]]||(byL[r[0]]=[])).push(r)}
let unexpl=0;
for(const [k,rs] of Object.entries(byL)){
  const A=rs.filter(r=>r[2].startsWith("A")),C=rs.filter(r=>r[2].startsWith("C")),Bb=rs.filter(r=>r[2].startsWith("B"));
  const hall=H[k].all.map(x=>x[0]);
  // C rule: an A row of same engine and equal score ranks before it in head.all
  for(const c of C){const ce=eng(c[5]),cs=+c[3];const i=hall.indexOf(c[5]);
    const a=A.find(x=>eng(x[5])===ce&&+x[4]===cs&&hall.indexOf(x[5])<i&&hall.indexOf(x[5])>=0);
    if(a)ok++;else{bad++;console.log("C KHÔNG GIẢI THÍCH",k,c[5].slice(0,80),cs)}}
  // B rule: old-table row disappears; a new A row of same supplier|engine enters
  for(const b of Bb){const be=eng(b[5]);const a=A.find(x=>eng(x[5])===be);if(!a){unexpl++;console.log("B không có A cùng động cơ",k,b[5].slice(0,60))}
    else console.log("B",k,b[3],"->",a[4],b[5].slice(0,60),"=>",a[5].slice(0,60))}
  // count balance
  if(A.length!==C.length+Bb.length+rs.filter(r=>r[2].startsWith("X")).length)console.log("cân bằng lệch",k,A.length,C.length,Bb.length);
}
console.log({ok,bad,unexpl});
