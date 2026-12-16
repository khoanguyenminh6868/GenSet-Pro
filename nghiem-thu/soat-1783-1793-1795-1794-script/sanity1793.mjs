import fs from "node:fs";
const P="data/pdf/pdf-dot-3/text/saonon/";
const ids=["20190627034437862","20190627035137518","20190627035242674","20190627035317330","20190627042228893","20190627043433565","20190627043534034","20190627043645877"];
let n=0,badLC=[],badFuelRatio=[];
for(const id of ids)for(const l of fs.readFileSync(P+id+".txt","utf8").split("\n")){const c=l.replace(/^\|\s*/,"").split(/\s*\|\s*/);if(!/^S\d/.test(c[0]))continue;const parts=c.length===16?[c]:c.length===32?[c.slice(0,16),c.slice(16)]:[];for(const r of parts){n++;const lube=+r[13],cool=+r[14],tank=+r[11],fuel=+r[6],kw=+r[5];if(!(lube<cool))badLC.push([id,r[0],r[13],r[14]]);if(fuel/kw>0.4||fuel/kw<0.15)badFuelRatio.push([id,r[0],fuel,kw]);}}
console.log("rows",n,"lube>=coolant:",badLC.length,JSON.stringify(badLC.slice(0,6)),"fuel/primekW lạ:",badFuelRatio.length,JSON.stringify(badFuelRatio.slice(0,6)));
