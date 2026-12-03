import fs from "fs";
const R=(process.argv[3]||"..")+"/suppliers"; // node sheet.mjs <out.json> <repo>
const CB=await import(R+"/config-bot.mjs");
const out={};
for(const id of ["comap","datakom","deep-sea-electronics","deif","sices","smartgen","woodward"]){
 const s=JSON.parse(fs.readFileSync(`${R}/cn/${id}.json`));
 for(const t of s.specTables||[]) for(const {model,f} of CB.controllerSheetFacts(s,t)){(out[model]??=[]).push({n:t.n,title:t.title,line:f.line});}
}
fs.writeFileSync(process.argv[2],JSON.stringify(out));
console.log(Object.keys(out).length, Object.entries(out).map(([k,v])=>k+":"+v.length).filter(x=>/DSE7320|DSE8610|DSE6120|DSE4520|DSE6020|HGM6120|HGM6110|HGM9510|AMF9|AMF25|MRS16|INTELIGEN/.test(x)).join(" "));
