import fs from "node:fs";
const P=JSON.parse(fs.readFileSync("p1656-pairs.json","utf8"));
const ren=P.filter(x=>x.renamed);
const fs_=(s)=>new Set(String(s).split("/").filter(x=>x!==""&&x!=="undefined"));
let bad=[];
for(const x of ren){ const a=fs_(x.sheetFreq), b=fs_(x.webFreq); if(![...b].every(f=>a.has(f))||(a.size&&b.size&&![...a].some(f=>b.has(f)))) bad.push(x);}
console.log("freq mismatch (web freq not subset of sheet / disjoint)",bad.length); for(const x of bad) console.log(x.n,x.sheetName,x.sheetFreq,"|",x.webFreq,x.webNames);
// frequency set overall
const cnt={}; for(const x of ren){const k="sheet:"+x.sheetFreq+" web:"+x.webFreq; cnt[k]=(cnt[k]||0)+1;} console.log(cnt);
// -6 / 60 names
console.log(ren.filter(x=>/-6$/.test(x.newName)||/60/.test(x.sheetFreq)).length);
// web rows >1 per pair
console.log("nweb dist", Object.entries(ren.reduce((a,x)=>(a[x.nweb]=(a[x.nweb]||0)+1,a),{})));
// duplicate new names across sheets (two sheets same new name)
const by={}; for(const x of ren){(by[x.newName]||(by[x.newName]=[])).push(x);} 
for(const [k,l] of Object.entries(by)) if(l.length>1) console.log("DUP newName",k,l.map(x=>x.n+":"+x.sheetEng+" "+x.sheetPow).join(" ; "));
