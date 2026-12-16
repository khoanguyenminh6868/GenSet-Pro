import fs from "node:fs";
const FOC=new Set(fs.readFileSync("mf-diff.tsv","utf8").split("\n").filter(l=>l.startsWith("ADD")).map(l=>l.split("\t")[2].replace(/^engine:/,"")));
const out=["phan\tdoi_tuong\tchi_tiet\tketqua\tgiai_thich"];
// A: 118 fact
for(const l of fs.readFileSync("mf-diff.tsv","utf8").split("\n").filter(l=>l.startsWith("ADD\tplain"))){const [,,k,key,v,rpm,rating,sid,n,line]=l.split("\t");out.push(["A-modelFacts",k,`${key}=${v}${rpm?"@"+rpm:""}`,`n${n} khớp PDF`,line].join("\t"));}
// B: top30 vào/ra
const pool=new Map();for(const l of fs.readFileSync("pool-diff.tsv","utf8").split("\n").slice(1).filter(Boolean)){const c=l.split("\t");pool.set(c[0]+"|"+c[1],c);}
const gone=new Map(fs.readFileSync("gone-reasons.tsv","utf8").split("\n").slice(1).filter(Boolean).map(l=>{const c=l.split("\t");return [c[0]+"|"+c[1],c[2]]}));
for(const l of fs.readFileSync("top30-diff.tsv","utf8").split("\n").slice(1).filter(Boolean)){const [run,loai,dong,cu,moi]=l.split("\t");
 if(loai.startsWith("ĐỔI")){out.push(["B-top30",run,"điểm các dòng đổi (cùng tập 30)",`cũ ${cu} | mới ${moi}`,"dòng của động cơ FPT được cộng điểm khoá fact mới (8 × số khoá), xếp lại thứ tự"].join("\t"));continue}
 const eng=dong.split("|")[1],aff=FOC.has(eng);let why;
 if(loai==="RA"&&moi.startsWith("(không còn")) why=`động cơ ${eng} mất khỏi pool: ${gone.get(run+"|"+dong)||"?"} (dung tích / xi lanh của tờ hãng dưới yêu cầu HSMT)`;
 else if(loai==="RA") why=aff?"động cơ đổi điểm":"dòng không đổi điểm, bị dòng FPT điểm cao hơn đẩy khỏi top 30";
 else why=aff?`dòng FPT ${eng} được cộng điểm (${cu} → ${moi}) nên vào top 30`:"dòng không đổi điểm, vào top 30 bù chỗ dòng bị đẩy / loại";
 out.push(["B-top30",run,`${loai} ${dong}`,`điểm ${cu} → ${moi}`,why].join("\t"));}
fs.writeFileSync("soat-1796.tsv",out.join("\n")+"\n");console.log(out.length-1);
