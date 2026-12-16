import fs from "node:fs";
const A=JSON.parse(fs.readFileSync("out/probe-main.json")),B=JSON.parse(fs.readFileSync("out/probe-p1834.json"));
const M=JSON.parse(fs.readFileSync("out/main.json")),P=JSON.parse(fs.readFileSync("out/p1834.json"));
const rows=[];
for(const id of Object.keys(A)){
  const a=A[id],b=B[id];
  // sanity: probe top == do-gop top
  const sameTopMain=JSON.stringify(a.top)===JSON.stringify(M[id].top), sameTopBr=JSON.stringify(b.top)===JSON.stringify(P[id].top);
  console.log("==",id,"probe=do-gop top main",sameTopMain,"branch",sameTopBr);
  const ta=a.top,tb=b.top; const sa=new Set(ta),sb=new Set(tb);
  const ins=tb.filter(x=>!sa.has(x)),outs=ta.filter(x=>!sb.has(x));
  const pa=new Map(a.prows.map(r=>[r.k,r])),pb=new Map(b.prows.map(r=>[r.k,r])),da=new Map(a.pdrop.map(r=>[r.k,r])),db=new Map(b.pdrop.map(r=>[r.k,r]));
  const nk=k=>{const p=k.split("|");p[2]="";return p.join("|")};const dn=(d,k)=>[...d.values()].filter(x=>nk(x.k)===nk(k));const desc=(m,d,k)=>m.has(k)?`điểm ${m.get(k).score}${(m.get(k).ruled||[]).length?" ruled "+m.get(k).ruled:""}`:dn(d,k).length?`LOẠI(${dn(d,k).length} dòng) ruled=${dn(d,k)[0].ruled} ${String(dn(d,k)[0].why||"").slice(0,160)}`:"không có";
  for(const k of outs) {console.log(" RA ",k.slice(0,80),"| gốc:",desc(pa,da,k),"| nhánh:",desc(pb,db,k)); rows.push([id,"RA",k,desc(pa,da,k),desc(pb,db,k)].join("\t"))}
  for(const k of ins) {console.log(" VÀO",k.slice(0,80),"| gốc:",desc(pa,da,k),"| nhánh:",desc(pb,db,k)); rows.push([id,"VÀO",k,desc(pa,da,k),desc(pb,db,k)].join("\t"))}
  if(!ins.length&&!outs.length){ // order/score change
    const chg=[];ta.forEach((k,i)=>{const j=tb.indexOf(k); if(j!==i||a.topScore[i]!==b.topScore[j])chg.push(`${k.slice(0,50)}: #${i+1}→#${j+1} điểm ${a.topScore[i]}→${b.topScore[j]}`)});
    console.log(" chỉ đổi chỗ/điểm:",chg.length); chg.forEach(c=>{console.log("   ",c);rows.push([id,"ĐỔI",c,"",""].join("\t"))});
  }
}
fs.writeFileSync("out/explain-p1834.tsv",rows.join("\n"));
