import fs from "fs"; import {C,conceptsOf} from "./concepts.mjs";
const L=JSON.parse(fs.readFileSync("leaves.json")), CT=JSON.parse(fs.readFileSync("ctl.json"));
const doc=new Map(CT.docs.map(d=>[d.key,d]));
const keyOf=(l)=>{const m=(l.version||l.ctlModel||"").toUpperCase().replace(/[^A-Z0-9]/g,"");for(const [a,b] of [["7320","DSE7320MKII"],["8610","DSE8610MKII"],["DSE6120","DSE6120MKIII"],["DEEPSEA6120","DSE6120MKIII"],["4520","DSE4520MKII"],["6020","DSE6020MKII"],["HGM6120CAN","HGM6120CAN"],["HGM6120U","HGM6120U"],["HGM6120N","HGM6120N"],["HGM6110","HGM6110N"],["HGM9510","HGM9510"],["AMF25","INTELILITE4AMF25"],["AMF9","INTELILITE4AMF9"],["MRS16","INTELILITE4MRS16"],["INTELIGEN","INTELIGENNTC"]]) if(m.includes(a)) return b; return null;};
const BOOL={qua_dong:"prot_overcurrent",ngan_mach:"prot_overcurrent",cong_suat_nguoc:"prot_reverse_power",cham_dat:"prot_earth_fault",dung_khan:"emergency_stop"};
const tw=l=>/chưa chấm hết|Bản bộ điều khiển/.test(l.note);
const PK=new Set(["dien_ap_cao_thap","tan_so_cao_thap","qua_toc","ap_dau_thap","nhiet_do_nuoc","nhiet_do_dau","qua_tai","qua_dong","ngan_mach","cong_suat_nguoc","cham_dat","lech_mat_pha","muc_nhien_lieu","muc_nuoc","ac_quy","khoi_dong_hong","cam_bien","dung_khan"]);
const res={};let tot=0,cov=0,noDoc=0;
for(const l of L){ if(!["ctl_protection","ctl_alarm_log"].includes(l.code)||!l.part||tw(l)) continue;
 const cs=conceptsOf(l.part).filter(c=>PK.has(c[0])); if(!cs.length) continue; tot++;
 const d=doc.get(keyOf(l)); if(!d){noDoc++; continue;}
 const vals=(d.f.protections||[]).map(x=>String(x.value)).concat((d.f.alarms||[]).map(x=>String(x.value)));
 const ok=cs.every(c=> vals.some(v=>c[2].test(v)) || (BOOL[c[0]]&&d.f[BOOL[c[0]]]));
 const k=cs.map(c=>c[0]).join("+"); res[k]??={n:0,ok:0}; res[k].n++; if(ok){res[k].ok++;cov++;}
}
console.log("la bao ve/canh bao (agent, co khai niem)",tot,"BDK khong co doc ban chuan",noDoc,"ban chuan tra loi duoc",cov);
console.log(Object.entries(res).sort((a,b)=>b[1].n-a[1].n).map(([k,v])=>`${k}\t${v.n}\t${v.ok}`).join("\n"));
