import fs from "fs";
const r=JSON.parse(fs.readFileSync("eval.json"));
const Ls=r.filter(x=>x.auto==="lech"||x.auto==="?khai-niem"||x.auto==="khong-trich"), Ks=r.filter(x=>x.auto==="khop");
const V=new Map();
const set=(arr,ids,v)=>ids.forEach(i=>V.set(arr[i-1],v));
set(Ls,[1,2,3,4,6,7,8,9],"SAI-gop-y: mục gộp nhiều ý, trích 1 ý mà chấm đạt cả mục");
set(Ls,[16,17,18,19,20,21,22,23,24,53,54,59,61],"MO-HO: HSMT chỉ ghi chung (đầy đủ / vượt ngưỡng), đạt bằng câu chung của datasheet");
set(Ls,[60,62,64],"YEU-trich: kết luận có thể đúng, dòng trích không chứng minh (loại BĐK trích dòng LCD / độ phân giải)");
set(Ks,[62,91],"YEU-trich: đo điện áp ắc quy trích dòng BẢO VỆ thấp áp ắc quy (27X)");
set(Ks,[144],"SAI-trich: tần số định mức 50/60 Hz trích dải 40-70 Hz của ngõ ra điều tốc");
set(Ks,[213],"YEU-trich: lịch sử lỗi trích câu cảnh báo trên LCD (event log 250 ở câu kế)");
set(Ks,[150],"YEU-trich: đèn LED trạng thái từng loại, trích câu chung 'illuminated LEDs'");
set(Ks,[47,48,56],"SAI-tuy-chon: dòng ghi 'Optional (standard at 24V)' mà chấm đạt");
set(Ls,[56,63,65],"MOT-PHAN: mục hai ý (quá tải / quá dòng, cắt tải), trích một ý");
set(Ls,[78],"MO-HO: 'điều chỉnh điện áp kỹ thuật số' ← 'governor & AVR control' (điều khiển AVR ngoài)");
set(Ks,[191],"MO-HO: 'điều chỉnh điện áp kỹ thuật số' ← GOV/AVR control function");
set(Ls,[58],"CODE: cấu hình không có BĐK (not_met do code)");
const out=[];const cnt={};
for(const x of r){ let v;
 if(x.status==="met"||x.status==="not_met") v=V.get(x)||"DUNG";
 else v=/chưa chấm hết|Bản bộ điều khiển/.test("")?"":"";
 x.verdict=v; if(v){const k=v.split(":")[0]; cnt[k]??={u:0,n:0}; cnt[k].u++; cnt[k].n+=x.n;}
}
fs.writeFileSync("eval-v.json",JSON.stringify(r));
console.log(cnt);
