const a=require("./dM.json"),b=require("./dB.json");
const st=(v)=>JSON.stringify(v,(_,x)=>x&&typeof x==="object"&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([p],[q])=>p<q?-1:1)):x);
const A=new Map(a.map(d=>[d.id,d])),B=new Map(b.map(d=>[d.id,d]));
const stat={docsChanged:0,fieldsChanged:0,lostItem:0,lostId:0,changedProp:0,newItem:0,newItemsWithMaker:0,idsAdded:0,itemsExt:0,nonItemDocDiff:0,fieldNew:0,fieldLost:0,orderDiff:0};
const lost=[],chg=[],newItems=[];
const idOf=(it)=>st([it.value,it.unit??null,it.cond??null]);
for(const [id,da] of A){const db=B.get(id);
 if(da.part!=="engine"){ if(st(da)!==st(db)){stat.nonItemDocDiff++;} continue;}
 const {fields:fa,...ra}=da,{fields:fb,...rb}=db; if(st(ra)!==st(rb)&&st({...ra,hash:0})!==st({...rb,hash:0})){stat.nonItemDocDiff++;}
 let ch=false;
 for(const k of new Set([...Object.keys(fa),...Object.keys(fb)])){
  const la=fa[k]||[],lb=fb[k]||[];
  if(!fa[k]){stat.fieldNew++;} if(!fb[k]){stat.fieldLost++;lost.push([id,k,"FIELD"]);}
  const mb=new Map();for(const it of lb){const q=idOf(it);(mb.get(q)||mb.set(q,[]).get(q)).push(it);}
  const usedB=new Set();
  for(const it of la){const q=idOf(it);const c=(mb.get(q)||[]);const m=c.find(x=>!usedB.has(x));
   if(!m){stat.lostItem++;lost.push([id,k,st(it).slice(0,200)]);ch=true;continue;}
   usedB.add(m);
   // compare props
   const ia=new Set(it.ids||[]),ib=new Set(m.ids||[]);
   for(const x of ia) if(!ib.has(x)){stat.lostId++;lost.push([id,k,"id "+x+" "+st(it.value)]);}
   const added=[...ib].filter(x=>!ia.has(x));if(added.length){stat.idsAdded++;ch=true;}
   for(const p of new Set([...Object.keys(it),...Object.keys(m)])){ if(["ids","ext","suppliers","maker"].includes(p))continue; if(st(it[p])!==st(m[p])){stat.changedProp++;chg.push([id,k,p,st(it[p]),st(m[p])]);ch=true;}}
  }
  for(const it of lb){ if(!usedB.has(it)){stat.newItem++;ch=true; if(it.maker)stat.newItemsWithMaker++; if(it.ext)stat.itemsExt++; newItems.push([id,k,it]);}}
  // order of old items
  const oldOrder=la.map(idOf), newOrder=lb.filter(x=>oldOrder.includes(idOf(x))).map(idOf);
  if(st(oldOrder.filter(x=>newOrder.includes(x)))!==st(newOrder)){stat.orderDiff++;}
 }
 if(ch)stat.docsChanged++;
}
console.log(stat);console.log("lost",lost.slice(0,20));console.log("chg",chg.slice(0,10));
require("fs").writeFileSync("newitems.json",JSON.stringify(newItems));
