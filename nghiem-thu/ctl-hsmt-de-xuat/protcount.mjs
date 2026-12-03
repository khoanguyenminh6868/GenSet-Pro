import fs from "fs"; import {PROT} from "./prot.mjs";
const r=JSON.parse(fs.readFileSync(process.argv[2])).filter(y=>!y.repair&&y.cats.includes("bao_ve"));
const pk=new Set(r.map(y=>y.id));console.log("goi bao_ve",pk.size);
for(const [k,re] of PROT){const s=new Set(r.filter(y=>re.test(y.item+" "+y.req+" "+y.quote)).map(y=>y.id));console.log(k,s.size);}
