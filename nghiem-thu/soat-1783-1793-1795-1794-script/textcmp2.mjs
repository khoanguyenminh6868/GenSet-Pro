import fs from "node:fs"; import path from "node:path"; import {pathToFileURL} from "node:url";
const W=process.argv[2]; const P=process.argv[3]; // W = tree with config-bot; P = p1783 tree (hsmt-run-text)
process.env.GENBID_SPEC_NORM="1";
const B=await import(pathToFileURL(path.join(W,"suppliers/config-bot.mjs")).href);
const HT=await import(pathToFileURL(path.join(P,"suppliers/hsmt-run-text.mjs")).href);
const WEB="https://genset-pro-web.vercel.app";
async function get(q){for(let i=0;;i++){try{const r=await fetch(`${WEB}/api/requests?${q}`);if(!r.ok)throw new Error(q.slice(0,60)+" HTTP "+r.status);return await r.json();}catch(e){if(i>=3)throw e;await new Promise(o=>setTimeout(o,2000*2**i));}}}
const bid=JSON.parse(fs.readFileSync("data/bidhist.json","utf8")).docs;
const hist=Object.values(bid).map(x=>x.d).filter(d=>d&&d.config?.text&&/máy phát/i.test(d.bidName||""));
// independent direct-id reader (no stamps)
const cache={};
const direct=async(coll,id)=>{const k=coll+"/"+id;if(k in cache)return cache[k];const r=await get(`kind=docs&coll=${coll}&ids=${encodeURIComponent(id)}`);return cache[k]=(r[0]?.data??null);};
// sample: every 40th gói
const keys=hist.map(d=>d.notifyNo).filter((_,i)=>i%13===5).slice(0,80);
const store=await HT.fetchHsmtStore(get,keys);
let same=0,diff=[],none=0,lens=[];
for(const k of keys){
  let A=null,Bt=null;
  try{A=(await B.hsmtTextOf(k,direct)).text}catch(e){A=null}
  const r=await HT.botTextOf(B,k,store);Bt=r.text;
  if(A===null&&Bt===null){none++;continue}
  if(A===Bt){same++;lens.push([k,A.length])}else diff.push([k,A?.length,Bt?.length]);
}
console.log(JSON.stringify({keys:keys.length,same,none,diff,lens:lens.slice(0,8)}));
