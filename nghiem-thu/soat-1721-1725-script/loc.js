const fs=require("fs");const N=require("./newitems.json");
const R="wB/suppliers/sources/";
const norm=(s)=>String(s).normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g,"");
const cache={};const lines=(f)=>cache[f]||(cache[f]=fs.readFileSync(f,"utf8").split("\n"));
const res={};const fails=[];
for(const [doc,k,it] of N){ if(!it.ext)continue;
  const key=doc.split(":")[1],sup=it.src.supplierId,n=it.src.n,f=R+sup+"/"+n+".md";
  const L=lines(f);
  const rawNums=(String(it.raw).match(/\d+(?:[.,]\d+)?/g)||[]);
  const num=k==="power_kwm"?String(it.value.kwm):k==="speed"?String(it.value):String(it.value).match(/[\d.]+/)[0];
  const kl=[];L.forEach((l,i)=>{if(norm(l).includes(norm(key)))kl.push(i);});
  const hasNum=(l)=>l.replace(/,/g,"").split(/[^0-9.]+/).includes(num)||l.includes(String(it.raw));
  let ok=null;
  for(const i of kl){ for(let j=Math.max(0,i-0);j<=Math.min(L.length-1,i+0);j++) if(hasNum(L[j])){ok=[i,j,"same"];break;} if(ok)break;}
  if(!ok) for(const i of kl){ for(let j=Math.max(0,i-4);j<=Math.min(L.length-1,i+4);j++) if(hasNum(L[j])){ok=[i,j,"near"];break;} if(ok)break;}
  // table based: use cn table row text
  const kind=sup+"|"+n+"|"+(it.src.table==null?"brochure":"table")+"|"+(ok?ok[2]:(kl.length?"keyfound-nonum":"nokey"));
  res[kind]=(res[kind]||0)+1; if(!ok)fails.push([doc,k,sup,n,it.src.table,it.src.row,num,String(it.raw).slice(0,40),kl.length]);
}
console.log(Object.entries(res).sort().map(x=>x[1]+" "+x[0]).join("\n"));
fs.writeFileSync("locfails.json",JSON.stringify(fails));console.log("fails",fails.length);
