import fs from "node:fs";
const WEB="https://genset-pro-web.vercel.app";
const get=async(q)=>{for(let i=0;;i++){try{const r=await fetch(`${WEB}/api/requests?${q}`);if(!r.ok)throw new Error("HTTP "+r.status);return await r.json();}catch(e){if(i>=3)throw e;await new Promise(o=>setTimeout(o,2000*2**i));}}};
const stamps=await get("kind=stamps&coll=bidhist");const ids=stamps.map(s=>s.id);const docs={};
for(let i=0;i<ids.length;i+=100)for(const d of await get(`kind=docs&coll=bidhist&ids=${ids.slice(i,i+100).map(encodeURIComponent).join(",")}`))docs[d.id]={d:d.data};
fs.writeFileSync("bidhist.json",JSON.stringify({fetchedAt:new Date().toISOString(),docs}));console.log(ids.length,Object.keys(docs).length);
