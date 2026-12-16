import fs from "node:fs";
const A=JSON.parse(fs.readFileSync("out/main.json","utf8")),B=JSON.parse(fs.readFileSync("out/main-bot.json","utf8"));
const per=JSON.parse(fs.readFileSync("out/inputs1783-per.json","utf8"));
const I=JSON.parse(fs.readFileSync("out/inputs1783.json","utf8"));
const keys=Object.keys(A);console.log("lượt",keys.length,Object.keys(B).length,"cùng tập khoá",JSON.stringify(keys.sort())===JSON.stringify(Object.keys(B).sort()));
const cls={y_nguyên:0,đổi_tập:0,đổi_thứ_tự:0,đổi_điểm:0,lỗi:0};let allChanged=0;
const top30Changed=[],expl={khôngĐổiĐầuVào_đổiKQ:[],đổiĐầuVào_đổiKQ:0,đổiĐầuVào_yNguyên:0,chỉBounds_đổiKQ:0,chỉBounds_yNguyên:0,yNguyên_yNguyên:0};
const inKinds={};
for(const k of keys){const a=A[k],b=B[k];if(a.error||b.error){cls.lỗi++;continue}
  const same=JSON.stringify(a.top)===JSON.stringify(b.top)&&JSON.stringify(a.topScore)===JSON.stringify(b.topScore);
  const allsame=JSON.stringify(a.all)===JSON.stringify(b.all);
  const sa=new Set(a.top),sb=new Set(b.top);
  if(same)cls.y_nguyên++;else if(a.top.some(r=>!sb.has(r)))cls.đổi_tập++;else if(JSON.stringify(a.top)!==JSON.stringify(b.top))cls.đổi_thứ_tự++;else cls.đổi_điểm++;
  const ds=per[k]||[];const onlyB=ds.length&&ds.every(x=>x==="hints.bounds");
  const changed=!same||!allsame||a.dropped!==b.dropped;if(changed)allChanged++;
  if(!ds.length){ if(changed)expl.khôngĐổiĐầuVào_đổiKQ.push(k); else expl.yNguyên_yNguyên++; }
  else if(onlyB){ if(changed)expl.chỉBounds_đổiKQ++; else expl.chỉBounds_yNguyên++; }
  else { if(changed){expl.đổiĐầuVào_đổiKQ++;for(const d of ds)inKinds[d]=(inKinds[d]||0)+1;} else expl.đổiĐầuVào_yNguyên++; }
}
console.log("top30:",JSON.stringify(cls),"| lượt đổi bất kỳ (top/all/dropped):",allChanged);
console.log(JSON.stringify({...expl,khôngĐổiĐầuVào_đổiKQ:expl.khôngĐổiĐầuVào_đổiKQ.length}));
if(expl.khôngĐổiĐầuVào_đổiKQ.length)console.log("LƯỢT ĐẦU VÀO Y NHAU NHƯNG KẾT QUẢ ĐỔI:",expl.khôngĐổiĐầuVào_đổiKQ.slice(0,10));
