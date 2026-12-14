import fs from "node:fs";
const [a,b]=process.argv.slice(2).map(f=>JSON.parse(fs.readFileSync(f)));
const walk=(x,y,p,out)=>{ if(JSON.stringify(x)===JSON.stringify(y))return; if(x&&y&&typeof x==="object"&&typeof y==="object"){ const ks=new Set([...Object.keys(x),...Object.keys(y)]); for(const k of ks) walk(x[k],y[k],p+"/"+k,out);} else out.push(p+"  "+JSON.stringify(x)?.slice(0,160)+"  -->  "+JSON.stringify(y)?.slice(0,160)); };
const o=[];walk(a,b,"",o);console.log(o.length+" khác");console.log(o.slice(0,+process.env.N||25).join("\n"));
