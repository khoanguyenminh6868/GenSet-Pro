import fs from 'fs';
const [a,b]=process.argv.slice(2);
const rd=(d,f)=>JSON.parse(fs.readFileSync(d+'/suppliers/'+f,'utf8'));
const A=rd(a,'cn/weichai-power.json'),B=rd(b,'cn/weichai-power.json');
const ta=A.specTables,tb=B.specTables;
const key=t=>JSON.stringify(t);
const sb=new Map(tb.map((t,i)=>[key(t),i])), sa=new Set(ta.map(key));
let miss=0; ta.forEach((t,i)=>{ if(!sb.has(key(t))){miss++;console.log('MISSING in PR: idx',i,t.source,t.title||'')}});
console.log('specTables main',ta.length,'pr',tb.length,'missing(exact)',miss,'new',tb.filter(t=>!sa.has(key(t))).length);
// order preserved?
const idx=ta.map(t=>sb.get(key(t))); console.log('prefix preserved:', idx.every((v,i)=>v===i));
// per-source counts
const cnt=l=>l.reduce((m,t)=>(m[t.source]=(m[t.source]||0)+1,m),{});
console.log('main per source',JSON.stringify(cnt(ta))); console.log('pr per source',JSON.stringify(cnt(tb)));
console.log('sources ids main',A.sources.map(s=>s.n).join(','));console.log('sources new', B.sources.slice(A.sources.length).map(s=>JSON.stringify(s)).join('\n'));
const D=rd(a,'datasheets/weichai-power.json'),E=rd(b,'datasheets/weichai-power.json');
console.log('datasheets main',D.length,'pr',E.length);
const ek=new Set(E.map(key)); console.log('datasheets main missing in PR:',D.filter(x=>!ek.has(key(x))).length);
