import fs from "node:fs"; import path from "node:path"; import {pathToFileURL} from "node:url";
const P=process.argv[2];
const HT=await import(pathToFileURL(path.join(P,"suppliers/hsmt-run-text.mjs")).href);
const WEB="https://genset-pro-web.vercel.app";
async function get(q){for(let i=0;;i++){try{const r=await fetch(`${WEB}/api/requests?${q}`);if(!r.ok)throw new Error(q.slice(0,60)+" HTTP "+r.status);return await r.json();}catch(e){if(i>=3)throw e;await new Promise(o=>setTimeout(o,2000*2**i));}}}
const bid=JSON.parse(fs.readFileSync("data/bidhist.json","utf8")).docs;
const keys=[...new Set(Object.values(bid).map(x=>x.d).filter(d=>d&&d.config?.text).map(d=>d.notifyNo))];
const store=await HT.fetchHsmtStore(get,keys);
fs.writeFileSync("data/hsmt.json",JSON.stringify({fetchedAt:new Date().toISOString(),docs:store}));
// completeness: expected chunk ids vs store; stamps of those ids all present? also total stamps count
let exp=0,miss=[],noHsmt=0,hsmtN=0;
for(const k of keys){const h=store.hsmt[k];if(!h){noHsmt++;continue}hsmtN++;for(let i=0;i<(h.textChunks||0);i++){exp++;const id=h.textSet?`${k}_${h.textSet}_${i}`:`${k}_${i}`;if(!store.hsmttext[id])miss.push(id)}}
console.log(JSON.stringify({keys:keys.length,hsmtN,noHsmt,exp,miss:miss.length,missEx:miss.slice(0,5),colls:Object.fromEntries(Object.entries(store).map(([c,v])=>[c,Object.keys(v).length]))}));
