// Dựng đầu vào của MỖI lượt (cap, hints, origin, sync, partsOnly, brand, gensetOrigin) ở hai kiểu chữ; ghi ra JSON để so với kết quả đo.
import fs from "node:fs"; import path from "node:path"; import {pathToFileURL} from "node:url";
process.env.GENBID_SPEC_NORM="1";
const B=await import(pathToFileURL(path.resolve("wt/main/suppliers/config-bot.mjs")).href);
const BP=globalThis.GenbidBidprice;
const HT=await import(pathToFileURL(path.resolve("wt/p1783/suppliers/hsmt-run-text.mjs")).href);
const bid=JSON.parse(fs.readFileSync("data/bidhist.json","utf8")).docs;
const store=JSON.parse(fs.readFileSync("data/hsmt.json","utf8")).docs;
const hist=Object.values(bid).map(x=>x.d).filter(d=>d&&BP.isGensetName(d.bidName)&&BP.bidKind(d.bidName)==="supply"&&d.config?.text);
const strip=(h)=>{const o=JSON.parse(JSON.stringify(h||null));const rec=(x)=>{if(x&&typeof x==="object"){for(const k of Object.keys(x)){if(k==="text"||k==="quote"||k==="quotes")delete x[k];else rec(x[k]);}}};rec(o);return o;};
const out={bidhist:{},bot:{},meta:{}};
for(const mode of ["bidhist","bot"]){
  for(const d of hist){
    const key=d.notifyNo,kvaText=(d.config.kvas||[]).map(k=>`${k.v} ${k.u}`).join(", ");
    const bot=mode==="bot"?await HT.botTextOf(B,key,store):null;
    const T=HT.runTextOf(mode,d,bot,mode==="bot"?HT.extraOfStore(store,key):"");
    const text=T.text;
    if(mode==="bot")out.meta[key]={src:T.src,lenOld:d.config.text.length,lenNew:text.length};
    const found=B.sizesOf([kvaText,d.bidName],d.bidName,d.config.text);
    const runs=B.runsOf(found,text,()=>B.capacity([d.bidName,kvaText]));
    runs.forEach((rn,ri)=>{ if(!rn.cap)return;
      try{
        const hints=B.hintsOf(text,T.extra,rn.sizing,d.bidName||""),auto=B.originOfHsmt(text,rn.sizing),origin=auto?.origin||"all",sync=B.syncOfRun(text,rn.sizing);
        const partsOnly=B.partsOnlyOf(origin,text,rn.sizing),brand=auto?.basis==="brand"&&!partsOnly,gs=B.gensetOriginOf(origin,text,rn.sizing);
        out[mode][`${key}#${ri}`]={cap:rn.cap,hints:strip(hints),hintsQ:JSON.parse(JSON.stringify(hints,(k,v)=>k==="text"?undefined:v)),origin,auto:auto?{o:auto.origin,s:auto.scope,b:auto.basis,g:auto.gensetOrigin}:null,sync:strip(sync),partsOnly,brand,gs};
      }catch(e){out[mode][`${key}#${ri}`]={error:String(e.message||e)};}
    });
  }
}
fs.writeFileSync("out/inputs1783.json",JSON.stringify(out));
console.log("bidhist lượt",Object.keys(out.bidhist).length,"bot lượt",Object.keys(out.bot).length);
