import fs from "fs";
const a=JSON.parse(fs.readFileSync(process.argv[2]));
const N=s=>String(s||"").normalize("NFC");
const CTL=/(b[ộo]|b[ảa]ng|m[ôo]-?đun|module|h[ệe]\s*th[ốo]ng|thi[ếe]t\s*b[ịi])\s*đi[ềe]u\s*khi[ểe]n|controller|\bBĐK\b|control\s*(panel|module)/i;
const NOT=/\bATS\b|chuy[ểe]n\s*(đ[ổo]i\s*)?ngu[ồo]n|\bAVR\b|đi[ềe]u\s*[áa]p|đi[ềe]u\s*t[ốo]c|governor|t[ủu]\s*(đi[ệe]n|ph[âa]n\s*ph[ốo]i|h[ạa]\s*th[ếe])|m[áa]y\s*c[ắa]t|\bACB\b|\bMCCB\b|bi[ếe]n\s*t[ầa]n|UPS|đi[ềe]u\s*h[òo]a/i;
export const CATS=[
 ["loai_amf",/\bAMF\b|t[ựu]\s*đ[ộo]ng\s*(kh[ởo]i\s*đ[ộo]ng|c[ấa]p\s*đi[ệe]n)\s*khi\s*m[ấa]t|m[ấa]t\s*(đi[ệe]n\s*)?l[ưư][ớo]i|auto\s*mains|k[ỹy]\s*thu[ậa]t\s*s[ốo]|vi\s*x[ửu]\s*l[ýy]|microprocessor|digital|lo[ạa]i\s*c[ơo]\b|t[ựu]\s*đ[ộo]ng\s*kh[ởo]i\s*đ[ộo]ng|auto\s*start/i],
 ["hoa_dong_bo",/h[oò][àa]\s*(đ[ồo]ng\s*b[ộo]|l[ưư][ớo]i)|song\s*song|chia\s*t[ảa]i|parallel|synchroni[sz]|load\s*shar/i],
 ["so_to_hoa",/h[oò][àa]\s*đ[ồo]ng\s*b[ộo][^.;\n]{0,30}(t[ốo]i\s*thi[ểe]u|t[ừu]|[íi]t\s*nh[ấa]t|t[ốo]i\s*đa|l[êe]n\s*đ[ếe]n|đ[ếe]n|up\s*to)\s*0?\d{1,3}\s*(t[ổo]\s*)?(m[áa]y|gen|units?)|(t[ốo]i\s*đa|up\s*to|max\.?)\s*\d{1,3}\s*(gen|units?|t[ổo]\s*m[áa]y)[^.;\n]{0,20}(parallel|h[òo][àa])/i],
 ["truyen_thong",/RS-?\s?4\d\d|RS-?232|modbus|\bUSB\b|ethernet|\bTCP|\bGSM\b|\bSMS\b|\bSNMP\b|\bCAN\s*-?bus\b|\bCANbus|J1939|truy[ềe]n\s*th[ôo]ng|gi[áa]m\s*s[áa]t\s*t[ừu]\s*xa|đi[ềe]u\s*khi[ểe]n\s*t[ừu]\s*xa|k[ếe]t\s*n[ốo]i\s*(v[ớo]i\s*)?(m[áa]y\s*t[íi]nh|\bPC\b|m[ạa]ng|t[ừu]\s*xa|BMS|SCADA|internet)|\bBMS\b|SCADA|internet|\b[345]G\b|\bIoT\b|c[ổo]ng\s*(giao\s*ti[ếe]p|truy[ềe]n|k[ếe]t\s*n[ốo]i)|communication|wifi|web/i],
 ["bao_ve",/b[ảa]o\s*v[ệe](?!\s*(IP|ch[ốo]ng\s*(n[ưư][ớo]c|b[ụu]i)|c[ấa]p))|t[ắa]t\s*m[áa]y|d[ừu]ng\s*m[áa]y|shutdown|protect|\bANSI\b|trip\b|c[ắa]t\s*(m[áa]y|t[ảa]i)/i],
 ["canh_bao",/c[ảa]nh\s*b[áa]o|b[áa]o\s*đ[ộo]ng|alarm|warning|b[áa]o\s*l[ỗo]i|đ[èe]n\s*b[áa]o/i],
 ["man_hinh",/m[àa]n\s*h[ìi]nh|\bLCD\b|\bTFT\b|\bOLED\b|\binch\b|\binches\b|\d\s*["”]|display|c[ảa]m\s*[ứu]ng|touch|\bLED\b|hi[ểe]n\s*th[ịi]\s*(tr[ạa]ng\s*th[áa]i|đ[ồo]\s*th[ịi])|đ[ồo]\s*h[ọo]a|graphic|pixel|px/i],
 ["ngon_ngu",/ng[ôo]n\s*ng[ữu]|ti[ếe]ng\s*(Vi[ệe]t|Anh)|language|English/i],
 ["io",/ng[õo]\s*(v[àa]o|ra)|đ[ầa]u\s*(v[àa]o|ra)\s*(s[ốo]|t[ưư][ơo]ng\s*t[ựu]|l[ậa]p\s*tr[ìi]nh|c[ấa]u\s*h[ìi]nh|analog|digital|\d)|\binputs?\b|\boutputs?\b|ti[ếe]p\s*đi[ểe]m|relay|r[ơo]\s*-?le|dry\s*contact|\bI\/O\b/i],
 ["nhat_ky",/nh[ậa]t\s*k[ýy]|l[ịi]ch\s*s[ửu]|event\s*log|\blog\b|l[ưư]u\s*(tr[ữu]\s*)?(\d+\s*)?(s[ựu]\s*ki[ệe]n|d[ữu]\s*li[ệe]u|l[ỗo]i)|ghi\s*l[ạa]i|s[ựu]\s*ki[ệe]n/i],
 ["chung_nhan",/\bIEC\b|\bUL\b|\bCE\b|\bCSA\b|\bNFPA\b|\bBS\s*EN\b|\bEN\s*\d|ti[êe]u\s*chu[ẩa]n\s*(IEC|EN|BS|UL|NFPA|ISO\s*8528|qu[ốo]c\s*t[ếe]|ch[âa]u\s*[ÂA]u)|ch[ứu]ng\s*(nh[ậa]n|ch[ỉi])\s*(UL|CE|IEC|h[ợo]p\s*chu[ẩa]n)|\bEMC\b/i],
 ["ip_bdk",/\bIP\s?\d\d\b/i],
 ["hang_xuat_xu",/h[ãa]ng|xu[ấa]t\s*x[ứu]|nh[ãa]n\s*hi[ệe]u|th[ưư][ơo]ng\s*hi[ệe]u|nh[àa]\s*s[ảa]n\s*xu[ấa]t|\bG7\b|\bG20\b|Deep\s*-?Sea|\bDSE|SmartGen|\bHGM|ComAp|Inteli|DEIF|Woodward|easYgen|Datakom|PowerCommand|\bPCC\b|EMCP|Decision[\s-]*Maker|Kohler|\bMade\s*in/i],
 ["do_luong",/đo\s*(l[ưư][ờo]ng|đ[ếe]m)|hi[ểe]n\s*th[ịi]|gi[ờo]\s*(ch[ạa]y|v[ậa]n\s*h[àa]nh|ho[ạa]t)|th[ôo]ng\s*s[ốo]|kWh|\bkVA\b|\bPF\b|c[ôo]ng\s*su[ấa]t|đi[ệe]n\s*[áa]p|d[òo]ng\s*đi[ệe]n|t[ầa]n\s*s[ốo]|v[òo]ng\s*quay|metering|measure/i],
 ["van_hanh",/ch[ếe]\s*đ[ộo]|auto|manual|start|stop|kh[ởo]i\s*đ[ộo]ng|d[ừu]ng\s*kh[ẩa]n|ph[íi]m|n[úu]t|kh[óo]a/i],
 ["tuong_duong",/t[ưư][ơo]ng\s*đ[ưư][ơo]ng|equivalent/i],
 ["day_du_mo_ho",/đ[ầa]y\s*đ[ủu]|c[áa]c\s*(ch[ứu]c\s*n[ăa]ng\s*)?b[ảa]o\s*v[ệe]\s*(c[ầa]n\s*thi[ếe]t|c[ơo]\s*b[ảa]n|ti[êe]u\s*chu[ẩa]n|th[ôo]ng\s*th[ưư][ờo]ng)|to[àa]n\s*di[ệe]n/i],
 ["ky_thuat_khac",/nhi[ệe]t\s*đ[ộo]\s*(l[àa]m\s*vi[ệe]c|v[ậa]n\s*h[àa]nh|m[ôo]i\s*tr[ưư][ờo]ng)|ngu[ồo]n\s*(c[ấa]p|nu[ôo]i)|\d+\s*[-–~]\s*\d+\s*V\s*DC|VDC|b[ảa]o\s*tr[ìi]|b[ảa]o\s*d[ưư][ỡo]ng|l[ậa]p\s*tr[ìi]nh|PLC|logic|m[ậa]t\s*kh[ẩa]u|password|đ[ồo]ng\s*h[ồo]\s*th[ờo]i\s*gian|l[ịi]ch|timer|h[ẹe]n\s*gi[ờo]/i],
];
const REPAIR=/^\s*(g[óo]i\s*th[ầa]u\s*:?\s*)?(s[ửu]a\s*ch[ữu]a|b[ảa]o\s*d[ưư][ỡo]ng|b[ảa]o\s*tr[ìi]|d[ịi]ch\s*v[ụu]|thay\s*(th[ếe]\s*)?(v[ậa]t\s*t[ưư]|ph[ụu]\s*t[ùu]ng|linh\s*ki[ệe]n|b[ộo]\s*đi[ềe]u)|đ[ạa]i\s*tu|kh[ắa]c\s*ph[ụu]c|n[âa]ng\s*c[ấa]p|cung\s*c[ấa]p\s*(v[ậa]t\s*t[ưư]|ph[ụu]\s*t[ùu]ng))/i;
const rows=[];const pk=new Set();
for(const d of a){const ts=d.data?.result?.technicalSpecs||[];for(const t of ts){
 const item=N(t.item), txt=N(`${t.requirement||""} ${t.quote||""}`);
 const isCtl=(CTL.test(item)&&!NOT.test(item))||(!NOT.test(item)&&CTL.test(txt)&&!NOT.test(txt));
 if(!isCtl) continue; pk.add(d.id);
 const cats=CATS.filter(([k,re])=>re.test(item+" "+txt)).map(x=>x[0]);
 rows.push({id:d.id,item,req:N(t.requirement),quote:N(t.quote),cats,repair:REPAIR.test(N(d.data?.result?.keyInfo?.bidName))});
}}
fs.writeFileSync(process.argv[3],JSON.stringify(rows));
const pkAll=new Set(a.filter(d=>(d.data?.result?.technicalSpecs||[]).length).map(d=>d.id));
console.log("goi co Phan tich",pkAll.size,"goi co dong BDK",pk.size,"dong",rows.length);
const by={};for(const r of rows)for(const c of r.cats){by[c]??={l:0,p:new Set()};by[c].l++;by[c].p.add(r.id);}
const byN={};for(const r of rows.filter(r=>!r.repair))for(const c of r.cats){byN[c]??={l:0,p:new Set()};byN[c].l++;byN[c].p.add(r.id);}
console.log("goi mua moi co dong BDK",new Set(rows.filter(r=>!r.repair).map(r=>r.id)).size,"sua chua",new Set(rows.filter(r=>r.repair).map(r=>r.id)).size);
for(const [k] of CATS)console.log(k,"\tdong",by[k]?.l||0,"\tgoi",by[k]?.p.size||0,"\tmuamoi dong",byN[k]?.l||0,"goi",byN[k]?.p.size||0);
console.log("khong loai",rows.filter(r=>!r.cats.length).length);
