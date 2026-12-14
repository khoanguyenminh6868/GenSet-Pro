process.env.GENBID_STD_ENGINE = "0"; process.env.GENBID_STD_CTL = "0";
import { pathToFileURL } from "node:url"; import path from "node:path";
const B = await import(pathToFileURL(path.join(process.argv[2], "suppliers/config-bot.mjs")).href);
const mk=(g,e,a,extra={})=>({rank:1,genset:{model:g},engine:{model:e,make:"Y"},alternator:a?{model:a,...extra}:null,checks:[],gaps:[]});
const k=B.cfgKey;
const run=(label,givenCfgs,resultCfgs)=>{ const given=givenCfgs.map(c=>({key:k(c),c})); const result={configs:resultCfgs,notes:[],summary:""}; try{B.noteDropped(given,result,[]);}catch(e){console.log("ERR",e.message)} console.log(label,"=>",JSON.stringify(result.notes),JSON.stringify(result.summary)); };
// a. thật sự bỏ cấu hình khác tổ máy
run("a thật bỏ G2", [mk("G1","E1",null),mk("G2","E2","X")], [mk("G1","E1","AA",{altFill:{kind:"maker"}})]);
// b. code điền đầu phát cho G1 (đổi khoá), không bỏ gì
run("b chỉ điền", [mk("G1","E1",null)], [mk("G1","E1","AA",{altFill:{kind:"maker"}})]);
// c. cùng tổ máy + động cơ, hai cấu hình agent: một code điền, một bỏ thật
run("c G1/E1 hai cấu hình, một điền một bỏ (bỏ thứ nhất)", [mk("G1","E1","X"),mk("G1","E1",null)], [mk("G1","E1","AA",{altFill:{kind:"maker"}})]);
run("c2 (bỏ thứ hai)", [mk("G1","E1",null),mk("G1","E1","X")], [mk("G1","E1","AA",{altFill:{kind:"maker"}})]);
// d. code gỡ đầu phát (gap gỡ) rồi bỏ trống
run("d gỡ rồi trống", [mk("G1","E1","AA")], [{...mk("G1","E1",null),gaps:["Đầu phát ghép: code gỡ AA agent chọn: x."]}]);
// e. bỏ thật cùng G+E nhưng không có cấu hình điền
run("e bỏ thật G1/E1, không còn", [mk("G1","E1",null)], []);
// f. bỏ thật G1/E1 trong khi G1/E1 khác đã có (không đổi khoá)
run("f bỏ thật G1/E1 'X', còn G1/E1 'Y' điền sẵn", [mk("G1","E1","X"),mk("G1","E1","Y")], [mk("G1","E1","Y")]);
