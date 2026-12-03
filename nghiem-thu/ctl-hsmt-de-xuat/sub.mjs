import fs from "fs";
const r=JSON.parse(fs.readFileSync("ctlrows.json")).filter(y=>!y.repair);
const T=y=>y.item+" "+y.req+" "+y.quote;
const cnt=(cat,re)=>new Set(r.filter(y=>(!cat||y.cats.includes(cat))&&re.test(T(y))).map(y=>y.id)).size;
const L=[
["man_hinh: kich thuoc inch",/\d+([.,]\d+)?\s*(inch|in\b|["”])/i],
["man_hinh: do phan giai px",/\d{2,4}\s*[x×*]\s*\d{2,4}|pixel|\bpx\b/i],
["man_hinh: cam ung",/c[ảa]m\s*[ứu]ng|touch/i],
["man_hinh: mau / TFT",/m[àa]n\s*h[ìi]nh\s*m[àa]u|\bTFT\b|colou?r/i],
["man_hinh: LCD",/\bLCD\b|tinh\s*th[ểe]\s*l[ỏo]ng/i],
["man_hinh: den LED",/\bLED\b/i],
["ngon_ngu: tieng Viet",/ti[ếe]ng\s*Vi[ệe]t|Vietnam/i],
["ngon_ngu: tieng Anh",/ti[ếe]ng\s*Anh|English/i],
["ngon_ngu: da ngon ngu / so",/đa\s*ng[ôo]n\s*ng[ữu]|nhi[ềe]u\s*ng[ôo]n\s*ng[ữu]|\d+\s*ng[ôo]n\s*ng[ữu]|ng[ôo]n\s*ng[ữu][^.;]{0,15}\d+|multi-?lang/i],
["nhat_ky: co so su kien",/\d+\s*(s[ựu]\s*ki[ệe]n|l[ỗo]i|events?|b[ảa]n\s*ghi)|(s[ựu]\s*ki[ệe]n|events?)[^.;]{0,15}\d{2,}/i],
["io: co so ngo",/\d+\s*(ng[õo]|đ[ầa]u|DI|DO|AI|AO|inputs?|outputs?)\b/i],
["so_to_hoa (co so)",/h[oò][àa][^.;]{0,40}\d+\s*(t[ổo]|m[áa]y)/i],
["truyen thong: RS485/Modbus",/RS-?\s?485|modbus/i],
["truyen thong: Ethernet/TCP",/ethernet|TCP|LAN\b/i],
["truyen thong: 3G/4G/5G/GSM/SMS",/\b[345]G\b|GSM|SMS|GPRS/i],
["truyen thong: USB",/\bUSB\b/i],
["truyen thong: CAN/J1939",/CAN|J1939/i],
["truyen thong: BMS/SCADA/SNMP",/BMS|SCADA|SNMP/i],
["truyen thong: web/app/IoT",/web|\bapp\b|IoT|cloud|internet/i],
["chung_nhan: UL",/\bUL\b/],["chung_nhan: CE",/\bCE\b/],["chung_nhan: IEC/EN",/\bIEC\b|\bEN\s*\d|BS\s*EN/],["chung_nhan: NFPA",/NFPA/],
["ip: IP65+",/IP\s?6[5-9]/i],["ip: IP54/55",/IP\s?5[45]/i],
["hang: nêu hãng cụ thể",/Deep\s*-?Sea|\bDSE|SmartGen|\bHGM|ComAp|Inteli|DEIF|Woodward|easYgen|Datakom|PowerCommand|\bPCC\d|EMCP|Decision[\s-]*Maker|Power\s*Wizard|Kohler|Lovato|Mebay|Harsen/i],
["hang: dong bo hang to may",/c[ùu]ng\s*(m[ộo]t\s*)?(h[ãa]ng|nh[ãa]n\s*hi[ệe]u|th[ưư][ơo]ng\s*hi[ệe]u|nh[àa]\s*s[ảa]n\s*xu[ấa]t)|đ[ồo]ng\s*b[ộo]\s*(theo\s*)?(h[ãa]ng|nh[ãa]n|th[ưư][ơo]ng)/i],
["hang: G7/G20/xuat xu",/\bG7\b|\bG20\b|xu[ấa]t\s*x[ứu]/i],
["loai: AMF/mat luoi",/\bAMF\b|m[ấa]t\s*(đi[ệe]n\s*)?l[ưư][ớo]i|s[ựu]\s*c[ốo]\s*(đi[ệe]n\s*)?l[ưư][ớo]i|auto\s*mains/i],
["loai: ky thuat so/vi xu ly",/k[ỹy]\s*thu[ậa]t\s*s[ốo]|vi\s*x[ửu]\s*l[ýy]|digital|microprocessor/i],
["loai: loai co",/lo[ạa]i\s*c[ơo]\b|c[ơo]\s*kh[íi]/i],
["mo ho: day du / can thiet",/đ[ầa]y\s*đ[ủu]|c[ầa]n\s*thi[ếe]t|c[ơo]\s*b[ảa]n|ti[êe]u\s*chu[ẩa]n\s*(c[ủu]a\s*)?(h[ãa]ng|nh[àa]\s*s[ảa]n)|to[àa]n\s*di[ệe]n/i],
["mo ho: tuong duong",/t[ưư][ơo]ng\s*đ[ưư][ơo]ng|equivalent/i],
["mo ho: ... / v.v.",/…|\.\.\.|v\.v|vv\b|\bvà\s*c[áa]c\s*(b[ảa]o\s*v[ệe]|ch[ứu]c\s*n[ăa]ng)\s*kh[áa]c/i],
];
for(const [k,re] of L){console.log(k+"\t"+cnt(null,re));}
