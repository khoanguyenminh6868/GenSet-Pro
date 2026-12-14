process.env.GENBID_STD_ENGINE = "0"; process.env.GENBID_STD_CTL = "0";
import { pathToFileURL } from "node:url"; import path from "node:path";
const B = await import(pathToFileURL(path.join(process.argv[2], "suppliers/config-bot.mjs")).href);
const withFlag=(v,fn)=>{const w=process.env.GENBID_COMPOSED;process.env.GENBID_COMPOSED=v;try{return fn()}finally{if(w===undefined)delete process.env.GENBID_COMPOSED;else process.env.GENBID_COMPOSED=w}};
const rt=(model,rows,n,phase)=>rows.map(([volt,kVA])=>({part:"alternator",hz:50,duty:"Cont.",phase,rise:"H 125/40 °C",volt,kVA,lines:[`| ${model} | ${volt} | ${kVA}`],supplierId:"mk",n,model,url:"u"}));
const RT={alt:new Map([["P3",rt("P3 50",[[380,50],[400,50]],1,3)],["P1",rt("P1 20",[[230,20]],2,1)],["P13",[...rt("PB 30",[[380,30],[400,30]],3,3),...rt("PB 30",[[230,12]],3,1)]]]),attr:new Map()};
const SUP=[{id:"mk",role:"alternator_maker"}];
const reqsOf=(extra=[])=>B.altReqsOf([{item:"Công suất đầu phát",requirement:"Công suất liên tục ≥ 10 kVA"},{item:"Tần số",requirement:"50 Hz"},{item:"Điện áp",requirement:"220/230V"},...extra]);
const sh=(m,n,kva)=>({supplierId:"mk",n,label:"x",kva,lines:[]});
const mkc=(model,n,kva)=>({model,make:"Mk",src:{kind:"maker",supplierId:"mk",n,url:"u",lines:[]},fromMaker:true,kva,rating:"x",options:[],sheet:sh(model,n,kva)});
const U=(p)=>({supplierId:"s",n:5,line:"| G1 | E1 |",genset:"G1",power:p,freq:50,other:null});
const cfg=(alt)=>({rank:4,genset:{model:"G1",src:{kind:"catalog",supplierId:"s",n:5,line:"| G1 | E1 |"}},engine:{model:"E1",make:"Yanmar",src:{kind:"catalog",supplierId:"s",n:5,line:"| G1 | E1 |"}},alternator:alt,checks:[{item:"Công suất đầu phát",part:"alternator",status:"met",offered:"agent"}],gaps:[]});
const run=(u,alt,list,hs,reqs)=>{const r={requirements:reqs,configs:[cfg(alt)]},built={engines:[{key:"E1",model:"E1",make:"Yanmar",uses:[u]}],alternators:[]},problems=[];withFlag("1",()=>B.makerAltFix(r,{suppliers:SUP,RT,built,rowOf:()=>u,cap:{value:10,unit:"kVA"},problems,hsmtText:hs,altFill:list}));return {c:r.configs[0],problems,r}};
const hs1="Máy phát điện 1 pha, 220V, 50Hz";
const P3=mkc("P3 50",1,50),P1=mkc("P1 20",2,20),P13=mkc("PB 30",3,30);
console.log("need.phase",B.altNeedOf(reqsOf(),{hsmtText:hs1}).phase);
for(const [lab,pw,alt,list] of [["1 pha, kW only 12, list có 3 pha 50",{prime:{kW:12}},null,[P3]],["1 pha prime 15 kVA, AI đặt P3 3 pha 50",{prime:{kVA:15}},P3,[P3,P1]],["1 pha prime 15, AI đặt P1 20 (1 pha)",{prime:{kVA:15}},P1,[P3,P1]],["1 pha prime 25, AI đặt P1 20",{prime:{kVA:25}},P1,[P3,P1]],["1 pha prime 15 list rỗng",{prime:{kVA:15}},null,[]],["1 pha prime 15, PB30 (3pha 30, 1pha 12)",{prime:{kVA:15}},P13,[P13]]]) {
  const {c,problems}=run(U(pw),alt?{model:alt.model,make:alt.make,src:{...alt.src}}:null,list,hs1,reqsOf());
  console.log(lab,"=>",c.alternator?.model??null,c.alternator?.altFill?.sheet?.kva??"", "|",problems.join(" / ").slice(0,160),"|",c.gaps.join(" / ").slice(0,200));
}
