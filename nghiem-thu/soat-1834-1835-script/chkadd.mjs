import fs from "node:fs";
const rows=fs.readFileSync("out/mfdiff-p1834.tsv","utf8").split("\n").filter(Boolean).map(l=>l.split("\t"));
const cell=l=>l.split("|").map(s=>s.trim()).filter(Boolean);
let bad=0, n=0; const eng=new Set(); const per={};
for(const [sgn,k,f,v,rpm,sid,nn,line] of rows){ n++;
  const src=fs.readFileSync(`p1834/suppliers/sources/${sid}/${nn}.md`,'utf8').split('\n').map(s=>s.trim());
  const inSrc=src.includes(line.trim());
  const c=cell(line); const model=c[0];
  let ok=inSrc, why='';
  if(!inSrc) why+='line-not-in-source;';
  if(f==='disp'){ if(c[1]!==v){ok=false;why+='disp!=c1;'} }
  if(f==='engPrime'||f==='engStandby'){
    const cc=c[f==='engPrime'?3:4]; const [kw,rp]=cc.split('/');
    if(cc!==v){ok=false;why+='value!=cell;'}
    if(rp&&String(rpm)!==rp){ok=false;why+='rpm mismatch;'}
    if(!rp){ ok=false; why+='no rpm in cell;'}
    const suf=(model.match(/\/(\d)$/)||[])[1]; if(!((suf==='5'&&rpm==='1500')||(suf==='6'&&rpm==='1800'))){ok=false;why+='hz-suffix mismatch;'}
    // key check: engine key corresponds to model
    const norm=s=>s.toUpperCase().replace(/[^A-Z0-9]/g,'');
    if(norm(k.replace('engine:',''))!==norm(model)){ok=false;why+='key!=model '+k+';'}
  } else { const norm=s=>s.toUpperCase().replace(/[^A-Z0-9]/g,''); if(norm(k.replace('engine:',''))!==norm(model)){ok=false;why+='key!=model '+k+';'} }
  if(!ok){bad++;console.log('BAD',sgn,k,f,v,rpm,nn,why)}
  eng.add(k); per[k]=per[k]||{}; per[k][f]=(per[k][f]||0)+1;
}
console.log('added',n,'bad',bad,'engines',eng.size);
fs.writeFileSync('out/added-engines.txt',[...eng].sort().join('\n'));
