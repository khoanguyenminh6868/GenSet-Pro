import fs from "node:fs"; import path from "node:path"; import {pathToFileURL} from "node:url";
process.env.GENBID_SPEC_NORM="1";
const B=await import(pathToFileURL(path.resolve("wt/main/suppliers/config-bot.mjs")).href);
const HT=await import(pathToFileURL(path.resolve("wt/p1783/suppliers/hsmt-run-text.mjs")).href);
const bid=JSON.parse(fs.readFileSync("data/bidhist.json","utf8")).docs,store=JSON.parse(fs.readFileSync("data/hsmt.json","utf8")).docs;
const get=k=>Object.values(bid).map(x=>x.d).find(d=>d.notifyNo===k);
const show=(t,re)=>{const m=t.match(re);if(!m)return "(không có)";const i=m.index;return JSON.stringify(t.slice(Math.max(0,i-90),i+120).replace(/\s+/g," "));};
for(const [k,re] of [["IB2200008717",/G7|G-7|Nhóm các nước/i],["IB2200073279",/G20|G-20/i],["IB2200006257",/220\s*V|230\s*V|220\/|230\//]]){
  const d=get(k),nt=(await HT.botTextOf(B,k,store)).text;
  console.log("==",k,d.bidName?.slice(0,70),"| dài cũ",d.config.text.length,"mới",nt.length);
  console.log("  chữ bidhist:",show(d.config.text,re));console.log("  chữ bot    :",show(nt,re));}
