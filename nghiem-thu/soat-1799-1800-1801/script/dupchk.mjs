import fs from "node:fs";
const S="/tmp/claude-0/s/941513275904/scratchpad/";
const R=fs.readFileSync(S+"out/p1801.jsonl","utf8").trim().split("\n").map(JSON.parse).filter(r=>r.ncc==="senci"&&r.kind==="engine");
const g=new Map();
for(const r of R){const k=[r.genset,r.model,r.freq].join("|");(g.get(k)||g.set(k,[]).get(k)).push(r)}
let n=0;
for(const [k,v] of g){if(v.length<2)continue;const sig=v.map(r=>JSON.stringify([r.power,r.specs.map(x=>x.value),r.encSpecs?.map(x=>x.value)]));const same=new Set(sig).size===1;if(!same){n++;console.log("MÂU THUẪN",k,v.map(r=>r.n+"/t"+r.table+"/r"+r.row+" "+JSON.stringify(r.power)).join("  ||  "))}}
console.log("khóa trùng genset+engine+freq có số khác:",n);
// cùng genset+freq, khác engine, số khác (ghi chú)
