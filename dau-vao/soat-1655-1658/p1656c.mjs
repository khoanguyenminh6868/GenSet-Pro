import fs from "node:fs";
const P=JSON.parse(fs.readFileSync("p1656-pairs.json","utf8"));
const E=(m)=>String(m||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
const ren=P.filter(x=>x.renamed);
let engDiff=[],freqDiff=[],powDiff=[],multiWeb=[];
for(const x of ren){
 const se=new Set(x.sheetEng.split("+").map(E)), we=x.webEng.split("+").map(E);
 if(!we.some(e=>se.has(e))||we.some(e=>!se.has(e))) engDiff.push(x);
 if(x.sheetFreq!==x.webFreq) freqDiff.push(x);
 if(x.sheetPow!==x.webPow) powDiff.push(x);
 if(x.webNames.includes(" / ")) multiWeb.push(x);
}
console.log("engine strict-different",engDiff.length); for(const x of engDiff) console.log(" ",x.n,x.sheetName,x.sheetEng,"|",x.webNames,x.webEng);
console.log("freq different",freqDiff.length); for(const x of freqDiff) console.log(" ",x.n,x.sheetName,x.sheetFreq,"|",x.webFreq,"|",x.sheetEng);
console.log("power different",powDiff.length);
console.log("multi web names",multiWeb.length);
fs.writeFileSync("p1656-powdiff.tsv","n\tsheet\tweb\tsheetEng\twebEng\tsheetFreq\twebFreq\tsheetPow\twebPow\n"+powDiff.map(x=>[x.n,x.sheetName,x.webNames,x.sheetEng,x.webEng,x.sheetFreq,x.webFreq,x.sheetPow,x.webPow].join("\t")).join("\n"));
for(const x of powDiff.slice(0,40)) console.log(" ",x.n,x.sheetName,"S:",x.sheetPow,"W:",x.webPow);
