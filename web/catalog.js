// Danh mục động cơ và đầu phát, rút từ bảng thông số của các nhà cung cấp (supplier/<id>.specTables).
// Mỗi dòng bảng là nguyên văn trên website của hãng (suppliers/crawl-specs.mjs, kiểm bằng suppliers/verify.mjs).
// Ở đây chỉ đọc lại các dòng đó, không thêm số liệu:
// - model động cơ / đầu phát là ô chữ-số trong dòng, ở bảng có cột động cơ / đầu phát;
// - hãng chỉ ghi khi nguồn ghi rõ (trong dòng, tiêu đề cột, tên trang, hoặc chính nhà cung cấp là hãng đó),
//   không đoán từ tên model;
// - công suất là của tổ máy dùng model đó, lấy từ các số trong dòng: một cặp số mà số lớn / số nhỏ trong khoảng
//   1,15–1,35 là cặp kVA / kW (hệ số công suất 0,8); hai cặp thì cặp lớn là dự phòng (standby), cặp nhỏ là liên tục
//   (prime). Không quy đổi kW ↔ kVA.
// Dùng chung cho trang web (window.GenbidCatalog) và Node (suppliers/catalog-stats.mjs).
(function (root) {
  "use strict";

  const ENGINE_BRANDS = [
    [/\bcummins\b|康明斯/i, "Cummins"], [/\bperkins\b|珀金斯/i, "Perkins"], [/\bbaudouin\b|博杜安/i, "Baudouin"],
    [/\bweichai\b|潍柴/i, "Weichai"], [/\byuchai\b|玉柴/i, "Yuchai"], [/\b(sdec|shangchai)\b|上柴/i, "SDEC"],
    [/\bdeutz\b|道依茨/i, "Deutz"], [/\bvolvo\b|沃尔沃/i, "Volvo Penta"], [/\bmtu\b/i, "MTU"],
    [/\bmitsubishi\b|三菱/i, "Mitsubishi"], [/\bdoosan\b|斗山/i, "Doosan"], [/\bhyundai\b|现代/i, "Hyundai"],
    [/\bkubota\b|久保田/i, "Kubota"], [/\byanmar\b|洋马/i, "Yanmar"], [/\bisuzu\b|五十铃/i, "Isuzu"],
    [/\bricardo\b|里卡多/i, "Ricardo"], [/\bfawde\b|锡柴/i, "FAWDE"], [/\blovol\b|雷沃/i, "Lovol"],
    [/\byto\b|一拖/i, "YTO"], [/\byangdong\b|扬动/i, "Yangdong"], [/\bquanchai\b|全柴/i, "Quanchai"],
    [/\bjichai\b|济柴/i, "Jichai"], [/\bzichai\b|淄柴/i, "Zichai"], [/\bhuachai\b|华柴/i, "Huachai"],
    [/\bchangchai\b|常柴/i, "Changchai"], [/\bkofo\b|科孚/i, "Kofo"], [/\bscania\b|斯堪尼亚/i, "Scania"],
    [/\bjohn deere\b|\bdeere\b|约翰迪尔/i, "John Deere"], [/\bdaewoo\b|大宇/i, "Daewoo"], [/\bgoogol\b/i, "Googol"], [/\bkoop\b/i, "Koop"],
    [/\bwudong\b|无动/i, "Wudong"], [/\btongchai\b|通柴/i, "Tongchai"], [/\bxichai\b/i, "Xichai"],
    // "Rehlko" is Kohler Energy's new name: an explicit make alias Rehlko → Kohler (Khoa 30/11/2026); the source text keeps "Rehlko" (rows, raw).
    // No other make is merged by inference.
    [/\bmwm\b/i, "MWM"], [/\bkohler\b|\brehlko\b|科勒/i, "Kohler"], [/\blister\b/i, "Lister Petter"], [/\bhonda\b|本田/i, "Honda"],
    [/\bcaterpillar\b|卡特彼勒/i, "Caterpillar"], [/\bfpt\b|\biveco\b|依维柯/i, "FPT"], [/\bMAN\b|曼恩/, "MAN"], [/\bdetroit\b/i, "Detroit Diesel"],
  ];
  const ALT_BRANDS = [
    [/\bstamford\b|斯坦福/i, "Stamford"], [/\bleroy[\s-]?somer\b|\bleroy\b|利莱森玛/i, "Leroy-Somer"],
    [/\bmecc[\s-]?alte\b|\bmeccalte\b|麦格特/i, "Mecc Alte"], [/\bmarathon\b|马拉松/i, "Marathon"],
    [/\bengga\b|英格/i, "Engga"], [/\bfaraday\b|法拉第/i, "Faraday"], [/\bsiemens\b|西门子/i, "Siemens"],
    [/\bavk\b/i, "AvK"], [/\blinz\b/i, "Linz Electric"], [/\bsincro\b/i, "Sincro"], [/\bweg\b/i, "WEG"],
  ];
  // Alternator code families (Khoa 23/11/2026, baifa điểm 2). This table is GENERAL KNOWLEDGE of the makers' product
  // lines, taken from NO supplier source. It is used ONLY to DETECT a code that sits under another make's column title
  // (altMakeAsk); it NEVER gives a make to a record. Every prefix in use:
  //   Leroy-Somer: "LSA" + digit ("LSA52.3 UL16", "LSA 53.2M9"), "TAL-A" / "TAL" + digit ("TAL-A44-C");
  //   Stamford: "UCI" / "UCD" / "UCM" / "UCDI" / "UCDM" + digit, "HCI" / "HCM" / "HCK" + digit, "PI" + 3 digits ("PI734E1"),
  //     "S0L"–"S9L" + digit ("S5L1D");
  //   Mecc Alte: "ECO" / "ECP" + digit.
  const ALT_CODE_FAMILY = [
    ["Leroy-Somer", /^(LSA\s?\d|TAL[\s-]?A?\d)/i],
    ["Stamford", /^(UC[DIM]{1,2}\s?\d|HC[IMK]\s?\d|PI\s?\d{3}|S\dL\d)/i],
    ["Mecc Alte", /^EC[OP]\s?\d/i],
  ];
  // A code of one family under the column title of ANOTHER make ("LSA52.3 UL16" under "STAMFORD", baifa n101; "PI734E1"
  // under "Alternator Leroy-Somer", penlucky n103): neither side is trusted (Khoa 23/11/2026). The row stays, the column's
  // make is taken off the record (it no longer votes at build()), and `makeAsk` says what to confirm with the supplier.
  // Only a make read from a column title: a make in the row's own cell or on the page title is left as it is.
  function altMakeAsk(list) {
    for (const o of list) {
      if (o.kind !== "alternator" || !o.makes?.length) continue;
      const fam = ALT_CODE_FAMILY.find(([, re]) => re.test(String(o.model || "").trim()));
      const off = fam ? o.makes.filter((m) => m.via === "tiêu đề cột" && m.name !== fam[0]) : [];
      if (!off.length) continue;
      o.makeAsk = `mã ${o.model} dưới cột ${off.map((m) => m.name).join(" / ")}`;
      o.makes = o.makes.filter((m) => !off.includes(m));
    }
    return list;
  }
  // FG Wilson as an alternator's make (genlitec: "| Alternator Make | FG Wilson", "| Alternator | FG Wilson FGL70030"). Read ONLY from
  // the alternator's own cell or its make cell, never from a page title / column header / whole row (those name the genset's
  // make), so it is not in ALT_BRANDS (which title, header and HSMT readings use).
  const FG_WILSON = [/\bfg[\s-]?wilson\b/i, "FG Wilson"];
  const ALT_CELL_BRANDS = [...ALT_BRANDS, FG_WILSON];
  // A make word at the start of an alternator cell ("Stamford S5L1D-C41", "FG Wilson FGL70030").
  const ALT_PREFIX = /^(stamford|leroy[\s-]?somer|mecc\s?alte|marathon|engga|fg\s?wilson)\s+/i, FG_PREFIX = /^fg\s?wilson\s+/i;
  // ("Leroy Somer TAL-A44-M / TAL-A46-C", one make and two models; "Stamford HCI 444D", a code with a space: other forms, not read here.)
  // Mã đầu phát của các dòng phổ biến: dùng để biết ô nào là đầu phát khi bảng có cả động cơ lẫn đầu phát.
  const ALT_CODE = /^(UC[DIM]{0,2}\s?\d{3}|UCI\d|HC[IKM]?\s?\d{3}|PI\s?\d{3}|PE\s?\d{3}|S[0-9][LM]\d|P[0-9]\s?\d{2,}|LV[ISM]?\d{3}|TAL[\s-]?[A-Z]?\d{2}|LSA\s?\d{2}|LL\d{4}|ECP\s?\d{2}|ECO\s?\d{2}|NPE\s?\d{2}|MP[\s-]?\d{2,}|MX[\s-]?\d{3}|EG\s?\d{3}|1FC\d|FD\d[A-Z]|LTP\d{3}|BW(?:C|LV|P)?-?\d|BC[IA]?\s?1[0-9]{2}[A-Z])\/?/i; // LTP / BW: landtop, bobig (alternator model right after the engine, no brand in the header); BC164 / BC184: acepow's alternator stands BEFORE the engine ("| BC184E | ISUZU | JE493DB-04", read as the engine)
  // A cell of figures with a look-alike letter ("3S0", "312.S": OCR of 350, 312.5, vantek) that is the kVA of the kW before it
  // (kVA = kW / 0.8) or the kW of the kVA before it: a figure, not a model.
  const OCR_SUB = { O: "0", S: "5", B: "8", Z: "2", I: "1", l: "1" };
  const ocrFig = (cells, i) => {
    const c = String(cells[i] || "").trim();
    if (!/^\d[\dOSBZIl.]*$/.test(c) || !/[OSBZIl]/.test(c)) return false;
    const v = Number(c.replace(/[OSBZIl]/g, (x) => OCR_SUB[x])), p = Number(String(cells[i - 1] || "").trim());
    if (!(v > 0) || !(p > 0)) return false;
    return Math.abs(p / 0.8 - v) <= 0.015 * v || Math.abs(p * 0.8 - v) <= 0.015 * v;
  };
  const BC_ALT =/^BC[IA]?\s?1\d{2}[A-Z]/i; // acepow's alternator code, specific enough to be read before the engine without a title
  // A bare frame number + letters with a 4 in the third place ("164B", "184J", "224E", "274C", "314D"): the Stamford-style frame
  // of a Chinese alternator written without its prefix (uleengen). Engine codes of that shape end in 0 / 5 / 8 ("380D", "490D").
  // Used only where the header names an alternator column (lech-cot-11).
  // A Scania engine written as the maker does, in four words ("DC09 072A 02-11", "DC13 072A 02 11", "OC16 071A 02-82" gas,
  // "DC9 65A 10-93"): a code with up to three spaces (catalog-bang-r1: agg-fuzhou, kaihua, voltgent, green-power, huadong
  // had rows whose only engine cell failed isCode, so the row gave no record).
  // "DC13 320A 02-61"; baifa's second Scania row type writes the code with the set's kVA after it: "DC13 505A 400KVA".
  // buoc-3-p2: also "DC12 59A 10-32A" (huadong-yangzhou n106: a letter after the last pair, as "DC9 65A 10-93" without it).
  // NOT "DC13 507A 300" (agg-fuzhou n102 / n112, voltgent n107): the figure after the code has no unit and equals the set's prime kVA in
  // agg-fuzhou, so it is either a rating (as "400KVA" above) or part of the code, and the page does not say: left unread, noted.
  const SCANIA_CODE = /^[DO]C\s?\d{1,2}\s\d{2,3}[A-Z]\s(?:\d{2}[\s-]\d{2}[A-Z]?|\d{2,4}\s?kva)$/i;
  // A Deutz engine written as the maker does, with spaces ("BF4M 2011 C", "BF6M 1013 FC G2", "TCD 2013 L06 4V", cgm-italia n1001):
  // up to three spaces, only this shape (buoc-3-p2).
  // The make may be written before it ("DEUTZ TCD 24V12", cgm-italia n101 750DZ; tidyModel then drops it) and the code may be
  // "TCD 24V12" (two figures, V, two figures) instead of four figures (sua-nho-luot-7).
  const DEUTZ_CODE = /^(?:DEUTZ\s)?(?:BF\d?M|TCD)\s?(?:\d{4}|\d{2}V\d{2})(?:\s[A-Z0-9]{1,3}){0,3}$/i;
  // Doosan DP054CC / DP086CC / DP222CC (the trailing "CC" is part of the code, not a displacement in cc): the one exception to the "<digit>CC" rule of `isCode`.
  // cgm-italia n1001 writes "DP222 CC" with a space (buoc-3-p2).
  const DOOSAN_DP = /^DP\d{3}\s?CC$/i;
  const DOOSAN_P = /^P\d{3}(?:TI|LE)\b/i; // Doosan engines that look like an alternator's P-frame ALT_CODE
  // Doosan P-engines the suppliers write with another ending ("P086T1-1", "P126T1-11", "P086TA", "P086LA", "P158FE", "P222FE"): the same
  // rule as DOOSAN_P (one alternator-shaped code of the row, under an engine title, nothing else taken as the engine), an explicit
  // list of endings, only at the two places of that rule (buoc-3-p2: kaihua-genset, zhengdian-zhengzhou, xingguang-jiangsu).
  const DOOSAN_P_ODD = /^P\d{3}(?:T1|TA|LA|FE)\b/i;
  const FRAME_ALT =/^(16|18|22|27|31|35)4[A-Z]{1,2}$/;
  // An alternator maker's own codes, only in the tables listed (catalog-nhom-con-lai, Khoa 20/11/2026 câu 1 = B: an explicit
  // list, not a rule, so not in ALT_CODE). eastern-lion writes its alternator "EL 164D" / "ELS 184F" (60 Hz) under "Alternator
  // model" and its controller "RUIFEN6120" after it: "the one code after the engine" found two codes and took none (15 tables),
  // and where the engine cell is Chinese ("D114系列WLD171", "4105ZD(小泵）") the EL code was read as the ENGINE and RUIFEN6120
  // as the alternator (n126 / n147 / n149). Matched by supplier + n + a header naming "Alternator model".
  const OWN_ALT = [
    { supplierId: "eastern-lion-fuan", n: [114, 115, 116, 117, 122, 126, 128, 129, 133, 139, 141, 142, 144, 146, 147, 149, 151, 152], code: /^ELS?\s?\d{3}[A-Z]{0,2}$/i, khoa: "Khoa 20/11/2026" },
  ];
  // An alternator maker's own range table, read as alternator records with the output the maker gives at each frequency
  // (catalog-nhom-con-lai, Khoa 20/11/2026 câu 2): an explicit list (supplier + n + the first header line word for word; a
  // re-crawl that changes the header lapses the entry, noted), each entry names its cells. Level `rated`: the maker's
  // "Output" of the alternator, neither a prime nor a standby of a set. Two records per row, one per frequency.
  const ALT_TABLES = [
    { supplierId: "eastern-lion-fuan", n: 156, header: "| | Model | 50Hz Output (kW) | 50Hz Output (kVA) | 60Hz Output (kW) | 60Hz Output (kVA) | SAE Size | Core Length (mm)",
      code: /^ELS?\s?\d{3}[A-Z]{0,2}$/i, model: 0, out: [{ freq: 50, kW: 1, kVA: 2 }, { freq: 60, kW: 3, kVA: 4 }], khoa: "Khoa 20/11/2026" },
  ];
  // Series codes of Chinese alternator makers (Nianfeng NFS, Bobig BW, Jet-Power JET, Wintpower WT): such a model is not
  // the Stamford that the column title or page title of the table names ("Stamford UCDI274J" rows above, "with stamford
  // alternator" title): 2026-11-03 regression run showed "NIANFENG NFS5-G (Stamford)", "BW-404B (Stamford)".
  const CN_ALT_CODE = /^(NIANFENG|NFS?\d|BW-?\d|JET\d|WT\d)/i;
  const CONTROLLER = /^(DSE|HGM|IL-|IG-|AMF|COMAP|INTELI|DEEP\s?SEA|SMARTGEN|GU\d|MRS|MEBAY|LXC|BE\d{3})/i;
  // "油机型号" (oil engine model, comler-power) and "动力型号" / "配套动力" (power unit model, kanpor-fuan) name the engine too.
  // "Mesin" is the engine in Indonesian ("| Model | Mesin | Prime (kVA)" over "| PJPS-750 WP2 | Perkins 4006-23TAG2A |",
  // conductorjasa n124 / n125, catalog-bang-r1). Words of a machine translation (kente "Cav Qauv", "Imodeli yeNjini") are
  // not added: those pages are copies of the English one already read.
  const ENGINE_LBL = /engine|发动机|柴油机|引擎|motor\s*model|油机|动力型号|配套动力|\bmesin\b/i;
  const ALT_LBL = /alternator|generator\s*(model|type|brand)|发电机|电球|stamford|leroy|mecc|marathon|engga|alternador/i;
  const STROKE_VAL = /\b(4|four|2|two)[\s-]*(stroke|cycle)|[四二42]\s*冲程/i;
  const GENSET_LBL =/genset|gen-set|generator\s*set|机组/i;
  const PRIME = /prime|\bprp\b|continuous|\bcop\b|常用|主用|liên tục/i;
  // The words that make a figure PRIME (PRP). Continuous / COP is another rating, neither prime nor standby (Khoa 20/11/2026,
  // the rule RATE_OTHER below already has; agg-fuzhou n115-118 "COP (kVA/kW)" and hosem-power n112 "Continuous Power" were
  // read as prime). PRIME above stays for "does the label name some rating" and for the HSMT side.
  const PRIME_RATE = /prime|\bprp\b|常用|主用/i;
  const STANDBY = /standby|stand[\s-]by|\besp\b|\bltp\b|backup|备用|dự phòng|max(imum)?\s*power/i;
  // The standby words WITHOUT "Maximum power" (doc-hz-gtl, 25/11/2026): "Maximum Power (kw) | 24.5 | 24.2" under the engine's model row is the engine's (gtl-power n105).
  const STANDBY_NAMED = /standby|stand[\s-]by|\besp\b|\bltp\b|backup|备用|dự phòng/i;
  const MAX_POWER = /max(imum)?\s*power/i;
  // Engine makes from outside China (Khoa, 2026-10-29: "Xuất xứ: Trung Quốc" in Gợi ý cấu hình leaves them out).
  // A foreign make built under licence in China (Dongfeng / Chongqing Cummins...) still counts as foreign.
  const FOREIGN_ENGINE = new Set(["Cummins", "Perkins", "Baudouin", "Deutz", "Volvo Penta", "MTU", "Mitsubishi", "Doosan", "Hyundai",
    "Kubota", "Yanmar", "Isuzu", "Scania", "John Deere", "Daewoo", "MWM", "Kohler", "Lister Petter", "Honda",
    "Caterpillar", "FPT", "MAN", "Detroit Diesel"]);
  // Model codes of foreign series, for a row that does not name the make.
  const FOREIGN_MODEL = [
    [/^(4BTA?|6BTA?A?|6CTA?A?|6LTAA?|NTA?A?855|KTA?A?19|KTA?38|KTA?50|QS[BKLMNTXZ]|VTA?28|[46]?B\d\.\d|L\d{1,2}(\.\d)?CS|6TAA?\d\.\d)/i, "Cummins"],
    [/^(403[A-D]?|404[A-D]?|1103[A-D]|1104[A-D]|1106[A-D]|1204[A-F]|1206[A-F]|1506[A-D]|1706[A-D]|1806[A-D]|2206[A-D]|2506[A-D]|2806[A-D]|400[68]|4012|4016)-/i, "Perkins"],
    [/^(400[68]|4012|4016)-?\d*T[A-Z]*G/i, "Perkins"],
    // Deutz / MWM designs (BF..M1015, TBD234 / 604 / 620) count as foreign even when built under licence in China.
    [/^(BF\d?[46LM]\d{3,4}|F[2-8]L\d{3}|TCD\d|TBD(234|604|620|62O|314))/i, "Deutz"],
    [/^S\d{1,2}R\d?-/i, "Mitsubishi"], [/^\d?TNV\d/i, "Yanmar"], [/^(D(1005|1105|1305|1703|2203|2403)|V(1505|2003|2203|2403|3300|3600|3800))\b/i, "Kubota"],
    // TWD too (TWD1645GE, TWD1744GE: Volvo Penta's twin-turbo gensets engines), never a bare "WD" (Weichai WD615, Wudong).
    [/^(T?AD|TWD)\d{3,4}/i, "Volvo Penta"], [/^\d{1,2}V\d{4}/i, "MTU"], [/^\d{1,2}M\d{2}/i, "Baudouin"],
    [/^D?(E|D)(08|26|28|32)\d{2}[A-Z]/, "MAN"], [/^(NEF\d|CURSOR|C(87|10|13|16)\s?TE|N(45|67)\s?[A-Z])/i, "FPT"],
    [/^(CAT\s?C\d|35(08|12|16)\b|3412\b|C(15|18|27|32)\b)/i, "Caterpillar"], [/^(DB58|P0?86TI|P1(26|58|80)|P222|DP(086|126|158|180|222))/i, "Doosan"],
    [/^(6|8|12|16)V(71|92|149)\b/i, "Detroit Diesel"],
  ];
  // Well-known model codes of Chinese engines, counted as a stated make when the row does not name it
  // (Khoa, 2026-10-29). Foreign codes win: an engine matching both counts as foreign.
  const CN_MODEL = [
    [/^YC\d/i, "Yuchai"], [/^(WP\d|WD(10|12|615)\b|WHM|CW\d{0,2}V?\d{3}Z)/i, "Weichai"],
    [/^(SC\d{1,2}[A-Z]|SC\d{2}W|[46]135|12V135|G128)/i, "SDEC"], [/^[A-Z]?\d{1,2}V190|^\d?190Z/i, "Jichai"], [/^\d300[A-Z]/i, "Zichai"],
    [/^(YND?\d{3}[A-Z]|YD\d{3,4}|Y\d{3,4}[A-Z])/i, "Yangdong"], [/^(YN\d{2}|D\d{2}TCIF)/i, "Yunnei"], [/^N4\d{3}/i, "Quanchai"],
    [/^(R[46]1\d{2}|ZH4\d{3})/i, "Ricardo"], [/^LR\d[A-Z]/i, "YTO"], [/^(FAW\s|CA\d?D[FLMN]\d|4DX2\d)/i, "FAWDE"],
    [/^HC\d{1,2}V\d{3}/i, "Henan Diesel"], [/^KH(\d|K|N)/i, "Kaihua"],
    // Generic Chinese series: 4100–6113 multi-cylinder, 485–498 small, 178F–198F single-cylinder, 2V88–2V100 twins.
    [/^[A-Z]{0,3}[46]1(00|02|05|08|10|13)[A-Z]/i, "Trung Quốc"], [/^[A-Z]{0,3}[34](80|85|90|93|95|98)[A-Z]/i, "Trung Quốc"],
    [/^[A-Z]{0,3}1[1789]\d{1,2}F/i, "Trung Quốc"], [/^[A-Z]{0,3}2V(80|88|92F|95|100)/i, "Trung Quốc"],
  ];
  // Makes never counted in a group (G7 / G20 / EU), whatever their country (Khoa, 2026-11-11: "loại Deutz ra khỏi G7";
  // the Deutz engines the suppliers offer are licence builds in China: HC12V132, TBD234, TBD620).
  const NO_GROUP = new Set(["Deutz"]);
  // Country of each foreign engine make, for Xuất xứ G7 / G20 in Gợi ý cấu hình and the supplier country filter
  // (Khoa, 2026-11-02). G20 here is its member countries other than China (Khoa: "trừ Trung Quốc"), not the EU.
  const ENGINE_COUNTRY = { Cummins: "US", Perkins: "GB", Baudouin: "FR", Deutz: "DE", "Volvo Penta": "SE", MTU: "DE", Mitsubishi: "JP",
    Doosan: "KR", Hyundai: "KR", Kubota: "JP", Yanmar: "JP", Isuzu: "JP", Scania: "SE", "John Deere": "US", Daewoo: "KR", MWM: "DE",
    Kohler: "US", "Lister Petter": "GB", Honda: "JP", Caterpillar: "US", FPT: "IT", MAN: "DE", "Detroit Diesel": "US" };
  // Nước thương hiệu của tên hãng MODEL_MAKES ngoài ENGINE_BRANDS / ALT_BRANDS (Khoa 08/12/2026: PR riêng sau #1369). Mỗi mục
  // [phần "e" | "a", tên đúng chữ MODEL_MAKES, nước, nguồn, câu nguyên văn[]]: nguồn là trang CHÍNH THỨC của hãng (giới thiệu /
  // trụ sở / pháp lý), hoặc tệp đã lưu `sources/<id>/<n>.md` mà URL là trang của chính hãng (test kiểm câu có trong tệp), hoặc
  // URL đọc ngày 08/12/2026. Chỉ cho mục MODEL_MAKES có `origin` (không mở nhận diện tên hãng trong chữ nguồn như ENGINE_BRANDS).
  // Không có nguồn thì không có mục: Kaipu (凯普; kpengine.com trả 403) và ba nhãn riêng của NCC (康姆勒, RAYWIN, Kingway).
  const MAKE_ORIGIN = [
    ["e", "Briggs & Stratton", "US", "https://www.briggsandstratton.com/en-us/about-briggs-and-stratton",
      ["Briggs & Stratton, headquartered in Milwaukee, Wisconsin, provides innovative products and diverse power solutions to help people get work done."]],
    ["e", "Chongqing Camel Power Machinery Co., Ltd", "CN", "sources/cameo-power/1.md",
      ["Chongqing Camel Power Machinery Co., Ltd., located in Beibei, Chongqing", "No. 57, Tongyuan Road, Caijiagang Town, Beibei District, Chongqing, China"]],
    ["e", "Hatz", "DE", "https://hatz.com/en-global/imprint", ["Motorenfabrik Hatz GmbH & Co. KG", "94099 Ruhstorf a. d. Rott", "Germany"]],
    ["e", "Huafeng", "CN", "sources/power-hf/2.md", ["华丰动力股份有限公司前身创始于1920年，原名为潍县华丰机器厂，是中国最早生产柴油发动机的厂家之一", "安丘地址：山东省潍坊市安丘经济开发区汶水路78号"]],
    ["e", "JCB", "GB", "https://www.jcb.com/en-GB/explore/corporate/legal-notice/",
      ["JCB Sales Ltd", "The Site is controlled and operated by us from the United Kingdom and complies with, and shall be governed by, English law."]],
    ["e", "Jenbacher", "AT", "https://www.jenbacher.com/en/imprint/", ["INNIO Jenbacher GmbH & Co OG", "Achenseestrasse 1-3, 6200 Jenbach, Austria"]],
    ["e", "VM Motori", "IT", "sources/vm-motori/2001.md", ["44042 Cento (FE)", "Italy"]],
    ["e", "Wartsila", "FI", "https://www.wartsila.com/contact", ["Wärtsilä Corporation", "FI-00180 Helsinki", "Finland"]],
    ["e", "Wuxi Huayuan Kama Engine Co., Ltd.", "CN", "sources/hykama-wuxi/2.md", ["无锡华源凯马发动机有限公司成立于2004年9月27日", "公司地处风景秀美的太湖之滨——无锡", "地址：无锡市惠山区阳山镇丁庄路88号"]],
    ["e", "Xinchai", "CN", "https://www.xinchaipower.com/aboutus.html", ["版权所有©2020浙江新柴股份有限公司版权所有", "公司地址：浙江省新昌县新昌大道西路888号"]],
    ["e", "Yunnei", "CN", "sources/yunnei-power/2.md", ["昆明云内动力股份有限公司成立于1999年", "公司是中国汽车零部件发动机行业龙头企业"]],
    ["e", "无锡动力", "CN", "sources/wudong-wuxi/1.md", ["地址：中国江苏省无锡市锡山经济开发区胶阳路2721号"]],
    ["e", "河南柴油机重工有限责任公司", "CN", "sources/hnd-henan/1.md", ["河南柴油机重工有限责任公司", "公司地址：河南省洛阳市中州西路173号"]],
    ["e", "潍坊市长松柴油机有限责任公司", "CN", "sources/changsong-weifang/1.md", ["地址： 山东省潍坊市寒亭区潍石路二十五公里处北侧"]],
    ["a", "Agestar", "CN", "sources/agestar/1.md", ["No.707, Xueyuan Road, Wangjiling Industrial Zone,Fuan,Fujian,China"]],
    ["a", "Easternlion", "CN", "sources/eastern-lion-fuan/1.md", ["No.36, XiaYang, BanZhong Industry Area, Fuan, Fujian, China"]],
    ["a", "Keliang", "CN", "sources/keliang-fuan/1.md", ["Fuan, Fujian, China"]],
    ["a", "Kwise", "CN", "https://kwisegenerator.com/about/",
      ["FUJIAN KWISE GENERATOR CO.,LTD", "Fuzhou, Fujian, China", "Kwise office headquartered in the Fuzhou High-tech Zone Bang Bang Wealth Center."]],
    ["a", "Nenjo", "CN", "sources/nenjo-generator/2.md", ["Wuqiao Industrial Park, Jiangdu District, Yangzhou City, Jiangsu Province, China."]],
    ["a", "Nianfeng", "CN", "https://www.zgnfmotor.com/", ["Copyright © 年丰（福建）电机有限公司", "公司地址：福建省福安市铁湖工业区金信路20号"]],
    ["a", "Shangyan", "CN", "sources/shangyan-jiangsu/1.md", ["founded in 1993 as a professional Chinese name"]],
    ["a", "Werna", "CN", "http://www.werna.cn/", ["无锡威而纳电机有限公司 All Right Reserved.", "地址：无锡市锡山经济开发区"]],
  ];
  for (const [part, n, c] of MAKE_ORIGIN) if (part === "e" && c !== "CN") { FOREIGN_ENGINE.add(n); ENGINE_COUNTRY[n] = c; }
  const COUNTRY_GROUP = { g7: ["US", "GB", "DE", "FR", "IT", "JP", "CA"],
    g20: ["AR", "AU", "BR", "CA", "FR", "DE", "IN", "ID", "IT", "JP", "MX", "RU", "SA", "ZA", "KR", "TR", "GB", "US"] };
  // "G7, EU" / "G20 hoặc EU" in the HSMT (Khoa, 2026-11-10: "mở luôn cho EU nếu yêu cầu cho phép EU"): the group and
  // the 27 EU members (Volvo Penta, Scania; Himoinsa in Spain, ComAp in Czechia). Only read from the HSMT, never a
  // choice on the web.
  const EU = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE"];
  for (const g of ["g7", "g20"]) COUNTRY_GROUP[g + "eu"] = [...new Set([...COUNTRY_GROUP[g], ...EU])];
  // "other" (a foreign make), "cn" (only Chinese makes) or null (the sources do not say).
  function engineOrigin(names, model) {
    const m = String(model || "").trim(), foreign = FOREIGN_MODEL.filter(([re]) => re.test(m)).map(([, n]) => n);
    const all = [...names, ...foreign, ...(foreign.length ? [] : CN_MODEL.filter(([re]) => re.test(m)).map(([, n]) => n))];
    if (all.some((n) => FOREIGN_ENGINE.has(n))) return "other";
    return all.length ? "cn" : null;
  }

  // Other figures a row gives, read by the label of its column or line. Label and value are kept as the source
  // writes them; the key only groups them. scope: what the figure is about (engine, alternator, or the genset).
  // Order matters: the first label that fits wins ("fuel tank" before "fuel", "cylinder bore" before "cylinder").
  // Each entry: key, scope, Vietnamese name, label pattern, labels to leave out, and the shape a value must have
  // (a value of another shape means the column did not line up with its title).
  // A cooling value names a medium or says "cooled" ("ATS auto load transfer screen" from a shifted column is not one).
  const COOL = /water|liquid|wasser|radiator|glycol|coolant|cool|air[\s/-]*(to|water|air)|oil\s*to\s*air|[水风油液]冷|冷却|fan\b/i;
  // A volume (oil, coolant) is not a "2920*930*1810" size: a walk along a row whose header has fewer titles than the row has cells
  // lays "Coolant capacity" over the size cell (victory-generator n112).
  const SIZE3 = "\\d\\s*[*×xX]\\s*\\d+\\s*[*×xX]\\s*\\d";
  const NO_SIZE_NUM_FIRST = new RegExp(`^(?![\\s\\S]*${SIZE3})\\d`), NO_SIZE_ANY_NUM = new RegExp(`^(?![\\s\\S]*${SIZE3})[\\s\\S]*\\d`);
  // A bore × stroke value. The first shape is the one read before 01/12/2026. Then (duong-kinh-hanh-trinh-2, Khoa 01/12/2026 câu 2, 3):
  // a pair in inches with the unit written in the cell ("5.67 x 6.5 in", hipower; spec-norm converts it with mm_from_in), and a pair in
  // mm with the same pair in inches in brackets ("87.0 x 92.4 (3.43 x 3.64)" under "mm (in.)", kubota; "110 mm / 132 mm (4,33in / 5,20in)",
  // agco; spec-norm reads the mm part as written, no conversion). Kept verbatim: spec-norm decides the unit from the cell, label, unit cell.
  const BORE_TWO_UNIT = /^mm\s*\(\s*in\.?\s*\)$/i;
  const BORE_VALUE = new RegExp([
    String.raw`^\d+(\.\d+)?(\s*(mm)?\s*[*×xX/]\s*\d+(\.\d+)?)?\s*[(（]?(mm)?[)）]?$`,
    String.raw`^\d+(\.\d+)?\s*[*×xX]\s*\d+(\.\d+)?\s*(in|inch|inches)\.?$`,
    String.raw`^\d+(\.\d+)?\s*(mm)?\s*[*×xX/]\s*\d+(\.\d+)?\s*(mm)?\s*[(（]\s*\d+([.,]\d+)?\s*(in)?\s*[*×xX/]\s*\d+([.,]\d+)?\s*(in)?\s*[)）]$`,
  ].join("|"), "i");
  const N = /\d/, TXT = /[a-z一-鿿]{3}/i, BY = /\d\s*[*×xX/]\s*\d/;
  // A fuel figure: "35L/h", "199g/KW.h", "0.191", "31,5".
  const FUEL_OK = /^[≤<~≈]?\s*\d[\d.,\s/~-]*\s*(l\s*\/\s*h(r|our)?|l\s*\/\s*jam|lph|g\/kw\.?h|g\/\(kw\.?h\)|g\/kwh|kg\/kw\w*[·.-]?h\w*|l|g|kg\/h|m³\/h|m3\/h|nm3\/h|nm³\/h|litres?\/h(our)?|gal\/h)?\s*$/i, NOT_FUEL = /lub|oil\s*consum|air\s*consum|fan|run(ning)?\s*(time|hours?)/i;
  // `fuel` is the consumption at 100% load: a label naming another load (25%, 70%, 110%, 1/4, "25/50/75/100%") is not it.
  // 75% and 50% are the keys above.
  const OTHER_LOAD = /(?<![\d.])(?!(?:100|75|50)(?![\d.])\s*%)\d{1,3}(?:\.\d+)?\s*%|(?<![\d.])1\s*\/\s*4(?!\d)|¼|25\s*\/\s*50/;
  const NOT_FUEL_100 = new RegExp(`${NOT_FUEL.source}|${OTHER_LOAD.source}`, "i");
  const SPECS = [
    ["tank", "genset", "Bình nhiên liệu", /fuel\s*tank|fuel\s*capacity|tank\s*capacity|油箱/i, /run(ning)?\s*(time|hours?)/i, N],
    // Part loads first: "75%Prime", "75% load(Prime power)", "Fuel consumption75% (of the Prime Power)", "Fuel @75% (L/h)",
    // "75 % Load" (a column title), "75%负载油耗", "3/4 load" (2026-11-09).
    ["fuel75", "genset", "Tiêu hao nhiên liệu 75% tải", /(75\s*%|3\/4)\s*(load|prime|prp|功率|负载|\(?\s*of\s*(the\s*)?prime)|(consum|fuel|油耗|tiêu hao)[^|]{0,40}?(75\s*%|3\/4\s*(load|prp))|@\s*75\s*%|\bbbm\b[^|]{0,20}?75\s*%/i, NOT_FUEL, FUEL_OK],
    ["fuel50", "genset", "Tiêu hao nhiên liệu 50% tải", /(50\s*%|1\/2)\s*(load|prime|prp|功率|负载|\(?\s*of\s*(the\s*)?prime)|(consum|fuel|油耗|tiêu hao)[^|]{0,40}?(50\s*%|1\/2\s*(load|prp))|@\s*50\s*%|\bbbm\b[^|]{0,20}?50\s*%/i, NOT_FUEL, FUEL_OK],
    ["fuel", "genset", "Tiêu hao nhiên liệu", /consum|cons\.|\bcons\b|fuel\s*(rate|usage|efficien)|油耗|耗油|燃油消耗|燃油率|燃气消耗|tiêu hao|100\s*%\s*(load|prime|prp|功率|负载)|\bbbm\b[^|]{0,20}?100\s*%/i, NOT_FUEL_100, FUEL_OK],
    ["noise", "genset", "Độ ồn", /noise|sound\s*(level|pressure)|噪音|噪声|độ ồn|\bdb\(?a?\)?\b/i, null, /(^|\D)([4-9]\d|1[01]\d)(?!\d)/],
    ["dims", "genset", "Kích thước", /dimen|dimention|overall\s*(size|l)|\bsize\b|l\s*[x×*]\s*[wm]\s*[x×*]\s*h|尺寸|kích thước/i, /engine\s*(size|dimen)|motor\s*(size|dimen)|(发动机|柴油机)\s*尺寸/i, BY],
    ["weight", "genset", "Khối lượng", /weigh|重量|毛重|khối lượng|trọng lượng|^\s*kgs?\s*(\(|$)/i, null, /^[≈~]?\s*\d/],
    ["runtime", "genset", "Chạy liên tục", /continuous\s*(run|work)|run(ning)?\s*(time|hours?)/i, null, N],
    // Site conditions of the set (buoc-4-h, 25/11/2026; field genset.ambient "Nhiệt độ môi trường, độ cao"): ambient temperature and
    // altitude as written ("≤40 ℃", "≤1000m", "-15℃～45℃"). Not the radiator's design ambient ("Ambient capacity of radiator"), a start
    // aid ("Min Ambient for Unaided Start"), storage, a derating table, an engine's coolant limit ("Max. allowable operating
      // temperature | ℃ | 103") nor the German "Höhe" (a height). "Operating temperature" (Khoa 25/11/2026: the set's, atlas-copco): specKeyOf
    // lets it past its "…rating…" block (opeRATING) only when the label STARTS with it; a controller's range (Deep Sea, ComAp) stays out
    // because a controller's datasheet gives no engine / alternator record.
    ["ambient", "genset", "Nhiệt độ môi trường, độ cao", /ambient\s*(air\s*)?temp|^\s*ambient\s*[:：]?\s*$|环境温度|altitude|海拔(要求|高度)|^\s*operating\s*temp/i, /radiator|capacity|start|storage|setting|derat|修正|allowable|noise|engine|coolant|turbo|after\s*-?cool|display|location|controller|sensor/i, /\d/],
    // Overload capability of the set (buoc-4-h; field genset.overload): "1.5倍2分钟", "过载 10%一小时", "110% 1h". A protection, a timeout,
    // an alarm, an ANSI code ("Overload | 32") or "overload power (kW)" (a power column) is not it.
    // Output breaker, battery, standards of the set (buoc-4-h, điều phối 25/11/2026; fields genset.breaker / battery / standards). Values as
    // written, never derived. breaker: "4-Pole", "3 Pole MCCB", "ABB,Chint,etc" (not a protection code "52", a failure / position / count
    // line of a controller, nor "Circuit Breaker Rated Current (A) | 3200"). battery: a capacity or a count ("60×2" Ah, "30AH", "2"); a
    // battery VOLTAGE is the electrical system's (engine.electrical_vdc, PR #1246) and a charger / alarm / terminal line is not it.
    // standards: a code of a standard or a mark written ("ISO8528", "CSA C22.2 No. 100:14", "CE"); a bare "Standard" (standard equipment) is not.
    ["breaker", "genset", "Áp-tô-mát đầu ra", /^\s*(ac\s*)?(circuit\s*)?breakers?\s*(model|type)?\s*[:：]?\s*$|^\s*(mccb|acb)\s*[:：]?\s*$|断路器|空气开关/i, /current|failure|fail|position|status|close|open|trip|control|setting|symbol|counter|input|output|kit|upgrade|auto\s*start/i, /pole|极|mccb|acb|abb|schneider|chint|正泰|德力西|siemens|legrand|\bls\b|mitsubishi|\d\s*a\b|\d\s*p\b|^[a-z]{1,4}\d{2,4}[a-z]?\s*-\s*[a-z]?\d{1,4}[a-z]?$/i],
    ["battery", "genset", "Ắc quy", /^\s*batter(y|ies)\s*(capacity|qty|quantity|type)?\s*[:：]?\s*$|number\s*of\s*batter|^\s*(蓄电池|电瓶)(容量|规格|数量)?\s*$/i, /volt|charg|alarm|under|over|negative|positive|monitor|recommend|port|pin/i, /\d\s*(a\s?h|a\.h|安时)\b|\d\s*[×x*]\s*\d|^\s*\d{1,2}\s*$/i],
    ["standards", "genset", "Tiêu chuẩn, chứng nhận", /^\s*(standards|certifications?|certificates?|compl(y|ies|iance)\s*with|执行标准|产品标准|认证)\s*[:：]?\s*$/i, null, /\biso\s?-?\d|\biec\s?\d|\ben\s?\d|\bgb\s?\/?\s?t?\s?\d|\bbs\s?\d|\bce\b|\bcsa\b|\bul\s?\d|\bnema\b|\bdin\b|\bvde\b|\bjis\b|\bas\s?\d|\bccs\b|\bepa\b|\bcarb\b/i],
    ["overload", "genset", "Khả năng quá tải", /overload\s*(capa\w*|capabil\w*|ability)|过载能力|^\s*overload\s*[:：]?\s*$/i, /protect|timeout|alarm|trip|relay|action|measur|current|power|功率|load\s*shed|保护/i, /\d\s*(%|％|倍)|\d\s*(h|hrs?|hours?|min|mins?|minutes?|s|sec|seconds?|小时|分钟|秒)\b|\d\s*(小时|分钟|秒)/i],
    ["bore", "engine", "Đường kính × hành trình", /bore|stroke|storke|strock|cylinder\s*diameter|缸径|行程/i, null, BORE_VALUE],
    ["disp", "engine", "Dung tích xi lanh", /displace|swept|\bdisp\b|排量|排气量/i, null, /^\d+([.,]\d+)?\s*(l|ltr|litres?|cc|ml)?$/i],
    ["cyl", "engine", "Số xi lanh", /cylinder|^cyl|^cil|气缸|缸数/i, /air\s*flow/i, /^(\d{1,2}|\d{1,2}\s*[-–]?\s*(l|v|in\s*-?\s*line|cyl\w*)\b.*|\d{1,2}\s*缸.*|[lv]\s?-?\d{1,2}|in-?line.*|vertical.*|v-?type.*)$/i],
    // ^ "6 in line" / "6in line" (longkai, xinhengxin), "12缸V型水冷" (lees): a count before the layout (bo-doc-tieu-hao).
    ["compr", "engine", "Tỉ số nén", /compression|压缩比/i, null, /^(?!\d+\s+\.\d)(?:[\s\S]*\d\s*[:：]\s*1|\d+(\.\d+)?$)/],
    ["asp", "engine", "Nạp khí", /aspirat|intake|进气|吸气/i, null, /turbo|natural|aftercool|intercool|增压|自然|ta\b|na\b/i],
    ["gov", "engine", "Điều tốc", /gov|调速/i, null, /electr|mechan|electron|ecu|governor|电子|机械|\bg[123]\b|class/i],
    ["emission", "engine", "Tiêu chuẩn khí thải", /emission|排放/i, null, /^(?![\s\S]*stage(?:[4-9]|[1-9]\d)\b)[\s\S]*(?:stage|tier|euro|epa|non-road|exempt|china|\bgb\b|国[一二三四五ⅡⅢⅣ]|[ⅡⅢⅣ]|\b(ii|iii|iv|v)\b|\bt[1-4]\b)/i],
    // ^ "CHINA STAGE4" … "CHINA STAGE18" (baifa n101, a spreadsheet's fill run counting up from "CHINA STAGE3"): no such
    //   stage; a figure glued to "STAGE" from 4 up is not read (catalog-a; no other value in cn/ is written that way).
    ["coolant", "engine", "Nước làm mát", /coolant|cooling\s*water|water\s*(tank|capacity)/i, /temp|温度|pressure|压力|flow/i, NO_SIZE_NUM_FIRST],
    // Charge-air / piston cooling is not the engine's cooling system ("Air/Air cooling", "Aftercooling", "Charge Air Cooling").
    ["aircool", "engine", "Làm mát khí nạp / piston", /after\s*-?cool|charge\s*air|piston\s*cool|inter\s*-?cool|air\s*\/\s*(air|water)\s*cool|增压空气|活塞冷却/i, null, COOL],
    ["cooling", "engine", "Làm mát",/cooling\s*(system|type|method|mode)?$|冷却方式/i, /air\s*flow|after\s*-?cool|charge\s*air|piston|inter\s*-?cool|air\s*\/|增压空气|活塞/i, COOL],
    ["oil", "engine", "Dầu bôi trơn", /lub|oil\s*(capacity|tank|system|sump|ststem)|机油|润滑油/i, /brand|temp|温度|pressure|压力|consum|消耗|耗率|耗量/i, NO_SIZE_ANY_NUM],
    // Voltage of the engine's electrical (starting) system (buoc-4-d, 25/11/2026): before `start` / `voltage`, which took
    // "Starting voltage" / "Cranking motor voltage" (the figure "DC24V" went to the starting system column). "System voltage" and
    // "Auxiliary voltage" are of the controller or the genset, not the engine's: no key.
    ["elecv", "engine", "Điện áp hệ thống điện", /^(?:engine\s*)?electrical\s*system(?:\s*(?:voltage|\(\s*v(?:dc)?\s*\)))?\s*[:：]?$|(?:starting|starter(?:\s*motor)?|start\s*motor|cranking(?:\s*motor)?|starting\s*batter\w*|motor\s*starter)\s*(?:voltage|volt\.?)\b|^starting\s*system\s*\(\s*volts?\s*\)|(?:起动|启动)(?:机|马达)?电压|电气系统电压/i,
      /alarm|under|over|\blow|high|warn|min|max|range|delay|input|output|auxiliary|charg|time|resist|current|cable|power|stop|fail|battery\s*voltage\s*$/i,
      /^(?:dc\s*|vdc\s*)?(?:6|12|24|36|48)(?:\.0)?\s*(?:v|vdc|v\s*dc|volts?)?(?:\s*dc)?$/i],
    ["start", "engine", "Khởi động", /start|启动方式|起动方式/i, null, /\d\s*v|electric|电/i],
    ["engPower", "engine", "Công suất động cơ", /(engine|gross).*(power|output)|kw\s*\/\s*rpm|kw\/hp|max(imum)?\s*power\s*\(\s*with\s*fan/i, null, /^\d/],
    ["speed", "engine", "Tốc độ quay", /speed|\brpm\b|r\/min|转速/i, /regul|rate\s*\(%\)|over\s*-?\s*speed|超速|torque|扭矩|\d\s*v\s*\/\s*\d+\s*hz/i, /\b(1[05]00|1800|3000|3600|[12]\d{3})\b/],
    // Label of an engine maker's sheet (nhóm A, Khoa 21/11/2026): "Thermodynamic Cycle | Diesel 4 stroke". NOT "Injection System" /
    // "Fuel System": they are COLUMNS of many tables with the maker's own codes ("EUI", "ECR", "m-FIP+e-gov."), and a new key there
    // stops the walk along the row (sdec, sr-genset, jichai lost cylinders, emission, speed). config-bot reads them from the sheet.
    ["engType", "engine", "Kiểu động cơ", /^(diesel\s*)?engine\s*type$|^thermodynamic\s*cycle$|^(?:engine\s*)?cycle$|^(?:no\.?\s*of|number\s*of)\s*(?:stroke|cycle)s?$|^(?:发动机|柴油机)(?:类型|型式)$|^冲程数$/i, null, /stroke|cool|vertical|冲程|\b[24]\s*-?\s*cycle|四冲|二冲/i],
    // Injection system of the engine (buoc-4-d): ONLY the plain labels; "Injection System" / "Fuel System" are COLUMNS of many tables with
    // the maker's own codes ("ECR", "EUI", "Control System"): the key is soft (SOFT_KEYS: an unfit cell does not stop the walk).
    ["fuelsys", "engine", "Hệ thống phun", /^(?:(?:fuel|diesel)\s*)?(?:injection|fuel\s*injection)\s*(?:system|type|method|mode)?\s*[:：]?$|^fuel\s*system\s*[:：]?$|^type\s*of\s*(?:fuel\s*)?injection(?:\s*system)?$|^high\s*-?\s*pressure\s*fuel\s*injection$|^燃油(?:喷射)?(?:系统|方式)$|^燃油喷射(?:方式|系统)$|^喷油方式$|^供油方式$/i, null,
      /^(?![\s\S]*(?:\bl\s*\/\s*h|\bkg\b|\d\s*%|\bkpa\b|consum|control\s*system|\bflow\b|\bhead\b))[\s\S]*(?:common\s*-?\s*rail|共轨|unit\s*(?:injector|pump)|electronic(?:ally)?\s*(?:controlled\s*)?unit|\beui\b|单体|直列泵|in\s*-?\s*line\s*(?:fuel\s*)?(?:injection\s*)?pump|直列式|rotary\s*pump|distributor|\bpt\s*(?:fuel|system|pump)|pt燃油泵|cummins\s*pt|direct\s*injection|indirect\s*injection|\bdirect\b|\bindirect\b|直喷|间接|mono\s*-?\s*block|单体泵|mechanical\s*(?:fuel\s*)?(?:injection|pump)|electronic\s*(?:fuel\s*)?injection|电控|机械式)/i],
    // ^ A cell that only names the aspiration ("Turbocharged": jet-power n125, an "Engine type" title over "No. of Cylinder |
    //   Aspirated") or only the cylinders ("6 cylinder in line", yihua n106) is no engine type (L1-B4 / B5, 24/11/2026).
    // Alternator labels of PR C (buoc-4-c, 24/11/2026). They stand before `excit` / `vreg` / `thd` / `phase` / `current`, which took
    // these labels wrongly (Wires → phase, AVR → vreg / excit, short-circuit current → current): the first pattern that matches wins.
    ["poles", "alternator", "Số cực", /\bpoles?\b|极数|磁极数/i, /phase|相|breaker|mccb|switch|shoe|piece|cylinder|断路|开关/i, /^\d{1,2}(\s*(poles?|极))?$/i],
    ["bearing", "alternator", "Ổ đỡ", /bearing|轴承/i, /drive|\bnde?\b|lubric|grease|润滑|驱动|temp|life|寿命|main|crank|con(?:necting)?\s*rod|\bcam|thrust|brand|品牌|make|code|model|part|曲轴|连杆|凸轮/i, /^(?:[12](?:\s*bearings?)?|(?:single|double|two|one)(?:[\s-]*bearings?)?|[单双]\s*(?:轴承|支承|支撑)|[一二两]个?轴承)$/i],
    ["wires", "alternator", "Số đầu dây", /^(?:(?:no|number|numbers)\.?\s*of\s*)?(?:wires?|leads?)\s*[:：]?$|引出线|出线数/i, null, /^\d{1,2}(\s*(wires?|leads?|线))?(\s+or\s+\d{1,2})?$/i],
    // "Voltage regulator" = the AVR (its type), not the voltage regulation % (`vreg`: "Voltage regulation"). A figure with a % / V / kV,
    // "Yes" / "No" / a bare number is no AVR type; a value that is only an excitation word ("SHUNT" under an "AVR" column of a table
    // whose cells are excitation systems) is not read as an AVR (L1, PR C). The bare label "AVR" stays `excit` as before (its cells
    // are mixed: "SHUNT" x18, "R150", "±3 kV"; a saved check quotes "| AVR | SHUNT" as the excitation evidence).
    ["avr", "alternator", "Loại AVR", /\bavr\b|a\.v\.r\.?|voltage\s*regulator|调压器|调压装置/i, /^\s*avr\s*[:：]?\s*$|regulation|accuracy|stab|steady|调压方式|调压率|governor|\bctrl\b|control|output|protect|power|digital|analog|external|built|\bslot\b|\bcard\b|input|\btime\b|ratio|range|bias|\bpid\b|-avr\b|\bavr\s*-|calibrat|sensing|wave|调压时间|brand|make|品牌|厂家/i,
      /^(?![\s\S]*(?:[%％±]|\d\s*k?v\b|\bv\s*dc\b|\bvdc\b|\bvac\b))(?!\s*(?:yes|no|y|n|●|○|-|—)\s*$)(?!\s*(?:shunt|arep|pmg|brushless|self[\s-]*excit\w*|separately\s*excited|aux\w*\s*winding)\s*$)(?!\s*[\d.,]+\s*$)[\s\S]*[a-z一-鿿]/i],
    // Sustained short-circuit current / capacity (Khoa 24/11/2026 (1)): "Short circuit ratio" (SCR, 1/Xd) is another quantity and has
    // no key; a protection / breaker / curve is not the alternator's.
    ["scirc", "alternator", "Dòng ngắn mạch duy trì", /sustained\s*short|short\s*-?\s*circuit\s*(capacity|current|capability|ability|rating)|短路(电流|能力|容量)|corto\s*circuito/i, /ratio|protect|curve|breaking|making|\bscr\b|\bpeak\b|比|保护|分断|峰值|relay|trip|breaker|\bcb\b|mccb/i, /\d/],
    ["pitch", "alternator", "Bước quấn dây", /winding\s*pitch|pitch\s*of\s*(the\s*)?winding|绕组节距|节距/i, null, /^\d+\s*\/\s*\d+$|^\d+(\.\d+)?\s*%$|^\d+(\.\d+)?$/],
    ["overspeed", "alternator", "Tốc độ vượt", /over\s*-?\s*speed|超速/i, /relay|protect|alarm|delay|trip|threshold|stop|shutdown|nominal|frequency|\bfreq|\+|保护|报警|停机|延时/i, /^(?:\d{1,2},\d{3}|\d{3,4})(?:\s*(?:rpm|r\.?\s*p\.?\s*m\.?|rev\.?\s*\/\s*min|r\s*\/\s*min|min\s*-1|转\s*\/\s*分|转))?\.?$/i],
    // Alternator cooling air only: the engine / radiator / combustion air flows are other quantities.
    ["airflow", "alternator", "Lưu lượng gió làm mát", /(alternator|generator|alt\.?)\s*(cooling\s*)?(fan\s*)?air\s*-?\s*(flow|volume)|cooling\s*air\s*-?\s*(flow|volume)|发电机.*(风量|冷却空气)/i, /engine|radiator|combustion|intake|restriction|external|exhaust|resist|pressure|发动机|散热|水箱|进气/i, /\d/],
    // Telephone factors: THF in % ("＜2%", "THF<2%"), TIF a figure; "Telephone Interference | THF<2% | TIF<50" is two cells of one row.
    ["thf", "alternator", "THF", /\bthf\b|telephone\s*harmonic|电话谐波|fattore\s*armonico\s*telefonico/i, null, /\d/],
    ["tif", "alternator", "TIF", /\btif\b|telephone\s*influence|电话影响/i, null, /\d/],
    // Alternator type as written (buoc-4-h, 25/11/2026; field alternator.type "Kiểu (không chổi than, tự kích)"): "Brushless, Self-Exciting",
    // "无刷三相交流同步发电机". The label names the alternator ("Alternator type", "电机类型"); a bare "Type" / "类型" does not (35 NCC write
    // it for the engine, the canopy, the genset). A cell that is a model ("ECP32 2S4 C", endress) or a genset kind ("Silent Gasoline
    // Generator", slong "Generator type") names no type: the value must name brushless / excitation / synchronous. Kept as text in this
    // field only: brushless / excitation are not derived from it (they are read from their own labels).
    // Altitude of the alternator (field alternator.altitude): no label pattern of its own. A label `ambient` takes ("Altitude Requirement")
    // becomes this key only when a label sheet writes it under the alternator's heading (`partKey`, buoc-4-h): huali n2008 "Alternator" …
    // "| Altitude Requirement | ≤ 1000 m"; the same words in the set's part (huali n2005 "Reference Site Altitude") stay the set's.
    ["altitude", "alternator", "Độ cao làm việc", /(?!)/, null, /^[≤<]?\s*\d{1,2},?\d{3}\s*(m|米|meters?|metres?)?\.?$/i],
    // Same way (no label pattern, only `partKey` under a part heading; Khoa 25/11/2026 thêm): the alternator's ambient temperature and
    // phases, the engine's ambient / altitude. Shapes as the set's `ambient` / `phase`.
    ["altAmbient", "alternator", "Nhiệt độ môi trường (đầu phát)", /(?!)/, null, /\d/],
    ["altPhase", "alternator", "Số pha (đầu phát)", /(?!)/, null, /^[13]$|[13]\s*-?\s*(ph|phase|相)|three|single|三相|单相/i],
    ["engAmbient", "engine", "Nhiệt độ môi trường (động cơ)", /(?!)/, null, /\d/],
    ["altOverload", "alternator", "Khả năng quá tải (đầu phát)", /(?!)/, null, /\d\s*(%|％|倍)|\d\s*(h|hrs?|hours?|min|mins?|minutes?|s|sec|seconds?)\b|\d\s*(小时|分钟|秒)/i],
    ["altType", "alternator", "Kiểu đầu phát", /^\s*(alternator|generator)\s*-?\s*type\s*[:：]?\s*$|^\s*type\s*of\s*alternator\s*[:：]?\s*$|alternatortype|电机类型|发电机类型|发电机型式|电机型式/i, null, /brush|self|excit|synchron|permanent|pmg|无刷|有刷|自励|励磁|同步|永磁/i],
    ["eff", "alternator", "Hiệu suất đầu phát", /efficien|效率/i, /fuel|thermal|overall|total|electrical|热效|综合/i, /\d\s*[%％]|^\d{2}(\.\d+)?$/],
    ["insul", "alternator", "Cấp cách điện", /insulat|绝缘/i, null, /\b[bfh]\b|class|级/i],
    ["ip", "alternator", "Cấp bảo vệ", /protection|\bip\b|防护/i, null, /ip\s?\d/i],
    ["excit", "alternator", "Kích từ", /excit|励磁|^\s*avr\s*[:：]?\s*$/i, null, /brush|self|pmg|shunt|arep|separately|自励|永磁|无刷|有刷/i],
    // Not "Telephone harmonic factor (THF)" / TIF: the telephone factors are another figure (all 38 values this key had were THF of shanhua; 24/11/2026).
    ["thd", "alternator", "Méo sóng hài (THD)", /harmonic|\bthd\b|谐波/i, /\bthf\b|\btif\b|telephone|电话/i, /\d\s*[%％]/],
    ["vreg", "alternator", "Ổn định điện áp", /voltage\s*(regul|stab|stead)|调压/i, /time|时间/i, /\d\s*[%％]/i],
    ["freg", "genset", "Ổn định tần số", /frequency\s*(regul|wav|recover|stab)|frequencyrecovery|smooth\s*speed/i, null, /\d\s*[%％s]/i],
    ["current", "genset", "Dòng điện định mức", /rated\s*current|电流/i, /breaker|断路器|空开|短路|short\s*-?\s*circuit/i, /^\d/],
    ["voltage", "genset", "Điện áp", /voltage|电压|điện áp/i, /dc|start|level|type|regul|stab|sudden|warp|dip|transient|drop|偏差|fre\w*\s*\/\s*volt|频率\s*\/\s*电压/i, /^\D{0,3}\d{3}/],
    ["pf", "genset", "Hệ số công suất", /power\s*factor|(?<![a-z])cos(?![a-z])|功率因数/i, null, /0[.,]\d|^1$/],
    ["phase", "genset", "Số pha", /phase|wire|相数/i, null, /^[13]$|[13]\s*-?\s*(ph|phase|相)|\d\s*-?\s*wire|three|single|三相|单相/i],
    ["controller", "genset", "Bộ điều khiển", /^(controller|control\s*(module|panel)|控制器)\s*(model|type|brand)?\s*[:：]?$/i, null, /[a-z]{2,}\s?-?\d{3,}/i],
  ];
  // Trường Khoa duyệt 12/12/2026 (them-truong-chuan; spec-fields.json): khí xả, khí nạp, gió làm mát của động cơ, công suất đề, dòng sạc
  // ắc quy, dải chỉnh điện áp đầu phát. Nhãn khớp HẸP và được xét TRƯỚC mọi mẫu cũ (và trước bộ chặn nhãn "power / capacity" của
  // specKeyOf: "Max Back Pressure at Standby Power"), nên chỉ nhận nhãn mà khoá cũ không đọc ra số. Nhãn khoá cũ đang đọc ra số thì
  // loại khỏi mẫu (giữ y như trước): "Cooling Air Flow" trơn (đầu phát airflow; trừ bảng có dòng "Alternator fan air flow", PLAIN_COOL_AIR),
  // "Starting motor capactiy (V.kw)" (start), 排气量 (dung tích). Không lẫn: khí xả ↔ khí nạp ↔ gió két nước ↔ gió làm mát đầu phát;
  // dải chỉnh ↔ ổn định / dao động điện áp. Khoá MỀM (SOFT_KEYS): ô không đúng dạng thì bỏ khoá, lượt đọc đi tiếp như trước.
  // Giá trị giữ chữ nguồn; spec-norm đọc số + đơn vị nguồn ghi (m³/min, L/s, kPa, mbar, °C, kW, CV, A, %), không quy đổi.
  const FIG = String.raw`[≤<≥>≧≦~≈约]?\s*[±]?\s*\d+(?:[.,]\d+)?`;
  // scfm (gio-scfm-teksan, Khoa duyệt 12/12/2026: hipower "Cooling Air Flow: 28,393 scfm"): kept as written, not taken for cfm.
  const FLOW_U = String.raw`(?:m\s*[3³]\s*\/\s*(?:min|h|hr|s|sec)|l\s*\/\s*(?:s|sec|min)|lit(?:re|er)s?\s*\/\s*(?:s|sec)|s?cfm|kg\s*\/\s*h)`;
  const FLOW_OK = new RegExp(String.raw`^${FIG}\s*${FLOW_U}?\.?\s*(?:[(（]\s*\d+(?:[.,]\d+)?\s*(?:cfm|${FLOW_U})?\s*[)）])?$`, "i");
  const NEW_SPECS = [
    ["exhTemp", "engine", "Nhiệt độ khí xả", /exhaust\s*(?:gas\s*)?temp|排气温度|排烟温度/i, /recircul|after\s*-?\s*treat|fluid|egr|alarm|sensor|detect|enabled|controller|lamp|input|\bain\d|\baif\b|spn|warn|shut|high|left|right|bank|\bsystem\b/i,
      new RegExp(String.raw`^${FIG}(?:\s*\/\s*\d{2,4})?\s*(?:°\s*c|℃|ºc|°)?\s*(?:[(（]\s*(?:℃|°\s*c|\d{2,4}(?:[.,]\d+)?\s*(?:°\s*f)?)\s*[)）])?$`, "i")],
    ["exhFlow", "engine", "Lưu lượng khí xả", /exhaust\s*(?:gas\s*)?(?:mass\s*)?flow|排气流量|排烟(?:流)?量/i, /fluid|rate\b|after\s*-?\s*treat|spn|bellows|restrict|resist|back|pressure|temp/i, FLOW_OK],
    ["backPress", "engine", "Áp suất ngược khí xả cho phép", /back\s*-?\s*pressure|背压|排气阻力/i, /fuel|\boil\b|water|coolant|intake|cleaner|filter|alarm|sensor/i,
      new RegExp(String.raw`^${FIG}\s*(?:kpa|mbar|mm\s*h\s*2\s*o|mm\s*wc|in\.?\s*h\s*2\s*o|in\.?\s*hg|pa|bar)?\s*(?:[(（]\s*(?:kpa|\d+(?:[.,]\d+)?\s*(?:in\.?\s*hg|in\.?\s*h\s*2\s*o|kpa|mbar)?)\s*[)）])?$`, "i")],
    ["intakeAir", "engine", "Lưu lượng khí nạp", /(?:intake|combustion|induction|inlet)\s*air\s*-?\s*(?:flow|volume|consumption|requirement)|air\s*intake\s*flow|进气流量|进气量|燃烧空气(?:流)?量/i, /restrict|resist|temp|pressure|mass\s*flow\s*rate|filter|cleaner|alarm|sensor/i, FLOW_OK],
    ["coolAir", "engine", "Lưu lượng gió làm mát", /radiator\s*(?:cooling\s*)?(?:fan\s*)?air\s*-?\s*(?:flow|volume)|(?:radiator|cooling)\s*fan\s*air\s*-?\s*(?:flow|volume)|^fan\s*air\s*-?\s*flow|散热器风量|水箱风量/i, /alternator|generator|\balt\b|restriction\s*(?:to|on)|resist|pressure|external|available|exhaust|intake|combustion|发电机/i, FLOW_OK],
    ["starterKw", "engine", "Công suất đề", /^(?:starter|starting)\s*(?:motor\s*)?(?:power|output|capacity)\b|^cranking\s*motor\s*(?:power|output)|(?:起动|启动)(?:机|电机|马达)功率/i, /time|delay|relay|battery|direct|\bmax|\(\s*v\s*[-./]\s*kw|voltage|current/i,
      /^\d+(?:[.,]\d+)?\s*(?:kw|cv|hp|ps)?$/i],
    ["chargeA", "engine", "Dòng sạc ắc quy", /charg(?:e|ing)\s*(?:current|amp)|charging\s*voltage\s*\/\s*current|battery\s*charging\s*(?:alternator|system)|^charging\s*alternator|充电电流|充电机电流/i, /time|lamp|fail|remain|threshold|signal|input|terminal|control/i,
      /^(?=[\s\S]{1,30}$)(?:[\s\S]*[\s,/(]|)\d+(?:\.\d+)?\s*a(?:mps?)?\b/i],
    ["vAdjust", "alternator", "Dải chỉnh điện áp", /voltage\s*(?:setting|adjust\w*)\s*range|range\s*of\s*voltage\s*setting|^voltage\s*adjust(?:ment)?\s*[:：]?$|no\s*-?\s*load\s*voltage\s*range|电压(?:整定|调整|调节|设定)范围|调压范围/i, /^(?![\s\S]*(?:电压(?:整定|调整|调节|设定)范围|调压范围))[\s\S]*(?:regulation|regul)|fluctuat|stab|time|input|pwm|analog|measure|pick/i,
      /^(?=[\s\S]{1,40}$)[\s\S]*\d\s*[%％]/],
    // ^ Nhãn hai thứ tiếng mà chữ Hán là DẢI CHỈNH (电压调整范围) còn chữ Anh ghi "regulation" ("电压调整范围： Voltage regulation range | ≥5％",
    //   longhong-foshan n2001-2015): theo chữ Hán, dải chỉnh (sua-3-nhan-thong-so câu 3, Khoa duyệt 12/12/2026; trước đó là `vreg`).
    //   Nhãn chỉ có chữ Anh "Voltage regulation …" giữ `vreg` như cũ.
  ];
  SPECS.push(...NEW_SPECS);
  // Genset fields only a `parts` sheet reader writes (PDF câu 8 PR 2, Khoa 13/12/2026: "đọc thêm … loại máy …, cấp ISO 8528 khi tờ
  // ghi nguyên văn"): the label pattern matches NOTHING, so no table of any supplier gives these keys by its labels; a sheet reader
  // (SHEET_PICK) pushes them from the lines it knows. gsType (genset.genset_type): the build words the sheet writes ("OPEN + SILENT",
  // "open type", "Soundproof Type", "Open", "Silent", "开式"), not an option list ("◇ 拖车式", "Trailer type" under options).
  // iso8528 (genset.iso8528_class): "根据ISO 8528-5，发电机组符合G3" → "G3". Brand, place of making, load step: no sheet of PDF đợt 1
  // writes them as the set's (company names, e-mails, "突加" = transient dip at load ON, not a load step %): no key.
  const NEVER = /(?!)/;
  SPECS.push(["gsType", "genset", "Loại máy", NEVER, null, /^[^\d|]{2,40}$/], ["iso8528", "genset", "Cấp ISO 8528-5", NEVER, null, /^G[1-4]$/]);
  const NEW_KEYS = new Set(NEW_SPECS.map(([k]) => k));
  // Ô CHỈ ghi đơn vị của khoá mới ở bảng nhãn ("| Exhaust Gas Flow: Prime | m³/min (cfm) | 193 (6816)", "| Cooling Fan Air Flow | m3/min | 130",
  // "| Maximum Allowable Back Pressure: | kPa (in Hg) | 6 (1.8)"): không là giá trị, giữ ở `unitCell` cho spec-norm (chỉ khoá mới; UNIT_CELL cũ giữ nguyên).
  const NEW_U = String.raw`(?:m\s*[3³]\s*\/\s*(?:min|h|hr|s|sec)|l\s*\/\s*(?:s|sec|min)|cfm|kpa|mbar|pa|bar|mm\s*h\s*2\s*o|in\.?\s*h\s*2\s*o|in\.?\s*hg|°\s*[cf]|℃|ºc|kw|a|%)`;
  const NEW_UNIT_CELL = new RegExp(String.raw`^[(（]?\s*${NEW_U}\s*(?:[(（]\s*${NEW_U}\s*[)）])?\s*[)）]?$`, "i");
  const newUnitCell = (sk, v) => NEW_KEYS.has(sk) && NEW_UNIT_CELL.test(String(v || "").trim());
  // Khoá mới có điều kiện mức công suất: hai dòng cùng khoá mà nhãn ghi HAI mức khác nhau ("Exhaust Gas Temperature: Prime" / "…: Standby",
  // genlitec) là hai giá trị, không phải "ghi hai lần". Không ghi mức / cùng mức thì như mọi khoá (dòng đầu thắng / bỏ khi khác số).
  const NEW_RATED = new Set(["exhTemp", "exhFlow", "backPress", "intakeAir"]);
  const ratingWord = (label) => { const p = /\b(?:prime|prp|cop|continuous)\b|主用|常用/i.test(label), s = /\b(?:standby|stand-by|esp|ltp)\b|备用/i.test(label); return p && !s ? "prime" : s && !p ? "standby" : ""; };
  // Bản trần / bản vỏ (tran-vo-du-hai-ban, Khoa duyệt 12/12/2026): một dòng ghi cả cột bản trần (Open Type) lẫn bản vỏ (Silent /
  // Canopy…) của CÙNG một trường. Lượt đọc thường giữ một ô (ô bên trái / dòng đầu thắng, hoặc bỏ cả hai khi khác số) và KHÔNG đổi;
  // fromSupplier đọc lại bảng như vậy ở chế độ `encRead`, nơi khoá trùng = khoá + bản của tiêu đề (`encId`), rồi đưa ô bị bỏ vào
  // `encSpecs` của bản ghi (`encMerge`). Chỉ bản chuẩn (spec-standard) đọc `encSpecs`; danh mục / Gợi ý cấu hình / bảng chấm đọc
  // `specs` như cũ. Bản lấy từ CHỮ tiêu đề (`buildOf`, bản sao OPEN / SILENT của `enclosureIn` ở spec-norm.js, test so hai bên);
  // tiêu đề không nêu bản (hay nêu cả hai) thì không có bản, không đoán.
  const ENC_KEYS = new Set(["weight", "dims", "tank", "noise"]);
  const B_OPEN = /\bopen\b|open[\s-]*(type|frame|skid|set)|开架|敞开|开放式/i;
  const B_SILENT = /silent|soun?d?[\s-]*proof|sound[\s-]*attenuated|canopy|enclosure|enclosed|weather[\s-]*proof|container|静音|箱式|集装箱|防雨/i;
  const buildOf = (label) => { const s = String(label ?? "").normalize("NFKC").replace(/\s+/g, " ").trim(), o = B_OPEN.test(s), c = B_SILENT.test(s); return o && !c ? "open" : c && !o ? "enclosed" : null; };
  let encRead = false;
  const encId = (k, label, b) => (encRead && ENC_KEYS.has(k) ? `${k}|${b || buildOf(label) || ""}` : k);
  const dupKey = (k, label) => (NEW_RATED.has(k) ? `${k}|${ratingWord(String(label || ""))}` : encId(k, label));
  const SPEC = Object.fromEntries(SPECS.map(([key, scope, vi, , , ok]) => [key, { scope, vi, ok }]));
  // A label the key's pattern takes that names another property of the same thing (L1-B4, 24/11/2026): "Coolant Ratio | 50%
  // ethylene glycol" (aosif n1062 / 1078 / 1088) is the mix of the coolant, not its volume; "Type of lub-oil | KCN 7805 (sulfur
  // content<=200mg/m3)" (repower-gas n1001) is the oil's grade, not its volume. Such a label has no key.
  const NOT_OF = { coolant: /ratio|mix(ture)?\b|concentrat|配比|比例/i, oil: /\btype\b|grade|viscosit|牌号|标号|粘度/i };
  // Pure in the label and asked for every cell of every row: remembered per label (most of the time of build()).
  const specKeys = new Map();
  function specKey(label) {
    const L = String(label || "").trim();
    if (!specKeys.has(L)) { const k = specKeyOf(L); specKeys.set(L, k && NOT_OF[k]?.test(L) ? null : k); }
    return specKeys.get(L);
  }
  // Bore and stroke written apart (duong-kinh-hanh-trinh, Khoa 01/12/2026 "sửa luật chung, có đo"): two columns "| 缸径mm | 行程mm"
  // (bdadl, zhengdian, sanq, xinzhengfa...) or two label lines "| Bore | mm | 90" + "| Stroke | mm | 105" (xinrongbang, shanhua,
  // koten, repower...). The `bore` key is bore × stroke; read apart, the stroke cell was dropped (its title has the same key) and the
  // bore stood alone. Joined into one figure "90 × 105" ONLY when the bore title names the bore alone, the title RIGHT after it (next
  // column of the same row, next line of the same column) names the stroke alone, and both cells are one number of 50-400, with "mm"
  // or no unit written (inch, cm: not converted, left as before). Not a stroke count ("4-stroke", 冲程数), nor a stroke of another
  // thing (intake / pump / injection / valve stroke). Anything else: the bore alone, as before.
  const BORE_W = /bore|缸径|cylinder\s*diameter/i, STROKE_W = /stroke|storke|strock|stoke|行程|冲程/i;
  const STROKE_NOT = /intake|exhaust|compress|power|pump|inject|valve|suction|吸气|进气|排气|压缩|做功|泵|喷油|气门|[二四两]|(?<![\d.])[24](?![\d.])|four|two|数|no\.?\s*of|number|cycle|ratio|比/i;
  const BS_UNIT_NOT = /(?<![a-z])(in|inch|inches|cm)(?![a-z])|″|"/i;
  const boreOnly = (L) => BORE_W.test(L) && !STROKE_W.test(L) && !/ratio|比|pipe|exhaust|管|bearing|轴|valve|pump|泵/i.test(L) && !BS_UNIT_NOT.test(L);
  const strokeOnly = (L) => STROKE_W.test(L) && !BORE_W.test(L) && !STROKE_NOT.test(L) && !BS_UNIT_NOT.test(L);
  // → { key, label, value, joinedCells } or null. bl / sl: the two titles as written (with their unit), bv / sv: the two cells.
  // `joinedCells`: the two cells as written; the value is not verbatim in the source (spec-standard marks it rawJoined, so its
  // check looks for each figure in the table, as for the cells a vertical sheet joins).
  function boreStroke(bl, bv, sl, sv) {
    const m = [bv, sv].map((v) => String(v ?? "").trim().match(/^(\d{2,3}(?:\.\d+)?)\s*(mm)?$/i));
    if (!m[0] || !m[1] || !boreOnly(bl) || !strokeOnly(sl)) return null;
    const b = +m[0][1], s = +m[1][1];
    if (!(b >= 50 && b <= 400 && s >= 50 && s <= 400)) return null;
    const value = `${m[0][1]} × ${m[1][1]}${m[0][2] || m[1][2] ? " mm" : ""}`;
    return specFits("bore", value) ? { key: "bore", label: `${bl} × ${sl}`, value, joinedCells: [String(bv).trim(), String(sv).trim()] } : null;
  }
  // One cell "cylinders - bore × stroke" ("4-80×90", "12×135×150", "3-78X85"; duong-kinh-hanh-trinh-2, Khoa 01/12/2026 câu 4): read ONLY
  // when the label names the three in that order (a count of cylinders, then the bore, then the stroke: "Cylinder- Bore×Stroke",
  // "Cylinder *Bore*Stroke (Qty*mm*mm)", "缸数*缸径*行程", "气缸数/缸径X行程mm", "Number of cylinders, Bore×Stroke"). "Cylinder bore x
  // stroke", "Cylinder diameter*stroke", "缸径*行程" with a cell "2-88*72" name no count: not read. → one `bore` spec "d × s" carrying
  // the count as `comboCyl` (checked against the row's own cylinder cell at the end of fromSupplier, comboCyls), or null.
  const COMBO_COUNT = /缸数|气缸数|cylinders?\s*(no\b|no\.|number|qty)|(no\.?|number)\s*of\s*cylinders?|^\s*cylinders?\s*(?=[-*×x/,]|\s+[-*×x/])/i;
  const COMBO_BORE = /bore|缸径/i, COMBO_STROKE = /stroke|storke|行程/i;
  const COMBO_VAL = /^(\d{1,2})\s*[-－×xX*]\s*(\d{2,3}(?:\.\d+)?)\s*[×xX*-]\s*(\d{2,3}(?:\.\d+)?)$/;
  function comboSpecs(label, cell) {
    const L = String(label || ""), v = String(cell ?? "").normalize("NFKC").trim(), m = v.match(COMBO_VAL);
    if (!m) return null;
    const ci = L.search(COMBO_COUNT), bi = L.search(COMBO_BORE), si = L.search(COMBO_STROKE);
    if (ci < 0 || bi < 0 || si < 0 || !(ci < bi && bi < si) || /cylinder\s*diameter/i.test(L)) return null;
    const z = +m[1], b = +m[2], s = +m[3];
    if (!(z >= 1 && z <= 20 && b >= 50 && b <= 400 && s >= 50 && s <= 400)) return null;
    return { key: "bore", label: L, value: `${m[2]} × ${m[3]}`, joinedCells: [String(cell).trim()], comboCyl: m[1] };
  }
  // The key of a label read under a part heading of a label sheet (buoc-4-h, 25/11/2026). The set's site conditions (`ambient`) and its
  // overload capability are the SET's only outside the engine's and the alternator's parts. Under "Alternator" an altitude is the
  // alternator's (`altitude`), an ambient temperature the alternator's (`altAmbient`; Khoa 25/11/2026 thêm alternator.ambient), the
  // phases the alternator's (`altPhase`; Khoa 25/11/2026 thêm alternator.phases); under "Engine" the ambient / altitude is the engine's
  // (`engAmbient`; Khoa 25/11/2026 thêm engine.ambient). An overload under either part has no field: not read. Other keys are unchanged.
  // fromLabelTable keeps the set's `phase` too (it was read there before: candidates' phase rule must not change).
  const ALTITUDE_LBL = /altitude|海拔/i;
  // Keys whose field holds several facts, so one record may carry more than one value of them (buoc-4-h): the set's site conditions are
  // written as an ambient temperature AND an altitude, each on its own line.
  const MULTI = new Set(["ambient", "engAmbient", "altAmbient"]);
  // Keys of buoc-4-h read from the second pair of a four-cell line too (fromLabelTable).
  const SECOND_PAIR = new Set(["ambient", "overload", "altType", "altitude", "altAmbient", "engAmbient", "altOverload", "breaker", "battery", "standards"]);
  // Keys left out where two columns of a label table carry the same genset model and different values (fromLabelTable, buoc-4-h).
  // Only the keys of buoc-4-h: on every key it would also drop 28 old values (bison n1003, kanpor n102, tecgen weight, victory phase;
  // điều phối decides those, see the PR).
  const DUP_COL_KEYS = new Set([...SECOND_PAIR, "altPhase"]);
  // part "unsure": a sheet whose part headings do not tell whose a line is (fromLabelTable `twoCol`): no part's key, no set's ambient.
  function partKey(sk, part, label) {
    if (sk === "phase") return part === "alternator" ? "altPhase" : sk;
    if (sk !== "ambient" && sk !== "overload") return sk;
    if (part === "unsure") return null;
    // Overload under "Alternator" is the alternator's (`altOverload`, Khoa 25/11/2026 thêm alternator.overload); under "Engine" no field.
    if (sk === "overload") return part === "alternator" ? "altOverload" : part === "engine" ? null : sk;
    if (part === "alternator") return ALTITUDE_LBL.test(label) ? "altitude" : "altAmbient";
    return part === "engine" ? "engAmbient" : sk;
  }
  function specKeyOf(L) {
    // "Breaker Model" (westinpower) is the breaker's own code, as "AVR model" is the AVR's (buoc-4-h): the block on "model" labels
    // keeps model columns out of the specs, and these two name a part's own figure.
    if (!L || L.length > 70 || /brand|make|品牌|厂家/i.test(L) || (/\bmodel\b|型号/i.test(L) && !/\bavr\b|a\.v\.r|voltage\s*regulator|调压器|breaker|断路器/i.test(L))) return null;
    // Trường mới (them-truong-chuan, Khoa 12/12/2026): mẫu hẹp, xét trước mọi luật dưới (xem NEW_SPECS).
    const nk = newKeyOf(L);
    return nk || oldSpecKeyOf(L);
  }
  const newKeyOf = (L) => { for (const [key, , , re, not] of NEW_SPECS) if (re.test(L) && !(not && not.test(L))) return key; return null; };
  // Khoá nhãn như TRƯỚC khi có NEW_SPECS: nhãn mà trước đó không có khoá thì các nhánh sau của bảng nhãn (đọc model động cơ / đầu
  // phát theo nhãn) vẫn chạy như cũ (`keepOn`): "| Battery Charging Alternator | 35A" của aosif vẫn là ô đầu phát của bản ghi như trước.
  const oldKeys = new Map();
  const keepOn = (sk, label) => { if (!NEW_KEYS.has(sk)) return false; const L = String(label || "").trim(); if (!oldKeys.has(L)) oldKeys.set(L, oldSpecKeyOf(L)); return oldKeys.get(L) == null; };
  function oldSpecKeyOf(L) {
    if (!L || L.length > 70 || /brand|make|品牌|厂家/i.test(L) || (/\bmodel\b|型号/i.test(L) && !/\bavr\b|a\.v\.r|voltage\s*regulator|调压器|breaker|断路器/i.test(L))) return null;
    // Genset power is read on its own (powersIn); an engine's own output is kept here.
    // "Oil capacity" / "Coolant capacity" are volumes of the engine (keys oil / coolant), not a rating; a heater, cooler or pump
    // of them, or a kW / kVA figure, stays a power label.
    const volume = /capacity/i.test(L) && /oil|lub|coolant|cooling\s*water|water\s*(tank|capacity)|机油|润滑油/i.test(L) && !/heater|cooler|pump|heat|power|output|rating|功率|\bkw|kva/i.test(L);
    // "Battery capacity" (Ah) is the battery's, not a rating (buoc-4-h), as "Short circuit capacity" is the alternator's (PR C).
    if (!volume && /power|output|capacity|rating|功率/i.test(L) && !/short\s*-?\s*circuit|短路|batter(y|ies)|蓄电池|电瓶|^\s*operating\s*temp/i.test(L) && !/(engine|gross).*(power|output)|kw\s*\/\s*rpm|kw\/hp|max(imum)?\s*power\s*\(\s*with\s*fan|(?<![a-z0-9-])(?:hp|bhp|ps|cv)(?![a-z0-9-])|马力|power\s*factor|功率因数|tank|fuel|consum|油耗|\d\s*%\s*(load|prime|prp|功率|负载|\(?\s*of)/i.test(L)) return null;
    for (const [key, , , re, not] of SPECS) if (!NEW_KEYS.has(key) && re.test(L) && !(not && not.test(L))) return SENTENCE_KEYS.test(key) && sentenceLabel(L) ? null : key;
    return HP_LABEL.test(L) && !HP_NOT.test(L) ? "engPower" : null;
  }
  // The label of `avr` / `excit` / `vreg` is half a sentence of a datasheet's prose ("the Automatic Voltage Regulator (AVR) to the
  // main exciter.", "via the Automatic Voltage Regulator (AVR) to the main", stamford-avk-china n1066-1068, sua-nho-luot-7): five
  // words or more that start in lower case (the sentence began on the line before) or end with a full stop. A table label is
  // neither; the value of such a line ("terminal box contains the AVR and provides ample space for") is then no figure.
  const SENTENCE_KEYS = /^(avr|excit|vreg)$/;
  const sentenceLabel = (L) => L.split(/\s+/).length >= 5 && (/^[a-z]/.test(L) || /\.$/.test(L));
  // Engine power written in HP / BHP / PS / CV (buoc-4-d, 25/11/2026): "Gross hp", "ENGINE HP", "Output(hp)", "Power Output# (HP)", "BHP", "CV".
  // Tried AFTER every pattern (the old engPower labels keep their key). The HP word is a word of its own and the label names NO kW
  // (a label naming both, "Gross kW (hp)", "Max Power (kW/Hp)" (old key), "Hp/Kw", stays as before: Khoa 24/11/2026, one figure
  // under "kW/Hp" is no HP), no tractor / per-cylinder / speed pair, and is no model name ("HP-K880").
  const HP_LABEL = /(?<![a-z0-9-])(?:hp|bhp|ps|cv)(?![a-z0-9-])|马力/i;
  const HP_NOT = /k\s*w|kva|tractor|recommend|per\s*cyl|cylinder|\/\s*(?:rpm|r\b)|(?:rpm|r\b)\s*\/|[-\d]\s*hp\b|hp\s*[-/]|\bps\b\s*[/-]|model|型号|series/i;
  // "mm*mm" (kanpor "| 缸径*行程 | mm*mm | 114×135 | …"; L1-B9, 24/11/2026): the unit of a bore × stroke column. Read as a value it
  // took the first model's place and every bore moved one model to the right (NTA855-GA got 114×135 for 140×152).
  const UNIT_CELL = /^\(?(kva|kw|kw\/kva|kva\/kw|v|hz|db\(?a?\)?|l\/h|l\/hr|mm|mm\s*[*×x]\s*mm|kg|kgs|l|rpm|r\/min|g\/kw\.?h|g\/kwh|%|a|cm|m)\)?$/i;
  // fromLabelTable: share of a table's value lines that must have a value per model column for the table to be read model by model
  // only (gan-theo-vi-tri-cot): see `strict` there.
  const STRICT_SHARE = 0.2;
  // Ô gộp đọc cho MỘT model (gan-theo-vi-tri-cot-2, Khoa 02/12/2026 K1): luật chung KHÔNG gán ô gộp (một giá trị dưới nhiều model) cho model
  // nào; danh sách TƯỜNG MINH này (NCC + n + dòng nguồn NGUYÊN VĂN + model) gán giá trị của đúng dòng đó cho đúng cột model đó, như main
  // trước luật vị trí cột (số đúng, khớp tên dòng). Nguồn đổi chữ dòng → hết hiệu lực, dòng lại không đọc. Model khác của dòng không nhận gì.
  // Lines at the top of a one-genset label sheet that are the page's summary of its ENGINE, not of the set (kingway-biogas,
  // điều phối 12/12/2026): kingway n118 / n119 open with "Model: YC6C935N-D30" / "Rated /Standby Power(KW): 500/628" /
  // "Cylinder Number: 6" (the SDEC gas engine, repeated in the engine block lower down), then the set's own block "| Model |
  // KGD625BS", "| Prime Power: | 625KVA/500KW", "| Standby Power | 688KVA/550KW"… Read with them, the first "Model" (the engine
  // code) became the genset's name and "500/628" its standby (a kVA / kW pair by ratio). An explicit list of supplier + n + the
  // lines word for word (the page changed → read as before), not a rule; the lines stay in the saved table. The pages of the
  // same layout whose summary is the set's own (n102 "Model: KGY250L", n117 "Model: KGD250B") are not on it. Test
  // suppliers/kingway-biogas.test.mjs.
  const LEAD_SKIP = [
    { supplierId: "kingway-power", n: [118, 119], lines: ["Model: YC6C935N-D30", "Rated /Standby Power(KW): 500/628", "Cylinder Number: 6"], why: "điều phối 12/12/2026 (kingway-biogas)" },
  ];
  const leadSkip = (s, t0, rows) => {
    const x = LEAD_SKIP.find((y) => y.supplierId === s.id && y.n.includes(+t0.n) && y.lines.every((l, i) => String((t0.rows || [])[i] ?? "").trim() === l));
    return x && rows.length >= x.lines.length && x.lines.every((l, i) => String(rows[i] ?? "").trim() === l) ? rows.slice(x.lines.length) : rows;
  };
  const MERGED_CELL_TO = [
    ...[["| 缸径×行程（mm） | 90×98.2", "đường kính × hành trình"], ["| 排量（L） | 2.499", "dung tích"]].map(([line, what]) => ({ supplierId: "yunnei-power", n: 104, line, model: "YN25PLUS",
      why: `[yunnei-power n104] ${what} ghi một ô dưới ba model YN25PLUS / YN25PLUS160 / YN25PLUS170: chỉ YN25PLUS (cột đầu, tên dòng YN25PLUS) nhận` })),
    ...[["| 缸径×行程（mm） | 95×105", "đường kính × hành trình"], ["| 排量（L） | 2.977", "dung tích"]].map(([line, what]) => ({ supplierId: "yunnei-power", n: 106, line, model: "D30TCIF",
      why: `[yunnei-power n106] ${what} ghi một ô dưới ba model D30TCIF / D30TCIF-180 / D30TCIF200: chỉ D30TCIF (cột đầu) nhận` })),
    { supplierId: "gtl-power", n: 105, line: "| Prime Power (kw) | 15", model: "PWUG15",
      why: "[gtl-power n105] công suất prime 15 kW ghi một ô dưới PWUG15 / FWUG15 (tờ máy lạnh container, tên trang PWUG15): chỉ PWUG15 nhận; điện áp, khối lượng, kích thước của dòng khác vẫn không đọc" },
  ].map((x) => ({ ...x, khoa: "Khoa 02/12/2026 (K1, gan-theo-vi-tri-cot)" })).concat(
    // changchai n2003: quyết định của CHANGCHAI_COT (Khoa 02/12/2026, đo lượt 17) "chỉ model đứng đầu (4G33) giữ số" cho dòng 2 / 3 ô dưới 6 động cơ,
    // giữ khi gộp với luật vị trí cột (dòng đó luật chung không đọc): ô ĐẦU (`cell` 0) cho 4G33. 4 × π/4 × 95² × 115 = 3,26 L của chính bảng.
    // Chỉ xi lanh / đường kính × hành trình / dung tích / dầu như CHANGCHAI_COT; nạp khí "自然吸气" (3 ô) không có mục, không đọc.
    [["| 缸数-缸径x行程(mm) | 4-95×115 | 4-105×127", "xi lanh + đường kính × hành trình 4-95×115"], ["| 排量(L) | 3.26 | 4.4", "dung tích 3.26"], ["| 润滑油容量(L) | 9 | 10 | 12", "dầu bôi trơn 9"]].map(([line, what]) => ({
      supplierId: "changchai", n: 2003, line, model: "4G33", cell: 0, khoa: "Khoa 02/12/2026 (đo lượt 17, CHANGCHAI_COT)",
      why: `[changchai n2003] ${what}: ô đầu của dòng ít ô hơn 6 động cơ, chỉ 4G33 (đứng đầu) nhận; 4G33TC… không nhận` })));
  // sua-gia-tri-sai-67 (Khoa duyệt 02/12/2026, lỗi bộ đọc 2): bảng nhãn mà mỗi cột giá trị phủ NHIỀU ô model (dòng model "TG34YD | TG34YDS | TG41YD | TG41YDS"
  // + dòng "Open | Silent | Open | Silent" nhưng chỉ 2 ô giá trị mỗi dòng): luật chung đưa ô thứ i cho model thứ i nên TG34YDS nhận cột của TG41. Danh sách
  // TƯỜNG MINH (NCC + n + đúng các model của dòng model + nhóm cột); chỉ dòng có ĐÚNG số ô = số nhóm; dòng một ô (tần số, điện áp, pha) giữ như cũ.
  const COLUMN_SPAN = [
    { supplierId: "tecgen-fujian", n: 127, models: ["TG34YD", "TG34YDS", "TG41YD", "TG41YDS"], groups: [[0, 1], [2, 3]],
      khoa: "Khoa 02/12/2026 (sua-gia-tri-sai-67)", why: "[tecgen-fujian n127] dòng tiêu đề phụ 'Open | Silent | Open | Silent': TG34YD + TG34YDS dùng cột giá trị 1, TG41YD + TG41YDS dùng cột 2" },
  ];
  // sua-3-nhan-thong-so (Khoa duyệt 12/12/2026, câu 2 của them-truong-chuan): "| Engine air flow | 175L/min" của westinpower đứng NGAY dưới
  // dòng đề mục "Air intake" của tờ (sources/westinpower/<n>.md; specTables không giữ dòng đề mục) → khí nạp. Ngoại lệ TƯỜNG MINH theo NCC +
  // số nguồn + nhãn; test `sua-3-nhan-thong-so.test.mjs` mở lại tệp nguồn từng n và kiểm dòng ngay trên là "Air intake". NCC khác, n khác
  // (không có đề mục) giữ như cũ: nhãn "Engine air flow" tự nó không nói khí nạp hay gió két nên không đọc. Ô cụt "1." (tờ ngắt dòng
  // "1.\n1.5m3/s") và "NA" không đọc.
  // `doubt` (Khoa duyệt 12/12/2026 lượt 2, câu 2 của sua-3-nhan-thong-so): ô ghi "L/min" ("175L/min" cho máy 2.183 kW; với 7 động cơ Perkins số
  // gần bằng số genlitec ở m³/min) → spec mang `unitDoubt`, spec-norm để "chưa đọc được: đơn vị nghi sai ở nguồn" (không số, không quy đổi);
  // chữ nguồn giữ nguyên văn. Ô m³/min, m³/s đọc như thường.
  const HEADING_KEYS = [
    { supplierId: "westinpower", from: 1001, to: 1150, heading: "Air intake", label: /^engine\s*air\s*flow$/i, key: "intakeAir", khoa: "Khoa 12/12/2026 (sua-3-nhan-thong-so câu 2)",
      doubt: { value: /^\s*\d+(?:[.,]\d+)?\s*l\s*\/\s*min\.?\s*$/i, khoa: "Khoa 12/12/2026 (sua-3-nhan-thong-so lượt 2 câu 2)", why: "westinpower ghi 'L/min' cho khí nạp: số cỡ m³/min của cùng động cơ ở NCC khác, đơn vị nghi sai ở nguồn" } },
  ];
  // Spec của bản ghi khớp `doubt` của HEADING_KEYS → thêm `unitDoubt` (chỉ đúng nhãn + khoá + dạng ô; đổi chữ nguồn thì đọc như thường).
  function headingDoubts(s, list) {
    const hs = HEADING_KEYS.filter((x) => x.supplierId === s.id && x.doubt);
    if (!hs.length) return list;
    return list.map((o) => {
      const h = hs.find((x) => o.n >= x.from && o.n <= x.to);
      if (!h || !(o.specs || []).some((sp) => sp.key === h.key && h.label.test(String(sp.label || "").trim()) && h.doubt.value.test(String(sp.value)))) return o;
      return { ...o, specs: o.specs.map((sp) => (sp.key === h.key && h.label.test(String(sp.label || "").trim()) && h.doubt.value.test(String(sp.value)) ? { ...sp, unitDoubt: { why: h.doubt.why, khoa: h.doubt.khoa } } : sp)) };
    });
  }
  // sua-3-nhan-thong-so câu 1: "Cooling Air Flow" trơn (đầu phát `airflow` như trước) là gió làm mát của động cơ (két nước, `coolAir`) CHỈ
  // khi CÙNG bảng có dòng riêng "Alternator fan air flow" (himoinsa: "- NECESSARY AMOUNT OF AIR." … "Cooling Air Flow: 0,8 m3/s" /
  // "Alternator fan air flow: 0,177 m3/s"). Bảng không có dòng đó giữ y cũ. Dòng "Alternator fan air flow" là gió làm mát ĐẦU PHÁT
  // (`airflow`; Khoa duyệt 12/12/2026 lượt 2, câu 1): trước đó cột đã có `airflow` của "Cooling Air Flow" nên nó bị bỏ, nay vào như mọi dòng.
  const PLAIN_COOL_AIR = /^cooling\s*air\s*flow$/i, ALT_FAN_AIR = /^alternator\s*fan\s*air\s*flow$/i;
  // kachai-gio-ket việc 2 (Khoa quyết 12/12/2026): himoinsa-china n132 / n142 / n143 chỉ có "Cooling Air Flow" trơn (không dòng "Alternator fan
  // air flow"), nên luật `altFanRow` không áp và nó là `airflow` (gió đầu phát). Nguồn ghi nó dưới cùng đề mục "NECESSARY AMOUNT OF AIR." ngay
  // sau "Intake air flow" như 64 bảng himoinsa / himoinsa-china còn lại → gió két `coolAir`. Danh sách TƯỜNG MINH ba bảng, không đổi NCC khác.
  const PLAIN_COOL_AIR_TABLES = [{ supplierId: "himoinsa-china", n: [132, 142, 143] }];
  // sua-3-nhan-thong-so lượt 2 câu 3 (Khoa duyệt 12/12/2026): ô CHỈ là nhãn chữ Hán dải chỉnh điện áp, trong ngoặc ("(电压整定范围)：", shanhua),
  // đứng sau ô nhãn chữ Anh "Voltage regulation": dòng là dải chỉnh (`vAdjust`), không là ổn định điện áp. Dùng cả ở config-bot (sheetFacts, modelFacts).
  const ADJUST_CELL = /^[(（]\s*(?:电压(?:整定|调整|调节|设定)范围|调压范围)\s*[)）]\s*[:：]?$/;
  const adjustCell = (x) => ADJUST_CELL.test(String(x ?? "").trim());
  // Khoá của một dòng thô theo ô (config-bot sheetFacts / modelFacts): khoá nhãn `key` của ô đầu, đổi vreg → vAdjust khi ô thứ hai là adjustCell.
  const lineKey = (key, cells) => (key === "vreg" && Array.isArray(cells) && cells.length > 2 && adjustCell(cells[1]) ? "vAdjust" : key);
  // A cell that is itself a label ("(瞬态电压偏差):", "Exciter Type") is not a value.
  // A cell that is only a fuel unit ("L/h", "L/hr", "L/H", "lph", "g/kWh", "gr/kWh", "g/kW.h", "升/小时"), read as written.
  const FUEL_UNIT_CELL = /^[(（]?\s*(gr?\s*\/\s*\(?\s*kw\s*[.·-]?\s*h\)?|l\s*\/\s*h(r|our)?|l\s*\/\s*jam|lph|lit(re|er)s?\s*\/\s*h(our)?|kg\s*\/\s*h|升\s*\/\s*小?时)\s*[)）]?$/i;
  const LH_CELL = /^[(（]?\s*(l\s*\/\s*h(r|our)?|l\s*\/\s*jam|lph|lit(re|er)s?\s*\/\s*h(our)?|升\s*\/\s*小?时)\s*[)）]?$/i;
  const LH_TEXT = /l\s*\/\s*h|l\s*\/\s*jam|l\/hr|lph|litres?\/h|lít/i, FUEL_UNIT_TEXT = /l\s*\/\s*h|l\s*\/\s*jam|lph|litres?\/h|lít|g\s*\/\s*\(?\s*kw|gr\s*\/\s*kw|kg\s*\/\s*h|升|克/i;
  // "342.9 / 457.1 L/h (@75% / @100%)", "58.5 / 42.8 / 29.3 L/h (100% / 75% / 50% standby)": one figure per load named in the
  // brackets, in order; the brackets hold only loads (and a rating word). → { nums, loads, unit } or null.
  function multiLoad(t) {
    const m = String(t).match(/^\s*(\d[\d.]*(?:\s*\/\s*\d[\d.]*)+)\s*([a-z/]*)\s*[(（]([^)）]*)[)）]\s*$/i);
    if (!m || !/^(\s*@?\s*\d{2,3}\s*%\s*\/?)+\s*(load|standby|prime|prp|esp)?\s*$/i.test(m[3])) return null;
    const nums = m[1].split("/").map((x) => +x.trim()), loads = [...m[3].matchAll(/(\d{2,3})\s*%/g)].map((x) => +x[1]);
    if (nums.length !== loads.length || nums.some((x) => !(x > 0))) return null;
    if (m[2] && !FUEL_UNIT_CELL.test(m[2])) return null;
    return { nums, loads, unit: m[2] || null };
  }
  const specVal = (v) => { const s = String(v || "").trim(); return s && s.length <= 80 && !/^[-–—/]+$/.test(s) && !/[:：]$/.test(s) && !/^[(（][^)）]*[一-鿿]/.test(s) ? s : null; };
  // A value fits its kind when it has the expected shape and is not a model code (a code there means a shifted column).
  // Keys added by buoc-4-d (25/11/2026). Their labels are columns of many tables whose cells are no value of the key ("Fuel System |
  // Control System", "Starting voltage | V"): a cell that does not fit leaves the key out and the walk goes on, as before the key
  // existed (a hard stop lost cylinders / emission / speed of sr-genset and jichai). engPower is soft when the label is an HP label only.
  const SOFT_KEYS = new Set(["fuelsys", "elecv", ...NEW_KEYS]);
  const OLD_ENGPOWER = /(engine|gross).*(power|output)|kw\s*\/\s*rpm|kw\/hp/i;
  const softKey = (key, label) => SOFT_KEYS.has(key) || (key === "engPower" && !OLD_ENGPOWER.test(label));
  // A breaker's value may be its model ("S203-C80", westinpower), a battery's looks like a code ("60AH", "100AH/24V"; buoc-4-h). Without
  // them the walk along a row stopped at those columns and lost the figures after them (kaichen n5002 tank / weight / size).
  // Khoá mới (NEW_SPECS): dạng ô đã chặt (số + đơn vị), "35A" / "24V, 35A" của dòng sạc trông như mã.
  // gio-scfm-teksan (Khoa duyệt 12/12/2026): alternator `airflow` "2,839 scfm" (hipower "Alternator fan air flow") is a figure + unit,
  // not a code. Only scfm: other flow units of `airflow` read as before (isCode drops "2,839 cfm" / "m3/h": not this PR).
  const SCFM_FIG = /^\d{1,3}(?:,\d{3})*(?:\.\d+)?\s*scfm$/i;
  const specFits = (key, v) => SPEC[key].ok.test(v) && !(isCode(v) && !/^(asp|gov|emission|engType|excit|controller|cyl|breaker|battery)$/.test(key) && !NEW_KEYS.has(key) && !(key === "airflow" && SCFM_FIG.test(String(v).trim())));
  // Dung tích hai đơn vị theo đúng thứ tự của nhãn (soát #1365 N2): "9.3 (567.5)" dưới "Displacement, litres (in3)" / "… L (cu in)".
  // → số lít NGUỒN GHI (số đầu), null khi nhãn không nêu lít rồi inch khối. Không quy đổi; giá trị lưu vẫn là cả ô (spec-norm đọc số).
  const dispTwo = (label, v) => (/(?<![a-z])(?:l|lit(?:re|er)s?)\s*\(\s*(?:cu\.?\s*in\.?|in\s*[3³])\s*\)/i.test(String(label))
    && String(v).trim().match(/^(\d{1,3}(?:\.\d+)?)\s*\(\s*\d{2,5}(?:\.\d+)?\s*\)$/)?.[1]) || null;

  const cellsOf = (line) => {
    const s = String(line).trim();
    if (s.startsWith("|")) return s.split("|").slice(1).map((c) => c.trim()).filter((c, i, a) => c || i < a.length - 1);
    const m = s.match(/^([^:：]{2,60})[:：]\s*(.+)$/);
    return m ? [m[1].trim(), ...m[2].split("|").map((c) => c.trim()).filter(Boolean)] : [s];
  };
  const NUM = /^\d+(?:[.,]\d+)?$/;
  const num = (c) => {
    const t = String(c).replace(/\s+/g, "").replace(/(kva|kw|kwe|kwm)$/i, "");
    return NUM.test(t) ? Number(t.replace(",", ".")) : null;
  };
  const pairOf = (a, b) => {
    if (!(a > 0 && b > 0)) return null;
    const r = Math.max(a, b) / Math.min(a, b);
    return r >= 1.15 && r <= 1.35 ? { kVA: Math.max(a, b), kW: Math.min(a, b) } : null;
  };
  // A model code: letters and digits, at most one space, not a size, unit, emission level or cylinder layout.
  // `ctl`: a cell shaped like a controller ("HGM…") is still a code (only for the genset-model column of a table that titles it
  // so, honny-dongguan "机组型号" over "HGM550E": 45-ncc-0-model, 13/12/2026).
  function isCode(c, opt) {
    const ctl = !!(opt && opt.ctl);
    const s = String(c || "").trim();
    if (s.length < 3 || s.length > 32 || !/[a-z]/i.test(s) || !/\d/.test(s)) return false;
    // A note mark after the code ("QSK38- G26 *", tellhow n103) is not a word of it (buoc-3-p2).
    // (not when the cell has a "/": "1104C-44TAG1/ 1104D-E44TAG 1 ★" names two engines, ettes n146.)
    if (((/\//.test(s) ? s : s.replace(/\s+[*＊★☆]+$/, "")).match(/\s/g) || []).length > (ALT_CODE.test(s) ? 2 : SCANIA_CODE.test(s) || DEUTZ_CODE.test(s) ? 3 : 1)) return false;
    if (/[\u3000-\u9fff\uff00-\uffef]/.test(s) || /^\d+(\.\d+)?\s*k(w|va)\s*\/\s*\d/i.test(s)) return false;
    if (/\d\s*[*×xX]\s*\d+\s*[*×xX]\s*\d/.test(s)) return false;
    if (/^\d+(\.\d+)?\s*[*×xX]\s*\d+/.test(s)) return false;
    if (/^[\d.,~\-–/\s]+(hz|rpm|r\/min|v|vac|kv|l|ltr|kg|kgs|mm|kw|kva|kwe|db|dba|a|%|cc|ml|g\/kwh|g\/kw\.h|l\/h|l\/jam|hp|ps|nm|°c|h|hrs?)$/i.test(s) || (/\d\s?cc$/i.test(s) && !DOOSAN_DP.test(s))) return false;
    // A standard / class / emission word in front ("GB/T 2820", "BS 5514", "IP23", "Tier 3") is not a model; the same letters
    // joined by "-" to a letter are a maker's own model prefix ("GB-P10" gb-power, "BS-YT94" tesla-fujian, "BS-H2000iS" bison;
    // 45-ncc-0-model, 13/12/2026: no standard of cn/ is written "GB-<letter>" / "BS-<letter>"). A standard written with "-" in place
    // of "/" or " " is still a standard: "GB-T 2820", "GB-T2820", "GB-Z 25", "GB-J 16", "BS-EN 60034", "BS-ISO 8528", "BS-IEC …"
    // (soat-1539 L1): the letter group after "-" is T / Z / J / EN / ISO / IEC standing alone (followed by a digit, a space, a dot
    // or the end), not the start of a longer letter prefix.
    if (/^(ip|class|euro|tier|stage|china|epa|iso|en|iec|ce|non-road|cn|eu)\b|^(gb|bs)\b(?!-(?!(?:t|z|j|en|iso|iec)(?![a-z]))[a-z])/i.test(s) || /^(ip|f|h)\d{1,2}$/i.test(s)) return false;
    if (/^\d{1,2}\s*[lv](\/|$|\s)|^[lv]\s?\d{1,2}$|^\d{1,2}[lv]\/|\/na$|^in-?line/i.test(s)) return false;
    if (/^(n\/a|na|tbd|\d+p)$/i.test(s) || (!ctl && CONTROLLER.test(s))) return false;
    // Cells that are a duration, a pressure, a weight, a count of wheels, a rating written as a model, a standard or a
    // heading + figure (baifa "4 months" = delivery time was read as the engine of the SCANIA rows; tecgen "7 Days",
    // "1500 Hours"; wartsila "22 bar"; byc "6,500 lbs"; cameo "4 Wheels"; elitech "30kKVA"; victory "18KW22.5KVA";
    // yingtai "Tire 2" for Tier 2; camda "IEC 60034 Standard"; man-engines "Combustion 3", "Efficiency 2"). Khoa
    // 24/11/2026 (engine-key-junk): the list is closed and tested over cn/. Also a container size (longkai, previa "20FT",
    // "40HQ", "20GP") and shengfeng's frequency cell "60HZ?".
    if (/^(?:20|40|45)\s*(?:ft|gp|hq|hc)[*x]?$/i.test(s) || /^\d{2}\s*hz\?$/i.test(s)) return false;
    if (/^\d[\d.,]*\s*(?:months?|mths?|years?|yrs?|days?|weeks?|wks?|hours?|hrs?|bar|psi|lbs?|wheels?)$/i.test(s) || /^\d+(?:[.,]\d+)?\s*k\s*(?:kva|kw)$/i.test(s) || /^\d+(?:[.,]\d+)?\s*kw\s*\d+(?:[.,]\d+)?\s*kva$/i.test(s) || /^(?:tire|tier)\s?\d$/i.test(s) || /\bstandard$/i.test(s) || /^(?:combustion|efficiency|mechanical)\s\d{1,2}$/i.test(s)) return false;
    if (/^\d+[\s-]?(ph|phase|wire)/i.test(s) || /(^|[\s,-])(single|three)[\s-]?phase\b|\bphase\b/i.test(s)) return false;
    // Cells of a spec table that are a value, not a model (Khoa 2026-11-17): "≤6S", "100% copper", "800(KW)",
    // "195(g/kw.h)", "208g /kwh", "300 W", "330+250 W", "1800k W", "6-cylinder/inline", "Container 20'", "0,11 m3/s",
    // "[1/min]", "50Hz/ 400V", "700 cSt/50°C", "~14.5 gal/hr", "12 kg/h".
    if (/^[≤≥<>~]|%|[\[\]]|cylinder|\bin-?\s?line\b|container|\bm3\/s$|\bno rad\b|\bqty\b|\bcst\b|\bgal\/h/i.test(s)) return false;
    if (/^\d+(?:[.,]\d+)?\s*(?:[+/]\s*\d+(?:[.,]\d+)?\s*)*\(?\s*(k\s?w|w|g\s?\/\s?k?w\s?\.?h|kg\/h|hz|v)\s*\)?$/i.test(s) || /^\d+(?:[.,]\d+)?\s?(hz|v)\s?\//i.test(s)) return false;
    return true;
  }
  // dong-nghi-sai (Khoa 01/12/2026, Q9 luật E; test `suppliers/dong-nghi-sai.test.mjs`): a cell of a spec table that is an API oil
  // grade / viscosity ("CF-40 15W", "15W-40"), a figure with a pressure or voltage unit ("10 KPa", "1-4bar") or a supply
  // ("DC 24V") is never a model. Used ONLY where the row-table branch of `fromSupplier` picks the model cells (`codes`): liangdi n101–
  // n104 (the label | value rows of the table hold "润滑油规格、等级 | CF-40 15W"), repower-gas "1-4bar", sunkings n109 "DC 24V".
  const JUNK_CELL = /^C[DEFHIJK][-\s]?\d{1,2}(?:\s+\d{1,2}W(?:-\d{1,2})?)?$|^S[JLMN]\s+\d{1,2}W(?:-\d{1,2})?$|^\d{1,2}W(?:-\d{1,2})?$|^\d+(?:\.\d+)?\s*(?:kpa|mpa|bar|psi|v|vdc)$|^(?:dc|ac)\s?\d+\s?v$|^\d+\s*-\s*\d+\s*bar$/i;
  const brandIn = (text, list) => {
    const hit = [];
    for (const [re, name] of list) if (re.test(text) && !hit.includes(name)) hit.push(name);
    return hit;
  };
  const freqIn = (raw, labelOnly = false) => { const { f50, f60 } = freqHits(raw, labelOnly); return f50 && !f60 ? 50 : f60 && !f50 ? 60 : null; };
  // Which frequencies a text names (freqIn: one of them, else none). verticalSheet uses both hits to tell "none" from "both".
  const freqHits = (raw, labelOnly = false) => {
    // "1500/1800 RPM SWITCHABLE" (baifa n104, tiêu đề cột của bảng 50 Hz) nêu cả hai tốc độ: không cho tần số nào. Trước đây
    // chỉ "1800 RPM" khớp nên cả bảng thành 60 Hz và luật `freq` loại oan dòng 50 Hz của NCC khác cùng động cơ.
    // "Dual-band 50/60HZ" (awt-aiweite n102), "50/60 Hz" nêu cả hai tần số: cùng nguyên tắc, trước đây chỉ "60HZ" khớp nên thành 60 Hz.
    // Chỉ bỏ cặp, nhãn "Frequency: 50" của chính tờ vẫn đọc được. Số sát chữ / số trước nó là một phần của mã ("GB-D60-50HZ": 60 kVA, 50 Hz).
    const text = String(raw).replace(/\b(?:1500\s*\/\s*1800|1800\s*\/\s*1500)\s*(?:rpm|r\/min)/gi, " ")
      .replace(/(?<![\p{L}\p{N}.])(?:50\s*[\/／&~–-]\s*60|60\s*[\/／&~–-]\s*50)\s*hz(?![\p{L}\p{N}])/giu, " ");
    // Also a frequency LABEL right before the figure ("FREQUENCY(HZ):50" depco, "Frequency (Hz) | 50", "频率(Hz) 50", "Tần số: 50"):
    // only the figure the label stands next to (a unit in brackets or "Hz" may come between), never one further on.
    const lab = (n) => new RegExp(`(?:frequency|freq\\.?|tần\\s*số|频\\s*率)\\s*(?:[(（\\[]\\s*hz\\s*[)）\\]]|\\bhz\\b)?\\s*[:：=|]?\\s*${n}(?![\\d.,%]|\\s*(?:%|v\\b|kw|kva)|\\s*(?:hz)?\\s*(?:[|/,~–-]\\s*|(?:or|and|hoặc|và|或|和)\\s*|\\s)(?:50|60)(?!\\d))`, "i");
    const f50 = (!labelOnly && /(?<![\d.])50\s?hz|(?<![\d.])1500\s?(rpm|r\/min)/i.test(text)) || lab(50).test(text), f60 = (!labelOnly && /(?<![\d.])60\s?hz|(?<![\d.])1800\s?(rpm|r\/min)/i.test(text)) || lab(60).test(text);
    return { f50, f60 };
  };
  // Genset outputs in a list of cells: pairs "a/b" in one cell, or two neighbouring numbers.
  // strict (a genset row whose column titles could not be laid over it, 2026-11-17): two neighbouring cells are a kVA / kW
  // pair only when they can be one. Not two cells written with the same unit ("30KVA | 35KVA" is prime and standby), and
  // only at power factor 0.8 within rounding: "550 | 727" (two weights, frs-shenyang), "350 | 408" (genset and engine kW)
  // and "431.3 | 500" (prime and standby kVA) were read as pairs at any ratio from 1.15 to 1.35.
  const unitOfCell = (c) => { const m = String(c).replace(/\s+/g, "").match(/\d(kva|kwe?)$/i); return m ? (/kva/i.test(m[1]) ? "kVA" : "kW") : null; };
  // Within rounding: a kW written whole may be rounded by up to 1 ("13 | 10"); one written with a decimal is not rounded
  // ("5.3 | 4.5", bruno: two kVA).
  const pf08 = (kVA, kW) => Math.abs(kW - 0.8 * kVA) <= Math.max(Number.isInteger(kW) ? 1.01 : 0.11, 0.025 * kVA);
  function powersIn(cells, headerText, strict = false) {
    const pairs = [];
    for (let i = 0; i < cells.length && pairs.length < 2; i++) {
      const c = cells[i];
      const m = String(c).replace(/\s+/g, "").replace(/(kva|kw)/gi, "").match(/^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
      // strict: "254/220" with no unit in the cell is a pair only at power factor about 0.8 (0.75 to 0.86, as fitPair).
      if (m) { const p = pairOf(+m[1], +m[2]); if (p && (!strict || pf08(p.kVA, p.kW) || (p.kW >= 0.75 * p.kVA && p.kW <= 0.86 * p.kVA) || (/kva/i.test(c) && /kw(?!a)/i.test(c)))) pairs.push(p); continue; }
      const a = num(c), b = i + 1 < cells.length ? num(cells[i + 1]) : null;
      if (a != null && b != null) {
        const ua = unitOfCell(c), ub = unitOfCell(cells[i + 1]);
        if (strict && ua && ub) {
          // Both units written: a pair when they differ, whatever the ratio; never when they are the same. More kW than
          // kVA is the two units written the wrong way round ("25kVA | 31.25kW", comappower): the larger is the kVA.
          if (ua !== ub) {
            const p = { [ua]: a, [ub]: b };
            if (p.kW <= p.kVA) pairs.push(p); else if (pf08(p.kW, p.kVA)) pairs.push({ kVA: p.kW, kW: p.kVA });
            i++;
          }
          continue;
        }
        const p = pairOf(a, b);
        if (p && (!strict || pf08(p.kVA, p.kW))) { pairs.push(p); i++; }
      }
    }
    if (!pairs.length) return null;
    if (pairs.length === 2) {
      const [x, y] = pairs[0].kVA >= pairs[1].kVA ? pairs : [pairs[1], pairs[0]];
      return { standby: x, prime: y };
    }
    const p = PRIME_RATE.test(headerText), s = STANDBY.test(headerText), o = /continuous|\bcop\b|liên tục/i.test(headerText);
    return p && !s ? { prime: pairs[0] } : s && !p && !o ? { standby: pairs[0] } : { rated: pairs[0] };
  }
  // The outputs of a genset row read by its column titles (Khoa 2026-11-17: every table checked, 574 records had a pair
  // made of two cells that are no pair). powersIn pairs neighbouring numbers by their ratio alone, so it made a kVA / kW pair of
  // prime and standby in one unit (elitech "Prime Power | Standby Power" over "30KVA | 35KVA"; lees "Standby KVA | Prime
  // KVA | Standby KW | Prime KW"), of the frequency and the first output (victory "Frequency | Prime Power …" over "60 | 50 |
  // 62.5"), of an output and the current, voltage or heat next to it (kangwo, chuangyuan, ettes), and of 50 and 60 Hz
  // columns (tecnogen). Here each output cell gets its unit and its rating from what is written: the cell's own unit
  // ("800kW"), its title ("Prime Power (kVA)"), and the line of sub-titles under a title that spans several cells
  // ("Prime Power | Standby Power" over "KW | KVA | KW | KVA"; "Kw | Kva" over "Rated | Standby | Rated | Standby").
  // Titles are laid from the left: those before the first output title cover one cell each (model, frequency, phase), so
  // the first output cell is known; a spanning title takes as many cells as it has sub-titles. Every cell of the block
  // must be a figure, and the block must end before the engine, else the titles do not fit this row.
  // Returns { power } when the titles fit (power null when they name no unit: "主用功率 | 备用功率" over "20 | 23" is
  // prime and standby in a unit nobody wrote), undefined when they do not (the caller then pairs by ratio, strictly).
  // Every header line with output titles is tried, alone and with each line of sub-titles; the reading that places the
  // most figures wins, and one the figures contradict (more kW than kVA, prime above standby) is dropped. Each change was
  // checked row by row on suppliers/cn (10,543 records); cases in suppliers/power-titles.test.mjs.
  const PW_TITLE = /power|output|capacity|rating|potenza|leistung|puissance|potencia|功率|容量|\bkva\b|\bkwe?\b|prime|st(?:an|na)d?[\s-]?y?by|\bstyb\b|\besp\b|\bprp\b|\bltp\b|主用|备用|常用/i;
  const PW_NOT = /\bcons\b|g\s*\/\s*kw|engine|motor|发动机|柴油机|alternator|发电机(?!组)|电球|heat|therm|\bkwt\b|\bkwm\b|factor|因数|consum|消耗|耗|current|电流|volt|电压|speed|rpm|转速|r\/min|tank|oil|start|charger|lamp|\bw\b|model|型号|frequen|频率|hz\b|weight|重量|dimension|尺寸/i;
  // Ratings as the sources spell them: "Stanby", "Standyby", "STNADBY", "Stand-by", "STYB" (cgm-italia), "P.R.P" /
  // "E.S.P" and "备 用" (undot). "Max power" is standby, as STANDBY above has it; continuous / COP and overload (过载) are
  // neither prime nor standby (Khoa, sheetPowerOf).
  const RATE_PR = /prime|primary|\bprp\b|常用|主用|servicio\s+principal/i, RATE_SB = /st(?:an|na)d?[\s-]?y?by|\bstyb\b|\besp\b|\bltp\b|backup|备用|emergencia|secours|max(imum)?\s*power/i;
  const RATE_OTHER = /continuous|\bcop\b|持续|连续|过载|overload/i;
  const undot = (x) => String(x || "").replace(/(?<=\b[a-z])\.(?=[a-z]\b)/gi, "").replace(/(?<=[一-鿿])\s+(?=[一-鿿])/g, "");
  // A sub-title made only of units and rating words: "KW", "(kVA)", "Standby", "Standby KVA", "COP/Prime", "主用",
  // "Prime Power (KW)", "额定功率".
  const PW_TOKEN = /^(?:[\s()（）\/.:-]*(?:kva|kwe?|st(?:an|na)d?[\s-]?y?by|styb|prime|rated|esp|prp|ltp|cop|master|backup|continuous|power|output|备用|主用|常用|额定|功率))+[\s()（）\/.:-]*$/i;
  const unitsOfTitle = (x) => {
    const s = String(x || "").replace(/g\s*\/\s*kw|kw\s*\.?\s*h|kwm|kwt/gi, " ");
    const dual = s.match(/(kva|kwe?)(?:\s*[\/／\\,-]\s*|\s+)(kva|kwe?)(?![a-z])/i);
    if (dual && /kva/i.test(dual[1]) !== /kva/i.test(dual[2])) return [/kva/i.test(dual[1]) ? "kVA" : "kW", /kva/i.test(dual[2]) ? "kVA" : "kW"];
    const a = /kva/i.test(s), w = /kwe?(?![a-z])/i.test(s);
    return a && !w ? ["kVA"] : w && !a ? ["kW"] : [];
  };
  const rateOfTitle = (x) => {
    const s = undot(x), pr = RATE_PR.test(s), sb = RATE_SB.test(s);
    return pr && !sb ? "prime" : sb && !pr ? "standby" : pr && sb ? "mixed" : RATE_OTHER.test(s) ? "other" : null;
  };
  const orderOfTitle = (x) => { const m = String(x || "").match(/(prime|主用|常用|standby|备用)\s*[\/／]\s*(prime|主用|常用|standby|备用)/i); if (!m) return null; const k = (w) => (RATE_SB.test(w) ? "standby" : "prime"); return k(m[1]) !== k(m[2]) ? [k(m[1]), k(m[2])] : null; };
  const FIG_CELL = /^\d+(?:[.,]\d+)?(?:kva|kwe?)?$/i, PAIR_CELL = /^(\d+(?:[.,]\d+)?)(kva|kwe?)?[\/／](\d+(?:[.,]\d+)?)(kva|kwe?)?$/i, NO_CELL = /^[-–—/]*$/;
  // Two figures under one title that names both units ("Prime (KVA/KW)" over "2750/2200" or over "20 | 16"): the larger
  // is the kVA whatever order the title has (sunny-weifang writes "KW/KVA" over "2750/2200"), and they are a pair only at
  // power factor about 0.8 (0.75 to 0.86: "27.5/33", xinhengxin) or 1: "250/275" under "功率 (KW/KVA)" (xingguang) is
  // prime and standby kW, so it is left out.
  const fitPair = (a, b) => { const p = a >= b ? { kVA: a, kW: b } : { kVA: b, kW: a }; return pf08(p.kVA, p.kW) || p.kVA === p.kW || (p.kW >= 0.75 * p.kVA && p.kW <= 0.86 * p.kVA) ? p : null; };
  function titledPowers(hs, cells, { gi = -1, ei = -1, ai = -1 } = {}, title = "") {
    const stop = Math.min(...[ei, ai, cells.length].filter((i) => i >= 0));
    const isPT = (x) => PW_TITLE.test(undot(x)) && !PW_NOT.test(x);
    const isTok = (x) => PW_TOKEN.test(undot(x));
    const flat = (c) => String(c ?? "").replace(/\s+/g, "");
    const val = (c) => Number(c.replace(/(kva|kwe?)$/i, "").replace(",", "."));
    const ratedWord = (x) => /rated|额定|master/i.test(undot(x));
    const sig = (x) => `${unitsOfTitle(x).join("/")}|${rateOfTitle(x) || (ratedWord(x) ? "rated" : "")}`;
    // The rating a lone figure set takes from the rest of the header: the table's title and the titles that are not about
    // the engine or another quantity ("柴油机功率（KW）主/备用" says nothing about the genset's output).
    const ctx = title + " " + hs.flat().filter((x) => !PW_NOT.test(x)).join(" ");
    // One reading: the titles PT of line h laid from cell p0, with the sub-titles sub (none: []); two = a title naming both
    // units spans two cells of bare figures. Null when the titles do not fit the row or contradict its figures.
    const read = (PT, p0, wider, sub, two, lone, aligned = false, nextT = "") => {
      const run = PT.length;
      // Cells per title: as many sub-titles as stay different from one another ("KW | KVA", "Rated | Standby"), one when
      // there is a sub-title per title ("(kW) | (kW)": units, not columns) or none.
      let k = 1;
      if (sub.length >= 2 * run) {
        k = 2;
        while ((k + 1) * run <= sub.length && new Set(sub.slice(0, k + 1).map(sig)).size === k + 1) k++;
        if (new Set(sub.slice(0, k).map(sig)).size !== k) k = 1;
      }
      // One sub-title per title also when the line of sub-titles goes on past the outputs ("(KW) | (KVA) | (KW) | (KVA) | (KW)"
      // under "PRIME POWER | PRIME POWER | STANDBY POWER | STANDBY POWER | ENGINE MODEL | ENGINE", mamo-power: the fifth is the
      // engine's kW), but only when the title line is laid cell for cell over the row (`aligned`: as many cells, the titles from
      // the row's first cell), so that each title is one cell and the sub-titles stand in the titles' order (buoc-3-r3).
      const perTitle = k === 1 && (sub.length === run || (aligned && sub.length > run));
      // A row wider than its titles, the titles naming no unit and no sub-title naming one: which title spans is not known.
      if (k === 1 && wider >= run && PT.every((x) => !unitsOfTitle(x).length) && !(perTitle && sub.some((x) => unitsOfTitle(x).length))) return null;
      const got = {}, clash = new Set(), bare = new Set(), at = {}, inh = new Set(), subU = new Set();
      let pos = p0, any = false, twoUsed = false, same = false, own = false, ordered = false;
      const put = (rate, unit, v, soft, key) => {
        if (!rate || rate === "other" || rate === "mixed" || !unit || !(v > 0)) return;
        const r = (got[rate] = got[rate] || {});
        if (soft && r[unit] == null) inh.add(rate + unit);
        // A second figure for one rating and unit: a title of its own (the 60 Hz columns after the 50 Hz ones) leaves the
        // first; a cell that only inherits its rating ("Standby power | /kw" over "20kW | 16kW") contradicts it; two
        // titles that name no rating ("kW/kVa | kW/kVa", sanq-power; "Pierwsza moc | Maksymalna moc", fengmao) do not say
        // which is which.
        if (r[unit] != null) { if (soft && r[unit] !== v) clash.add(rate); else if (rate === "rated" && r[unit] !== v && !/[56]0\s*hz|1[58]00\s*(rpm|r\/min)/i.test(key)) same = true; return; }
        r[unit] = v;
        at[rate] = title;
      };
      let last = null, title = 0;
      for (let j = 0; j < run; j++) {
        title = j;
        const t = PT[j], tUnits = unitsOfTitle(t), order = orderOfTitle(t);
        let tRate = rateOfTitle(t);
        // A title that is only a unit ("/kw", "KVA") carries the rating of the title before it.
        const inherits = !tRate && /^[\s()（）\/.:-]*(kva|kwe?)[\s()（）\/.:-]*$/i.test(t) && last;
        if (inherits) tRate = last; else if (tRate && tRate !== "mixed") last = tRate;
        for (let i = 0; i < k; i++) {
          const s = k > 1 ? sub[j * k + i] : perTitle ? sub[j] : "";
          const sUnits = unitsOfTitle(s), sRate = rateOfTitle(s) || (ratedWord(s) ? "rated" : null);
          const dualU = sUnits.length === 2 ? sUnits : tUnits.length === 2 && !sUnits.length ? tUnits : null;
          // The title's own rating first: a sub-title is asked only when the title names none ("Kw" over "Rated | Standby").
          const rate = (tRate && tRate !== "mixed" ? tRate : null) || (sRate && sRate !== "mixed" ? sRate : null) || "rated";
          const key = (t + "|" + s).toLowerCase().replace(/\s+/g, "");
          if (two && dualU) {
            const a = flat(cells[pos]), b = flat(cells[pos + 1]);
            pos += 2;
            if (pos > stop) return null;
            if (NO_CELL.test(a) && NO_CELL.test(b)) continue;
            if (!FIG_CELL.test(a) || !FIG_CELL.test(b)) return null;
            any = twoUsed = true;
            const ua = unitOfCell(a), ub = unitOfCell(b);
            if (ua && ub) { if (ua !== ub) { put(rate, ua, val(a), inherits, key); put(rate, ub, val(b), inherits, key); } continue; }
            const p = fitPair(val(a), val(b));
            if (p) { put(rate, "kVA", p.kVA, inherits, key); put(rate, "kW", p.kW, inherits, key); }
            continue;
          }
          const c = flat(cells[pos]);
          pos++;
          if (pos > stop) return null;
          if (NO_CELL.test(c)) continue;
          const pm = c.match(PAIR_CELL);
          if (!pm && !FIG_CELL.test(c)) return null;
          any = true;
          if (pm) {
            const a = +pm[1].replace(",", "."), b = +pm[3].replace(",", "."), ua = pm[2] && (/kva/i.test(pm[2]) ? "kVA" : "kW"), ub = pm[4] && (/kva/i.test(pm[4]) ? "kVA" : "kW");
            const ord = order || orderOfTitle(s);
            if (ua && ub) { if (ua !== ub) { put(rate, ua, a, inherits, key); put(rate, ub, b, inherits, key); } else if (ord) { put(ord[0], ua, a); put(ord[1], ua, b); } }
            // "60/70" under "输出功率 (主用/备用)" (bdadl): prime and standby in a unit nobody wrote, no kVA / kW pair.
            else if (ord) { const u = ua || ub || (tUnits.length === 1 ? tUnits[0] : sUnits.length === 1 ? sUnits[0] : null); if (!u) ordered = true; put(ord[0], u, a); put(ord[1], u, b); }
            else { const p = dualU ? fitPair(a, b) : pairOf(a, b); if (p && (dualU || pf08(p.kVA, p.kW))) { put(rate, "kVA", p.kVA, inherits, key); put(rate, "kW", p.kW, inherits, key); } }
            continue;
          }
          // The unit: the cell's own, then (a title over several cells) its sub-title, then the title.
          const tUnit = tUnits.length === 1 ? tUnits[0] : null, sUnit = sUnits.length === 1 ? sUnits[0] : null;
          const unit = unitOfCell(c) || (k > 1 ? sUnit || tUnit : tUnit || sUnit) || null;
          if (!unit && !dualU && wider <= 0 && (rate === "prime" || rate === "standby")) bare.add(rate);
          if (unitOfCell(c)) own = true;
          // the unit written in the sub-title of this very column ("Standby KVA | Prime KVA" under "POWER", baifa)
          else if (k > 1 && sUnit) subU.add(rate);
          put(rate, unit, val(c), inherits, key);
        }
      }
      if (!any || same || (two && !twoUsed)) return null;
      // The title right after the outputs is the engine's, yet the cell it falls on is a figure and the engine stands further on
      // ("Standby power | Prime power | Engine Model" over "Container type | kVA | kW" over "KDGC660S | 800 | 660 | 725 | 580 |
      // 4006-23TAG2A", camda-generator n155: two sub-titles for four figures, so "Standby" took 800 kVA and "Prime" 660 kW, which
      // is the standby kW): the titles account for only part of the outputs and do not fit this row (buoc-3-r3). Only a reading
      // that gave each title one sub-title (`perTitle`): a title naming both units over two cells ("Gensets power(KW/KVA)" over
      // "16 | 20 | 14.9 | 19", weiman n107) is another layout, left as it was.
      if (perTitle && nextT && engTitle(nextT) && ei > pos && FIG_CELL.test(flat(cells[pos]))) return null;
      for (const r of clash) delete got[r];
      // A unit-only title that took the rating of the title before it ("Prime Power (kW) | Standby (kW) | kVA" over "20 | 22 |
      // 25", jinjia-power: the 25 kVA is the prime 20 kW at 0.8, not the standby 22 kW) and makes with that rating's other
      // unit no pair at power factor 0.75–0.86 (or 1): its rating is not known, the figure is left out (catalog-bang-r1).
      for (const [rt, r] of Object.entries(got)) {
        if (!(r.kVA && r.kW)) continue;
        const q = r.kW / r.kVA;
        if ((q >= 0.75 && q <= 0.86) || q === 1) continue;
        for (const u of ["kVA", "kW"]) if (inh.has(rt + u)) delete r[u];
        if (!Object.keys(r).length) delete got[rt];
      }
      // What the figures themselves rule out: more kW than kVA, a prime output above the standby one, and a "prime" that
      // is 0.8 of the "standby" in the one unit both have ("输出功率(kw)" over "主用 | 备用" over "50 | 62.5", bdadl: kW and
      // kVA under the wrong titles). A pair below power factor 0.7 is a figure typed wrong ("150 | 1187.5", gordon-power;
      // "2068 | 165", kaihua): that rating is left out.
      for (const r of Object.values(got)) if (r.kVA && r.kW && r.kW > r.kVA * 1.001) return null;
      for (const [k, r] of Object.entries(got)) if (r.kVA && r.kW && r.kW < 0.7 * r.kVA) delete got[k];
      for (const u of ["kVA", "kW"]) {
        const p = got.prime && got.prime[u], s = got.standby && got.standby[u];
        if (!p || !s) continue;
        if (p > s * 1.001) return null;
        // (the row's titles are then not trusted at all; figures that carry their own unit, "8kVA | 10kVA", or that
        // each have a title of their own, "kVA LTP | kVA PRP" over "2500 | 2000", stand; so do figures whose unit is
        // written in the sub-title of each of the two columns, "Standby KVA | Prime KVA" under one title "POWER" over
        // "2500 | 2000": the source says the unit twice (Khoa 23/11/2026; a unit in the covering title only still vetoes)
        if (!own && !(subU.has("prime") && subU.has("standby")) && at.prime === at.standby && Object.keys(got.prime).length === 1 && Object.keys(got.standby).length === 1 && Math.abs(p - 0.8 * s) <= 0.011 * s) return { veto: true };
      }
      let n = 0;
      for (const r of Object.values(got)) n += Object.keys(r).length;
      // Prime and standby titled over figures in a unit nobody wrote ("主用功率 | 备用功率" over "20 | 23", no line of
      // sub-titles, no figure after them): no output can be read, and the two cells are no kVA / kW pair either.
      if (!n && ordered) return { n: 0, got: null, end: pos };
      if (!n) return lone && bare.size === 2 && !(pos < stop && (FIG_CELL.test(flat(cells[pos])) || PAIR_CELL.test(flat(cells[pos])))) ? { n: 0, got: null, end: pos } : null;
      // One figure set with no rating word on its title: the rating the rest of the header names.
      let power = got;
      if (got.rated && !got.prime && !got.standby) {
        const p = RATE_PR.test(undot(ctx)), s = RATE_SB.test(undot(ctx));
        if (p && !s) power = { prime: got.rated }; else if (s && !p) power = { standby: got.rated };
      }
      return { n: n * 4 + (got.prime ? 1 : 0) + (got.standby ? 1 : 0), got: power, end: pos };
    };
    // Every line that has output titles is tried, with each line of sub-titles and with none; the reading that places the
    // most figures is kept (the line "Prime Power (kW) | Prime Power (kVA) | …" under "… | Prime | Standby", acepow).
    let best = null, veto = false;
    for (const h of hs) {
      const tp = h.findIndex(isPT);
      if (tp < 0) continue;
      let run = 0;
      while (tp + run < h.length && isPT(h[tp + run])) run++;
      // Where the first output cell is: the genset's model under its title, else the titles from the row's first cell (a
      // blank first title with a row one cell shorter is a stray cell), else, on a line of sub-titles that starts with the
      // outputs, right after the model.
      const tm = h.slice(0, tp).findIndex((x) => /model|型号|机组|^\s*type\s*$|set\s*type/i.test(x));
      let p0;
      // (gi > 1: the genset code is in a column after the outputs, "功率 | 备用功率 | 品牌 | 整机编号", zhengchi; they are not "right after the model")
      const subline = gi >= 0 && gi <= 1 && tm < 0 && tp === 0;
      if (gi >= 0 && tm >= 0) p0 = tp + gi - tm;
      else if (subline) p0 = gi + 1;
      else if (!h[0] && h.length === cells.length + 1) p0 = tp - 1;
      else p0 = tp;
      if (p0 < 0 || (gi >= 0 && tm < 0 && tp > 0 && p0 <= gi)) continue;
      // A figure where the model's title is (the row has no model cell, weiman "10 | 12.5 | 11 | 14"): the titles are
      // shifted by cells nobody can count.
      if (gi < 0 && tm >= 0 && FIG_CELL.test(flat(cells[tm]))) continue;
      // How many cells the row has beyond this line's titles (laid from the same first cell).
      const wider = subline ? 0 : cells.length - h.length - (p0 - tp);
      // The sub-titles of the outputs: the first run of unit / rating words on another line, where the outputs start.
      // A title followed by blank titles spans them when that line has a sub-title under each ("STANDBY POWER |  | PRIME
      // POWER | " over " | KVA | KW | KVA | KW", sunkings): each cell then has its title and its sub-title.
      const PT = h.slice(tp, tp + run), tries = [[PT, []]];
      for (const u of hs) {
        if (u === h) continue;
        const i = u.findIndex(isTok);
        if (i < 0 || ![0, tp - 1, tp, p0].includes(i)) continue;
        let n = 0;
        while (i + n < u.length && isTok(u[i + n])) n++;
        tries.push([PT, u.slice(i, i + n)]);
        if (i !== tp) continue;
        const wide = [];
        for (let t = tp; t < h.length && isTok(u[t]) && (isPT(h[t]) || (!h[t] && wide.length)); t++) wide.push(h[t] || wide[wide.length - 1]);
        if (wide.length > run) tries.push([wide, u.slice(tp, tp + wide.length)]);
      }
      for (const [titles, sub] of tries) for (const two of [false, true]) {
        const r = read(titles, p0, wider - (titles.length - run), sub, two, tries.length === 1, h.length === cells.length && p0 === tp, h[tp + titles.length] || "");
        if (r && r.veto) { veto = true; continue; }
        // The cells this line's titles account for: its outputs and, on a line that goes on, the titles after them.
        if (r && (!best || r.n > best.n)) best = { ...r, start: p0, end: subline ? r.end : Math.max(r.end, p0 + h.length - tp) };
      }
    }
    if (!best || veto) return undefined;
    // The figures against the titles. Two neighbouring cells that are a kVA / kW pair at power factor 0.8 stand against
    // the reading when the titles do not account for them: a header shorter than the row ("Model | [kVA]" over "10P | 10 |
    // 8 | 11 | 8,8", cgm-italia), or two such pairs of which the titles call a kVA a kW ("功率（主用）Power(KW) | 功率（备用）
    // Power(KW)" over "250 | 313 | 275 | 344", yingtai-group). Then the titles are not trusted and the caller pairs strictly.
    // Not when such a pair starts before the outputs, on a cell with a title of its own ("Frequency | Prime Power …" over
    // "50 | 64 | 80 | 70 | 88", victory: 50 Hz and 64 kW are no pair).
    const from = gi >= 0 ? gi + 1 : 0, alt = powersIn(cells.slice(from, stop), "", true);
    if (alt) {
      const has = (c, v) => { const m = c.match(PAIR_CELL); return m ? +m[1].replace(",", ".") === v || +m[3].replace(",", ".") === v : FIG_CELL.test(c) && val(c) === v; };
      const at = (v) => { const i = cells.findIndex((c, j) => j >= from && j < stop && has(flat(c), v)); return i < 0 ? Infinity : i; };
      const figs = Object.values(alt).flatMap((p) => Object.entries(p)).map(([u, v]) => [u, v, at(v)]);
      const mine = new Map();
      for (const p of Object.values(best.got || {})) for (const [u, v] of Object.entries(p)) mine.set(v, u);
      const both = Object.values(alt).filter((p) => p.kVA && p.kW).length === 2;
      if (!figs.some(([, , i]) => i < best.start) && (figs.some(([, , i]) => i >= best.end) || (both && figs.some(([u, v]) => mine.has(v) && mine.get(v) !== u)))) return undefined;
    }
    return { power: best.got };
  }
  // Label tables ("Engine model: X", "| Prime power | 300kVA |"): one model per value column.
  // A heading line of a datasheet: "engine" / "alternator" for the part the lines below are about, null for a genset
  // section (performance, dimensions...), "keep" for a sub-heading that does not change the part ("Cooling system"),
  // undefined when the line is not a heading.
  function headingOf(text) {
    // Spaces between two Han characters are layout ("柴 油 机 技 术", senci n113; qua-tai-senci 30/11/2026).
    const s = String(text || "").trim().replace(/[:：]$/, "").replace(HAN_SP, "$1");
    if (!s || s.length > 50 || /[:：|]/.test(s) || /\d/.test(s) || !/[a-z一-鿿]{3}/i.test(s)) return undefined;
    if (/^(diesel\s+|gas\s+)?engine(\s+(specifications?|spec|data|parameters?|technical\s+(data|specifications?|parameters?)|details?|information))?$|^(发动机|柴油机)(参数|技术参数|技术规格|技术)?$/i.test(s)) return "engine";
    if (/^(alternator|generator)(\s+(specifications?|spec|data|parameters?|technical\s+(data|specifications?|parameters?)|details?|information))?$|^(发电机|电球)(参数|技术参数|技术规格|技术)?$/i.test(s)) return "alternator";
    if (/^(general|performance|genset|generator\s+set|dimensions?|weights?|canopy|enclosure|control|controller|standards?|package|scope|fuel\s+consumption|机组|外形|控制)/i.test(s)) return null;
    return "keep";
  }
  // bareModel: a bare "Model: X" with no part heading above it is the engine, or the alternator when X is an
  // alternator code (a page listing gensets one after the other: "Model: KTAA19-G6A" ... "Model: HC534FS").
  // engineModel: an engine maker's table (a datasheet that lists its engines side by side: "| Model | NEF45TM2A | NEF67TM3A"):
  // the bare "Model" row names the engines, one per column, not gensets.
  // Sheets of one model whose rows hold two label | value pairs, each part under a "Details" row (Depco, Kena:
  // "| Details Engine | Brand | Weichai", "| Model | WP10D238E201 | Fuel | Diesel", "| Prime output | 180kW/225kVA |
  // Standby output | 200kW/250kVA"; Khoa 16/11/2026): the "Details" cell is a heading, every pair a line of its own.
  const DETAILS = /^details\s+(\S.*)$/i;
  function unpairDetails(lines) {
    if (!lines.some((l) => DETAILS.test(cellsOf(l)[0] || ""))) return lines;
    const out = [];
    for (const l of lines) {
      let c = cellsOf(l);
      const d = (c[0] || "").match(DETAILS);
      if (d) {
        out.push(`| ${d[1].trim()}`); c = c.slice(1);
        // "| Details Genset | Model | ZSY-300" (Kena): the model of the genset section is the genset's.
        if (/genset|generator\s+set/i.test(d[1]) && /^model$/i.test(c[0] || "")) c = ["Genset Model", ...c.slice(1)];
      }
      // "| 3 phase power | Rated power | 300kw/375kva | Rated voltage | 230V/380V" (Kena): a sub-heading, then pairs.
      if (c.length >= 5 && c.length % 2 === 1) { out.push(`| ${c[0]}`); c = c.slice(1); }
      if (c.length >= 4 && c.length % 2 === 0) for (let i = 0; i < c.length; i += 2) out.push(`| ${c[i]} | ${c[i + 1]}`);
      else if (c.length) out.push(`| ${c.join(" | ")}`);
    }
    return out;
  }
  function fromLabelTable(lines0, { bareModel = false, engineModel = false, note = () => {}, merged = [], spans = [], headKeys = [], altFanRow = false } = {}) {
    // "| Engine Model: | 404A-22G1 | Alternator Model: | TAL-A40-F" (acepow): two "label: | value" pairs on one line are two
    // lines; read as one, the second label and its value became more values of the first (TAL-A40-F an engine).
    const lines = unpairDetails(lines0).flatMap((l) => { const c = cellsOf(l); return l !== undefined && c.length === 4 && /[:：]$/.test(c[0]) && /[:：]$/.test(c[2]) ? [`| ${c[0]} | ${c[1]}`, `| ${c[2]} | ${c[3]}`] : [l]; });
    // A "Details" sheet names its genset in the heading row: a bare "Model" whose part heading the page lost
    // (depco "| Model | 4B3.9-G1 | Fuel | Diesel" with no "Details Engine" above) is the engine or the alternator.
    // The engine comes first on these sheets: the first bare "Model" is the engine, the next the alternator (an
    // alternator-like code is no sign here: Mitsubishi's engine "S4L2" looks like a Stamford frame).
    const details = unpairDetails(lines0) !== lines0;
    if (details) bareModel = true;
    const cols = [];
    // "3,333" is 3333 (comma and exactly three digits: thousands, Khoa 14/11/2026), unless the sheet's own lines write
    // decimal commas ("3,51 l/h", "12,5": then "3,333" stays unknown and is left out; mwm n1028 read 3.333 kW for 3333).
    const decComma = lines0.some((l) => /\d,\d{1,2}(?![\d,])/.test(l));
    const fnum = (s) => (/^\d{1,3}(,\d{3})+$/.test(s) ? (decComma ? NaN : +s.replace(/,/g, "")) : +s.replace(",", "."));
    // The first line naming a value wins: single-model pages often list related models further down.
    const put = (j, k, v) => { const c = (cols[j] = cols[j] || {}); if (c[k] == null) c[k] = v; };
    // A second line adds the other unit of a rating only when the two are one output: kW = 0,8 × kVA (rounded) or
    // kW = kVA. Else the later line is another machine's ("Prime Power: 312.5KVA" of the genset, then "Prime power |
    // KW | 280" of its engine, longkai: 312,5 kVA / 280 kW; rà soát 18/11/2026) and is left out.
    const merge = (j, k, v) => {
      const c = (cols[j] = cols[j] || {}), cur = c[k] || {}, nx = { ...v, ...cur };
      const cross = (cur.kVA != null) !== (cur.kW != null) && nx.kVA != null && nx.kW != null;
      if (cross && nx.kW !== nx.kVA && Math.abs(nx.kW - 0.8 * nx.kVA) > Math.max(0.5, 0.02 * nx.kVA)) return;
      c[k] = nx;
    };
    // Datasheets put the engine and the alternator under their own heading ("Engine specification", then
    // "Model | 4B3.9-G11"): a bare "Model" or "Brand" line belongs to the part whose heading it is under.
    let part = null, splitHead = false;
    // A two-column PDF flattened line by line (a line "| Engine-SDEC | Power factor | 0.8": longkai, xinhengxin): the set's lines and
    // the alternator's interleave ("Alternator", "| Rated prime power | kva | 562", "| Model | 544D", "| Phase | 3"), so the part
    // heading does not tell whose a line is. partKey gives no part's key there (buoc-4-h): `phase` stays the set's, ambient unread.
    // Also "| Engine-DCEC Cummin | s" (the heading cut in two cells) and "Controller-DEEPSEA" (longkai n1067).
    const twoCol = lines0.some((l) => /^(engine|alternator|controller)\s*[-–]\s*[a-z]/i.test(cellsOf(l)[0] || ""));
    // GFE datasheets head the sheet with "| Engine | Alternator", then "| Cummins | Stamford | GFE2200CSC" (makes and
    // the genset model) and "| QSK50-G17 | S7L1D-G41" (models): stack counts the lines read after that heading.
    let stack = 0, engBlock = false, engLead = false;
    // The cells of the last line of fuel units ("| Rating | gr/kWh | L/hr"): the unit of each column of the fuel lines below.
    let fuelUnits = null, pendBS = null;
    // Models running across line up at the right: a row with a second label cell ("| Engine | Engine Model | LPG210 |
    // LPG420 | LPG620" beside "| Frequency (Hz) | 50 | 50 | 50") has its extra cells joined to the label (2026-11-03:
    // LPG420 took the 8.5 kVA of LPG620).
    // Only a table where most rows have several values: a single-model sheet may put two pairs on one row
    // ("| Cooling Method | Water Cooling | Ambient Temp | ≤40 C").
    const all = lines.map((l) => cellsOf(l).length - 1).filter((n) => n >= 1), widths = all.filter((n) => n >= 2), count = new Map();
    for (const n of widths) count.set(n, (count.get(n) || 0) + 1);
    const W = widths.length >= all.length * 0.6 ? [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] : null;
    // Only label words are joined; numbers there are a second figure per model (50 / 60 Hz columns).
    const wjoin = (c) => (W && c.length - 1 > W && c.length - 1 <= W + 2 && !c.slice(1, c.length - W).some((x) => /\d/.test(x)) ? [c.slice(0, c.length - W).filter(Boolean).join(" "), ...c.slice(c.length - W)] : c);
    // Engines side by side: a row that does not have exactly one value per model (cells merged over several models in
    // the source) cannot be laid over the columns, so none of it is used.
    const MODEL_ROW = /^(model|model\s*series|models?|型号)$/;
    const M = engineModel ? (lines.map((l) => cellsOf(l)).find((c) => c.length > 2 && MODEL_ROW.test(c[0].replace(/[:：\s]+$/, "").toLowerCase())) || []).slice(1).filter(Boolean).length : 0;
    // Models side by side (gan-theo-vi-tri-cot, Khoa 01/12/2026 Q1 / Q3): a value is the model's whose column it STANDS in, not the
    // model's of the same rank among the cells left after dropping empty and unit cells. mhiet n105 "| Model | Unit | SEP475 | …",
    // "| Engine Model Name | | S6B3-PTA | …", "| Displacement | Litre | 14.60 | …": "Unit" / "Litre" are not dropped while "kW" / "mm"
    // are, so the displacements and the genset models went one model to the right (S6R-PTA took 18,56 of S6A3-PTA).
    // The columns are those of the first model line (label "model / type / 型号", two different codes or more): `refCells` its value
    // cells, `refCode` the positions of its codes; a column is the POSITION of a cell in that line. Each line (`cellsAt`):
    //   - as many value cells as the model line, none of them a unit cell where the model line has a code: cell by cell, same positions;
    //   - else, in a table laid out model by model (`strict`: at least STRICT_SHARE of its value lines have as many cells as the model
    //     line and two values or more): when its cells left after dropping empty and unit cells are exactly one per code, the i-th goes
    //     to the i-th code's column; any other line (a cell merged over several models, "| 压缩比 | 18.5" under six, changchai n2003;
    //     a line of another block, six cells under four models, bison n1002) does not say which model a value is for: nothing (note);
    //   - else (not `strict`), as before this rule: the i-th cell kept goes where the model line's i-th non-empty cell stands.
    // A one-model datasheet with its open / silent variants on the model line ("| Model | GPC150S5 | GPC150D5", then one value per
    // line, genlitec: 9–13 % of its lines have two values) is not `strict`: its one-value lines stay the first model's, as before.
    let refCells = null, refCode = null, strict = false;
    if (!twoCol && !details) for (const l of lines) {
      const c = wjoin(cellsOf(l));
      if (c.length < 3 || !/model|型号|机型|type/i.test(c[0] || "")) continue;
      const raw = c.slice(1), ps = raw.map((v, p) => (isCode(v) ? p : -1)).filter((p) => p >= 0);
      if (ps.length < 2 || new Set(ps.map((p) => keyOf(raw[p]))).size < 2) continue;
      refCells = raw; refCode = ps; break;
    }
    // A code standing over the unit column ("| Engine type | TCG 2020 | V12 | V12 K1 | …" over "| Dry weight genset | kg | 11,200 | …",
    // mwm n1040: the series' name above "mm", "dm3", "kg") is no model column: a position where the lines as wide as the model line
    // write a unit cell and never a figure.
    let unitCols = new Set();
    if (refCells) {
      const same = lines.map((l) => wjoin(cellsOf(l))).filter((c) => c.length - 1 === refCells.length);
      unitCols = new Set(refCode.filter((p) => same.some((c) => UNIT_CELL.test(c[p + 1] || "")) && !same.some((c) => /^\d/.test(c[p + 1] || ""))));
      refCode = refCode.filter((p) => !unitCols.has(p));
      if (refCode.length < 2) { refCells = null; refCode = null; }
    }
    // A line with label cells before as many value cells as the model line ("| 发电机 | 电机型号 | DAC184G | …", a part heading then
    // the label, changchai n2003), in a `strict` table only: the extra label cells (words: no digit, no "/", not a unit cell) are left
    // out, so the values stand at the model line's positions. The line keeps its first cell as its label, as before (only where the
    // values go changes, not which lines are read). Not in other tables: "| Cooling System | Water Cooled | Warranty | 1500 Hours"
    // (tecgen n125, two pairs on a line) has a value there.
    const rjoin = (c) => { const n = strict ? refCells.length : 0, x = c.length - 1 - n; return n && x > 0 && x <= 2 && c.slice(1, 1 + x).every((v) => !/[\d/]/.test(v) && !UNIT_CELL.test(v)) ? [c[0], ...c.slice(1 + x)] : c; };
    const refFilled = refCells ? refCells.map((v, p) => (v && !unitCols.has(p) ? p : -1)).filter((p) => p >= 0) : [];
    const sameCols = (c) => c.length - 1 === refCells.length && !refCode.some((p) => c[p + 1] && UNIT_CELL.test(c[p + 1]));
    const fitOf = (c) => { const f = c.slice(1).filter((v) => v && !UNIT_CELL.test(v)); return f.length === refCode.length ? f : null; };
    if (refCells) {
      const vl = lines.map((l) => wjoin(cellsOf(l))).filter((c) => c.length >= 2 && c.slice(1).some(Boolean));
      const full = vl.filter((c) => sameCols(c) && c.slice(1).filter((v) => v && !UNIT_CELL.test(v)).length >= 2);
      strict = full.length >= STRICT_SHARE * vl.length;
    }
    // K2 (k2-cap-tan-so, Khoa 02/12/2026 "đọc cặp theo dòng tần số = luật mới, PR riêng"): a `strict` table whose frequency line writes
    // TWO cells per model, a 50 Hz and a 60 Hz one ("| GENERATOR | Frequency (Hz) | 50 | 60 | 50 | 60 | 50 | 60" under three models,
    // genlitec n166 / n168; xinhengxin n104), or, with no frequency line, whose rated speed line does ("| Rated Speed (r/min) | 1500 | 1800
    // | 1500 | 1800 | …" under four engines, yongcai n135 / n143). `pair50[i]` is the place (0 or 1) of model i's 50 Hz cell in its pair, from
    // the frequency line (50 ↔ 60), else the speed line (1500 ↔ 1800, 3000 ↔ 3600); every pair of that line must be one, else no pairing.
    // A line of a frequency-bound figure (power, output, speed, current, consumption) with exactly two value cells per model then gives
    // model i the 50 Hz cell of pair i (Vietnam's frequency; the 60 Hz cell is not read, the record's `freq` stays as before). A speed
    // line must agree with the pairs (1500 / 3000 in every 50 Hz place: xinhengxin "3000 | 3600 | 3600 | 3000" does not) or it is not
    // read. Any other line (one value per pair, five cells under three models: bison n113) stays as before: not read.
    const PAIR_HEAD = 2, FREQ_BOUND = /power|output|功率|输出|speed|rpm|r\/min|转速|current|电流|consum|油耗|\bkw\b|kva/i;
    const SPEED_HEAD = /speed|rpm|r\/min|转速/i, FREQ_LINE = /frequency|频率|\bhz\b/i;
    const pairCells = (c) => {
      const r = c.slice(1).filter((v) => v && !UNIT_CELL.test(v));
      let k = 0;
      while (k < PAIR_HEAD && k < r.length && !/\d/.test(r[k])) k++;
      return { head: [c[0], ...r.slice(0, k)].join(" "), v: r.slice(k) };
    };
    const figOf = (v) => (/^\d+(?:\.\d+)?\s*(?:hz|rpm|r\/min)?$/i.test(String(v).trim()) ? parseFloat(v) : NaN);
    // The 50 Hz place of each pair of a line, or null when one pair is not (50, 60) / (1500, 1800) / (3000, 3600) in either order.
    const placesOf = (v, speed) => {
      const out = [];
      for (let i = 0; i < v.length; i += 2) {
        const a = figOf(v[i]), b = figOf(v[i + 1]);
        const ok = speed ? [[1500, 1800], [3000, 3600]] : [[50, 60]];
        const hit = ok.find(([x, y]) => (a === x && b === y) || (a === y && b === x));
        if (!hit) return null;
        out.push(a === hit[0] ? 0 : 1);
      }
      return out;
    };
    let pair50 = null;
    if (strict && refCode.length >= 2) {
      const N = refCode.length, wide = lines.map((l) => pairCells(wjoin(cellsOf(l)))).filter((x) => x.v.length === 2 * N);
      const fl = wide.filter((x) => FREQ_LINE.test(x.head) && !SPEED_HEAD.test(x.head)), sl = wide.filter((x) => SPEED_HEAD.test(x.head));
      if (fl.length) { const ps = fl.map((x) => placesOf(x.v, false)); if (ps.every((p) => p && p.join() === ps[0].join())) pair50 = ps[0]; }
      else if (sl.length) { const p = placesOf(sl[0].v, true); if (p) pair50 = p; }
    }
    // The 50 Hz cell of each model of a pair line: { cells } (one per code, in order), { bad } (a speed line against the pairs), or null.
    const pairOf50 = (c) => {
      if (!pair50) return null;
      const { head, v } = pairCells(c);
      if (v.length !== 2 * pair50.length || !FREQ_BOUND.test(head)) return null;
      if (SPEED_HEAD.test(head)) { const p = placesOf(v, true); if (!p || p.join() !== pair50.join()) return { bad: true }; }
      return { cells: pair50.map((o, i) => v[2 * i + o]) };
    };
    // A line that the columns cannot be laid over in a `strict` table.
    const unplaced = (c) => strict && !sameCols(c) && !fitOf(c) && !pairOf50(c)?.cells;
    // The [column, value] pairs of a line's value cells that `keep` passes (column = position in the model line; without a model line,
    // the rank among the cells kept, as before).
    const cellsAt = (c, keep) => {
      const raw = c.slice(1);
      if (!refCells) return raw.filter((v) => v && keep(v)).map((v, j) => [j, v]);
      if (sameCols(c)) return raw.map((v, p) => [p, v]).filter(([, v]) => v && keep(v));
      if (strict) { const f = fitOf(c) || pairOf50(c)?.cells; return f ? f.map((v, i) => [refCode[i], v]).filter(([, v]) => keep(v)) : []; }
      // COLUMN_SPAN (sua-gia-tri-sai-67): a listed table whose value columns each cover several model columns (open / silent pairs).
      const sp = spans.find((x) => x.models.length === refCells.length && x.models.every((m, p) => keyOf(refCells[p]) === keyOf(m)));
      if (sp) { const kept = raw.filter((v) => v && keep(v)); if (kept.length === sp.groups.length) return kept.flatMap((v, i) => sp.groups[i].map((p) => [p, v])); }
      // As before: the i-th cell kept goes where the model line's i-th non-empty cell stands (past them, to no model's column).
      return raw.filter((v) => v && keep(v)).map((v, i) => [refFilled[i], v]).filter(([j]) => j != null);
    };
    // A generating set runs at 1000-1800 rpm (3000 / 3600 for two poles): a column whose rated speed is written and is another
    // (Yuchai "Rated power/Speed | 176/2200": a vehicle engine) is not read; a column with no rated speed stays.
    const badCol = new Set();
    if (M) for (const l of lines) {
      const c = cellsOf(l), lb = (c[0] || "").toLowerCase();
      if (!/(rated|power|kw)[^|]*(speed|rpm|r\/min)|rated\s*(speed|rpm)|额定转速/.test(lb) || /over|idle|max|torque/.test(lb)) continue;
      const v0 = c.slice(1).filter((x) => x && !UNIT_CELL.test(x));
      if (v0.length !== M && !(refCells && sameCols(rjoin(wjoin(c))))) continue;
      (refCells ? cellsAt(rjoin(wjoin(c)), (x) => !UNIT_CELL.test(x)) : v0.map((x, j) => [j, x])).forEach(([j, x]) => { const r = Number(((/power|kw/.test(lb) && x.includes("/") ? x.split("/")[1] : x).match(/\d{3,4}/) || [])[0]); if (r && ![1000, 1200, 1500, 1800, 3000, 3600].includes(r)) badCol.add(j); });
    }
    // The label of a line ("Engine Type: 4-stroke diesel", "| Rated Engine Output | …"): what stands before the value.
    const labelOf = (x) => String(x || "").replace(/^\|\s*/, "").split(/[:：|]/)[0];
    const plainSheet = !details && lines.every((x) => !String(x).includes("|")) && lines.filter((x) => /^\s*model\s*[:：]/i.test(x)).length >= 2
      && !lines.some((x) => /(engine|alternator|generator|genset)\s*(model|ref)/i.test(labelOf(x)));
    // A line of the genset's output (its label), and the output labels naming no rating that the sheet repeats with other figures
    // while another line names prime or standby (L1-B7, 24/11/2026; endress n1017: "Prime power (PRP) [kVA/kW] | 45,5/36,4", then
    // "Power [kVA/kW] | 21,8/17,5", "| 25/20", … for the other sets of the range): those lines list other products, none is read.
    const OUT_LINE = (L) => /power|output|capacity|rating|功率|công suất/i.test(L) && !/factor|engine|消耗|consum|start|heater|charg|battery|启动|起动|加热|充电/i.test(L);
    const listedOut = new Set();
    {
      const seen = new Map();
      let named = false;
      for (const l of lines) {
        const c = cellsOf(l), L = String(c[0] || "").toLowerCase();
        if (c.length < 2 || !OUT_LINE(L)) continue;
        if (PRIME_RATE.test(L) || STANDBY.test(L)) { named = true; continue; }
        const k = L.trim(), v = c.slice(1).join("|");
        if (!seen.has(k)) seen.set(k, new Set());
        seen.get(k).add(v);
      }
      // Only a label that names the pair of units ("[kVA/kW]") written with two different figures or more (endress n1020: "Power
      // [kVA/kW] | 35,1/28,1", then "| 43/34,4", its own): a range list.
      if (named) for (const [k, vs] of seen) if (vs.size >= 2 && /kva\s*\/\s*kw|kw\s*\/\s*kva/i.test(k)) listedOut.add(k);
    }
    for (const [li, l] of lines.entries()) {
      let c = wjoin(cellsOf(l));
      if (c.length === 2 && /^engine$/i.test(c[0]) && /^alternator$/i.test(c[1])) { stack = 1; continue; }
      if (stack === 1 && c.length >= 2 && c.length <= 3 && !c.slice(0, 2).some((x) => /\d/.test(x))) {
        put(0, "engineBrand", c[0]); put(0, "altBrand", c[1]); if (c[2] && isCode(c[2])) put(0, "genset", c[2]); stack = 2; continue;
      }
      if (stack === 2 && c.length === 2 && isCode(c[0]) && isCode(c[1])) { put(0, "engine", c[0]); put(0, "alternator", c[1]); stack = 0; continue; }
      stack = 0;
      // The engine's block of a sheet that opens it with a line "| Diesel Engine | Model | 404D-22 | 404D-24G3" (the heading is the first cell of a line
      // with its label and values: "Diesel Engine | Model | <code> …", gtl-power n105; "| ENGINE | NOISE | 12V DC RECEPTACLE" of bison opens nothing): up to the next line that opens another part (alternator, control system, dimension...).
      const raw = cellsOf(l);
      if (raw.length >= 4 && /^(diesel\s+)?engine$/i.test(raw[0].trim()) && /^model$/i.test(raw[1].trim()) && isCode(raw[2])) engBlock = true;
      else if (/^(alternator|generator|genset|control|controller|auxiliary|battery|power outlet|dimensions?|weight|safety)\b/i.test(raw[0].trim())) engBlock = false;
      // A two-column PDF sets a part heading in front of the other column's line ("| Engine-SDEC | Power factor | 0.8",
      // longkai): the heading starts the part, the rest is read as a line. Without it the engine's "Model" below was
      // read under "Alternator" (rà soát 18/11/2026: 136 engines read as alternators).
      const lead = c.length >= 3 && c[0].match(/^(engine|alternator)\s*[-–]\s*[a-z][a-z ]*$/i);
      if (lead) { part = lead[1].toLowerCase(); splitHead = false; c = c.slice(1); if (part === "engine") engLead = true; }
      // "| 发动机 | 参" / "| 发动机 | 参 数 DIESEL ENGINE SPECIFICATION" (shanhua n1024 / n1028; L1-B8, 24/11/2026): the heading
      // "发动机参数" split by the PDF into two cells, the second starting with "参" (of 参数, parameters). Read as the heading it is.
      const split = c.length === 2 && /^参/.test(c[1]) && /^(发动机|柴油机|发电机|电球)$/.test(c[0]);
      // "| 柴 油 机 技 术 | | |" (senci n113): a Han first cell with every other cell empty is a one-cell line. Not a Latin one:
      // slong n107 "| Engine | |" heads the first column of a petrol set's sheet, not its engine's lines (qua-tai-senci 30/11/2026).
      const hanOnly = c.length > 1 && /^[一-鿿\s]+$/.test(c[0] || "") && c.slice(1).every((x) => !x);
      const head = c.length === 1 || hanOnly ? headingOf(c[0]) : split ? headingOf(c[0]) : undefined;
      if (head !== undefined) { if (head !== "keep") { part = head; splitHead = split; } continue; }
      // "| Noise(LP1m): 100dB(A)": label and value in one cell.
      if (c.length === 1) { const m = c[0].match(/^([^:：]{2,60})[:：]\s*(.+)$/); if (m) c = [m[1].trim(), m[2].trim()]; }
      if (c.length < 2) continue;
      c = rjoin(c);
      const label = c[0];
      let vals = c.slice(1).filter((v) => v && !/^(kva|kw|kw\/kva|kva\/kw|v|hz)$/i.test(v));
      const unitCell = c.slice(1).find((v) => /^(kva|kw)$/i.test(v));
      if (!vals.length) continue;
      const L = label.toLowerCase();
      const bare = L.replace(/[:：\s]+$/, "").replace(HAN_SP, "$1"); // "型 号" (senci n113)
      if (M && !(refCells && sameCols(c)) && !MODEL_ROW.test(bare) && c.slice(1).filter((v) => v && !UNIT_CELL.test(v)).length !== M) continue;
      if (strict && !sameCols(c) && !fitOf(c) && pair50) {
        const pr = pairOf50(c);
        if (pr?.cells) note("cặp tần số 50 / 60 Hz (K2): mỗi model lấy ô 50 Hz của cặp mình", l);
        else if (pr?.bad) { note("cặp tần số 50 / 60 Hz (K2): dòng tốc độ trái cặp tần số, không gán", l); continue; }
      }
      if (unplaced(c)) {
        // MERGED_CELL_TO: one listed line's one value goes to one listed model's column (the line then reads as a line of the model line's width).
        // The model's column: where a line as wide as the model line (a genset or an engine model line) has the model.
        const mx = merged.find((x) => x.line.trim() === String(l).trim()), cs = c.slice(1).filter((v) => v && !UNIT_CELL.test(v));
        const pos = mx ? lines.map((x) => rjoin(wjoin(cellsOf(x)))).filter(sameCols).map((x) => x.slice(1).findIndex((v) => keyOf(v) === keyOf(mx.model))).find((p) => p >= 0 && refCode.includes(p)) ?? -1 : -1;
        // `cell`: the listed value cell of a line with fewer cells than models; none: the line's only value cell.
        const one = mx && (mx.cell != null ? cs[mx.cell] : cs.length === 1 ? cs[0] : null);
        if (!mx || pos < 0 || !one) { note("bảng nhiều model: dòng không xếp được vào cột model (ô gộp nhiều cột / khác số ô), không gán", l); continue; }
        note("ngoại lệ ô gộp", `${mx.khoa}, ${mx.why}`);
        c = [c[0], ...refCells.map((_, p) => (p === pos ? one : ""))];
        vals = [one];
      }
      const valsAt = cellsAt(c, (v) => !/^(kva|kw|kw\/kva|kva\/kw|v|hz)$/i.test(v));
      if (part && /^(model|model\s*no\.?|type\s*model|型号)$/.test(bare)) {
        // "| Model | LONGKAI | LK444E": the make, then the model (longkai datasheets).
        const mv = vals.length === 2 && !/\d/.test(vals[0]) && /^[a-z][a-z .&-]+$/i.test(vals[0]) && isCode(vals[1]) ? vals[1] : vals[0];
        if (isCode(mv)) put(0, part === "engine" ? "engine" : "alternator", mv);
        continue;
      }
      if (bareModel && !part && /^(model|model\s*no\.?|型号)$/.test(bare)) { if (isCode(vals[0])) put(0, (details ? cols[0]?.engine != null : ALT_CODE.test(vals[0])) ? "alternator" : "engine", vals[0]); continue; }
      // A sheet with no part headings (himoinsa, hipower: "Rated Engine Output: …", "Model: 4TNV88BGGEH", "Engine Type:
      // 4-stroke diesel" … "Model: S1L2.J1"): a bare "Model" beside an engine's line is the engine, not the genset;
      // a later one written as an alternator's code is the alternator (rà soát 18/11/2026: the engine was read as the
      // genset, "4-stroke diesel" as the engine).
      // Only such a sheet: every line "label: value" with no cells, two "Model" lines or more, none of them naming its part.
      if (plainSheet && !part && !bareModel && bare === "model" && c.length === 2) {
        const eng = cols[0]?.sheetEngine, code = isCode(vals[0]) && !/\s/.test(vals[0]);
        if (!eng && !code) continue;
        if (!eng && [lines[li - 1], lines[li + 1]].some((x) => ENGINE_LBL.test(labelOf(x)))) { put(0, "engine", vals[0]); cols[0].sheetEngine = true; continue; }
        if (eng && code && cols[0].alternator == null && ALT_CODE.test(vals[0])) { put(0, "alternator", vals[0]); continue; }
        // A third one (a second alternator offered, a controller) is not the genset's model.
        if (eng) continue;
      }
      if (part && /^(brand|make|manufacturer|品牌|厂家|制造商)$/.test(bare)) { put(0, part === "engine" ? "engineBrand" : "altBrand", vals[0]); continue; }
      // A line of fuel units only ("| Rating | gr/kWh | L/hr" over "| 100% PRP | 193 | 156", Baudouin 6M31G825/5 [1021]): the unit
      // of each column of the fuel lines below it with as many cells.
      if (c.length >= 3 && c.slice(1).every((x) => FUEL_UNIT_CELL.test(String(x).trim()))) fuelUnits = c.slice(1).map((x) => String(x).trim());
      let sk = partKey(specKey(label), twoCol ? "unsure" : part, label);
      // sua-3-nhan-thong-so (Khoa duyệt 12/12/2026; PLAIN_COOL_AIR, HEADING_KEYS): khoá theo bảng / NCC + đề mục, chỉ khi MỌI ô giá trị đúng
      // dạng của khoá mới (không thì giữ y cũ).
      const Lt = String(label || "").trim();
      const allFit = (k) => { const vs = c.slice(1).map((x) => String(x ?? "").trim()).filter(Boolean); return vs.length > 0 && vs.every((x) => { const val = specVal(x); return !!val && specFits(k, val) && !/^\d+[.,]$/.test(val); }); };
      if (sk === "airflow" && altFanRow && PLAIN_COOL_AIR.test(Lt) && allFit("coolAir")) sk = "coolAir";
      // "| Voltage regulation | (电压整定范围)： | ≥±5%" (shanhua; lượt 2 câu 3): ô nhãn chữ Hán ngay sau là DẢI CHỈNH → vAdjust, như nhãn longhong.
      // Ô chữ Hán là nhãn, không là cột giá trị: bỏ khỏi dòng (không thì số rơi sang cột thứ hai, không model nào nhận; trước đây vreg cũng không vào vì thế).
      else if (sk === "vreg" && c.length >= 3 && adjustCell(c[1]) && c.slice(2).every((x) => { const val = specVal(x); return !!val && specFits("vAdjust", val); })) { sk = "vAdjust"; c = [c[0], ...c.slice(2)]; }
      else if (!sk) { const h = headKeys.find((x) => x.label.test(Lt)); if (h && allFit(h.key)) sk = h.key; }
      // The second label | value pair of a line of exactly four cells, on a one-model sheet (buoc-4-h, điều phối 25/11/2026): "| Cooling
      // Method | Water Cooling | Ambient Temp | ≤40 C" (tecgen). Only the keys of buoc-4-h (SECOND_PAIR): the older keys keep their reading.
      // Also a sheet of two label | value pairs on every line (W === 3: senci n113 "| 额定功率（KW） | 300 | 过载能力 | 过载 10%一小时";
      // qua-tai-senci 30/11/2026), when the first and third cells are labels, not figures or codes (a three-model table's third cell is a value).
      const isLabel = (x) => !!x && !/^[\d\s.,/%~～±≤≥<>+*×-]+$/.test(x) && !isCode(x);
      if (c.length === 4 && !M && (!W || (W === 3 && isLabel(c[0]) && isLabel(c[2])))) {
        const k2 = partKey(specKey(c[2]), twoCol ? "unsure" : part, c[2]), v2 = specVal(c[3]);
        if (SECOND_PAIR.has(k2) && v2 && specFits(k2, v2)) { const col = (cols[0] = cols[0] || {}); col.specs = col.specs || []; if (!col.specs.some((x) => x.key === k2 && (!MULTI.has(k2) || x.value === v2))) col.specs.push({ key: k2, label: c[2], value: v2 }); }
      }
      if (sk && /^fuel/.test(sk) && !W) {
        const col = (cols[0] = cols[0] || {}), specs = (col.specs = col.specs || []), got = {};
        let load = sk === "fuel75" ? 75 : sk === "fuel50" ? 50 : 100;
        // The unit of a value cell (bo-doc-tieu-hao, Khoa 20/11/2026): a unit cell of the same line before it ("| 100% load(Prime
        // power) | L/h | 15", longkai; "| 100%负载油耗 | L/H | 384.05", lees), else the cell of its column in the unit line above.
        // Read as written, never by the figure. The L/h figure is taken before another unit's (the g/kWh column was read as
        // the figure); the unit cell is kept verbatim as `unitCell` for spec-norm, the value cell as written.
        const cells = c.slice(1), byLine = fuelUnits && fuelUnits.length === cells.length ? fuelUnits : null;
        let inUnit = null;
        const take = (k, val, unit) => {
          const lh = LH_TEXT.test(val) || (!!unit && LH_CELL.test(unit));
          if (got[k] && !(lh && !got[k].lh)) return;
          got[k] = { key: k, label, value: val, lh, ...(unit && !FUEL_UNIT_TEXT.test(val) ? { unitCell: unit } : {}) };
        };
        for (const [j, v] of cells.entries()) {
          const t = String(v).trim();
          if (FUEL_UNIT_CELL.test(t)) { inUnit = t; continue; }
          const unit = inUnit || (byLine && FUEL_UNIT_CELL.test(byLine[j]) ? byLine[j] : null);
          // "342.9 / 457.1 L/h (@75% / @100%)", "58.5 / 42.8 / 29.3 L/h (100% / 75% / 50% standby)": a figure per load the cell
          // names, in that order; the whole cell is the value of each key (spec-norm takes the figure at the key's load).
          const ml = multiLoad(t);
          if (ml) {
            for (const [i, ld] of ml.loads.entries()) {
              const k = ld === 75 ? "fuel75" : ld === 50 ? "fuel50" : ld === 100 ? "fuel" : null, u = ml.unit || unit;
              if (k && specVal(t) && specFits(k, `${ml.nums[i]}${u ? ` ${u}` : ""}`)) take(k, t, ml.unit ? null : unit);
            }
            continue;
          }
          const pct = String(v).match(/^\D*(\d{2,3})\s*%\s*\D*$/);
          if (pct && !/^[≤<~≈]?\s*\d[\d.,]*\s*%$/.test(t)) { load = Number(pct[1]); continue; }
          const val = specVal(v), k = load === 75 ? "fuel75" : load === 50 ? "fuel50" : load === 100 ? "fuel" : null;
          if (!k || !val || !specFits(k, val)) continue;
          take(k, val, unit);
        }
        // A key already read from a line in another unit takes the L/h figure of a later line too (generatordieselchina: "Fuel
        // Efficiency (g/kW·h) | 192" before the L/h line could be read): both stay, the L/h one after.
        const lhOf = (x) => LH_TEXT.test(x.value) || (!!x.unitCell && LH_CELL.test(x.unitCell));
        for (const g of Object.values(got)) {
          const i = specs.findIndex((x) => x.key === g.key);
          if (i < 0 || (g.lh && !specs.some((x) => x.key === g.key && lhOf(x)))) specs.push({ key: g.key, label: g.label, value: g.value, ...(g.unitCell ? { unitCell: g.unitCell } : {}) });
        }
        continue;
      }
      // A stroke line right under a bore line (boreStroke, duong-kinh-hanh-trinh): the bore of each column becomes bore × stroke, every
      // column or none (one figure per column on both lines; "mm" in a unit cell of either line is their unit).
      if (pendBS && pendBS.li === li - 1 && strokeOnly(label)) {
        // Column by column (gan-theo-vi-tri-cot): each stroke stands in the column of its bore.
        const mm = c.slice(1).some((x) => /^mm$/i.test(x)), sv2 = cellsAt(c, (v) => !UNIT_CELL.test(v));
        const u = (v) => (mm || pendBS.mm) && !/mm$/i.test(String(v).trim()) ? `${v} mm` : v;
        const both = sv2.length === pendBS.items.length && sv2.every(([j], i) => j === pendBS.items[i].j) ? pendBS.items.map((it, i) => boreStroke(pendBS.label, u(it.v), label, u(sv2[i][1]))) : [];
        if (both.length && both.every(Boolean)) { pendBS.items.forEach((it, j) => Object.assign(it.spec, both[j])); pendBS = null; continue; }
      }
      if (sk) {
        const svAt = cellsAt(c, (v) => !UNIT_CELL.test(v) && !newUnitCell(sk, v));
        const nUnit = NEW_KEYS.has(sk) ? c.slice(1).filter((v) => newUnitCell(sk, v)) : [];
        // "| N° of Cylinders / Valves | 6 / 24" (Baudouin [1021]): the label names the order, the first figure is the count.
        const cylValves = sk === "cyl" && /cylinders?\s*\/\s*valves/i.test(label);
        // Phases under "Alternator": the alternator's (`altPhase`) AND, as before this key, the set's `phase` (partKey).
        for (const k of sk === "altPhase" ? ["phase", "altPhase"] : [sk])
          svAt.forEach(([j, v]) => { const val = specVal(v); if (val && (specFits(k, val) || (cylValves && /^\d{1,2}\s*\/\s*\d{1,3}$/.test(val)))) { const col = (cols[j] = cols[j] || {}); (col.specs = col.specs || []); if (!col.specs.some((x) => x.key === k && dupKey(k, x.label) === dupKey(k, label) && (!MULTI.has(k) || x.value === val) && !x.engPrime)) col.specs.push({ key: k, label, value: val, ...(k === "elecv" && c.slice(1).some((x) => /^v\s*dc$/i.test(x)) ? { unitCell: "VDC" } : {}), ...(nUnit.length === 1 ? { unitCell: nUnit[0] } : {}) }); } });
        // "| 缸数-缸径x行程(mm) | 4-95×115 | 4-105×127" (comboSpecs): each column's cell that did not fit the bore.
        if (sk === "bore") svAt.forEach(([j, v]) => { const val = specVal(v), cb = val && !specFits("bore", val) && comboSpecs(label, v); if (cb) { const col = (cols[j] = cols[j] || {}); (col.specs = col.specs || []); if (!col.specs.some((x) => x.key === "bore")) col.specs.push(cb); } });
        // A bore line (boreStroke): its figures wait for a stroke line right under it. Only when each column tookthis line's figure.
        if (sk === "bore" && boreOnly(label)) {
          const items = svAt.map(([j, v]) => ({ j, v: specVal(v) })).map((it) => ({ ...it, spec: cols[it.j]?.specs?.find((x) => x.key === "bore" && x.label === label && x.value === it.v) }));
          pendBS = items.length && items.every((x) => x.spec) ? { li, label, items, mm: c.slice(1).some((x) => /^mm$/i.test(x)) } : null;
        }
        // "Engine type" is the engine model on some sites: read it as before too. So is "Alternator type" (buoc-4-h): endress "| Alternator
        // type | ECP32 2S4 C" is the alternator's code, and the line went on to the alternator's model before the key existed (victory
        // "Self-excited,2-pole,single phase" stays the record's `other` as before: no record, and `other` feeds config-bot's candidates).
        if (sk !== "engType" && sk !== "altType" && !keepOn(sk, label)) continue;
      }
      // "Engine ref." is the engine model on Kohler-SDMO sheets ("| Engine ref. | 4045TSG20 *", * = a footnote).
      // "Power model" (动力型号) is the engine on Koop pages ("| Power model | KD292F").
      if (/^engine\s+ref\.?$|^power\s+model$/.test(bare)) { valsAt.forEach(([j, v]) => isCode(v.replace(/\s*\*$/, "")) && put(j, "engine", v.replace(/\s*\*$/, ""))); continue; }
      if (ENGINE_LBL.test(L) && /model|type|型号|^\s*(diesel\s*)?engine\s*$|发动机$|柴油机$/i.test(L) && !/brand|make|manufactur|speed|power|output|cylinder|displace|bore|governor|consum|oil|cool|start|origin|品牌|厂家/i.test(L))
        valsAt.forEach(([j, v]) => !(STROKE_VAL.test(v) && !String(v).split(/[\s,]+/).some((w) => /[a-z]/i.test(w) && /\d/.test(w) && !/stroke|cycle|冲程/i.test(w))) && put(j, "engine", v)); // "Engine Type: 4-stroke diesel" names no model
      else if (ENGINE_LBL.test(L) && /brand|make|manufactur|品牌|厂家/i.test(L)) valsAt.forEach(([j, v]) => put(j, "engineBrand", v));
      else if (ALT_LBL.test(L) && /brand|make|manufactur|品牌|厂家/i.test(L)) valsAt.forEach(([j, v]) => put(j, "altBrand", v));
      else if (ALT_LBL.test(L) && !/power|output|efficien|insulat|protect|voltage|regulat|excit|bearing|winding|pitch|temp|speed|frequency|cool/i.test(L)) valsAt.forEach(([j, v]) => /\d/.test(v) && put(j, "alternator", v)); // a model has a digit: "| Alternator | Control system" is two headings
      // "Starting power: 1,4 kW" is the starter motor's, a heater's or a charger's power is its own: not the genset's.
      else if (OUT_LINE(L)) {
        const kind = PRIME_RATE.test(L) ? "prime" : STANDBY.test(L) ? "standby" : "rated", kind0 = kind;
        // "Maximum Power (kw) | 24.5 | 24.2" inside the engine's block ("| Diesel Engine | Model | 404D-22 | 404D-24G3" opens it, gtl-power n105) is the ENGINE's power:
        // the label has no "engine" in it and the part heading is the first cell of a line, not a heading line of its own (so `part` stays empty).
        // "Max power(with fan) | Kw | 575" (longkai-power n1101 / 1145 / 1149 / 1159, two interleaved columns of alternator and engine) is the engine's
        // gross power with its fan (575 against a set's 572 kW standby): kept as the engine's power spec, never as the set's.
        if (kind === "standby" && /max(imum)?\s*power\s*\(\s*with\s*fan/i.test(L) && !STANDBY_NAMED.test(L)) { note("công suất tối đa (with fan) là của động cơ, không là công suất tổ máy", l); continue; }
        if (kind === "standby" && MAX_POWER.test(L) && !STANDBY_NAMED.test(L) && engBlock) { note("công suất tối đa ghi dưới dòng động cơ, không là công suất tổ máy", l); continue; }
        // no-nho-bo-doc (12/12/2026): on a flattened two-column sheet (longkai "| Engine-SDEC | Power factor | 0.8" opens the engine's
        // column) the set writes its ratings "| Rated prime power | kva | 113" and the engine "| Prime power | KW | 96": a line of exactly
        // that label with a "KW" unit cell after an "Engine-…" heading is the ENGINE's prime power, never the set's (the merge rule let
        // 184 kW through for a 225 kVA / 180 kW set, and 200 kW for a 200 kVA one). Read as the engine's power spec, the unit cell kept.
        // Same for "| Rated net power(with fan) | Kw | 358" of these sheets (the engine's column, n1089 QSNT-G3: read as the set's `rated`
        // 358 kW beside its 400 kVA prime, it then made the engine's 320 kW look absurd to row-flags).
        const netFan = /^rated\s*net\s*power\s*\(\s*with\s*fan\s*\)$/.test(bare);
        if (twoCol && engLead && ((kind === "prime" && /^prime\s*power$/.test(bare)) || (kind === "rated" && netFan)) && /^kw$/i.test(unitCell || "")) {
          valsAt.forEach(([j, v]) => { if (/^\d+(\.\d+)?$/.test(String(v).trim())) { const col = (cols[j] = cols[j] || {}); (col.specs = col.specs || []); if (!col.specs.some((x) => x.key === "engPower" && x.label === label)) col.specs.push({ key: "engPower", label, value: String(v).trim(), unitCell, engPrime: true }); } });
          // (`engPrime`: the sheet's own "Max power(with fan) | Kw | 1007" below is a second engine power, kept beside it, as before)
          note(netFan ? "công suất \"Rated net power(with fan) | Kw\" của tờ hai cột (sau tiêu đề Engine-) là của động cơ, không là công suất tổ máy" : "công suất \"Prime power | KW\" dưới tiêu đề Engine- của tờ hai cột là của động cơ, không là công suất tổ máy", l); continue;
        }
        if (kind === "rated" && listedOut.has(L.trim())) { note("dòng công suất không ghi mức lặp lại với số khác (danh sách máy khác)", l); continue; }
        // An output in kW only, one figure, under the engine's heading recognised from a heading split in two cells ("常用功率 Base
        // Output Power (kW) | 240" under "| 发动机 | 参", shanhua; L1-B8) is the engine's, not the set's. Only after such a heading:
        // two-column PDFs set "Engine" before lines of the set ("| Stand by Power | 22KVA/18KW", aosif), so a plain heading is no sign.
        if (part === "engine" && splitHead && /\bkw\b/i.test(L) && !/kva/i.test(L + " " + vals.join(" ")) && vals.length === 1 && /^\d+(\.\d+)?$/.test(vals[0])) { note("công suất kW ghi dưới mục động cơ, không là công suất tổ máy", l); continue; }
        valsAt.forEach(([j, v0]) => {
          // "182 kW (Standby)" (koten bảng gộp cào lại, cột 60 Hz dưới "| Rated power | 182 kW | 182 kW (Standby)"; soát #1524 điểm 2):
          // the cell names its own rating in brackets after a figure + unit; that rating is the cell's (no-nho-bo-doc 12/12/2026).
          const own = String(v0).match(/^(\d+(?:[.,]\d+)?\s*(?:kva|kw))\s*\(\s*(standby|prime)\s*\)$/i);
          const v = own ? own[1] : v0, kind = own ? own[2].toLowerCase() : kind0;
          const both = String(v).match(/(\d+(?:[.,]\d+)?)\s*(kva|kw)\s*[/／]\s*(\d+(?:[.,]\d+)?)\s*(kva|kw)/i);
          if (both) {
            const a = fnum(both[1]), b = fnum(both[3]); if (!(a > 0) || !(b > 0)) return;
            const ua = both[2].toLowerCase(), ub = both[4].toLowerCase();
            if (ua !== ub) merge(j, kind, { [ua === "kva" ? "kVA" : "kW"]: a, [ub === "kva" ? "kVA" : "kW"]: b });
            return;
          }
          const one = String(v).match(/^(\d+(?:[.,]\d+)?)\s*(kva|kw)?$/i);
          const lu = L.match(/\((kva|kw)\)|\b(kva|kw)\b\s*$/i) || [], unit = one?.[2] || unitCell || lu[1] || lu[2] || (L.match(/\((kva|kw)\)/i) || [])[1];
          if (one && unit) { const f = fnum(one[1]); if (f > 0) merge(j, kind, { [unit.toLowerCase() === "kva" ? "kVA" : "kW"]: f }); else note("số có dấu phẩy nghìn / thập phân không rõ", v); return; }
          // "45,5/36,4" on a sheet that writes decimal commas (endress n1017 "Prime power (PRP) [kVA/kW]"; L1-B7, 24/11/2026): one or
          // two digits after the comma are decimals there. Unread before, so a later "Power [kVA/kW] | 25/20" of another set won.
          const pm = String(v).replace(/\s+/g, "").match(/^(\d+(?:[.,]\d+)?)\/(\d+(?:[.,]\d+)?)$/);
          const pf = (s) => (/^\d+(\.\d+)?$/.test(s) ? +s : decComma && /^\d+,\d{1,2}$/.test(s) ? +s.replace(",", ".") : NaN);
          const pair = pm && pf(pm[1]) > 0 && pf(pm[2]) > 0 ? [pm[0], pf(pm[1]), pf(pm[2])] : null;
          // "Rate Power(kva) (prime/standby) | 50/55": both figures in one unit, in the order the label names them.
          const order = L.match(/(prime|standby)\s*\/\s*(prime|standby)/);
          if (pair && unit && order && order[1] !== order[2]) {
            const u = unit.toLowerCase() === "kva" ? "kVA" : "kW";
            merge(j, order[1], { [u]: +pair[1] }); merge(j, order[2], { [u]: +pair[2] });
            return;
          }
          // "a/b" with no unit is a kVA / kW pair only under a label that names a rating, a unit or an output: a label
          // that only has "power" may be a company's name on a page footer ("| GB POWER | 3/4", page 3 of 4, read as
          // 4 kVA / 3 kW on 65 gb-power records; chat-luong-3, Khoa 18/11/2026). The unit may stand in its own cell
          // ("| Power(ESP) | kVA/kw | 2500/2000", westinpower).
          if (pair) {
            const p = pairOf(+pair[1], +pair[2]);
            if (p && !/prime|standby|rated|output|kva|\bkw|capacity|rating|功率|主用|备用|常用|额定|continuous|max/i.test(L) && !PRIME.test(L) && !STANDBY.test(L) && !c.slice(1).some((x) => /^(kva|kw)/i.test(x))) { note("cặp a/b dưới nhãn không ghi mức / đơn vị", l); return; }
            if (p) merge(j, kind, p);
          }
        });
      } else if (engineModel && /^(model|model\s*series|models?|型号)$/.test(bare)) valsAt.forEach(([j, v]) => isCode(v) && !badCol.has(j) && put(j, "engine", v));
      else if (/^(genset\s*)?model|机组型号|型号$/i.test(L) && !ENGINE_LBL.test(L) && !ALT_LBL.test(L)) valsAt.forEach(([j, v]) => isCode(v) && put(j, "genset", v));
    }
    // A page that lists several products takes the first line of each label, so a rating can come from another product
    // (hosem "Buy 500kva diesel generator": "Prime Power 500kVA" with "Standby Power 22kW"). When the kVA of one rating and
    // the kW of the other do not fit one set (kW / kVA ≈ 0.8) neither is trusted: both ratings are left out.
    for (const c of cols) {
      const p = c?.prime, s = c?.standby;
      if (!p || !s) continue;
      const only = (r, u) => r[u] != null && r[u === "kVA" ? "kW" : "kVA"] == null;
      const ratio = only(p, "kVA") && only(s, "kW") ? s.kW / p.kVA : only(p, "kW") && only(s, "kVA") ? p.kW / s.kVA : null;
      if (ratio != null && (ratio < 0.5 || ratio > 1.2)) { delete c.prime; delete c.standby; }
    }
    // Two columns or more under the SAME genset model (victory n130, 60 Hz: "| Model: | VT11000ME | VT11000ME", the second column is
    // the three-phase set, "VT11000ME-3" in the 50 Hz table): which column is which model is not written. A value that differs between
    // those columns is given to none of them (note); the same value in all of them is kept (buoc-4-h, điều phối 30/11/2026).
    const byGenset = new Map();
    cols.forEach((c, j) => { if (c?.genset) { const k = keyOf(c.genset); if (!byGenset.has(k)) byGenset.set(k, []); byGenset.get(k).push(j); } });
    for (const js of byGenset.values()) {
      if (js.length < 2) continue;
      const keys = new Set(js.flatMap((j) => (cols[j].specs || []).map((x) => x.key)).filter((k) => DUP_COL_KEYS.has(k)));
      for (const k of keys) {
        // Only columns that carry the key are compared: a column with nothing there contradicts no one.
        const vals = js.map((j) => (cols[j].specs || []).filter((x) => x.key === k).map((x) => x.value).sort().join("\u0001")).filter(Boolean);
        if (vals.every((v) => v === vals[0])) continue;
        note("cột trùng model tổ máy, giá trị khác nhau: không gán", `${cols[js[0]].genset} ${k}: ${vals.join(" / ")}`);
        for (const j of js) cols[j].specs = (cols[j].specs || []).filter((x) => x.key !== k);
      }
    }
    return cols.filter(Boolean);
  }
  // A sheet in sections side by side (chat-luong-3, Khoa 18/11/2026: "giữ lại số đúng" of LROW): a one-line header of
  // 2-4 part titles, every row label | value per part ("| 发电机组参数 | 柴油机参数 | 发电机参数" over "| 机组型号 | 30GF | 型号 |
  // 4BT3.9-G2 | 型号 | 30GF", chenxing; "| Generator-set | Diesel Engine (DEUTZ) | Alternator (Stamford)" over "| Model | 30GF |
  // Model | F4L912D | Model | PI144J", huachai). Read as a label sheet, each part under its heading; ratings written in
  // the engine's or the alternator's part are theirs, not the set's, and are not read as its output. Read as a row table,
  // the genset model became the engine or the alternator. Returns the label lines, or null.
  const SEC_GENSET = /机组|gen-?set|generator[\s-]*set/i;
  const SEC_HEAD = { genset: "| Generator set", engine: "| Engine", alternator: "| Alternator" };
  function sectionSheet(t) {
    if (!(t.header || []).length) return null;
    const h = cellsOf(t.header[0]), k = h.length;
    if (k < 2 || k > 4) return null;
    const parts = h.map((x) => (SEC_GENSET.test(x) ? "genset" : ENGINE_LBL.test(x) ? "engine" : ALT_LBL.test(x) ? "alternator" : null));
    if (parts.some((p) => !p) || parts.filter((p) => p === "engine").length !== 1 || new Set(parts).size !== k) return null;
    // The crawl sometimes keeps the first pairs line in the header ("| Model | 40GF | Model | F4L912TD | Model | UCI224D", huachai n118).
    const rows = [...t.header.slice(1), ...t.rows].map(cellsOf);
    if (!rows.length || rows.filter((c) => c.length === 2 * k).length < rows.length * 0.8 || !/^(model|型号|机组型号|genset\s*model)$/i.test(rows[0][0] || "")) return null;
    const lines = [];
    parts.forEach((p, j) => {
      lines.push(SEC_HEAD[p]);
      for (const c of rows) {
        const lb = c[2 * j], v = c[2 * j + 1];
        // A part's weight or size is not the set's: huachai n117 gives no set weight, only the alternator's "130kg 、 150kg".
        // Nor the alternator's current, at its own larger rating (huachai n121 "600GF": set "Rated currency | 1082A",
        // alternator ECO43 "Rated current | 902A"); the set's part spells it "currency".
        if (!lb || !v || (p !== "genset" && /power|output|功率|capacity|weight|重量|dimension|尺寸|current|电流/i.test(lb))) continue;
        lines.push(`| ${p === "genset" ? lb.replace(/^(rated\s+)?currency$/i, "$1current") : lb} | ${v}`);
      }
    });
    return lines;
  }
  // What a table's header says, made readable before any reading (catalog-bang-r1, Khoa 19/11/2026 "làm nhóm 1"):
  // - a header written with spaces between Chinese characters ("机 组 型 号 | 发 动 机 型 号", simpson-power; "机组重 量",
  //   "排 气 量", "燃油 消耗", catalog-a): the spaces go, so the titles are known (发动机 is the engine column);
  // - a table with no header whose first row is the header and the first genset row run together ("| | Model | Prime Power
  //   (kW) | … | Dimensions (mm) | JJC-20GF | 20 | 22 | …", jinjia-power, 18 tables): split in two, only when the row is k
  //   titles (first "Model / 型号", none a figure or a code) then k cells starting with a code, and every other row has k cells.
  //   The row keeps its index (row 0), its text is the part after the titles, word for word.
  function stuckHeader(rows) {
    if (rows.length < 2) return null;
    const c = cellsOf(rows[0]);
    while (c.length && !c[0]) c.shift();
    if (!/^(model|型号|机组型号|genset\s*model)$/i.test(c[0] || "")) return null;
    const k = c.findIndex((x) => isCode(x));
    if (k < 2 || c.length !== 2 * k) return null;
    if (c.slice(0, k).some((x) => !x || /^[\d.,\s]+$/.test(x) || isCode(x))) return null;
    if (!rows.slice(1).every((r) => cellsOf(r).length === k)) return null;
    return { header: "| " + c.slice(0, k).join(" | "), row: "| " + c.slice(k).join(" | ") };
  }
  // catalog-a (Khoa 19/11/2026 "Làm", đề xuất của catalog-bang-r1): ANY space between two Chinese characters of a header
  // goes ("机组重 量", "排 气 量", "发动机 型号"): a header cell is one title, a space inside a Chinese word is layout.
  // Only the header: in rows a space may part a make from a model ("重庆 康明斯").
  const HAN_SP = /([一-鿿]) +(?=[一-鿿])/g;
  // Genset rows that the page put in the header, under the titles (catalog-a: baifa, penlucky, fdk-energy, elitech, rcg,
  // agg-fuzhou, simpson, welland: "| | Genset Model | Standby Power | … " then "| CG250-H1 CONTACT | 250KVA/ 200KW | …").
  // A header line from the second on is a genset row when its FIRST cell is a code, the table's first row also starts
  // with a code, and it has a figure; such lines must run to the end of the header (a title line after them: which is
  // a title is not known, the table is left as it was and noted). Sub-title lines before them stay ("Standby KVA |
  // Prime KVA | Brand …", baifa). The moved rows are read AFTER the table's rows, numbered from rows.length, so the rows
  // already read keep their index.
  function headerRows(t) {
    const h = t.header || [], rows = t.rows || [];
    if (h.length < 2 || !rows.length || !isCode(cellsOf(rows[0])[0])) return null;
    const data = (l) => { const c = cellsOf(l); return c.length >= 3 && isCode(c[0]) && c.slice(1).some((x) => /\d/.test(x)); };
    const at = h.findIndex((l, i) => i >= 1 && data(l));
    if (at < 0) return null;
    if (!h.slice(at).every(data)) return { mixed: true, at };
    return { at };
  }
  const GAS_WORD = /燃气|沼气|天然气|natural\s*gas|\bgas\s+(gen|engine|set)|\bbiogas\b|\bLPG\b|\bCNG\b/i;
  // ---- Fuel of a table and of its rows (may-khi-2, Khoa 20/11/2026) --------------------------------------------------
  // The catalog has no fuel in its tables: a record gets `fuel` ("gas" | "gasoline" | "dual" = gasoline + LPG / gas),
  // `fuelFrom` (the strength of the sign) and `fuelWhy` (the words read) ONLY when the page itself says it; no sign =
  // no field (empty is NOT diesel: "not written" is not "written diesel"). Signs, strongest first (may-khi-1.md section 4):
  //   B  the table itself (a fuel label cell with its value, any cell / title of the table naming a gas or gasoline word);
  //   M  the ROW's own model code ends in -NG / *7NG, together with a title or URL that says gas (agg-fuzhou, penlucky,
  //      weichai-heavy-machinery);
  //   T  the page's name (title, or URL path) says gas / gasoline for the product.
  // NOT a sign: a word of a menu or slogan (a title that names diesel AND gas: "Diesel Generator Set | Gas Generator Set",
  // "提供柴油、燃气发电机组"; the word diesel inside a company's name does not count), a unit m3/h alone (coolant flow), an
  // engine code alone (K19N, N0/5), the bare word "Gas" glued to a name (SIMPSON-GasGenerators: gasoline?), a gas STORAGE
  // tank, the company's name. A page title that says gas whose table gives the fuel use in litres is no gas set (jianghao).
  // Two kinds in the signs (gas + gasoline) = "dual"; any diesel word beside a gas / gasoline word in one source = mixed
  // = no fuel. Pure function of the table, its URL and a row: the same rule is used by gasTable (header rows of a gas table).
  const F_GAS = /燃气|燃氣|沼气|天然气|液化气|煤层气|natural[\s-]*gas|bio-?gas|\bLPG\b|\bCNG\b|\bLNG\b|landfill[\s-]gas|methane|\bmetano\b|\bGPL\b|\blp[\s-]?gas\b|syngas|khí thiên nhiên|khí tự nhiên|khí sinh học|\bgas[\s-]+(?:gen\w*|engines?|sets?\b|powered|fired)|\bgas\s*\(\s*lpg/gi;
  const F_GAS_NOT = /^\s*(?:storage|holder|tank|digester|purif|desulph|booster|membrane|pipeline)/i;
  const F_GASOLINE = /gasoline|\bpetrol\b|汽油|xăng|\bbenzina\b|gasolina/i;
  const F_DIESEL = /diesel|柴油|gasoil|gasóleo|gasolio|gazole/i;
  const F_COMPANY = /\bco\.?,?\s*ltd|\blimited\b|\bcompany\b|\bcorp(?:oration)?\b|\binc\.|有限公司|公司|集团/i;
  const F_LITRE = /fuel\s*con[a-z.]*\s*[(（\[]?\s*(?:l|lit(?:re|er)s?|升)\b|(?:l|litres?|liters?)\s*\/\s*h\b|升\s*\/\s*(?:时|小时)/i;
  const F_RANK = { B: 3, M: 2, T: 1 };
  function fuelKinds(text, { company = false } = {}) {
    const r = {};
    for (const seg of company ? String(text).split(/\s+[|–—-]\s+|\s*\|\s*|(?<=[a-z)])-(?=[A-Z])|[-－—](?=[一-鿿A-Z])/) : [String(text)]) {
      for (const m of seg.matchAll(F_GAS)) { if (!F_GAS_NOT.test(seg.slice(m.index + m[0].length, m.index + m[0].length + 20))) { r.gas = r.gas || m[0].trim(); break; } r.tank = true; }
      const g = seg.match(F_GASOLINE); if (g) r.gasoline = r.gasoline || g[0];
      const d = seg.match(F_DIESEL); if (d && !(company && F_COMPANY.test(seg))) r.diesel = r.diesel || d[0];
    }
    return r;
  }
  // "Fuel Type | Natural gas/Biogas", "燃料 | 汽油", "燃料 | NG": the fuel label's value cell(s).
  const FUEL_LABEL = /^(?:fuel(?:\s*type)?|type\s*of\s*fuel|燃料(?:种类|类型)?|燃气种类|nhiên liệu|carburante\s*fuel|combustible)\s*[:：]?$/i;
  function fuelCells(lines) {
    const r = {};
    for (const l of lines) {
      const cs = cellsOf(l);
      for (let i = 0; i + 1 < cs.length; i++) {
        if (!FUEL_LABEL.test(cs[i].trim())) continue;
        const v = cs.slice(i + 1).join(" ");
        const k = fuelKinds(v);
        if (k.gas) r.gas = r.gas || `${cs[i].trim()} | ${v.trim().slice(0, 40)}`;
        else if (/^\s*(?:NG|LNG|CNG)\s*$/.test(cs[i + 1])) r.gas = r.gas || `${cs[i].trim()} | ${cs[i + 1].trim()}`;
        if (k.gasoline) r.gasoline = r.gasoline || `${cs[i].trim()} | ${v.trim().slice(0, 40)}`;
        if (k.diesel) r.diesel = r.diesel || `${cs[i].trim()} | ${v.trim().slice(0, 40)}`;
        break;
      }
    }
    return r;
  }
  // Diesel by the table's OWN fuel label (level A, nhien-lieu-p1-p2, Khoa 01/12/2026 "nới luật 24/11"): a label cell of the fuel
  // KIND ("Fuel", "Fuel type", "Fuel grade", "Fuel specification", "燃料", "燃油规格、等级", "Kraftstoff"…), alone in its cell or
  // "label: value" in one cell (hengke "燃油规格、等级:中国0#(轻柴油)", geko "Kraftstoff: Diesel"), whose value (the first non-empty
  // cell after it, "-" skipped: kubota "| Fuel | - | Diesel fuel No.2") names diesel and nothing else: no gas / gasoline word,
  // no heavy fuel / dual fuel ("380cSt HFO", "LDO/MDO", "Dual fuel"), no consumption / tank / level words. HVO counts as diesel
  // ("Diesel/HVO"). Used ONLY to give diesel when the table bears no gas / gasoline sign at all (`gasSign`); the old reading of
  // `fuelCells` (a diesel value only cancels gas) is untouched. A title "Diesel Generator" (level T) is NOT a source of diesel.
  const FUEL_KIND_LABEL = /^(?:fuel(?:\s*(?:type|grade|brand|spec(?:ification)?s?))?|type\s*of\s*fuel|燃料(?:种类|类型)?|燃油(?:种类|类型|规格|牌号|标号|等级|规格、等级)|kraftstoff(?:art)?|nhiên liệu|loại nhiên liệu|carburante\s*fuel|combustible)$/i;
  // "bi fuel" / "dual fuel" written apart too: `urlText` turns "-" into a space (".../bi-fuel-kit" -> "bi fuel kit").
  const F_OTHER_FUEL = /\bHFO\b|heavy\s*fuel|fuel\s*oil|\b(?:MDO|LDO|M\.D\.O|H\.F\.O)\b|\bcSt\b|dual[\s-]*fuel|\bbi[\s-]*fuel|双燃料|两用燃料|重油|hydrogen|ammonia|methanol|ethanol|kerosene|crude\s*oil/i;
  const F_NOT_KIND = /consum|耗|\bl\s*\/\s*h|g\s*\/\s*kw|\btank\b|\blevel\b|\bpump\b|\bfilter\b|\brelay\b|system|injection|箱|泵|滤|%/i;
  // Words that only STOP diesel (soát PR #1294, 01/12/2026); never a source of `gas` / `gasoline` (F_GAS / F_GASOLINE are untouched,
  // so no record gets gas or gasoline from them). Whole words: "Abgasnorm" (geko, exhaust norm) is no gas word.
  //   gas: propane, butane, Erdgas, Flüssiggas;  gasoline: Benzin.  (Other fuels, kerosene / crude oil: F_OTHER_FUEL.)
  const F_GAS_STOP = /(?<![\p{L}\p{N}])(?:propane|butane|erdgas|fl(?:ü|ue)ssiggas)(?![\p{L}\p{N}])/iu;
  const F_GASOLINE_STOP = /(?<![\p{L}\p{N}])benzin(?![\p{L}\p{N}])/iu;
  // "non-diesel", "biodiesel": the word diesel is in them, the fuel is not (plain) diesel -> no fuel.
  const F_NOT_DIESEL = /non[\s-]*diesel|bio[\s-]*diesel|生物柴油/i;
  // Gas words beyond F_GAS for the value of a fuel label: "NG", "Gas", "LPG" alone.
  const F_GAS_LOOSE = /(?<![\p{L}\p{N}])(?:NG|LPG|CNG|LNG|gas)(?![\p{L}\p{N}])|燃气|天然气|液化|沼气/iu;
  const stopsDiesel = (text) => F_OTHER_FUEL.test(text) || F_GAS_STOP.test(text) || F_GASOLINE_STOP.test(text);
  // A value cell of a fuel label that names anything but plain diesel.
  const notDieselCell = (v) => { const k = fuelKinds(v); return !!(k.gas || k.tank || k.gasoline) || F_GAS_LOOSE.test(v) || stopsDiesel(v) || F_NOT_DIESEL.test(v); };
  // EVERY value cell after the label and EVERY fuel label line of the table is looked at: one cell naming gas / gasoline / another
  // fuel ("| Fuel | Diesel | Gas", or "| Fuel | Diesel" + "| Fuel | Gas" on two lines) = no diesel for the table. The diesel
  // itself is still read from the FIRST value cell only ("-" skipped), as before.
  function dieselLabel(lines) {
    let got = null;
    for (const l of lines) {
      const cs = cellsOf(l).map((c) => String(c).trim());
      for (let i = 0; i < cs.length; i++) {
        let lab = cs[i].replace(/\s*[:：]\s*$/, "");
        const one = cs[i].match(/^([^:：]{2,30}?)\s*[:：]\s*(\S.*)$/); // "label: value" in one cell
        const rest = cs.slice(i + 1).filter((c) => c && !/^[-–—/]+$/.test(c));
        let vals;
        if (FUEL_KIND_LABEL.test(lab)) vals = rest;
        else if (one && FUEL_KIND_LABEL.test(one[1].trim())) { lab = one[1].trim(); vals = [one[2], ...rest]; }
        else continue;
        if (vals.some(notDieselCell)) return null;
        const v = vals[0];
        if (!got && v && fuelKinds(v).diesel && !F_NOT_KIND.test(v)) got = `${lab} | ${v.slice(0, 60)}`;
        break;
      }
    }
    return got;
  }
  const NG_MODEL = /(?:-|[0-9*])(?:NG|LPG|BG)[0-9]?$/i;
  const rowNg = (line) => { const c = cellsOf(line)[0] || ""; return NG_MODEL.test(c.trim()) && /\d/.test(c) ? c.trim() : null; };
  const urlText = (url) => String(url || "").replace(/^[a-z]+:\/\/[^/]+/i, "").replace(/[-_/.+%=&?]+/g, " ");
  // The bare word "gas" in the page's name or URL (".../gas/…", "Gas | …"): stops diesel only (it gives no gas: F_GAS wants "gas generator").
  const F_GAS_BARE = /(?<![\p{L}\p{N}])gas(?![\p{L}\p{N}])/iu;
  // The sign of a table, before the row: { B, T, M? } each a { gas?, gasoline?, diesel? } of the words read.
  function fuelSigns(t, url) {
    const lines = [...(t.header || []), ...(t.rows || [])];
    const text = lines.join("\n");
    const body = fuelKinds(text), cells = fuelCells(lines);
    const B = { ...body };
    for (const k of ["gas", "gasoline", "diesel"]) if (cells[k]) B[k] = cells[k];
    const T = fuelKinds(String(t.title || ""), { company: true });
    const U = fuelKinds(urlText(url));
    const litre = F_LITRE.test(text);
    // For diesel (level A / D) only: the label's diesel value, other fuels named anywhere, a row's own gas model code.
    const dl = dieselLabel(lines);
    const other = stopsDiesel(`${text}\n${t.title || ""}\n${urlText(url)}`) || F_GAS_BARE.test(`${t.title || ""}\n${urlText(url)}`);
    const ngRow = (t.rows || []).some((l) => rowNg(l));
    return { B, T, U, litre, lines, dl, other, ngRow };
  }
  // Any gas / gasoline sign of the table (its cells, title, URL, a gas storage tank, a row coded -NG / -LPG) or another fuel
  // (HFO, dual fuel…): no diesel is written then, from its label (A) or from an engine maker's sheet (D).
  const gasSign = (sg) => [sg.B, sg.T, sg.U].some((k) => k.gas || k.gasoline || k.tank) || sg.ngRow || sg.other;
  // Combine the signs for one row (`line`; null = the table, no row): { fuel, from, why } or null.
  function fuelFrom(sg, line) {
    const src = []; // [level, kinds, words]
    const add = (level, k, label) => { if (k.gas || k.gasoline) src.push({ level, k, label }); };
    add("B", sg.B, "bảng");
    const ng = line == null ? null : rowNg(line);
    // A title about a gas STORAGE tank ("Biogas Storage Tank", kingway n117) says nothing of the table's product, nor does the URL.
    const tank = !!sg.T.tank;
    const gasPage = !tank && (sg.T.gas || sg.U.gas) && !sg.T.diesel && !sg.U.diesel;
    if (ng && gasPage) add("M", { gas: `${ng} + ${sg.U.gas ? "URL" : "tên trang"}: ${sg.T.gas || sg.U.gas}` }, "mã model");
    // title / URL (T): not when the page's own words mix diesel in, nor a gas title over a litre fuel use.
    const tk = {}, uk = {};
    for (const [k, from] of [[tk, sg.T], [uk, sg.U]]) {
      if (from.diesel) continue;
      if (from.gas && !sg.litre && !tank) k.gas = from.gas;
      if (from.gasoline) k.gasoline = from.gasoline;
    }
    add("T", tk, "tên trang"); add("T", uk, "URL");
    // Level A: the table's own fuel label says diesel, and nothing of the table / page says gas, gasoline or another fuel.
    if (!src.length) return sg.dl && !gasSign(sg) ? { fuel: "diesel", from: "A", why: `nhãn nhiên liệu của bảng ghi "${sg.dl}"` } : null;
    // diesel named beside gas / gasoline, in the same source or in another one of the page (a "Diesel Twin-cylinder" title over a
    // "Gasoline" row of another product): mixed, no fuel.
    if ([sg.B, sg.T, sg.U].some((k) => k.diesel)) return null;
    const kinds = {}; // kind -> strongest level + words
    for (const s of src) for (const kd of ["gas", "gasoline"]) if (s.k[kd] && (!kinds[kd] || F_RANK[s.level] > F_RANK[kinds[kd].level])) kinds[kd] = { level: s.level, words: s.k[kd], label: s.label };
    const ks = Object.keys(kinds);
    if (!ks.length) return null;
    const fuel = ks.length === 2 ? "dual" : ks[0];
    const from = ks.map((kd) => kinds[kd].level).sort((a, b) => F_RANK[a] - F_RANK[b])[0]; // the weakest of the kinds it rests on
    const why = ks.map((kd) => `${kinds[kd].label} ghi "${String(kinds[kd].words).slice(0, 60)}"`).join("; ");
    return { fuel, from, why };
  }
  // The fuel a PAGE states that the saved table does not carry (list written by hand, like ROW_EXCEPTIONS; only the page's
  // OWN words, read on the live page, never another supplier's page of the same look): weichai-power n125–128 are
  // "Standard Land-based Generator Set" pages of "…*7NG" rows whose title and URL say nothing of fuel; the page's breadcrumb
  // "Products & Businesses / Energy & Power / Generator Set / Overseas Gas" and its image names "16M33NG-机组燃气-1.png" do
  // (live pages read 20/11/2026, all four; also in sources/weichai-power/<n>.md). Level T: the page's category.
  // Nhiên liệu theo bảng (Khoa 20/11/2026, câu 3 / 4X / 5 của catalog-nhom-con-lai-de-xuat.md), same list:
  // - jianghao-genset n104 (b4 + b5, "JHRQ-…"): the page's note ① right under both tables says the sets run on natural gas,
  //   oil field gas, bio-gas… (sources/jianghao-genset/104.md); the "FuelCon. (L)" column and the "Gas Generator" title alone
  //   were not enough (`litre`). Level T: the page's own words outside the saved table.
  // - simpson-power n124: the page names no fuel ("SIMPSON-GasGenerators" is a name); only the rows whose ENGINE is a Honda
  //   GX390 / GX630 / GX690 get gasoline, from the engine maker's datasheet (engines.honda.com, Fuel "Unleaded 86 octane or
  //   higher", read 20/11/2026). Level D = "datasheet hãng động cơ". The ZS… and "31HP" / "35HP" rows stay without fuel.
  // - zc-power n109 b11 / b12 (GENSET_TABLES, `part: "genset"`: read by gensetsOf, not fromSupplier): page title
  //   "Gasoline Generators". The other genset tables get no fuel (gensetsOf writes none by itself).
  // `engines`: model key -> the datasheet URL (a row of another engine gets nothing); `header`: the table's first header line
  // verbatim (the source changes its header -> no fuel, like ROW_EXCEPTIONS / GENSET_TABLES).
  const HONDA_GX = 'datasheet hãng động cơ Honda %M ghi Fuel "Unleaded 86 octane or higher" (%U, đọc 20/11/2026)';
  const FUEL_PAGES = [
    { supplierId: "weichai-power", ns: [125, 126, 127, 128], fuel: "gas", why: 'trang ghi đường dẫn "Generator Set / Overseas Gas" và ảnh "机组燃气" (đọc trang sống 20/11/2026)' },
    { supplierId: "jianghao-genset", ns: [104], fuel: "gas", why: 'trang ghi ngay dưới hai bảng "①The above generators can be used natural gas, oil filed gas, bio-gas…" (tệp nguồn lưu 13–14/11/2026)' },
    { supplierId: "simpson-power", ns: [124], from: "D", fuel: "gasoline", header: "| 机 组 型 号 | 备 用 功 率 ( kW/kVA) | 发 动 机 型 号 | 机 组 尺 寸 (mm) ( 长×宽×高) | 机 组 数 据",
      engines: { GX390: "https://engines.honda.com/models/model-detail/x-large-gx", GX630: "https://engines.honda.com/models/model-detail/v-twin-horizontal", GX690: "https://engines.honda.com/models/model-detail/v-twin-horizontal" }, why: HONDA_GX,
      // The ZS168FA / ZS182F / ZS190F and "31HP" / "35HP" rows (no maker's page found, the page names no fuel): Khoa 21/11/2026
      // "Simpson: loại cả bảng" = the whole table stays out of the diesel pack. NOT a fact from a source. The catalog has no
      // "not diesel, kind unknown" value; `dual` (gasoline + gas) is the narrowest that `fuelOff` turns away from a diesel HSMT
      // and lets through a gas / gasoline one. Level K = "quyết định của Khoa" (no maker, no page); `why` says so.
      rest: { fuel: "dual", from: "K", why: "QUYẾT ĐỊNH của Khoa 21/11/2026 (không có nguồn hãng): cả bảng SIMPSON-GasGenerators không vào gói diesel; động cơ này không tìm được trang hãng nên loại nhiên liệu KHÔNG rõ, `dual` chỉ để loại khỏi HSMT diesel" } },
    // man-engines n104 (marine auxiliary table of the maker's own page, "Compact MAN diesel and gas engines as auxiliary engines"): the table
    // mixes D2676 / D2862 / D3872 (diesel) and E3262 (gas) without a fuel column. Khoa 21/11/2026 "ghi `fuel` theo hãng": each engine gets the
    // fuel its OWN maker page states, level D (read 24/11/2026). The 8 D-rows are `diesel`: the catalog now has that value ONLY from an explicit
    // page like this one (`fuelOff` of config-bot treats `diesel` as right for a diesel HSMT, wrong for a gas / gasoline one).
    { supplierId: "man-engines", ns: [104], from: "D", fuel: "gas", header: "| Output kW 1) 50 Hz / 60 Hz | Engine model | Cylinders | Model | Displacement in litres",
      engines: { E3262: "https://www.man.eu/engines/en/products/power-generation/gas/man-motor-e3262.html" }, why: 'datasheet hãng động cơ MAN %M ghi "E3262 naturally aspired engine with natural gas" (%U, đọc 21/11/2026)' },
    { supplierId: "man-engines", ns: [104], from: "D", fuel: "diesel", header: "| Output kW 1) 50 Hz / 60 Hz | Engine model | Cylinders | Model | Displacement in litres",
      engines: { D2676: "https://www.man.eu/engines/en/products/marine/engines-for-commercial-shipping/man-in-line-six-cylinder-motor.html", D2862: "https://www.man.eu/engines/en/products/power-generation/diesel/power-generation-diesel.html", D3872: "https://www.man.eu/engines/en/products/marine/engines-for-commercial-shipping/man-d3872.html" },
      why: 'trang hãng động cơ MAN của %M ("MAN diesel engines for commercial shipping" / "MAN diesel engines for … Power" cho D2862; PDF Marine-Commercial D2676: "4-stroke diesel engine") (%U, đọc 24/11/2026)' },
    // mwm n1007 / n1008 (datasheets "TCG 3016 V16", EN and CN, one engine record each; the supplier IS the engine maker): the saved table has no
    // gas word, but the sheet itself (sources/mwm/1007.md line 55 "Natural gas applications 50 | Hz", line 74 "a minimum methane number of MN 80
    // for natural gas"; 1008.md line 49 "天然气应用 50 Hz", line 68 "MN=80 的天然气"; `From:` …/gas-engine-tcg-3016/) says natural gas. Level D = the
    // engine maker's own datasheet. `header: ""`: the saved tables have no header line (điều phối 21/11/2026, nhien-lieu-tieu-de-1.md).
    { supplierId: "mwm", ns: [1007, 1008], from: "D", fuel: "gas", header: "", why: 'datasheet hãng MWM "TCG 3016 V16" ghi "Natural gas applications 50 Hz" và "a minimum methane number of MN 80 for natural gas" (n1008: "天然气应用 50 Hz"; From: mwm.net/en/gas-engines-gensets/gas-engine-tcg-3016/, tệp nguồn lưu 1007.md / 1008.md)' },
    { supplierId: "zc-power", ns: [109], part: "genset", fuel: "gasoline", why: 'tên trang "Gasoline Generators | Factory-Direct Prices | ZC Power"' },
    // kingway-power n117 KGD250B (quyet-13-12-ncc, Khoa duyệt 13/12/2026 câu 5; replaces the 20–22/11 decision "để trống"): the page's own
    // "| Engine Specifications" block of the set (SC9D340D2) writes "| Fuel | Biogas" (sources/kingway-power/117.md line 83); the saved
    // table does not carry that line, the URL is under ".../gas-generagtor-set/biogas-generator-set/". Level B: the page's own table.
    // `header: ""`: the saved table has no header line.
    { supplierId: "kingway-power", ns: [117], from: "B", fuel: "gas", header: "", why: 'bảng "Engine Specifications" của chính trang ghi "| Fuel | Biogas" (tệp nguồn lưu 117.md dòng 83; URL mục biogas-generator-set)' },
  ];
  // Tables whose own label says diesel (level A) but whose engine code is written by ANOTHER supplier for a gas set
  // (nghiem-thu/nhien-lieu.md mục 3; Khoa 01/12/2026: để TRỐNG, no majority, no supplier preferred): yingtai-jiangsu n114
  // "燃气发电机组" lists KTA50-G3 / KTA50-G8 / KTAA19G6 / NT855GA; huayuan-weifang n105 (gas, "燃气消耗(m3/kw.h)") lists KTA38G.
  // KTA38-G, second ground: ettes-power n105 "Cummins Series Natural Gas Power Generator, CHP, Cogeneration" lists KTA38-G on
  // 4 rows (EC-450N5 / EC-500N5 / EC-450N6 / EC-500N6).
  // Key: supplier + n + the label line verbatim (the source changes -> the exception lapses, the label rule applies again).
  const FUEL_A_SKIP = [
    { supplierId: "depco-power", n: 2645, line: "| Model | KTA50-G3 | Fuel | Diesel", why: "KTA50-G3 ↔ yingtai-jiangsu n114 (khí)" },
    { supplierId: "depco-power", n: 2637, line: "| Model | KTA50-G8 | Fuel | Diesel", why: "KTA50-G8 ↔ yingtai-jiangsu n114 (khí)" },
    { supplierId: "depco-power", n: 2493, line: "| Model | KTAA19-G6 | Fuel | Diesel", why: "KTAA19G6 ↔ yingtai-jiangsu n114 (khí)" },
    { supplierId: "depco-power", n: 2527, line: "| Model | NT855-GA | Fuel | Diesel", why: "NT855GA ↔ yingtai-jiangsu n114 (khí)" },
    { supplierId: "depco-power", n: 2456, line: "| Model | KTA38-G | Fuel | Diesel", why: "KTA38G ↔ huayuan-weifang n105 (khí), ettes-power n105 (4 dòng Natural Gas)" },
    { supplierId: "hengke-jiangsu", n: 2012, line: "燃油规格、等级：中国0#(轻柴油)", why: "KTA50-G3 ↔ yingtai-jiangsu n114 (khí)" },
  ];
  const fuelASkip = (id, t) => FUEL_A_SKIP.some((x) => x.supplierId === id && x.n === +t.n && [...(t.header || []), ...(t.rows || [])].some((l) => String(l).trim() === x.line));
  // Engine maker's sheet that writes the fuel by COLUMN (level D, "datasheet hãng động cơ", the 24/11 rule; P2 of nhien-lieu.md,
  // Khoa 01/12/2026): Volvo Penta "Technical data" tables (sources/volvo-penta/<n>.md) have a header row of engine codes and a
  // row "| Fuel type | Diesel/HVO | …" with one cell under each code. Explicit list of the codes (keyOf of the header cell) whose
  // cell says "Diesel/HVO"; test fuel-p1-p2.test.mjs re-reads the column from suppliers/cn/volvo-penta.json. Header cells with
  // a frequency glued on ("TAD1350GE 60 Hz", "TWD1652GE 50 Hz", "TWD1682GE 60 Hz") are not codes and not listed. G17 TWG1781GE
  // (Natural gas, n113) and the "Dual fuel ready" TADH88x (n104, no Fuel type row) are not listed. Only ENGINE records get it,
  // and not in a table with any gas / gasoline / other-fuel sign (`gasSign`).
  const FUEL_ENGINES = [
    { maker: "volvo-penta", n: 101, fuel: "diesel", codes: ["TAD840GE-B", "TAD841GE", "TAD842GE", "TAD843GE"] },
    { maker: "volvo-penta", n: 102, fuel: "diesel", codes: ["TAD851GE", "TAD852GE", "TAD853GE"] },
    { maker: "volvo-penta", n: 103, fuel: "diesel", codes: ["TAD880GE", "TAD881GE", "TAD882GE"] },
    { maker: "volvo-penta", n: 105, fuel: "diesel", codes: ["TAD1341GE-B", "TAD1342GE-B", "TAD1343GE-B", "TAD1344GE-B", "TAD1345GE-B", "TAD1346GE"] },
    { maker: "volvo-penta", n: 106, fuel: "diesel", codes: ["TAD1351GE", "TAD1352GE", "TAD1354GE", "TAD1355GE"] },
    { maker: "volvo-penta", n: 107, fuel: "diesel", codes: ["TAD1380GE", "TAD1381GE", "TAD1382GE"] },
    { maker: "volvo-penta", n: 108, fuel: "diesel", codes: ["TAD1641GE", "TAD1642GE", "TWD1644GE", "TWD1645GE"] },
    { maker: "volvo-penta", n: 109, fuel: "diesel", codes: ["TAD1650GE", "TAD1651GE"] },
    { maker: "volvo-penta", n: 110, fuel: "diesel", codes: ["TWD1683GE"] },
    { maker: "volvo-penta", n: 112, fuel: "diesel", codes: ["TWD1744GE"] },
  ];
  let fuelEngineKeys = null; // built on first use (keyOf is declared further down)
  const fuelEngine = (o) => {
    if (!fuelEngineKeys) { fuelEngineKeys = new Map(); for (const e of FUEL_ENGINES) for (const c of e.codes) if (!fuelEngineKeys.has(keyOf(c))) fuelEngineKeys.set(keyOf(c), { fuel: e.fuel, why: `tờ hãng động cơ Volvo Penta (volvo-penta n${e.n}) ghi "Fuel type | Diesel/HVO" dưới cột ${c}` }); }
    const e = o.kind === "engine" && fuelEngineKeys.get(keyOf(o.model));
    return e ? { ...e, from: "D" } : null;
  };
  // The fuel of record `o` (of `fromSupplier`, or `part` "genset" = of `gensetsOf`) by FUEL_PAGES, or null.
  // `h0`: the first header line of the SAVED table (s.specTables, before tidyTable joins the spaces between Han characters).
  const fuelPage = (id, o, h0, part = "row") => {
    // Several entries may name one table with different `engines` (man-engines n104: diesel D-rows, gas E3262): the first that gives a fuel wins.
    for (const p of FUEL_PAGES.filter((x) => x.supplierId === id && x.ns.includes(+o.n) && (x.part || "row") === part)) {
      if (p.header != null && String(h0 ?? "").trim() !== p.header) continue;
      if (!p.engines) return { fuel: p.fuel, from: p.from || "T", why: p.why };
      const m = o.kind === "engine" && Object.keys(p.engines).find((k) => keyOf(k) === keyOf(o.model));
      if (m) return { fuel: p.fuel, from: p.from || "T", why: p.why.replace("%M", m).replace("%U", p.engines[m]) };
      // `rest`: the other rows of the same table, by a decision, not by a source (simpson n124, Khoa 21/11/2026 "loại cả bảng").
      if (p.rest) return { fuel: p.rest.fuel, from: p.rest.from, why: p.rest.why };
    }
    return null;
  };
  // A table's gas set (its header rows are not read): the same signs, no row, the page's URL when known.
  const gasTable = (t, lines, url) => { const f = fuelFrom(fuelSigns({ title: t.title, header: [], rows: lines }, url), null); return !!f && (f.fuel === "gas" || f.fuel === "dual") || GAS_WORD.test(`${t.title || ""} ${lines.join(" ")}`) || lines.some((l) => /-NG$/i.test(cellsOf(l)[0] || "")); };
  function tidyTable(t, note = () => {}, url = "") {
    let header = t.header || [], rows = t.rows || [], changed = false;
    if (header.some((h) => /[一-鿿] +[一-鿿]/.test(h))) { header = header.map((h) => h.replace(HAN_SP, "$1")); changed = true; }
    const st = !header.length && stuckHeader(rows);
    if (st) { header = [st.header]; rows = [st.row, ...rows.slice(1)]; changed = true; }
    const hr = !isLabelTable(t) && headerRows({ header, rows });
    if (hr?.mixed) note("dòng máy lẫn với dòng tiêu đề", header[hr.at]);
    // A gas set's table ("DC330G6-NG", agg-fuzhou n115 / n116 on the natural-gas pages): the catalog has no fuel yet, so
    // its rows in the header are not added as if diesel (điều phối 19/11/2026: "thà thiếu"; the table's own rows stay as
    // before, a fuel rule is a task of its own).
    else if (hr && gasTable(t, [...header, ...rows], url)) note("bảng máy khí: dòng máy trong tiêu đề không đọc thêm", header[hr.at]);
    else if (hr) { rows = [...rows, ...header.slice(hr.at)]; header = header.slice(0, hr.at); changed = true; }
    return changed ? { ...t, header, rows } : t;
  }
  const isLabelTable = (t) => {
    if (!t.header?.length) return true;
    const h = cellsOf(t.header[0]);
    // "| Details Generator Set | GenSet Model | DPK-DW-250 | Type | Silent": a one-model sheet of label pairs (unpairDetails).
    // Only a genset's sheet: a lighting tower's ("Details Lighting Tower") is not a generating set to offer.
    const dh = (h[0] || "").match(DETAILS);
    if (dh) return /genset|generator\s+set/i.test(dh[1]);
    // "| Genset Model | YCM150DCM | YCM150DCE": the models run across, one per column.
    return h.length >= 2 && /model|型号/i.test(h[0]) && h.slice(1).every((x) => isCode(x)) && t.rows.every((r) => !isCode(cellsOf(r)[0]));
  };

  // Figures of a table row, by the title of their column. Only when the header lines up with the row: the same
  // number of cells, or one fewer with the genset model in front left untitled. A second header line made only of
  // units ("| KVA/KW | L/h") is added to the title.
  // A current or a voltage laid over its cell by position (a header of another width, a row one cell longer) must fit
  // the row's own power (chat-luong-3, Khoa 18/11/2026; same relations as suppliers/spec-diff.mjs checkSpec): a row
  // missing a cell put "100" (kW) under the current and "110" under the voltage (power-hf "| 13 | PHF-100RX | 100 |
  // 110 | 180 | … | ● |"), a standby kW under the voltage (yingtai "| 1120GF | 1120 | 1230 | 128 |"), a kVA (sr-genset).
  // A current fits 400 / 380 / 415 / 440 / 480 V three phase, 230 V single phase, or a high-voltage set (3,3-11 kV:
  // honny "HGM1100EHV10.5" 55 A, yingtai 128 A at 6,3 kV). Its kW may also be the one in the genset's model name ("700GF":
  // huatai, whose output column holds other figures, "| 700GF | 140/165 | 1267 |"): only to keep a current, never as the
  // set's power. No power read: kept as it was. A voltage must be a standard one.
  const STD_VOLT = [110, 115, 120, 127, 208, 220, 230, 240, 380, 400, 415, 440, 480, 690, 3300, 6000, 6300, 6600, 10000, 10500, 11000];
  function posFits(key, value, power, gname) {
    if (key !== "current" && key !== "voltage") return true;
    const v = +((String(value).replace(/(\d),(\d{3})\b/g, "$1$2").match(/\d+(?:\.\d+)?/) || [])[0]);
    if (!(v > 0)) return true;
    const P = Object.values(power || {}).filter(Boolean), kvas = P.map((p) => p.kVA).filter(Boolean), kws = P.map((p) => p.kW).filter(Boolean);
    // One of the row's own outputs is no voltage ("| PHF-100RX | 100 | 110 |": the standby 110 kW, a standard voltage too).
    // Not a 380-480 V mains voltage, nor two voltages ("230/400"), which a kW figure may equal by chance (chuangyuan
    // "400 kW | 400 V", zhengchi "230KW … 230/400").
    if (key === "voltage") {
      const two = String(value).match(/^\s*(\d+)\s*[\/／]\s*(\d+)\s*v?\s*$/i);
      if (two) return STD_VOLT.includes(+two[1]) && STD_VOLT.includes(+two[2]);
      return STD_VOLT.includes(v) && (v >= 380 || ![...kvas, ...kws].includes(v));
    }
    if (!kvas.length && !kws.length) return true;
    const named = String(gname || "").match(/^(?:[a-z]{0,6}[-\s]?)?(\d+(?:\.\d+)?)\s*gf/i);
    if (named) kws.push(+named[1]);
    const near = (x, y, t) => Math.abs(x / y - 1) <= t;
    return kvas.some((k) => [1.443, 1.519, 1.39, 1.312, 1.203].some((f) => near(v, k * f, 0.04))) || kws.some((k) => [1.8, 1.9, 1.804].some((f) => near(v, k * f, 0.04)))
      || kvas.some((k) => near(v, k * 4.35, 0.05)) || kws.some((k) => near(v, k * 4.35, 0.05) || near(v, k * 4.55, 0.05))
      || [3300, 6000, 6300, 6600, 10000, 10500, 11000].some((V) => kvas.some((k) => near(v, (k * 1000) / (1.732 * V), 0.04)) || kws.some((k) => near(v, (k * 1000) / (1.732 * V * 0.8), 0.04)));
  }
  const fitRow = (specs, at, cells) => specs.filter((x) => {
    const ok = posFits(x.key, x.value, at.power, at.gi >= 0 ? cells[at.gi] : null);
    if (!ok && at.note) at.note("dòng điện / điện áp theo vị trí không khớp công suất", `${x.key}=${x.value} | ${cells.join(" | ")}`);
    return ok;
  });
  // A voltage that is one of the row's own outputs in kW / kVA and no mains voltage (yingtai n113 at 6,3 kV: the row has no
  // voltage cell, the title "额定电压" lay over the standby 1100 / 1300 kW; 400 kW | 400 V stays). Left out and noted.
  function notOutput(specs, at, cells = []) {
    const P = Object.values(at.power || {}).filter(Boolean), outs = P.flatMap((p) => [p.kW, p.kVA]).filter(Boolean);
    return specs.filter((x) => {
      // A current of digits split by a space ("5 9/54", an OCR of 59.54, zhengdian n101): no number to trust, left out.
      if (x.key === "current" && /^\d+\s+\d/.test(String(x.value).trim())) { if (at.note) at.note("ô dòng điện không đọc được thành số", `${x.key}=${x.value}`); return false; }
      // A weight or a noise level that is exactly one of the row's own outputs (cgm-italia "kg" 39,6 / 334,4 = the standby kW,
      // "dB(A)" 52,8 the same cell under another title of a pile of header lines): the cell is the output, left out.
      if (x.key === "weight" || x.key === "noise") {
        const w = +String(x.value).trim().replace(",", ".").replace(/\s*(kg|db\(a\)|db)$/i, "");
        // The same figure in a cell right of the engine / alternator (cgm-italia e63B: noise 69 at the far end, standby kVA 69 on
        // the left) is the cell of its own title, not the output laid under it: kept.
        const right = Math.max(at.ei ?? -1, at.ai ?? -1);
        const again = right >= 0 && cells.some((c, i) => i > right && +String(c).trim().replace(",", ".").replace(/\s*(kg|db\(a\)|db)$/i, "") === w);
        if (w > 0 && outs.includes(w) && !again) { if (at.note) at.note("số bằng đúng công suất của dòng, không là khối lượng / độ ồn", `${x.key}=${x.value}`); return false; }
        return true;
      }
      // A consumption whose every figure is one of the row's own outputs (L1-B6, 24/11/2026): legapower n101 "Cons 100%（L/h）" = 350
      // is the PRP kVA under "KVA" over "ESP | PRP"; wintpower n105 "Cons 100% ( L/H )" = "180/225" is the prime kW / kVA of a
      // header line that lacks the model's title. The cell is the output, left out. Not a g/kWh figure (205 g/kWh on a 205 kW
      // set is possible), and not when the same figure stands again right of the engine / alternator (its own column).
      if (/^fuel(75|50)?$/.test(x.key) && !/g\s*\/\s*\(?\s*k\s*w/i.test(`${x.value} ${x.label} ${x.unitCell || ""}`)) {
        const fs = (String(x.value).match(/\d+(?:[.,]\d+)?/g) || []).map((s) => +s.replace(",", "."));
        const right = Math.max(at.ei ?? -1, at.ai ?? -1);
        const again = right >= 0 && cells.some((c, i) => i > right && fs.includes(+String(c).trim().replace(",", ".")));
        if (fs.length && fs.every((f) => f > 0 && outs.includes(f)) && !again) { if (at.note) at.note("số bằng đúng công suất của dòng, không là tiêu hao", `${x.key}=${x.value}`); return false; }
        return true;
      }
      if (x.key !== "voltage") return true;
      const v = +String(x.value).replace(/(\d),(\d{3})\b/g, "$1$2").trim();
      if (!(v > 0) || !/^\d+(?:\.\d+)?$/.test(String(x.value).trim()) || !outs.includes(v) || (STD_VOLT.includes(v) && v >= 380)) return true;
      if (at.note) at.note("điện áp trùng công suất của dòng", `${x.key}=${x.value}`);
      return false;
    });
  }
  // The build (open / enclosed) of each title of header line `h` for the second reading `encRead` (tran-vo-du-hai-ban), and the key
  // of a title that only names a build next to a size / weight title: { b: [build | null], k: [key | null] }, by index of `h`.
  // - A title's own words (buildOf): "Open Type Weight(kg)", "KG (silent)", "开架款重量".
  // - "Dimension mm Open Type | Soundproof Type" (kaihua n119, penlucky): a title that is ONLY build words, right of a size / weight
  //   title of the OTHER build, is that key (`k`).
  // - One line "Open Type Size | Weight (KG) | Silent Type Size | Weight (KG)": a weight title takes the build of its block (below).
  // - Two-tier header: the size / weight titles of `h` that name no build ("Dimension | Weight | Dimension | Weight", "L*W*H(mm) |
  //   weight(kg) | …") get the builds of ANOTHER header line whose cells naming a build stand next to each other ("Open Type | Silent
  //   Type", "Genset canopy data | Genset open data"), in their order, only when those titles of `h` are next to each other and part
  //   into exactly as many blocks of the same keys as that line has build cells (block i ↔ build cell i). Two lines giving different
  //   builds, a title whose own build differs, or any other shape: no build (left "missing enclosure" by spec-norm).
  const BUILD_ONLY = /^(open|silent|sound\s*-?\s*proof|soundproof|canopy|super\s*silent)(\s*(type|version|set|genset))?$/i;
  function lineBuilds(lines, h) {
    const b = h.map(buildOf), k = h.map(() => null), tidy = (x) => String(x ?? "").normalize("NFKC").replace(/\s+/g, " ").trim();
    h.forEach((x, j) => {
      const kl = j ? specKey(h[j - 1]) : null;
      if (j && !specKey(x) && BUILD_ONLY.test(tidy(x)) && ENC_KEYS.has(kl) && b[j] && b[j - 1] && b[j - 1] !== b[j]) k[j] = kl;
    });
    // "Open type | Weight | Silent type | Weight" (shengfeng-fuan; the size key of "Open type" is only in a line above): a size /
    // weight title naming no build right after a cell that is ONLY build words, two such pairs or more with different builds → the
    // title has the build of the cell before it.
    const after = h.map((x, j) => (j && !b[j] && ENC_KEYS.has(specKey(x)) && !specKey(h[j - 1]) && BUILD_ONLY.test(tidy(h[j - 1])) ? b[j - 1] : null));
    if (new Set(after.filter(Boolean)).size >= 2) after.forEach((x, j) => { if (x) b[j] = x; });
    const keyAt = (j) => { const x = specKey(h[j]) || k[j]; return ENC_KEYS.has(x) ? x : null; };
    const F = h.map((x, j) => (keyAt(j) ? j : -1)).filter((j) => j >= 0);
    if (F.length < 2 || F.every((j) => b[j]) || F.some((j, n) => n && j !== F[n - 1] + 1)) return { b, k };
    // One line: "Open Type Size (mm) | Weight (KG) | Silent Type Size (mm) | Weight (KG)" (weiman, jinlongteng, keliang): blocks of
    // the same keys, each block naming exactly one build in its own titles, all blocks different → every title of a block has it.
    for (let kk = 1; kk <= F.length / 2; kk++) {
      if (F.length % kk) continue;
      const first = F.slice(0, kk).map(keyAt), m = F.length / kk;
      if (new Set(first).size !== kk || F.some((j, n) => keyAt(j) !== first[n % kk])) continue;
      const own = [...Array(m)].map((_, i) => [...new Set(F.slice(i * kk, i * kk + kk).map((j) => b[j]).filter(Boolean))]);
      if (own.some((x) => x.length !== 1) || new Set(own.map((x) => x[0])).size !== m) continue;
      F.forEach((j, n) => (b[j] = own[Math.floor(n / kk)][0]));
      return { b, k };
    }
    const picks = [];
    for (const E of lines) {
      const eb = E.map(buildOf), ec = eb.map((x, i) => (x ? i : -1)).filter((i) => i >= 0), m = ec.length;
      if (m < 2 || ec.some((i, n) => n && i !== ec[n - 1] + 1) || new Set(ec.map((i) => eb[i])).size < 2 || ec.some((i) => specKey(E[i])) || F.length % m) continue;
      const kk = F.length / m, first = F.slice(0, kk).map(keyAt);
      if (new Set(first).size !== kk || F.some((j, n) => keyAt(j) !== first[n % kk])) continue;
      const got = F.map((j, n) => eb[ec[Math.floor(n / kk)]]);
      if (F.some((j, n) => b[j] && b[j] !== got[n])) continue;
      picks.push(got);
    }
    if (picks.length && picks.every((p) => p.join() === picks[0].join())) F.forEach((j, n) => (b[j] = picks[0][n]));
    return { b, k };
  }
  // A header title over two cells that the rows do not show (trinh-cao-vong-link, soát #1555 F1, điều phối 12/12/2026):
  // xingguang-jiangsu starlightgenset.com "CCEC Gas Generators" writes "Efficiency（%）" over "Electrical | Thermal", so its
  // 7 titles stand over 8 cells and a walk from the left put the THERMAL efficiency 45 under "Gas Consumption" (11 engines).
  // An explicit list: supplier + both header lines word for word + the titles and units cell by cell. The thermal column has
  // no key of its own (left out); the gas consumption is read under its own title, with the unit its sub-title line gives
  // ("Nm3/h"), not converted. The MWM / MTU pages of the site (same spanning title, no consumption column) read no figure.
  const SPAN_TITLE_TABLES = [{
    supplierId: "xingguang-jiangsu",
    header: "| Model | Engine | Electrical Power KW | Efficiency（%） | Gas Consumption | Nox mg/m3 | Specifications",
    sub: "| Starlight | CCEC | Electrical | Thermal | Nm3/h",
    titles: ["Model", "Engine", "Electrical Power KW", "Efficiency（%）", "", "Gas Consumption", "Nox mg/m3", "Specifications"],
    units: ["", "", "", "Electrical", "", "Nm3/h", "", ""],
    why: "soát #1555 F1, điều phối 12/12/2026",
  }];
  const rowSpecs = (t, cells, at = {}) => notOutput(rowSpecs0(t, cells, at), at, cells);
  function rowSpecs0(t, cells, at = {}) {
    const hs = (t.header || []).map(cellsOf);
    if (!hs.length) return [];
    // The figures of titles laid over cells from `shift`; null when one value has the wrong shape (the row does not
    // line up with these titles, so none of it is used).
    const lined = (titles, units, shift, kW) => {
      const out = [], lb = encRead ? lineBuilds(hs, titles) : null;
      for (let i = 0; i < titles.length; i++) {
        const ttl = titles[i], label = units[i] ? `${ttl} (${units[i]})` : ttl, key = specKey(ttl) || lb?.k[i], val = specVal(cells[i + shift]);
        // The engine's (alternator's) title over another cell: a title spans two cells, the row does not line up.
        if ((at.ei >= 0 && engTitle(ttl) && i + shift !== at.ei) || (at.ai >= 0 && altTitle(ttl) && i + shift !== at.ai)) return null;
        if (!key || !val) continue;
        // "| 缸径mm | 行程mm": one bore × stroke figure (boreStroke); the stroke column is used up.
        if (key === "bore" && i + 1 < titles.length) {
          const sl = units[i + 1] ? `${titles[i + 1]} (${units[i + 1]})` : titles[i + 1], bs = boreStroke(label, val, sl, specVal(cells[i + 1 + shift]));
          if (bs) { if (!out.some((x) => x.key === "bore")) out.push(bs); i++; continue; }
        }
        if (!specFits(key, val) || (kW !== undefined && !likely(key, val, kW))) { if (softKey(key, ttl)) continue; return null; }
        // Two engine power columns, one standby and one not ("额定功率/转速 | 备用功率/转速", dcec; nenjo "Engine prime
        // power | Engine standby power"): both, each with its title. Other keys: the first column.
        const sb = (l) => /standby|stand-by|\besp\b|备用/i.test(l);
        const b = lb?.b[i] || null;
        if (!out.some((x) => x.key === key && encId(x.key, x.label, x.build) === encId(key, label, b) && !(key === "engPower" && sb(x.label) !== sb(label)))) out.push({ key, label, value: val, ...(b ? { build: b } : {}) });
      }
      return out;
    };
    // A blank first title ("| | Genset Model | ...") is a stray cell when the row has one cell fewer.
    let titles = hs[0];
    if (!titles[0] && titles.length === cells.length + 1) titles = titles.slice(1);
    let units = hs[1] && hs[1].every((x) => !x || (x.length <= 12 && /^[a-z/%().·³\s0-9-]+$/i.test(x) && !isCode(x))) ? hs[1] : [];
    // SPAN_TITLE_TABLES: a listed header whose title spans two cells, written out cell by cell (titles and units as the page's
    // two header lines say them); only for a row of exactly that width.
    const span = SPAN_TITLE_TABLES.find((x) => x.supplierId === at.sid && String(t.header?.[0] ?? "").trim() === x.header && String(t.header?.[1] ?? "").trim() === x.sub && x.titles.length === cells.length);
    if (span) { titles = span.titles; units = span.units; }
    let shift = null;
    if (titles.length === cells.length) shift = 0;
    else if (titles.length === cells.length - 1 && isCode(cells[0]) && !/model|型号/i.test(titles[0])) shift = 1;
    if (shift != null) { const r = lined(titles, units, shift); if (r?.length) return engRatings(hs, cells, at, shift ? fitRow(r, at, cells) : r); }
    // A header of several lines whose second line names every column ("| | KW | kVA | KW | kVA | Cummins | ...").
    for (const h of hs.slice(1)) if (h.length === cells.length && h.some((x) => specKey(x))) { const r = lined(h, [], 0, kWOf(at.power)); if (r?.length) return engRatings(hs, cells, at, r); }
    return engRatings(hs, cells, at, fitRow(walkedSpecs(hs, cells, at), at, cells));
  }
  // The engine's power over two cells, its ratings on a line below (keliang "Engine power(kw)" over "Prime | Standby",
  // hanyang "Engine power" over "Rated Power (kW) | Standby Power (kW)", acepow "Rated | Standby"): one title gives one
  // figure with no rating, and a walk from the right put acepow's standby 33 under "Engine Power(KW)". Read as two when
  // the engine power title comes right after a model title, the rating subtitles of the lower line go prime-like then
  // standby, pair after pair (genset outputs first, the engine's next: the order is the same), the two cells after the
  // engine model are figures (or "—", "/" for none) and the second is 1.05–1.25 times the first. The label keeps the
  // subtitle as written ("Rated" stays "Rated"). Anything else: the figures as they were.
  const SUB_PRIME = /^\(?\s*(prime|rated|cop|continuous|prp|额定|常用|主用)/i, SUB_SB = /^\(?\s*(standby|esp|max|备用)/i;
  const NONE_CELL = /^[—–\-/]$/;
  function engRatings(hs, cells, at, specs) {
    const ei = at.ei, ep = specs.filter((x) => x.key === "engPower");
    if (!(ei >= 0) || ep.length !== 1 || /prime|standby|\bprp\b|\besp\b|\bcop\b|rated|额定|备用|常用|主用|continuous/i.test(ep[0].label)) return specs;
    let title = null;
    for (const h of hs) {
      const j = h.findIndex((x) => specKey(x) === "engPower");
      if (j > 0 && /model|型号/i.test(h[j - 1])) { title = h[j]; break; }
    }
    if (!title) return specs;
    const sub = hs.map((h) => h.filter((x) => SUB_PRIME.test(x) || SUB_SB.test(x))).find((r) => r.length >= 2);
    if (!sub || sub.length % 2 || sub.some((x, i) => !(i % 2 ? SUB_SB.test(x) && !SUB_PRIME.test(x) : SUB_PRIME.test(x)))) return specs;
    const a = String(cells[ei + 1] ?? "").trim(), b = String(cells[ei + 2] ?? "").trim();
    const na = NONE_CELL.test(a) ? null : num(a), nb = NONE_CELL.test(b) ? null : num(b);
    if ((na == null && !NONE_CELL.test(a)) || (nb == null && !NONE_CELL.test(b)) || (na == null && nb == null)) return specs;
    if (na != null && nb != null && !(nb >= na * 1.05 && nb <= na * 1.25)) return specs;
    // The walked figure must be one of the two cells (else the walk read another column: leave it).
    if (![a, b].includes(String(ep[0].value).trim())) return specs;
    const lp = sub[sub.length - 2], ls = sub[sub.length - 1], out = specs.filter((x) => x.key !== "engPower");
    if (na != null) out.push({ key: "engPower", label: `${title} ${lp}`, value: a });
    if (nb != null) out.push({ key: "engPower", label: `${title} ${ls}`, value: b });
    return out;
  }
  // A header of several lines whose titles span columns ("Standby output" over "KVA | KW", "Displacement (L)" over two
  // lines): no line has the row's width. Each line is laid over the row from the cells whose column is known: the
  // engine model under its "Engine" title, the alternator under "Alternator", the genset model under "Model" at the
  // left, the last cell under the last title. From there it goes one cell per title until a value of the wrong shape or
  // another known cell, or at the "Engine" title over any cell but the engine's (a title before it spans two cells). A
  // figure two walks put on different cells is left out (2026-11-03: 8,771 rows had a header of another width).
  const MOVING = /power|output|功率|\bkw\b|\bkva\b|brand|make|manufactur|origin|\bc\/o\b|品牌|厂家|产地/i;
  // The title of the engine (alternator) model's column: "Engine model", "柴油机型号", "Alternator" (not its power or brand).
  // Not a figure of the part ("Engine oil system capacity", "Engine type" over cylinders and governor, "Alternator efficiency").
  const PART_FIGURE = /speed|cylinder|displace|bore|stroke|governor|consum|oil|cool|start|type|efficien|insulat|protect|voltage|regulat|excit|bearing|winding|pitch|temp|frequency|emission/i;
  const engTitle = (x) => ENGINE_LBL.test(x) && /model|型号|engine\s*$|发动机$|柴油机$|^\s*mesin\s*$/i.test(x) && !specKey(x) && !MOVING.test(x) && !PART_FIGURE.test(x);
  const altTitle = (x) => ALT_LBL.test(x) && !specKey(x) && !MOVING.test(x) && !PART_FIGURE.test(x);
  // A title over two cells shifts every column after it without a sign in the row, so each figure laid over a cell this
  // way must also be likely for its kind and for the genset's power (prime, else standby, kW): a value that is not
  // ends the walk there ("Engine power" over prime and standby put 1207 under "Fuel consumption").
  const nums = (v) => (String(v).replace(/(\d),(\d{3})/g, "$1$2").match(/\d+(?:\.\d+)?/g) || []).map(Number);
  // Figures of a genset's row that its own output rules out are left out (thà thiếu còn hơn giữ số sai; Khoa duyệt
  // 17/11/2026, rà soát lệch dòng cột mục A5): an engine power in kW over 3 times or under 0,9 times the set's kW
  // (eastern-lion "Engine power (kW) = 19408" on a 10 kW set), a consumption written in g/kWh outside 150-300 (taihai
  // "g/kw.h" = 62, a figure in L/h), a weight in kg under 2,5 kg per kVA (a current or a kW read as the weight).
  // Only with the unit written in the cell or its title, and only against the row's own output.
  // dropped(s): told of each figure left out (unread notes).
  function saneSpecs(specs, power, dropped) {
    const P = Object.values(power || {}).filter(Boolean), kws = P.map((p) => p.kW ?? (p.kVA != null ? p.kVA * 0.8 : null)).filter((x) => x > 0);
    if (!kws.length || !specs?.length) return specs;
    const lo = Math.min(...kws), hi = Math.max(...kws);
    const dec = (x) => +String(x).replace(",", ".");
    return specs.filter((s) => { const keep = sane(s); if (!keep && dropped) dropped(s); return keep; });
    function sane(s) {
      const v = String(s.value).replace(/(\d),(\d{3})(?!\d)/g, "$1$2"), both = v + " " + (s.label || ""); // "1,097 kWm" is 1097
      if (s.key === "engPower") {
        if (!/kw/i.test(both) || /hp|ps\b|bhp|cv\b|马力/i.test(both)) return true;
        const tagged = [...v.matchAll(/(\d+(?:[.,]\d+)?)\s*kw/gi)].map((m) => dec(m[1]));
        const n = tagged.length ? tagged : /^[≈~]?\s*\d+(?:[.,]\d+)?$/.test(v.trim()) ? [dec(v.replace(/[≈~\s]/g, ""))] : [];
        return !n.length || !(n.every((x) => x > hi * 3) || n.every((x) => x < lo * 0.9));
      }
      if (/^fuel(75|50)?$/.test(s.key)) {
        if (!/g\s*\/\s*kw/i.test(both)) return true;
        const m = v.match(/\d+(?:[.,]\d+)?/); if (!m) return true;
        const x = dec(m[0]); return x >= 150 && x <= 300;
      }
      if (s.key === "weight") {
        const m = v.replace(/(\d),(\d{3})\b/g, "$1$2").trim().match(/^[≈~]?\s*(\d+(?:\.\d+)?)\s*(kg|kgs)?$/i); if (!m) return true;
        return +m[1] / (hi / 0.8) >= 2.5;
      }
      return true;
    }
  }
  function likely(key, v, kW) {
    const n = nums(v), x = n[0];
    if (x == null) return /^(gov|asp|emission|engType|excit|controller|cooling|start|insul|ip|phase|fuelsys)$/.test(key);
    switch (key) {
      case "cyl": return x >= 1 && x <= 20;
      // Over 100 L only when the SET's own kW makes it plausible (0.01-0.3 L per kW, up to 300 L): a 16-cylinder 200x210 engine
      // is 105.56 L (frs, tellhow, waeta, yunding), honny QTA20V 108 L on 2,640 kW; a 108 L figure on a 250 kW set (0.43) stays out.
      case "disp": return /cc|ml/i.test(v) ? x >= 400 && x <= 100000 : x >= 0.4 && (x <= 100 || (x <= 300 && !!kW && x / kW >= 0.01 && x / kW <= 0.3));
      case "bore": return n.length >= 2 && n.slice(0, 2).every((y) => y >= 50 && y <= 400);
      case "dims": return n.length >= 3 && n.slice(0, 3).every((y) => (y >= 300 && y <= 16000) || (y >= 0.3 && y <= 16));
      case "weight": return /^[≈~]?\s*\d+(?:[.,]\d+)?\s*(kg|kgs|t)?$/i.test(String(v).trim()) && x >= 30 && x <= 80000;
      case "speed": return [1000, 1200, 1500, 1800, 3000, 3600].includes(x);
      case "engPower": return !kW || (x >= kW * 0.9 && x <= kW * 1.8);
      // g/kWh up to 300 on a set of 30 kW or less: a 10 kW set burns 264 (frs-shenyang FRS-10P), which no L/h band of
      // its power allows. Not on larger sets, where 271 is a current and 280 an engine's standby kW next to the fuel.
      case "fuel": return x < 1.5 || (x >= 150 && x <= (kW && kW <= 30 ? 300 : 260)) || (kW ? x >= kW * 0.12 && x <= kW * 0.45 : x <= 800);
      case "fuel75": return x < 1.5 || (x >= 150 && x <= (kW && kW <= 30 ? 300 : 260)) || (kW ? x >= kW * 0.09 && x <= kW * 0.36 : x <= 650);
      case "fuel50": return x < 1.5 || (x >= 150 && x <= (kW && kW <= 30 ? 300 : 280)) || (kW ? x >= kW * 0.06 && x <= kW * 0.26 : x <= 450);
      case "noise": return x >= 40 && x <= 120;
      default: return true;
    }
  }
  // A genset's power title laid over the engine's (alternator's) cell: the header has no title for that column, so every
  // title after it is one column too far left (lees-power: "Electrical Power KW" over the engine, "Gas Consumption" over the efficiency).
  const POWER_TITLE = /^(?!.*(brand|make|品牌|厂家)).*(power|output|功率)/i;
  const kWOf = (power) => (power?.prime || power?.rated || power?.standby)?.kW || null;
  function walkedSpecs(hs, cells, { ei = -1, ai = -1, gi = -1, power = null } = {}) {
    if (ei < 0 && ai < 0) return [];
    const kW = kWOf(power);
    // Two cells that hold the kVA and the kW of ONE rating read for this row (not a prime kW next to a standby kW,
    // frs-shenyang: each under a title of its own).
    const figOf = (v) => { const t = String(v ?? "").replace(/\s+/g, "").replace(/(kva|kwe?)$/i, "").replace(",", "."); return /^\d+(\.\d+)?$/.test(t) ? +t : null; };
    const onePair = (a, b) => { const x = figOf(a), y = figOf(b); return x != null && y != null && Object.values(power || {}).some((p) => p && ((p.kVA === x && p.kW === y) || (p.kVA === y && p.kW === x))); };
    const engT = engTitle, altT = altTitle;
    const got = new Map(), bad = new Set(), reads = [], pastReads = [];
    for (const h of hs) {
      const starts = [], named = h.some((x) => engT(x) || altT(x)), lb = encRead ? lineBuilds(hs, h) : null;
      h.forEach((x, j) => {
        // "Engine | Modle" (sr-genset): the title is over the brand cell and the model has the next title; the model's cell
        // is at the next title, so the title and the cell do not line up: no walk from here (thà thiếu còn hơn đọc sai;
        // a kVA was read as the voltage, rà soát lệch cột 18/11/2026).
        const apart = /^\s*(model|modle|型号)\s*$/i.test(h[j + 1] || "") && !engT(h[j + 1]) && !altT(h[j + 1]);
        if (ei >= 0 && engT(x) && !apart) starts.push([j, ei, 1], [j, ei, -1]);
        if (ai >= 0 && altT(x) && !apart) starts.push([j, ai, 1], [j, ai, -1]);
      });
      if (gi === 0 && /model|型号|机组/i.test(h[0] || "") && !engT(h[0]) && !altT(h[0])) starts.push([0, 0, 1]);
      starts.push([h.length - 1, cells.length - 1, -1, true]);
      for (const [j0, c0, d, edge] of starts) {
        const mine = [];
        // `past`: the walk went over a bore × stroke pair (boreStroke); what it reads from there on only ADDS a key no other read has
        // (duong-kinh-hanh-trinh-2: never replaces, never makes a conflict that drops a figure read before this change).
        let anchored = !edge, skips = 0, keep = 0, miss = false, cut = null, lost = 0, past = false;
        let j = j0, c = c0, wordStop = false;
        for (; j >= 0 && j < h.length && c >= 0 && c < cells.length; j += d, c += d) {
          const x = h[j];
          // A title of the engine or alternator over another cell: a title before it spans two cells; what came before stays.
          if ((engT(x) && c !== ei) || (altT(x) && c !== ai)) break;
          // A "Max power" title (no key: an engine's own output is read elsewhere) of a lower header line over a number that is
          // no output of this set's size (yanfa n107: 1345 / 2730 under "最大功率 Max. power(kw)" for an 8 / 180 kW set): the line lies
          // off the row by the columns only the top line titles, so nothing of this walk is kept (lech-cot-11).
          if (kW && !specKey(x) && POWER_TITLE.test(x) && /max|最大/i.test(x)) { const v = nums(cells[c])[0]; if (v != null && !(v >= kW * 0.9 && v <= kW * 1.8)) { mine.length = 0; break; } }
          // A line that names neither ("| Model | Cylinder No. | ... | Brushless") may lay a title that is no figure over them.
          if ((c === ei && !engT(x)) || (c === ai && !altT(x))) { if (named || specKey(x) || POWER_TITLE.test(x) ||/^\s*l\s*[x×*]\s*l?\s*w\s*[x×*]\s*h/i.test(x)) break; }
          if (c === ei || c === ai) { anchored = true; continue; }
          const key = specKey(x) || lb?.k[j], val = key && specVal(cells[c]);
          // Bore and stroke in two columns ("| 缸径 | 行程", "| BORE (mm) | STROKE (mm)"; boreStroke): one figure, kept at the bore's
          // cell, met from either side. The walk steps over the partner cell (the next one on its way) and goes on (duong-kinh-hanh-
          // trinh-2, Khoa 01/12/2026 "sửa đọc cho đầy đủ"): the columns past the pair are read as any other column.
          const bsAt = boreOnly(x) ? [j + 1, c + 1, x, h[j + 1], cells[c], cells[c + 1], c] : strokeOnly(x) ? [j - 1, c - 1, h[j - 1], x, cells[c - 1], cells[c], c - 1] : null;
          if (bsAt && bsAt[0] >= 0 && bsAt[0] < h.length && bsAt[1] !== ei && bsAt[1] !== ai) {
            const bs = boreStroke(bsAt[2], specVal(bsAt[4]), String(bsAt[3]), specVal(bsAt[5]));
            if (bs) {
              if (!mine.some((m) => m.key === "bore")) mine.push({ ...bs, c: bsAt[6] });
              // The partner behind the walk (a walk that started between them): it ends there, as before.
              if (bsAt[1] !== c + d) break;
              j += d; c += d; past = true; continue;
            }
          }
          // "cylinders - bore × stroke" in one cell under a label naming the three in order (comboSpecs): the bore × stroke and the count,
          // kept at this cell; the walk ends there as it did when the cell did not fit the bore.
          if (key === "bore" && val && !specFits(key, val)) {
            const cb = comboSpecs(x, cells[c]);
            if (cb) { if (!mine.some((m) => m.key === "bore")) mine.push({ ...cb, c }); break; }
          }
          // A genset power title in a row wider than this header line spans two cells ("输出功率" over "KVA | KW",
          // "主用功率" over "KW | KVA"): every title after it lay one cell off, and a current or a standby kW was read as
          // the weight (yingtai-jiangsu "净重" = 36 on a 710 kg set; rà soát 17/11/2026). The title covers its cell and
          // the next one when both hold an output read for this row (titledPowers): the walk steps over the second.
          // Only on the walk from the genset model at the left: one from the engine's cell may start a cell off when the
          // header names the engine's make and model apart ("Engine | Model", sr-genset: a kVA was read as the voltage).
          if (!key && d === 1 && c0 === 0 && cells.length > h.length && POWER_TITLE.test(x) && !/电流|current|amp|\(A\)/i.test(x)) { if (!onePair(cells[c], cells[c + 1])) { miss = true; if (!power && ++lost >= 2 && cut == null) cut = mine.length; } else { if (!skips++) keep = mine.length; c++; } }
          if (!val) continue;
          if (!specFits(key, val) || !likely(key, val, kW)) { if (softKey(key, x)) continue; wordStop = !/\d/.test(String(cells[c] ?? "")); break; }
          // Two columns of one kind (open and silent size, weight): the one further left. In the second reading (encRead) a size /
          // weight of each build is a key of its own (`kid`, real key in `rkey`): every check below (two walks, one cell) is per build.
          const b = lb?.b[j] || null, kid = encId(key, x, b), more = kid !== key ? { rkey: key, ...(b ? { build: b } : {}) } : {};
          const same = mine.findIndex((m) => m.key === kid);
          if (same >= 0) { if (c < mine[same].c && (past || !mine[same].past)) mine[same] = { key: kid, label: x, value: val, c, ...(past ? { past } : {}), ...more }; }
          else mine.push({ key: kid, label: x, value: val, c, ...(past ? { past } : {}), ...more });
        }
        // Every power title of the line must cover such a pair: a row where one was not read (yingtai-jiangsu
        // "64 | 75 | 88 | 88", "330 | 375 | 380 | 475") is still a cell off after it, so nothing past the first pair
        // is kept (thà thiếu còn hơn đọc sai).
        // A power title not confirmed by a pair of cells (no power read for the row, or no kVA / kW pair): the cells after it
        // sit under a title count that is off by an unknown number of cells (yingtai n111 in the table with no unit line:
        // the current 115.2 read as the weight), so only what stood before that title is kept (lech-cot-11).
        if (miss) mine.length = Math.min(mine.length, cut ?? Infinity, skips ? keep : Infinity);
        // From the last cell alone, with no known cell on the way: only when two figures or more fit.
        // A pair past which the walk went (past) or a "cylinders - bore × stroke" cell (comboCyl) does not count: the edge walk keeps what
        // it kept before them (duong-kinh-hanh-trinh-2).
        if (!anchored && mine.filter((m) => !m.past && !m.comboCyl).length < 2) continue;
        // Lệch ô (sua-1303, soát độc lập #1303 "NÊN SỬA 3"): a row one cell short after the pair ("| 100 | 127 | 21 | 2000*750*1530"
        // under DẦU | NƯỚC | KÍCH THƯỚC) puts the coolant under the oil title. Reads past the pair stand only when the walk went
        // through every title on its side to the end of the header line (victory n104 / n112), or stopped at a cell of words that
        // does not fit its title ("Mechinical" / "Elec." under Governor: wintpower, kente), or the table has ONE header line and the
        // row has exactly as many cells as it (jichai n113: no title can span two cells). A walk that ended on a figure that does
        // not fit its title, on a title of the engine / alternator over another cell, or on the end of a row shorter than the
        // titles keeps none of them. Two header lines and a row as wide as the top line plus the cells the walk stepped over
        // proves nothing: the soát's row one cell short is that wide because the last title spans "(mm) | (kg)".
        const whole = (d === 1 ? j >= h.length : j < 0) || wordStop || (hs.length === 1 && cells.length === h.length && c - j === c0 - j0);
        for (const m of mine) { if (m.past) { if (whole) pastReads.push(m); continue; } reads.push({ ...m, edge: !!edge }); const g = got.get(m.key); if (g && g.c !== m.c) bad.add(m.key); else if (!g) got.set(m.key, m); }
      }
    }
    // One cell read under two titles by two walks (a row with a cell left out: yingtai-jiangsu "… | 115.2 | 1200 |
    // 2.35*1.0*1.5", 1200 kg read as the speed from the left and the weight from the right): neither is known.
    // A title already read at two places says nothing about the cell.
    // A title read at two cells: when two walks that start from a known cell (engine, alternator, genset model) agree on one
    // cell and only the walk from the right edge says another, the edge walk is the one a row wider than the header throws
    // off by a cell (sanq-power n110 "Genset Weight": 3120 from three walks, 4495 from the edge): the agreed cell stands.
    for (const k of [...bad]) {
      const rs = reads.filter((r) => r.key === k), anchored = rs.filter((r) => !r.edge), cs = new Set(anchored.map((r) => r.c));
      if (anchored.length >= 2 && cs.size === 1) { got.set(k, anchored[0]); bad.delete(k); }
    }
    // Second reading (encRead): a size / weight read with no build at the cell another walk read with its build (a header line that
    // names no build over the same column) is that read, not a second title over the cell.
    if (encRead) for (const [k, m] of [...got]) if (k.endsWith("|") && [...got.values()].some((o) => o !== m && o.c === m.c && o.key.startsWith(k) && !bad.has(o.key))) got.delete(k);
    const at = new Map();
    for (const m of [...got.values()].filter((m) => !bad.has(m.key))) { const k = at.get(m.c); if (k && k !== m.key) { bad.add(k); bad.add(m.key); } else at.set(m.c, m.key); }
    // Reads past a bore × stroke pair: a key no other walk read (nor dropped), one cell for all such reads, a cell no read above uses.
    const pastAt = new Map();
    for (const m of pastReads) { if (got.has(m.key) || bad.has(m.key)) continue; const p = pastAt.get(m.key); if (!p) pastAt.set(m.key, m); else if (p.c !== m.c) p.off = true; }
    for (const [k, m] of pastAt) if (!m.off && !at.has(m.c) && ![...pastAt.values()].some((o) => o !== m && o.c === m.c)) got.set(k, m);
    return [...got.values()].filter((m) => !bad.has(m.key)).map(({ key, rkey, build, label, value, joinedCells, comboCyl }) => ({ key: rkey || key, label, value, ...(build ? { build } : {}), ...(joinedCells ? { joinedCells } : {}), ...(comboCyl ? { comboCyl } : {}) }));
  }

  function addMake(list, name, via) { if (name && !list.some((m) => m.name === name)) list.push({ name, via }); }

  // One supplier record → occurrences of engines and alternators. A controller maker's tables are its controllers'
  // datasheets (suppliers/maker-datasheets.mjs), read by the config bot as the controllers' figures, not as gensets.
  // notes (optional array): what this reading left out on purpose, { supplierId, n, table, title, row, reason, detail }
  // (chat-luong-3, Khoa 18/11/2026: a layout the code does not understand is left out AND listed, "thà thiếu còn hơn
  // sai"). unread() below adds the tables that gave no record at all.
  // A supplier with a table naming both builds (header or rows: B_OPEN and B_SILENT) is read a second time with `encRead` (tran-vo-
  // du-hai-ban): the records and their `specs` are those of the first reading, byte for byte; `encSpecs` holds what the second reading
  // adds for weight / size / tank / noise (encExtra). No notes from the second reading (they would be written twice).
  // The whole supplier is read again, not only those tables: a table may get its header lines at reading time (HEADER_LINES, jet-power
  // n111: "Open type | Soundproof type" is not in the saved header), and rows of other tables merge into it (mergeRepeats).
  // The genset model named ONLY in the page / sheet title (45-ncc-0-model, điều phối 13/12/2026: "bảng có tổ máy mà bộ đọc chưa ra"):
  // the table gives the engine / alternator records but no line names the set. An explicit list of supplier + title pattern, not a
  // rule: group 1 is the model, as the page writes it on its own line (test `suppliers/45-ncc-0-model.test.mjs` opens
  // sources/<id>/<n>.md and finds that line: himoinsa "Model" / "HYW-13 T5 S5", saudi-diesel "PG220W" / "MGS0600R-C" heading,
  // hipower "Model" / "HRVW-1375 T4F", geko the product heading "100015 ED-S/IEDA SS", mase the sheet's first line "MPL 220 S-I").
  // Only records with no genset of their own; a title naming a range or a family ("Bobcat Large Diesel Generators …", "Mobile
  // Diesel Generator Rental 20-1100 kW") does not match. No power or figure comes from the title.
  const TITLE_GENSET = [
    { supplierId: "himoinsa", re: /^[\d.]+ kVA Generator set Diesel (HYW-\d+ [MT]\d(?: S5)?) (?:Soundproof|Mobile|Open Skid)$/ },
    { supplierId: "himoinsa", re: /^Diesel Generator Set [\d.]+ kVA (HYW-\d+ [MT]\d(?: S5)?) (?:Soundproof|Mobile|Open Skid) \| HIMOINSA$/ },
    { supplierId: "himoinsa-china", re: /^[\d.]+ kVA Generator set Diesel ((?:HYW|HSY)-\d+ [MT]\d|HZA\d-\d+C [MT]\d) (?:Soundproof|Mobile|Open Skid)$/ },
    { supplierId: "hipower", re: /^\d+ kW Mobile Diesel Generator Rental (HR[IJV]W-\d+ T4F) \| HIPOWER$/ },
    { supplierId: "hipower", re: /^\d+ kVA Generator set Diesel (HR[IJV]W-\d+ T4F) Rental$/ },
    { supplierId: "saudi-diesel", re: /^Bobcat (PG\d+W) (?:Diesel Generator|\d+ kVA Generator Specifications)\b/ },
    { supplierId: "saudi-diesel", re: /^(MGS\d{4}R-[CL]) Diesel Generator Set \| SDEC$/ },
    { supplierId: "mase-generators", re: /^(MP[LF] \d+ [A-Z0-9-]+(?: [A-Z0-9]+)?) – scheda tecnica \(Mase, ITA\)$/ },
    { supplierId: "geko-gemmingen", re: /^(\d{5,6} ED-S\/[A-Z]+ .+)$/ },
    // gillette n101–n106: the sheet's "| GENERATOR MODEL | GPE-75EH" (US usage: the whole set) was read as an ALTERNATOR record;
    // `dropAlt` drops every alternator record of a matched table (the sheets name no alternator: each one is that line); `inRows`:
    // the title's model must also be the value of a row ("| GENERATOR MODEL | GPE-75EH"); n102 / n104 are titled "GPE-75EH-3" /
    // "GPE-125EH-3" while their sheet writes "GPE-75EH" / "GPE-125EH": which one the set is called is not known, no genset name.
    { supplierId: "gillette-generators", re: /^((?:GPE|GPED|EVTD)-\d+[A-Z]+(?:-3)?) - Gillette Generators$/, dropAlt: true, inRows: true },
  ];
  // The first cell of these tables is the genset's own model even when it is shaped like a controller code (isCode `ctl`): Honny
  // names its sets "HGM550E" / "HGM1000E" under "机组 型号" (honny-dongguan n101–n103; 45-ncc-0-model). An explicit list of supplier + n
  // + header line (soat-1539 L5, 12/12/2026), not a rule on the title: another supplier's "机组型号" column holding a SmartGen code
  // stays a controller.
  const CTL_GENSET_TABLES = [
    { supplierId: "honny-dongguan", n: [101, 102, 103], header: "| 机组 型号 | 备用 容量 (kVA) | 常用 容量 (kVA) | 备用 功率 (kW) | 常用 功率 (kW) | 燃油 消耗 (L) | 额定 电流 (A) | 发动机 型号 | 备用 功率 (kW) | 常用 功率 (kW) | 缸数 | 缸径 | 行程 | 排量 (A) | 压缩比 | 发电机 型号 | 机组尺寸(mm) | 重量" },
  ];
  // Suppliers whose role changed while their saved tables were read under the old one (quyet-13-12-ncc, Khoa duyệt 13/12/2026: mwm
  // genset_oem → engine_maker, its products are gas engines / modules): the layout rules of an engine maker's table ("no genset label →
  // the first code cell of every row is an engine", "an alternator title → not read") would read the footnote marks / labels of mwm's
  // multilingual datasheets as 104 engines ("P5)", "R+5)", "60 Hz", "Elektrische Leistung7)"…). The table layout stays read as before;
  // every other use of the role (own brand as maker, config-bot) follows the new role. An explicit list, not a rule.
  const LAYOUT_ROLE = { mwm: "genset_oem" };
  const layoutRole = (s) => LAYOUT_ROLE[s?.id] || s?.role;
  // A row whose genset power is far above every figure other suppliers give for the same engine (soat-1539 L3, điều phối
  // 12/12/2026): the record keeps the source's words and figures (tab Tổ máy shows them), but is flagged `powerDoubt` ("cần xác
  // nhận"): row-flags gives it the reason `doubt` (level "drop": out of Gợi ý cấu hình until Khoa allows the row, shown under
  // "Dòng nghi sai"), and `finish` leaves its power out of the engine's kW / kVA range. Not a guess at the cause (two engines, a
  // typo, 60 Hz): the page does not say. An explicit list of supplier + n + genset + the row word for word, not a rule.
  const POWER_DOUBT = (() => {
    const tw = (genset, kw, engine, others) => ({ supplierId: "taylor-power", n: 102, genset,
      line: `| ${genset} kW: ${kw} Engine: Volvo, ${engine}, Turbocharged Inline 6 Cylinder Download Spec | ${genset} | ${kw} | Volvo, ${engine}, Turbocharged Inline 6 Cylinder | Download`,
      khoa: "điều phối 12/12/2026 (soat-1539 L3)", why: `[taylor-power n102] tổ máy ${genset} ghi ${kw} kW trên Volvo ${engine}; NCC khác ghi ${engine} ${others}: cần xác nhận (nguồn không ghi tần số, không ghi số động cơ)` });
    // TM25 / TM50 / TM80 (quyet-13-12-ncc, Khoa duyệt 13/12/2026 câu 6): the set's kW is above every figure other suppliers give for the
    // same engine (maybe the 60 Hz rating; the page writes no frequency): "cần xác nhận" like TM704 / TM1000 / TM1250, until a taylor
    // spec sheet with the frequency is read.
    const tk = (genset, kw, make, engine, kind, others) => ({ supplierId: "taylor-power", n: 102, genset,
      line: `| ${genset} kW: ${kw} Engine: ${make}, ${engine}, ${kind} Download Spec | ${genset} | ${kw} | ${make}, ${engine}, ${kind} | Download`,
      khoa: "Khoa 13/12/2026 (quyet-13-12-ncc)", why: `[taylor-power n102] tổ máy ${genset} ghi ${kw} kW trên ${make} ${engine}; NCC khác ghi ${engine} ${others}: cần xác nhận (nguồn không ghi tần số, có thể là mức 60 Hz)` });
    return [
      tw("TM704", 704, "TWD1683GE", "528–616 kW"),
      tw("TM1000", 1000, "TWD1672GE", "504–555 kW"),
      tw("TM1250", 1250, "TWD1683GE", "528–616 kW"),
      tk("TM25", 25, "Isuzu", "4LE2T", "Turbocharged V-8, 4-Cycle", "20–22 kW"),
      tk("TM50", 50, "Kohler", "KDI2504TCR", "Turbocharged Inline 4 Cylinder", "32–40 kW"),
      tk("TM80", 80, "Kohler", "KDI3404TCR", "Turbocharged Inline 4 Cylinder", "47,2–52,8 kW"),
    ];
  })();
  function powerDoubts(s, list) {
    const xs = POWER_DOUBT.filter((x) => x.supplierId === s.id);
    if (!xs.length) return list;
    return list.map((o) => {
      const x = xs.find((y) => y.n === o.n && o.genset && keyOf(o.genset) === keyOf(y.genset) && String(o.line || "").trim() === y.line);
      return x ? { ...o, powerDoubt: { why: x.why, khoa: x.khoa } } : o;
    });
  }
  const titleGensetOf = (s, t) => {
    for (const x of TITLE_GENSET) if (x.supplierId === s.id) {
      const m = String(t?.title || "").match(x.re);
      if (!m) continue;
      const ok = !x.inRows || (t.rows || []).some((l) => cellsOf(l).slice(1).some((c) => c.trim() === m[1]));
      return { model: ok ? m[1] : null, dropAlt: !!x.dropAlt };
    }
    return null;
  };
  function titleGensets(s, list) {
    if (!TITLE_GENSET.some((x) => x.supplierId === s.id)) return list;
    const tables = s.specTables || [];
    return list.flatMap((o) => {
      const t = tables[o.table], g = t && titleGensetOf(s, t);
      if (!g) return [o];
      if (g.dropAlt && o.kind === "alternator") return [];
      if (o.genset || !g.model) return [o];
      return [{ ...o, genset: g.model, gensetFrom: "tiêu đề trang" }];
    });
  }
  function fromSupplier(s, notes) {
    const out = readSupplier(s, notes), added = HEADER_LINES.filter((h) => h.supplierId === s.id).flatMap((h) => h.add || []);
    if (!(s.specTables || []).some((t) => { const x = [...added, ...(t.header || []), ...(t.rows || [])].join("\n"); return B_OPEN.test(x) && B_SILENT.test(x); })) return encLayouts(s, out);
    let two;
    encRead = true;
    try { two = readSupplier(s); } finally { encRead = false; }
    return encLayouts(s, encMerge(out, two));
  }
  // Records of the two readings paired by where they come from (table, row, kind, model, set, column, line); a record of the first
  // reading with no partner is kept as it is.
  function encMerge(out, two) {
    const idOf = (o) => JSON.stringify([o.n, o.table, o.row, o.kind, o.model, o.genset, o.column ?? null, o.line ?? null]);
    const pool = new Map();
    for (const o of two) { const k = idOf(o); if (!pool.has(k)) pool.set(k, []); pool.get(k).push(o); }
    // A record of a SHEET_FORMATS `parts` sheet (PDF đợt 1) carries the builds its reader read (`encSpecs`, `build`): not read again
    // (encSpan / encExtra would put the open size twice and drop the silent one).
    const partsSheet = (o) => isSheetNo(+o.n) && SHEET_FORMATS.some((f) => f.parts && f.supplierId === o.supplierId && f.title.test(String(o.title || "").trim()));
    return out.map((o) => {
      if (partsSheet(o)) return o;
      const q = pool.get(idOf(o))?.shift(), enc = q ? encExtra(o.specs || [], q.specs || []) : [];
      const span = enc.some((x) => x.key === "dims") ? [] : encSpan(o);
      return enc.length || span.length ? { ...o, encSpecs: [...enc, ...span] } : o;
    });
  }
  // A size title over a line of build cells ("| … | Dimension | Download" over "| Prime Power | Standby Power | OPEN | SILENT",
  // excel-power; bobig "Size" over "Open type (MM) | sounproof type (MM)"): the header does not say which cells the title covers,
  // so the row says it: the size the first reading kept (its only size, a title naming no build, the only size title of the header)
  // is the first of exactly m cells in a row that are each a size (specFits; the cells before and after are not), m = the number of
  // build cells, next to each other, on one other header line naming no key. Then the i-th cell has the i-th build.
  function encSpan(o) {
    const D = (o.specs || []).filter((x) => x.key === "dims");
    if (D.length !== 1 || buildOf(D[0].label) || !o.line) return [];
    const hs = (o.header || []).map(cellsOf), titles = hs.flat().filter((x) => specKey(x) === "dims");
    if (titles.length !== 1 || titles[0] !== D[0].label) return [];
    const lines = hs.map((E) => { const eb = E.map(buildOf), ec = eb.map((x, i) => (x ? i : -1)).filter((i) => i >= 0); return ec.length >= 2 && ec.every((i, n) => !n || i === ec[n - 1] + 1) && new Set(ec.map((i) => eb[i])).size === ec.length && !ec.some((i) => specKey(E[i])) ? ec.map((i) => eb[i]) : null; }).filter(Boolean);
    if (lines.length !== 1) return [];
    const bs = lines[0], m = bs.length, cells = cellsOf(o.line), fits = (c) => { const v = c == null ? null : specVal(c); return !!v && specFits("dims", v); };
    const at = cells.map((c, i) => (specVal(c) === D[0].value ? i : -1)).filter((i) => i >= 0);
    if (at.length !== 1) return [];
    const i0 = at[0];
    if (fits(cells[i0 - 1]) || fits(cells[i0 + m]) || [...Array(m)].some((_, i) => !fits(cells[i0 + i]))) return [];
    return bs.map((b, i) => (i ? { key: "dims", label: D[0].label, value: specVal(cells[i0 + i]), build: b } : { ...D[0], build: b, same: true }));
  }
  // Per key of ENC_KEYS: the second reading must keep every value of the first (same label, same cell text) and give each value a
  // build of its own, all different (one open, one enclosed); else nothing for that key. Then: each value the first reading did not
  // keep → `{ ...spec, build }`; a value it kept whose title names no build but the header lines do (two-tier, lineBuilds) →
  // `{ ...spec, build, same: true }` (the same value, its build). A key with one value whose title names its build itself: nothing.
  // The same cell may come under the title of another header line ("Weight" of the first reading, "Kg" of the unit line under it in
  // the second, jet-power): a value of the first reading matches the second reading's value of the same cell text when exactly one
  // has that text; the first reading's label is kept.
  function encExtra(old, two) {
    const out = [], eq = (a, b) => a.key === b.key && a.label === b.label && a.value === b.value;
    for (const k of ENC_KEYS) {
      const O = old.filter((x) => x.key === k), E = two.filter((x) => x.key === k);
      if (E.length < 2 && !E.some((x) => x.build && !buildOf(x.label))) continue;
      const partner = (o) => E.find((y) => eq(o, y)) || (E.filter((y) => y.value === o.value).length === 1 ? E.find((y) => y.value === o.value) : null);
      const pairs = O.map((o) => [o, partner(o)]);
      if (pairs.some(([, y]) => !y) || new Set(pairs.map(([, y]) => y)).size !== pairs.length) continue;
      const bs = E.map((x) => x.build || buildOf(x.label));
      if (bs.some((b) => !b) || new Set(bs).size !== bs.length) continue;
      // A kept value whose own title names a build other than the one the second reading gives it: nothing for the key.
      if (pairs.some(([o, y]) => buildOf(o.label) && buildOf(o.label) !== bs[E.indexOf(y)])) continue;
      E.forEach((x, i) => {
        const o = pairs.find(([, y]) => y === x)?.[0];
        if (!o) out.push({ ...x, build: bs[i] });
        else if (!buildOf(o.label)) out.push({ ...o, build: bs[i], same: true });
      });
    }
    return out;
  }
  // Bố cục trần / vỏ mà cả lượt đọc thường lẫn lượt hai (encRead) không đọc được (vo-giam-thanh PR 2, Khoa duyệt 12/12/2026). Danh sách
  // TƯỜNG MINH, không phải luật: NCC + n + MỌI dòng tiêu đề NGUYÊN VĂN của bảng (nguồn cào lại đổi chữ thì tự hết hiệu lực) + số ô của
  // dòng; mỗi mục nói ô thứ mấy của dòng là số nào (`at`: [ô, khoá, bản, nhãn]; nhãn = chữ tiêu đề nguyên văn). Chỉ THÊM vào `encSpecs`
  // (bản chuẩn đọc); `specs` (danh mục, Gợi ý cấu hình, chấm) không đổi. Ô không đúng dạng (tên container, "—", trống) thì bỏ riêng ô đó.
  // - shunfeng "开架机组尺寸(mm×mm) 重量 (kg) | 静音机组尺寸 (mm×mm) 重量(kg)": mỗi tiêu đề phủ HAI ô (kích thước, khối lượng) → dòng 11 ô.
  // - rise-power n110 / n120 "Dimension | Weight" trên "Open Type | Sound Proof | Open Type | Sound Proof" → 4 ô cuối của dòng 9 ô.
  // - long-gen: dòng tiêu đề thứ hai đặt đúng từng ô; CHỈ dòng có ô kích thước bản vỏ là tên container ("40HQ", "20\" container",
  //   `ENC_CONTAINER`) — lượt đọc thường dừng ở ô đó; các dòng khác bộ đọc cũ đã đọc đủ.
  // - xinhengxin "Open type /weight | Soundproof type /weight" (đơn vị "mm /kg"): ô ghép "1750x850x1260/620" → kích thước + khối lượng,
  //   chỉ khi ô đúng dạng "D x R x C / số" (`ENC_JOINED`, tách ở dấu "/" duy nhất); dòng khác số ô thì không đọc.
  const ENC_CONTAINER = /container|^\d{2}\s*HQ$/i;
  const ENC_JOINED = /^(\d{3,5}\s*[xX×*]\s*\d{3,5}\s*[xX×*]\s*\d{3,5})\s*\/\s*(\d{2,6}(?:\.\d+)?)$/;
  const encLongGen = (line) => cellsOf(line).flatMap((x, i) => { const k = specKey(x), b = buildOf(x); return (k === "dims" || k === "weight") && b ? [[i, k, b, x]] : []; });
  const SHUNFENG_ENC = (h, o, c) => ({ supplierId: "shunfeng-changzhou", n: [h], header: [`| 机组型号 | 柴油机型号 | 主用功率 KW/KVA | 备用功率 KW/KVA | ${o}`], cells: 11,
    at: [[7, "dims", "open", c[0]], [8, "weight", "open", c[0]], [9, "dims", "enclosed", c[1]], [10, "weight", "enclosed", c[1]]] });
  const XHX_ENC = (n, header, cells, i, open, silent) => ({ supplierId: "xinhengxin-fujian", n, header, cells, joined: true, at: [[i, "joined", "open", open], [i + 1, "joined", "enclosed", silent]] });
  const XHX_H = ["| Generator Set Performance | Generator Set Performance | Dimension", "| Model | OUTPUT POWER | Fre. Hz | ENGINE | Power | Fuel Comsumption | Cylinder | Open type /weight | Soundproof type /weight", "| PRIME OUTPUT (KW/KVA) | STANDBY Power (KW/KVA)", "| MODEL | KW | L/H | NO. | mm /kg | mm/ kg"];
  const LG_H = (top, second) => ({ supplierId: "long-gen", header: [`| Model | Prime Power | Standby Power | Engine | Alternator | ${top}`, second], cells: cellsOf(second).length, container: true, at: encLongGen(second) });
  const ENC_LAYOUTS = [
    SHUNFENG_ENC(101, "额定电压(V) | 稳态电压调整率 | 稳态频率 调整率 | 开架机组尺寸(mm×mm) 重量 (kg) | 静音机组尺寸 (mm×mm) 重量(kg)", ["开架机组尺寸(mm×mm) 重量 (kg)", "静音机组尺寸 (mm×mm) 重量(kg)"]),
    SHUNFENG_ENC(102, "额定电压 (V) | 稳态电压调整率 | 稳态频率调整率 | 开架机组尺寸(mm×mm) 重量 (kg) | 静音机组尺寸 (mm×mm) 重量(kg)", ["开架机组尺寸(mm×mm) 重量 (kg)", "静音机组尺寸 (mm×mm) 重量(kg)"]),
    SHUNFENG_ENC(103, "额定电压 (V) | 稳态电压 调整率 | 稳态频率 调整率 | 开架机组尺(mm×mm) 重量 (kg) | 静音机组尺寸 (mm×mm)重量(kg)", ["开架机组尺(mm×mm) 重量 (kg)", "静音机组尺寸 (mm×mm)重量(kg)"]),
    SHUNFENG_ENC(104, "额定电压 (V) | 稳态电压 调整率 | 稳态频率 调整率 | 开架机组尺寸(mm×mm) 重量 (kg) | 静音机组尺寸 (mm×mm) 重量(kg)", ["开架机组尺寸(mm×mm) 重量 (kg)", "静音机组尺寸 (mm×mm) 重量(kg)"]),
    { supplierId: "rise-power", n: [110, 120], header: ["| Model | Power (kw/kVA) | Engine Model | Alternator Model | Dimension | Weight", "| Prime | Standby | Open Type | Sound Proof | Open Type | Sound Proof"], cells: 9,
      at: [[5, "dims", "open", "Dimension"], [6, "dims", "enclosed", "Dimension"], [7, "weight", "open", "Weight"], [8, "weight", "enclosed", "Weight"]] },
    { ...LG_H("Dimension& Weight", "| | KW | kVA | KW | kVA | Longen | Longen | L*M*H(mm) (open) | KG (open) | L*M*H(mm) (silent) | KG (silent) | download"), n: [102] },
    { ...LG_H("Dimension", "| | KW | kVA | KW | kVA | Mitsubishi(Made in China) | Stamford | Leroy Somer | L*M*H(mm)(open) | L*M*H(mm)(silent) | download"), n: [106] },
    { ...LG_H("Dimension", "| | KW | kVA | KW | kVA | Mitsubishi(Made in Japan) | Stamford | Leroy Somer | L*M*H(mm)(open) | L*M*H(mm)(silent) | download"), n: [106] },
    { ...LG_H("Dimension& Weight", "| | KW | kVA | KW | kVA | MTU | Stamford | Leroy Somer | L*M*H(mm) (open) | KG (open) | L*M*H(mm) (silent) | KG (silent) | download"), n: [107] },
    { ...LG_H("Dimension& Weight", "| | KW | kVA | KW | kVA | Perkins | LSA | Longen | L*M*H(mm) (open) | KG (open) | L*M*H(mm) (silent) | KG (silent) | download"), n: [109] },
    { ...LG_H("Dimension& Weight", "| | KW | kVA | KW | kVA | Cummins | Stamford | Longen | L*M*H(mm)(open) | KG(open) | L*M*H(mm) (silent) | KG(silent) | download"), n: [110] },
    { ...LG_H("Dimension& Weight", "| | KW | kVA | KW | kVA | Cummins | Stamford | Longen | L*M*H(mm) (open) | KG (open) | L*M*H(mm) (silent) | KG (silent) | download"), n: [110] },
    XHX_ENC([105], ["| Generator Set Performance | Generator Set Performance | Dimension/Weight | Tech Data", "| Model | OUTPUT POWER | Frequency (HZ) | Engine Model | Engine Power | Cylinder No. | Open type | Soundproof type", "| Prime Power | Standyby Power", "| (KW) | (mm/kg) | (mm/kg)", "| (KW/KVA) | (KW/KVA)"], 10, 7, "Open type (mm/kg)", "Soundproof type (mm/kg)"),
    XHX_ENC([106, 107, 109, 111, 113, 114, 115, 116, 117, 119, 120, 121], XHX_H, 10, 8, "Open type /weight (mm /kg)", "Soundproof type /weight (mm/ kg)"),
    XHX_ENC([112], [XHX_H[0] + " /weight", "| Model | OUTPUT POWER | Fre. Hz | ENGINE | Power | Fuel Comsumption | Cylinder | Open type | Soundproof type", XHX_H[2], XHX_H[3]], 11, 8, "Open type (mm /kg)", "Soundproof type (mm/ kg)"),
  ];
  // The values of one row under an ENC_LAYOUTS entry: [{ key, label, value, build }], cells of the wrong shape left out.
  function encLayoutValues(L, cells) {
    const out = [];
    if (cells.length !== L.cells || (L.container && !L.at.some(([i]) => ENC_CONTAINER.test(String(cells[i] ?? "").trim())))) return out;
    for (const [i, key, build, label] of L.at) {
      const v = specVal(cells[i]);
      if (!v || ENC_CONTAINER.test(v)) continue;
      if (key === "joined") {
        const m = v.match(ENC_JOINED);
        if (m && likely("dims", m[1]) && likely("weight", m[2])) out.push({ key: "dims", label, value: m[1], build }, { key: "weight", label, value: m[2], build });
      } else if (specFits(key, v) && likely(key, v) && (key === "dims" ? /^\d{3,5}\s*[xX×*]\s*\d{3,5}\s*[xX×*]\s*\d{3,5}$/.test(v) : /^\d{2,6}(?:\.\d+)?$/.test(v))) out.push({ key, label, value: v, build });
    }
    return out;
  }
  // Adds the values of ENC_LAYOUTS to the records of a row (every record of the line, as encMerge does). Per key: every value the
  // record already has (specs, encSpecs) must be one of the row's values (same text; a spec whose title names a build: that build),
  // each matching exactly one; else nothing for the key (the row does not line up). A spec with no build that matches → its build
  // (`same: true`); the other values are added. A key a ROW_EXCEPTIONS entry drops / fixes / flags on the record: left out.
  function encLayouts(s, list) {
    const mine = ENC_LAYOUTS.filter((L) => L.supplierId === s.id);
    if (!mine.length) return list;
    const ex = [...ROW_EXCEPTIONS, ...DISP_EXCEPTIONS, ...COT_CHEP_LECH, ...DONG_NGHI_SAI, ...SUA_GIA_TRI_SAI_67, ...CHANGCHAI_COT, ...CHUA_CHUAN_43, ...GP_CGM_TONG]
      .filter((x) => x.supplierId === s.id && x.keys);
    return list.map((o) => {
      const t = (s.specTables || [])[o.table];
      if (!t || o.line == null) return o;
      const L = mine.find((x) => x.n.includes(+t.n) && (t.header || []).length === x.header.length && x.header.every((h, i) => String(t.header[i]).trim() === h));
      if (!L) return o;
      const vals = encLayoutValues(L, cellsOf(o.line));
      if (!vals.length) return o;
      const gset = o.kind === "genset" ? o.model : o.genset, line = String(o.line).trim();
      // A key held for every build, or (`builds` of a dropspec) for those builds only: "weight" / "weight|open".
      const held = new Set(ex.filter((x) => +x.n === +o.n && x.line?.trim() === line && (x.genset ? gset && keyOf(gset) === keyOf(x.genset) : true)).flatMap((x) => (x.builds ? x.keys.flatMap((k) => x.builds.map((b) => `${k}|${b}`)) : x.keys)));
      const enc = [...(o.encSpecs || [])], add = [];
      for (const key of ["dims", "weight"]) {
        if (held.has(key)) continue;
        const V = vals.filter((x) => x.key === key && !held.has(`${key}|${x.build}`));
        if (!V.length) continue;
        const has = (o.specs || []).filter((x) => x.key === key), had = enc.filter((x) => x.key === key && !x.same);
        const match = (x) => V.filter((y) => y.value === x.value && (!x.build || x.build === y.build) && (!buildOf(x.label) || buildOf(x.label) === y.build));
        if ([...has, ...had].some((x) => match(x).length !== 1)) continue;
        const used = new Set([...has, ...had].map((x) => match(x)[0]));
        if (used.size !== has.length + had.length) continue;
        for (const x of has) {
          const y = match(x)[0];
          if (!buildOf(x.label) && !enc.some((e) => e.same && e.key === key && e.label === x.label && e.value === x.value)) add.push({ ...x, build: y.build, same: true });
        }
        for (const y of V) if (!used.has(y)) add.push(y);
      }
      return add.length ? { ...o, encSpecs: [...enc, ...add] } : o;
    });
  }
  function readSupplier(s, notes) {
    const out = [];
    if (s.role === "controller_maker") return out;
    const note = notes ? (t, ti, row, reason, detail) => notes.push({ supplierId: s.id, n: t.n, table: ti, title: String(t.title || ""), row, reason, detail: detail == null ? null : String(detail).slice(0, 200) }) : () => {};
    const ownBrand = (list) => brandIn([s.names?.en, ...(s.names?.brands || [])].join(" "), list);
    // A LOOSE_TABLES entry whose page has no table with its header any more (re-crawled, header changed): read nothing, say so.
    for (const x of LOOSE_TABLES) if (x.supplierId === s.id && !(s.specTables || []).some((t) => +t.n === x.n && String(t.header?.[0] ?? "").trim() === x.header)) {
      const ti = (s.specTables || []).findIndex((t) => +t.n === x.n);
      note(ti >= 0 ? s.specTables[ti] : { n: x.n, title: "" }, ti >= 0 ? ti : null, null, "bảng đầu phát / động cơ rời trong danh sách đổi tiêu đề: không đọc", ti >= 0 ? (s.specTables[ti].header || [])[0] : "không còn bảng nào của nguồn này");
    }
    // A HEADER_LINES entry whose table is not on the page any more (re-crawled, header or first row changed): nothing added, said so.
    for (const x of HEADER_LINES) if (x.supplierId === s.id && !(s.specTables || []).some((t) => headerLinesOf(s, t) === x)) {
      const ti = (s.specTables || []).findIndex((t) => +t.n === x.n);
      note(ti >= 0 ? s.specTables[ti] : { n: x.n, title: "" }, ti >= 0 ? ti : null, null, "dòng tiêu đề bổ sung: bảng đổi tiêu đề / dòng đầu, không áp", `${x.header} / ${x.first}`);
    }
    (s.specTables || []).forEach((t0, ti) => {
      const url = ((s.sources || []).find((x) => x.n === t0.n) || {}).url || "";
      // Header lines the crawl lost (HEADER_LINES, buoc-3-r3): put back in front of the saved ones, for the reading only.
      const hl = headerLinesOf(s, t0);
      const t = tidyTable(hl ? { ...t0, header: [...hlAdd(hl, t0), ...(t0.header || [])] } : t0, (reason, detail) => note(t0, ti, null, reason, detail), url);
      const headerText = (t.header || []).join(" ");
      const title = String(t.title || "");
      const titleHead = title.split(/\s[|–-]\s|\|/)[0];
      const tFreq = captionWins(s, t0) ? freqIn(captionOf(s, t0)) : freqIn(headerText + " " + title + " " + captionOf(s, t0));
      const hEng = brandIn(headerText, ENGINE_BRANDS), hAlt = brandIn(headerText, ALT_BRANDS);
      const tEng = brandIn(titleHead, ENGINE_BRANDS), tAlt = brandIn(titleHead, ALT_BRANDS);
      const base = { supplierId: s.id, n: t.n, table: ti, title };
      // A loose alternator / engine table on the list (LOOSE_TABLES, bang-roi-29): read by its entry only, then done.
      const looseT = LOOSE_TABLES.find((x) => x.supplierId === s.id && x.n === +t0.n && String(t0.header?.[0] ?? "").trim() === x.header);
      if (looseT) { out.push(...looseRows(s, looseT, t0, ti, (row, reason, detail) => note(t0, ti, row, reason, detail))); return; }
      // A one-genset datasheet on the SHEET_FORMATS list (gp-cgm-datasheet): read by its format only, then done.
      const sheetF = sheetFormatOf(s, t0);
      if (sheetF) { out.push(...sheetRecords(s, sheetF, t0, ti, (row, reason, detail) => note(t0, ti, row, reason, detail))); return; }
      // A catalogue of many sets on the CATALOG_FORMATS list (pdf-edge): read by its layout only, then done.
      const catF = catalogFormatOf(s, t0);
      if (catF) { out.push(...catalogRecords(s, catF, t0, ti, (row, reason, detail) => note(t0, ti, row, reason, detail))); return; }
      const altT = ALT_TABLES.find((x) => x.supplierId === s.id && x.n === +t.n);
      if (altT) {
        if (String((t.header || [])[0] || "").trim() !== altT.header) { note(t, ti, null, "bảng đầu phát trong danh sách đổi tiêu đề: không đọc", (t.header || [])[0] || ""); return; }
        t.rows.forEach((line, ri) => {
          const cells = cellsOf(line), model = (cells[altT.model] || "").trim();
          if (!altT.code.test(model)) { note(t, ti, ri, "dòng bảng đầu phát không có model", line); return; }
          for (const o of altT.out) {
            const kW = +cells[o.kW], kVA = +cells[o.kVA];
            // kW / kVA of the alternator at that frequency must fit (0.75–0.86, or 0.8 rounded); otherwise left out, noted.
            const p = kW > 0 && kVA > 0 && kVA > kW ? fitPair(kVA, kW) : null;
            if (!p) { note(t, ti, ri, "công suất đầu phát không đọc được", `${o.freq} Hz: ${cells[o.kW]} / ${cells[o.kVA]}`); continue; }
            out.push({ ...base, row: ri, line, kind: "alternator", model, genset: null, power: { rated: { kW: p.kW, kVA: p.kVA } }, freq: o.freq, specs: [], makes: [], other: null, own: true, header: t.header || [] });
          }
        });
        return;
      }
      // dong-nghi-sai (Khoa 01/12/2026, Q9 luật G; shengdong-dongying n101 "1FC6系列、JFG系列三相交流同步发电机"): an engine maker's table whose
      // title names an alternator (发电机 / alternator) and says nothing of an engine / set (柴油机 / 发动机 / engine / 机组 / genset)
      // is the maker's alternator list: its first cell is an alternator, not an engine, so no record is read from it.
      if (layoutRole(s) === "engine_maker" && /发电机|alternator/i.test(titleHead) && !/柴油机|发动机|engine|机组|genset|generator\s*set/i.test(`${titleHead} ${headerText}`)) {
        note(t, ti, null, "bảng đầu phát của hãng động cơ: không đọc như động cơ", titleHead); return;
      }
      const makesFor = (kind, rowText, brandCell, model = "") => {
        const list = kind === "engine" ? ENGINE_BRANDS : ALT_BRANDS, makes = [];
        const cell = brandCell ? brandIn(brandCell, kind === "engine" ? list : ALT_CELL_BRANDS) : [];
        const row = brandIn(rowText, list), hdr = kind === "engine" ? hEng : hAlt, ttl = kind === "engine" ? tEng : tAlt;
        const own = kind === "alternator" ? brandIn(model, [FG_WILSON]) : []; // FG Wilson written in the alternator's own cell
        const rowLevel = MAKE_LEVEL_LOW.some((x) => x.supplierId === s.id && x.title.test(headerText)) ? "tên trang" : "dòng bảng";
        if (cell.length === 1) addMake(makes, cell[0], rowLevel);
        else if (row.length === 1) addMake(makes, row[0], rowLevel);
        else if (own.length === 1) addMake(makes, own[0], "dòng bảng");
        else if (kind === "alternator" && CN_ALT_CODE.test(String(model).trim())) return makes;
        else if (hdr.length === 1) addMake(makes, hdr[0], "tiêu đề cột");
        else if (ttl.length === 1) addMake(makes, ttl[0], "tên trang");
        else if (s.role === (kind === "engine" ? "engine_maker" : "alternator_maker")) { const o = ownBrand(list); if (o.length === 1) addMake(makes, o[0], "hãng sản xuất"); }
        return makes;
      };
      // An engine table on Khoa's list (ENGINE_TABLES): each row gives one engine record with the figures its entry names,
      // no genset power (so never a candidate row; its figures go with the engine's key).
      const engT = ENGINE_TABLES.find((x) => x.supplierId === s.id && x.n.includes(+t.n) && String(t0.header?.[0] ?? "").trim() === x.header);
      if (engT) {
        t.rows.forEach((line, ri) => {
          const cells = cellsOf(line);
          const brand = cells.length === engT.cells + 1 && engT.brand.test(cells[0]) ? cells.shift() : null;
          if (cells.length !== engT.cells) { note(t, ti, ri, "dòng bảng động cơ sai số ô", line); return; }
          const model = String(cells[engT.model]).trim();
          if (!isCode(model)) { note(t, ti, ri, "dòng bảng động cơ không có model", line); return; }
          const specs = [];
          for (const [key, i, label] of engT.specs) {
            const v = String(cells[i] ?? "").trim();
            if (v && SPEC[key].ok.test(v)) specs.push({ key, label, value: v });
          }
          out.push({ ...base, row: ri, line, header: t.header || [], kind: "engine", model, genset: null, power: null, freq: null, specs, makes: makesFor("engine", line, brand), other: null });
        });
        return;
      }
      const sec = isLabelTable(t) ? null : sectionSheet(t);
      // COLUMN_FIRST (bo-doc-4-ncc): the listed supplier's label table with models across is read as a table across (columnSheets,
      // in verticalRecords), not here: here the frequency of each column is lost.
      // Its engine part (the "Engine Model" line and the lines after it, up to the first consumption line "100% Prime power") is still
      // read here, alone, as the engine table the crawl before saved on its own: the engines' own records (rated power) stay as they were.
      const cfBlock = !sec && isLabelTable(t) ? columnFirstEngine(s, t) : null;
      if (cfBlock === false) { note(t, ti, null, "bảng cột theo danh sách COLUMN_FIRST: không tách được phần động cơ", s.id); return; }
      if (cfBlock) note(t, ti, null, "bảng cột theo danh sách COLUMN_FIRST: tổ máy đọc từng cột, phần động cơ đọc riêng", cfBlock[0]);
      if (sec || isLabelTable(t)) {
        // A page that lists several gensets one after the other ("Genset Model：SC700GFK" ... "Genset Model：SC85GFK",
        // supermaly): each "Genset Model" line starts a genset of its own.
        const starts = t.header?.length ? [] : t.rows.map((r, i) => (/^\|?\s*genset\s*model\s*[:：]/i.test(r) ? i : -1)).filter((i) => i >= 0);
        // A page that lists several ENGINES one after the other, each starting with its "Engine model" line ("Engine model :
        // QC380D / Rated power … / Engine model : QC385D …", yongcai n172): each such line starts an engine of its own, or the
        // last engine's output and speed were given to the first (QC380D 18.8 kW at 2350 rpm). Only when the sheet STARTS
        // with the engine line (keypower's blocks END with it: "Model / Prime / Fuel / Engine Model", the lines before an
        // engine line are the genset's own) and has two different models or more (lech-cot-11).
        // An engine's block is its line and the 3 after it (yongcai n170 lists unlabeled "Power output : 17kw to 19kw" lines
        // after NC485BPG's, which are no one's of that engine).
        const engLine = (r) => { const c = cellsOf(r); return c.length >= 2 && /^engine\s*model\s*[:：]?$/i.test(c[0]) && isCode(c[1]) ? keyOf(tidyModel(c[1], ENGINE_BRANDS)) : null; };
        const eStarts = sec || starts.length >= 2 || t.header?.length ? [] : t.rows.map((r, i) => (engLine(r) ? i : -1)).filter((i) => i >= 0);
        const engKinds = new Set(eStarts.map((i) => engLine(t.rows[i])));
        const engSplit = eStarts.length >= 3 && eStarts[0] === 0 && engKinds.size >= 3;
        // Two engines of different families (first three characters differ: "DP158LD" / "QSZ13G3"; a headline "4B3.9-G2" over a
        // table "4B3.9-G12", mingbang, is one engine written twice).
        const famKinds = new Set([...engKinds].map((k) => k.slice(0, 3)));
        // Two engines on one sheet whose lines cannot be told apart (hosem n134: DP158LD at line 11, QSZ13-G3 at line 19, the
        // "6 Cylinder In Line" of line 18 is the QSZ13's): the size figures of an engine (cylinders, displacement, bore,
        // compression) are left out of both.
        // A later engine line must name another engine than the ones before it and carry figure lines of its own (3 or more before
        // the next engine line or the end): the same engine named again (acepow n123 "Engine Model: | AP292F" then "Engine Model | AP292F") and the tail of
        // "Engine Model: X" lines of related products after a page's own table (acepow) has none.
        const multiEng = !engSplit && famKinds.size >= 2 && eStarts.some((i, k) => k > 0 && (eStarts[k + 1] ?? t.rows.length) - i - 1 >= 3 && !eStarts.slice(0, k).some((j) => engLine(t.rows[j]) === engLine(t.rows[i])));
        const blocks = cfBlock ? [cfBlock] : sec ? [sec] : starts.length >= 2 ? starts.map((i, k) => t.rows.slice(i, starts[k + 1] ?? t.rows.length)) : engSplit ? eStarts.map((i, k) => t.rows.slice(i, Math.min(eStarts[k + 1] ?? t.rows.length, i + 4))) : [[...(t.header || []), ...leadSkip(s, t0, t.rows)]];
        const merged = MERGED_CELL_TO.filter((x) => x.supplierId === s.id && x.n === t.n);
        const spans = COLUMN_SPAN.filter((x) => x.supplierId === s.id && x.n === t.n);
        const headKeys = HEADING_KEYS.filter((x) => x.supplierId === s.id && t.n >= x.from && t.n <= x.to);
        const altFanRow = t.rows.some((l) => ALT_FAN_AIR.test(String(l || "").replace(/^\|\s*/, "").split(/[:：|]/)[0].trim())) || PLAIN_COOL_AIR_TABLES.some((x) => x.supplierId === s.id && x.n.includes(t.n));
        for (const block of blocks) for (const c of fromLabelTable(block, { note: (reason, detail) => note(t, ti, null, reason, detail), merged, spans, headKeys, altFanRow, bareModel: starts.length >= 2 && blocks.length > 1, engineModel: !sec && layoutRole(s) === "engine_maker" && !block.some((l) => /^(engine|alternator|发动机|柴油机|发电机)\s*(model|type|ref\.?|型号)|^power\s*model|动力型号|^(diesel\s*)?engine$|^(发动机|柴油机)$|^(generator|alternator)$|power factor|excitation|voltage regulat|发电机/i.test(cellsOf(l)[0] || "")) })) {
          const power = c.prime || c.standby || c.rated ? { ...(c.prime ? { prime: c.prime } : {}), ...(c.standby ? { standby: c.standby } : {}), ...(c.rated ? { rated: c.rated } : {}) } : null;
          const rowText = [c.genset, c.engine, c.alternator].filter(Boolean).join(" ");
          // The alternator's "Model" of a section sheet repeating the genset's ("型号 | 30GF" under 发电机参数, chenxing): no alternator.
          if (sec && c.alternator && c.genset && keyOf(c.alternator) === keyOf(c.genset)) { note(t, ti, null, "mã đầu phát trùng model tổ máy", c.alternator); c.alternator = null; }
          // Two codes offered in one cell ("XN184H,XN184F", huachai n117): which one the set has is not known.
          for (const k of sec ? ["engine", "alternator"] : []) if (c[k] && /[,，、]/.test(c[k])) { note(t, ti, null, "một ô ghi hai mã", c[k]); c[k] = null; }
          c.specs = saneSpecs(c.specs, power, (x) => note(t, ti, null, "số vô lý so với công suất", `${x.key}=${x.value}`));
          if (multiEng && c.specs) c.specs = c.specs.filter((x) => {
            if (!["cyl", "disp", "bore", "compr"].includes(x.key)) return true;
            note(t, ti, null, "trang có hai động cơ: số liệu kích cỡ động cơ không rõ của động cơ nào", `${x.key}=${x.value}`);
            return false;
          });
          // A section sheet's set current must fit the set's power, as one read by position (posFits): its rows are
          // hand-typed and slip ("| Rated frequency | 415A" over "| Rated currency | 50Hz", huachai n111; 812 A for
          // "400GF", n105, whose alternator says 721 A; 540 A for "250GF", chenxing n117).
          if (sec && c.specs) c.specs = c.specs.filter((x) => {
            if (x.key !== "current" || (!/hz/i.test(x.value) && posFits("current", x.value, power, c.genset))) return true;
            note(t, ti, null, "dòng điện tổ máy không khớp công suất", `${c.genset}: ${x.value}`);
            return false;
          });
          if (c.engine && isCode(c.engine.replace(/^[a-z]+\s+(?=\S*\d)/i, (m) => (brandIn(m, ENGINE_BRANDS).length ? "" : m))))
            out.push({ ...base, kind: "engine", model: engineCode(c.engine.replace(/^(cummins|perkins|weichai|yuchai|deutz|volvo|baudouin|mtu|doosan|mitsubishi|sdec|kubota|yanmar|isuzu|ricardo|lovol|fawde)\s+/i, "")), makes: makesFor("engine", c.engine + " " + (c.engineBrand || ""), c.engineBrand), genset: c.genset || null, power, freq: tFreq || freqIn(block.join(" "), true), other: c.alternator || null, specs: c.specs || [], lines: { header: t.header || [], rows: t.rows } });
          // A cell that offers two alternators, each with its own make ("Stamford UCI274H / Leroy-Somer TAL-A44-M"): one record per
          // model, each with the make written next to it (a make is never guessed from a code, the two are not merged).
          const altSplit = splitAltCell(c.alternator);
          if (!altSplit && bareAltCodes(c.alternator)) { note(t, ti, null, "một ô ghi hai mã", c.alternator); c.alternator = null; }
          // A make then a code written with spaces ("Leroy Somer LSA 43.2 L6", gb-power n1010; catalog-b): the code alone,
          // when it is an alternator's (ALT_CODE) and the cell holds one code.
          const spaced = (ac) => { const m = ac.match(ALT_PREFIX), r = m ? ac.slice(m[0].length) : ""; return !!m && !/[/／]/.test(r) && isCode(r) && ALT_CODE.test(r); };
          // "Leroy Somer TAL-A46-F (50 Hz)" (saudi-diesel n110): the frequency is the code's, not part of it.
          const oneAlt = (x) => { const m = ALT_PREFIX.test(x) && x.match(FREQ_TAIL); return m ? { cell: x.replace(FREQ_TAIL, ""), freq: Number(m[1]) } : { cell: x, freq: null }; };
          for (const { cell: ac, freq: af } of altSplit || (c.alternator ? [oneAlt(c.alternator)] : []))
          if (isCode(ac.replace(/^[a-z-]+\s+(?=\S*\d)/i, "")) || ((altSplit || FG_PREFIX.test(ac)) && isCode(ac.replace(ALT_PREFIX, ""))) || spaced(ac))
            out.push({ ...base, kind: "alternator", model: ac.replace(ALT_PREFIX, ""), makes: altSplit ? makesFor("alternator", ac, null, ac) : makesFor("alternator", ac + " " + (c.altBrand || ""), c.altBrand, ac), genset: c.genset || null, power, freq: af || tFreq || freqIn(block.join(" "), true), other: c.engine || null, specs: c.specs || [], lines: { header: t.header || [], rows: t.rows } });
        }
        return;
      }
      const hasEngineCol = ENGINE_LBL.test(headerText) || hEng.length > 0 || (layoutRole(s) === "engine_maker" && !GENSET_LBL.test(headerText + " " + title));
      const hasAltCol = ALT_LBL.test(headerText) || hAlt.length > 0;
      const ownAlt = hasAltCol && /alternator\s*model/i.test(headerText) ? OWN_ALT.find((x) => x.supplierId === s.id && x.n.includes(+t.n))?.code || null : null;
      const own = (c) => !!ownAlt && ownAlt.test(String(c).trim());
      // An engine maker's own engine table: the first cell of each row is the engine.
      const engineTable = layoutRole(s) === "engine_maker" && !GENSET_LBL.test(headerText) && !/genset|generator set|机组/i.test(cellsOf(t.header?.[0] || "")[0] || "");
      const altFirst = (t.header || []).map(cellsOf).some((h) => {
        const a = h.map((x, i) => (altTitle(x) && !GENSET_LBL.test(x) ? i : -1)).filter((i) => i >= 0), e = h.map((x, i) => (engTitle(x) ? i : -1)).filter((i) => i >= 0);
        return a.length === 1 && e.length === 1 && a[0] < e[0] && a[0] > h.findIndex((x) => x);
      });
      // The one column the header titles "Engine", in a header row with as many cells as the row (laid cell for cell over
      // it): -1 when no such row, or two engine titles.
      const engCol = (n) => {
        const js = new Set();
        for (const h of (t.header || []).map(cellsOf)) if (h.length === n) h.forEach((x, i) => engTitle(x) && js.add(i));
        return js.size === 1 ? [...js][0] : -1;
      };
      // The one column the header titles as the genset's own model / number ("整机编号", "整机型号", "机组型号", "Genset model"),
      // in a header row with as many cells as the row: -1 when no such row, or two. Used only when the genset's code is the
      // row's FIRST code, in a column after the second (zhengchi n102-120: "功率 | 备用功率 | 品牌 | 整机编号 | 柴油机型号" put the
      // genset code at 3, so it was read as the engine and the real engine model (柴油机型号) was lost; catalog-b3).
      // The one column titled "Mesin" (Indonesian: the engine), "Model" at the left, in a header row with as many cells as the row:
      // -1 when no such row, or two. For a first cell that is a NAME with the engine code and the power in it ("PJPS-13 WP 403A-15G1",
      // "MJPS-2000 S16R-PTAA2 2000 kVA prime", conductorjasa n101-103 / n116; conductorjasa-26): no code, so the code of the Mesin
      // column was taken as the genset's and the row gave no engine.
      const mesinCol = (n) => {
        const js = new Set();
        for (const h of (t.header || []).map(cellsOf)) if (h.length === n && /^model$/i.test(h[0].trim())) h.forEach((x, i) => /^s*mesins*$/i.test(x) && js.add(i));
        return js.size === 1 ? [...js][0] : -1;
      };
      const GEN_TITLE = /^(整机|机组|发电机组|成套机组)\s*(型号|编号|代号)$|^(genset|generator\s*set)\s*model$/i;
      const gensetCol = (n) => {
        const js = new Set();
        for (const h of (t.header || []).map(cellsOf)) if (h.length === n) h.forEach((x, i) => GEN_TITLE.test(x.trim()) && js.add(i));
        return js.size === 1 ? [...js][0] : -1;
      };
      // Explicit list (soat-1539 L5): only the tables of CTL_GENSET_TABLES (supplier + n + header line), not every first title "机组型号".
      const genTitle0 = CTL_GENSET_TABLES.some((x) => x.supplierId === s.id && x.n.includes(+t0.n) && (t0.header || []).includes(x.header));
      t.rows.forEach((line, ri) => {
        // A note after the code ("1104C-44TAG2 made in china", "4BTA3.9-G2 （ QC58/67E ）") makes the cell
        // fail isCode and the next code (the alternator) would be read as the engine: drop the note.
        // An engine offered in two ratings in one cell ("6BT5.9-G1(G2)", "4B3.9-G1（G2）", simpson-power): which one the set
        // has is not known, and the row gives nothing (catalog-bang-r1; the note stripping below took "4B3.9-G1", and with the
        // cell left blank the next code, the datasheet "SP0022D-C.pdf", was read as the engine).
        const twoG = cellsOf(line).filter((c) => /-G\d+\s*[(（]\s*G\d+\s*[)）]$/i.test(c));
        if (twoG.length) { note(t, ti, ri, "một ô ghi hai mã", twoG.join(", ")); return; }
        // "CG250-H1 CONTACT" (fdk-energy): the page's "Contact" link text run into the model cell (catalog-a).
        // An emission stage in ASCII brackets after the code ("TAD1351GE(欧三)", "YC6T660-D31( 国三)", bdadl / pengpai) is the same kind
        // of note: without this the cell failed isCode and the row gave no engine (doc-ma-2).
        // buoc-3-p2: the bracket closed with an ASCII ")" after a full-width "（" (nenjo "4BTA3.9-G2 （QC50/60E)"; only a note with a
        // digit: "（M)" of xingguang n123 is the "(M)" Khoa keeps apart, not stripped), and the emission
        // note after the code without brackets ("QSZ13-G5 欧二 Tier 2").
        const raw = cellsOf(line).map((c) => c.replace(/\s+made in [a-z ]+$|\s*[（][^）]*[）]\s*$|\s*[（][^）)]*\d[^）)]*\)\s*$|\s*\(\s*[国欧][一二三四五六]\s*\)\s*$|\s+[国欧][一二三四五六](?:\s*tier\s*\d)?\s*$/i, "").replace(/^(\S+)\s+CONTACT$/, "$1").trim());
        // A make in Chinese, "&", then the code ("沃尔沃 & TAD530GE", "斯坦福 & UCI224G", rcg-power n124): the code alone is the
        // cell's model; the make stays in the row's text for makesFor (catalog-bang-r1).
        const cells = raw.map((c) => c.replace(/^[一-鿿]{1,8}\s*&\s*(?=\S*\d\S*$)/, "")).map((c) => {
          // Full-width hyphen U+FF0D inside a code cell, read as "-" (catalog-b3, Khoa 20/11/2026): an explicit supplier list, and
          // only a cell that is ONE code "YC12VTD2000－D30" (letters / digits either side), nothing else of the row or table.
          if (!DASH_FIX.some((x) => x.supplierId === s.id) || !/^[A-Za-z0-9.]+－[A-Za-z0-9.]+$/.test(c)) return c;
          note(t, ti, ri, "ô mã viết dấu － toàn chiều rộng, đọc như '-'", c);
          return c.replace("－", "-");
        });
        // A set of two engines ("| 900 | 820 | VOLVO PENTA | 2*TAD1355GE | EMS2 / ECU | 2*S4L1D-F41", baifa n106 TWIN; "2 x TAD1641GE",
        // tecnogen; "2X DC13 505A AE", green-power; catalog-a): the cell is "<2-4> x <code>". The code alone is read as the cell's model
        // and the cell is remembered in `twin`: the engine record of such a row carries `units` (how many engines the set has) and NO
        // power (the row's kVA / kW is the SET's: matched against one engine it would call TAD1355GE a 900 kVA engine), and no engine-scope
        // figure (the table does not say whether a displacement / cylinder count / engine rating on the row is one engine's or the
        // set's). A twin cell that is not the engine's (the alternator "2*S4L1D-F41") gives no record.
        // A power cell written "388VA" (yanan-power n101 / n107 "| YN388C | 388VA | 310kW | 350kVA | 280kW | QSNT-G2", catalog-doc-4): the "k" of
        // kVA is missing (the page writes "388kVA" in the sibling rows of the same genset). Read as kVA only when a kW cell of the SAME row
        // is 0.8 x the figure (310 / 388 = 0.80; 286 / 358; 330 / 413): otherwise it stays as written. Without this "388VA" was taken as the
        // engine model (letters + digits) and the real engine code of the row, QSNT-G2, was never read.
        // A link label as the row's last cell with no title over it, under a header that opens with a blank title (welland-power
        // "| | GenName | ESP kVA | Phases | Freq | …" over "| 51WB0020A00 | 19 | 1 | 50 | … | View"): row and header then have as
        // many cells, so the blank title was not taken as a stray cell and every title fell one cell to the right ("ESP kVA" read
        // the phase count, 297 / 297 engine records standby 1 or 3 kVA). An explicit list (LINK_TAIL): the label goes, and the
        // blank first title is a stray cell as for a row one cell shorter.
        const tail = LINK_TAIL.find((x) => x.supplierId === s.id && (t.header || [])[0] === x.header);
        let tailHz = null;
        if (tail && cells.length === cellsOf(tail.header).length && cells[cells.length - 1] === tail.cell) {
          cells.pop(); raw.pop(); note(t, ti, ri, "ô liên kết cuối dòng không có tiêu đề cột: bỏ", tail.cell);
          // The "Freq" column holds a bare "50" / "60" (no "Hz" in the cell, so freqIn of the row text does not see it).
          const m = String(cells[tail.freqCell] ?? "").trim().match(/^(50|60)$/); if (m) tailHz = +m[1];
        }
        const kwOfRow = cells.map((c) => c.match(/^(\d+(?:\.\d+)?)\s*kW$/i)).filter(Boolean).map((m) => +m[1]);
        cells.forEach((c, i) => { const m = c.match(/^(\d+(?:\.\d+)?)\s*VA$/i); if (m && kwOfRow.some((k) => Math.abs(k / +m[1] - 0.8) <= 0.01)) cells[i] = `${m[1]}kVA`; });
        const twin = [], twinCell = (c) => { const m = c.match(/^([2-4])\s*[x×*]\s*(\S.*)$/i); return m && [m[2], m[2].replace(/\s+/g, ""), m[2].split(/\s+/)[0]].some(isCode) ? m : null; };
        const twinRow = cells.some((c) => twinCell(c));
        if (twinRow && TWIN_ENGINE_SUPPLIERS.includes(s.id)) cells.forEach((c, i) => { const m = twinCell(c); if (m) { twin.push({ i, units: +m[1], text: c }); cells[i] = m[2]; } });
        // A kVA / kW misread with a look-alike letter ("3S0", "312.S" in vantek) is a figure, not a model (ocrFig).
        // The first cell of a CTL_GENSET_TABLES table is the set's own model even when it is shaped like a controller code: Honny
        // names its sets "HGM550E" / "HGM1000E" (honny-dongguan n101–n103). 45-ncc-0-model, 13/12/2026; list: soat-1539 L5.
        const ctlGenset = (i) => i === 0 && genTitle0 && isCode(cells[0], { ctl: true });
        const codes = cells.map((c, i) => (!ocrFig(cells, i) && !JUNK_CELL.test(c.trim()) && (isCode(c) || ctlGenset(i) || brandedCode(c, ENGINE_BRANDS) || brandedCode(c, ALT_BRANDS)) ? i : -1)).filter((i) => i >= 0);
        if (!codes.length) return;
        // Other suppliers (tecnogen "2 x TAD1641GE", green-power "2X DC13 505A AE"): the row gives nothing, as before (tests s6-tecnogen-cyl, bang-r1).
        if (twinRow && !twin.length) { note(t, ti, ri, "tổ máy nhiều động cơ", line); return; }
        // A table of series ("| Power range | models | Engine | Alternator | Controller", eastern-lion: "Engine By Cummins | 22 –
        // 444 kW | 40 | 4BTA3.9-G2 | EL 274K"): the row is a family of 40 models over a range of outputs, the engine and the
        // alternator are one example of it, not the set's own parts (lech-cot-11).
        if (/power\s*range/i.test(headerText) && cells.some((c) => /^\d+(?:\.\d+)?\s*[–-]\s*\d+(?:\.\d+)?\s*kw$/i.test(c))) { note(t, ti, ri, "dòng tổng quan dòng máy: một dải công suất, không là một tổ máy", line); return; }
        // A row that is itself label | value pairs ("| Model | CK7000S | CK7500S …" of a sheet the reader did not take as
        // one, "| Model | 1 5 GF | Model | F3L912D |"): which code is which part is not known from a row (chat-luong-3 LROW).
        if (cells.some((c) => /^(型号|model|机组型号|type)$/i.test(c))) { note(t, ti, ri, "dòng là cặp nhãn | giá trị", line); return; }
        const rowText = raw.join(" ");
        const freq = tailHz || freqIn(rowText) || (captionBoth(s, t0, line) ? freqIn(headerText + " " + title) : tFreq);
        let gi = -1, ei = -1, ai = -1;
        if (engineTable) ei = codes[0];
        else {
          gi = codes[0] === 0 || codes[0] === 1 || (codes[0] > 1 && codes[0] === gensetCol(cells.length)) ? codes[0] : -1;
          const rest = codes.filter((i) => i !== gi);
          const alt = rest.filter((i) => ALT_CODE.test(cells[i]) || (hasAltCol && FRAME_ALT.test(cells[i].trim())) || own(cells[i]));
          if (hasAltCol && alt.length) ai = alt[0];
          if (hasEngineCol) ei = rest.find((i) => i !== ai && !ALT_CODE.test(cells[i]) && !(hasAltCol && FRAME_ALT.test(cells[i].trim())) && !own(cells[i])) ?? -1;
          // OWN_ALT tables put the engine BEFORE the alternator: a code after the maker's alternator is the controller
          // ("RUIFEN6120"), the row's engine cell was no code ("D114系列WLD171").
          if (ownAlt && ai >= 0 && ei > ai) { note(t, ti, ri, "ô động cơ không đọc được, mã ở cột khác", `${cells[ei]} sau đầu phát ${cells[ai]}`); ei = -1; }
          if (hasAltCol && ai < 0 && ei >= 0) { const after = rest.filter((i) => i > ei); if (after.length === 1) ai = after[0]; }
          // A code of the row after the genset is a Doosan "P086TI" / "P126TI II" / "P158LE" (shaped like a Stamford P-frame) and
          // nothing else was taken as the engine, under an engine title: it is the engine; another alternator-shaped code of the row
          // ("274G") is the alternator (green-power n108 "MOTORE ENGINE", the alternator makers are columns of the header; uleengen
          // n5001 "Engine model | Alternator"; lech-cot-11).
          // A table with no alternator column never set `ai` (only `hasAltCol` does), so its lone Doosan "P126TI" never reached the rule
          // below and the row had no engine record (catalog-doosan-p, Khoa 20/11/2026: 288 rows, 40 tables): one alternator-shaped code
          // of the row, Doosan-shaped, under an engine title with nothing else taken as the engine.
          if (hasEngineCol && ei < 0 && ai < 0 && alt.length === 1 && (DOOSAN_P.test(cells[alt[0]].trim()) || DOOSAN_P_ODD.test(cells[alt[0]].trim()))) ai = alt[0];
          if (hasEngineCol && ei < 0 && ai >= 0 && (DOOSAN_P.test(cells[ai].trim()) || DOOSAN_P_ODD.test(cells[ai].trim()))) { const dp = ai; ei = dp; ai = rest.find((i) => i !== dp && (ALT_CODE.test(cells[i]) || (hasAltCol && FRAME_ALT.test(cells[i].trim())))) ?? -1; }
          if (!hasAltCol && alt.length && hasEngineCol && ei >= 0) ai = alt.find((i) => i > ei) ?? alt.find((i) => i < ei && BC_ALT.test(cells[i].trim())) ?? -1; // (acepow "| APW-10.5 | … | BC164C | 10.8 | 12 | Y480BD": no title for the alternator, its BC1xx code stands before the engine; lech-cot-8) only after the engine: one before it, under no title, may be a Doosan "P158LE" or a Mitsubishi "S4L2" (tried 18/11/2026: 6 suppliers got engines as alternators)
          // The header names both, the alternator's title before the engine's ("| Alternator | Engine model", acepow;
          // "发电机型号 | 发动机型号", cldj-fujian), and the row has just these two codes after the genset: they stand in
          // the order of the titles (rà soát 18/11/2026: "APS164B | YD380D" was read engine, then alternator). A title
          // of the genset ("发电机组型号", a "Generator Model" in the first column) is not the alternator's.
          if (altFirst && rest.length === 2 && ei === rest[0] && ai === rest[1]) { ei = rest[1]; ai = rest[0]; }
          // With no genset model in front, a lone code is taken as the engine only in a table about engines.
          if (gi < 0 && ei === codes[0] && !hasEngineCol) ei = -1;
          // The code taken as the engine stands to the RIGHT of the column titled "Engine" (header row laid cell for cell over the
          // row), whose own cell has letters and digits but was passed over: an alternator-shaped code there is the engine, a cell
          // that is no code leaves the row with no engine (catalog-b, tecnogen n2005: "S3L2 SD" (shaped like a Stamford frame) and
          // "S4S DT SD" (no code) under "Engine", "AUS7310" of the "Standard panel" column was read as the engine; bruno "KOHLER
          // KDW 702" / panel "MCP 120-80"; eastern-lion "4105ZD(小泵）" / alternator "EL 224E"). A cell that is only a figure is
          // no sign: a title over two cells ("常用功率" over "KVA | KW") shifts the columns (taihai, ettes, kangwo, xingguang).
          const ej = engCol(cells.length), ce = cells[ej] || "";
          if (ej >= 0 && ei > ej && ej !== gi && /\d/.test(ce) && /[a-z]/i.test(ce)) {
            if (isCode(ce) && ALT_CODE.test(ce)) { if (ai === ej) ai = -1; ei = ej; }
            else if (!isCode(ce)) {
              note(t, ti, ri, "ô động cơ không đọc được, mã ở cột khác", `${ce} | ${cells[ei]}`);
              // An alternator taken only as "the one code after the engine" lost what placed it (eastern-lion: the controller
              // "RUIFEN6120" after "EL 224E"); one shaped like an alternator's code stays.
              if (ai > ei && !ALT_CODE.test(cells[ai]) && !(hasAltCol && FRAME_ALT.test(cells[ai].trim())) && !own(cells[ai])) ai = -1;
              ei = -1;
            }
          }
        }
        // The Mesin column holds a code and the first cell, the model name, is no code: the code is the engine, the name the genset's.
        // (a name that is a code too, "PJPS-1800-WP 4016TAG1A", already gave gi 0 / ei: only the figures are read over the whole row)
        const mj = engineTable ? -1 : mesinCol(cells.length);
        let mesinRow = false;
        if (mj > 0 && ai < 0 && isCode(cells[mj]) && ((gi === mj && !isCode(cells[0])) || (gi === 0 && ei === mj))) { gi = 0; ei = mj; mesinRow = true; }
        const orEng = OR_ENGINE_CELLS.find((x) => x.supplierId === s.id && (!x.n || x.n.includes(+t.n)) && headerText.includes(x.header) && x.code.test(String(cells[x.engCell] ?? "").trim()) && ei === x.altCell && ai < 0);
        if (orEng) { note(t, ti, ri, "một ô ghi hai mã", cells[orEng.engCell]); ai = ei; ei = -1; }
        const bareEng = BARE_ENGINE_CELLS.find((x) => x.supplierId === s.id && x.n.includes(+t.n) && headerText.includes(x.header) && x.code.test(String(cells[x.engCell] ?? "").trim()) && ei === x.altCell && ai < 0);
        if (bareEng) { ai = ei; ei = bareEng.engCell; }
        // ROLE_FIX_ROWS (no-nho-bo-doc, 12/12/2026): listed tables whose row put the alternator's code in the engine's role.
        const roleFix = ROLE_FIX_ROWS.find((x) => x.supplierId === s.id && x.n.includes(+t.n) && headerText.includes(x.header));
        // `engineCell` (soát #1542 N1, 12/12/2026): the listed cell IS the engine (Doosan "SP344CC", which isCode leaves as a "<figure>CC"
        // displacement); the code that had been taken as the engine is the alternator when the row had none (aj-power "SP344CC | MA2114F").
        // A row that already has its alternator keeps it (long-gen "SP344CC | WHI224G | TAL-A44-C": the TAL column, as on the other rows).
        const engCellAt = roleFix?.engineCell ? cells.findIndex((c, i) => i !== gi && roleFix.engineCell.test(c.trim())) : -1;
        if (engCellAt >= 0 && ei !== engCellAt) { note(t, ti, ri, "ô động cơ là mã Doosan mà isCode bỏ (bảng trong ROLE_FIX_ROWS): là động cơ", `${cells[engCellAt]} | ${ei >= 0 ? cells[ei] : ""}`); if (ai < 0 && ei >= 0) ai = ei; ei = engCellAt; }
        if (roleFix?.noEngine && ei >= 0 && cells.some((c) => roleFix.noEngine.test(c.trim()))) { note(t, ti, ri, "ô động cơ không là mã (chữ vỡ / hãng kèm mã): mã kế bên là đầu phát, không dựng bản ghi động cơ", `${cells.find((c) => roleFix.noEngine.test(c.trim()))} | ${cells[ei]}`); if (ai < 0) ai = ei; ei = -1; }
        const isDoosan = (i) => i >= 0 && (DOOSAN_P.test(cells[i].trim()) || DOOSAN_P_ODD.test(cells[i].trim()) || !!roleFix?.doosan?.test(cells[i].trim()));
        // The alternator is then the first alternator-shaped code after the engine (the column the table's "DP…" rows read: TAL-… of long-gen,
        // Stamford of kachai / sr-genset), else the code that had been taken as the engine (jet-power "JET274F/128KW").
        if (roleFix?.doosanSwap && isDoosan(ai) && (ei < 0 || !isDoosan(ei))) {
          note(t, ti, ri, "mã Doosan ở cột động cơ (bảng trong ROLE_FIX_ROWS): là động cơ, mã kia là đầu phát", `${cells[ai]} | ${ei >= 0 ? cells[ei] : ""}`);
          const e2 = ai, a2 = codes.find((i) => i > e2 && i !== gi && ALT_CODE.test(cells[i]));
          const was = ei;
          ei = e2; ai = a2 ?? (was >= 0 ? was : -1);
          // A Doosan cell of `noEngine` (kachai "P126TI-", cut; soát #1542 N2) stands in the engine column: the alternator is the one the
          // swap gave (the Stamford column, as on the other rows), the row has no engine record.
          if (roleFix.noEngine?.test(cells[ei].trim())) { note(t, ti, ri, "ô động cơ bị cắt chữ (bảng trong ROLE_FIX_ROWS): không dựng bản ghi động cơ", cells[ei]); ei = -1; }
        }
        // A table whose header lines were put back (HEADER_LINES): the engine and the alternator are the cells its entry names
        // (under "Engine Model" / "Alternator Model" of the source), and only when the cell is a code: a typo'd output cell
        // ("| KDGC220SL | 275 | 220SL | 250 |", camda n137) is never taken as the engine.
        if (hl) {
          const at = (i) => (i != null && isCode(cells[i] || "") ? i : -1), e = at(hl.engine), a = at(hl.alt);
          if (ei !== e || ai !== a) note(t, ti, ri, "mã ở cột khác cột tiêu đề (bảng có dòng tiêu đề bổ sung): chỉ đọc ô của tiêu đề", line);
          ei = e; ai = a;
        }
        // A code of the maker's own shell column (cgm-italia "B800" open base frame, "C800" canopy, "QM1000" panel) is no engine: the
        // row's engine cell was no code ("FPT N45 SM3", "KOHLER KDI 2504M") or the row has no engine cell (the tail of a split row),
        // and the first code left was taken (sua-nho-luot-7). No engine record; the row's other codes are not read either.
        const shell = ei >= 0 && SHELL_CELLS.find((x) => x.supplierId === s.id && x.n.includes(+t.n) && x.code.test(cells[ei].trim()));
        // ... unless the row's engine cell is one listed in SHELL_ENGINE_CELLS: that cell is the engine, its model / make as listed.
        const shellLay = (shell || ei < 0) && ai < 0 && SHELL_ENGINE_CELLS.find((x) => x.supplierId === s.id && x.n.includes(+t.n) && String((t.header || [])[0] ?? "") === x.header);
        const shellCell = shellLay ? String(cells[shellLay.engCell] ?? "").trim() : "";
        const shellEng = shellLay && Object.hasOwn(shellLay.cells, shellCell) ? shellLay.cells[shellCell] : null;
        if (shell && !shellEng) { note(t, ti, ri, "mã ở cột vỏ máy / tủ điều khiển, không phải động cơ: không dựng bản ghi động cơ", cells[ei]); ei = -1; }
        if (shellEng) ei = shellLay.engCell;
        // Twin cells: only the engine's is read; with the engine not on a twin cell the row stays unread as before (which code is which is not known).
        const twinEng = twin.find((x) => x.i === ei);
        if (twin.length && !twinEng) { note(t, ti, ri, "tổ máy nhiều động cơ", line); return; }
        for (const x of twin) if (x.i === ai) { note(t, ti, ri, "đầu phát ghép đôi, không dựng bản ghi", x.text); ai = -1; }
        const stop = ei >= 0 ? ei : ai >= 0 ? ai : cells.length;
        const titled = engineTable ? null : titledPowers((t.header || []).map(cellsOf), cells, mesinRow ? { gi, ei: -1, ai: -1 } : { gi, ei, ai }, title);
        // A table whose header lines were put back (HEADER_LINES) is read by its titles only: when they do not fit a row, its
        // figures are not paired by their ratio and size either (that would name prime / standby against the titles: mamo
        // "TF33 | 30 | 37.5 | 26 | 33" under PRIME | PRIME | STANDBY | STANDBY).
        if (hl && !engineTable && !titled) note(t, ti, ri, "công suất không khớp tiêu đề (bảng có dòng tiêu đề bổ sung): không đọc", line);
        let power = engineTable ? null : titled ? titled.power : hl ? null : powersIn(cells.slice(gi >= 0 ? gi + 1 : 0, stop), headerText + " " + title, true);
        // ... and a rating whose kW and kVA make no genset (fitPair: power factor 0.75–0.86, or 1) is left out, as gensetsOf does
        // (mamo "TF41 | 36 | 38 | 40 | 41": 0.95 and 0.98, figures typed wrong).
        if (hl && power) {
          const bad = Object.entries(power).filter(([, p]) => p && p.kVA && p.kW && !fitPair(p.kVA, p.kW));
          for (const [rt, p] of bad) note(t, ti, ri, "kW / kVA của một mức không khớp một tổ máy: để trống mức", `${rt} ${p.kW} kW / ${p.kVA} kVA`);
          if (bad.length) { power = Object.fromEntries(Object.entries(power).filter(([rt]) => !bad.some(([b]) => b === rt))); if (!Object.keys(power).length) power = null; }
        }
        const common = { ...base, row: ri, line, genset: gi >= 0 ? cells[gi] : null, power, freq, header: t.header || [], specs: saneSpecs(rowSpecs(t, cells, { ei, ai, gi, power, sid: s.id, note: (reason, detail) => note(t, ti, ri, reason, detail) }), power, (x) => note(t, ti, ri, "số vô lý so với công suất", `${x.key}=${x.value}`)) };
        // "TAD1650GE(1345GE)" (TWO_CODE_CELLS): which engine the set has is not known, so no engine record; the alternator stays.
        const twoCodes = ei >= 0 && TWO_CODE_CELLS.some((x) => x.supplierId === s.id && x.n.includes(+t.n) && x.code.test(cells[ei]));
        if (twoCodes) note(t, ti, ri, "một ô ghi hai mã", cells[ei]);
        if (ei >= 0 && !twoCodes) {
          const rec = { ...common, kind: "engine", model: shellEng ? shellEng[0] : tidyModel(cells[ei], ENGINE_BRANDS, MARK_KEEP[s.id]),
            makes: shellEng ? brandIn(shellEng[1] || "", ENGINE_BRANDS).slice(0, 1).map((name) => ({ name, via: "dòng bảng" })) : bareEng ? [] : makesFor("engine", rowText, null), other: ai >= 0 ? cells[ai] : null, own: engineTable };
          if (twinEng) { rec.units = twinEng.units; rec.setPower = common.power; rec.power = null; rec.specs = common.specs.filter((x) => SPEC[x.key]?.scope !== "engine"); }
          out.push(rec);
        }
        if (ai >= 0) out.push({ ...common, kind: "alternator", model: tidyModel(cells[ai], ALT_BRANDS), makes: makesFor("alternator", rowText, null, cells[ai]), other: ei >= 0 ? cells[ei] : null });
      });
    });
    // A one-model datasheet whose table gives the power but not the engine (Rehlko D440: a two-column PDF puts "Engine
    // ref." and "P158LE" on different lines, so no line names both; IB2600594596, 2026-11-06): the product line of
    // that source naming one genset model, one engine and one power gives the engine, with the table row that
    // holds that power, word for word, as its line. Only when that source gave no engine row.
    for (const p of s.productLines || []) {
      const pw = p.power, model = (p.engineModels || [])[0];
      if (p.kind !== "genset" || (p.engineModels || []).length !== 1 || !isCode(model) || !pw || pw.min !== pw.max || !(pw.min > 0) || !/^(kVA|kW)$/.test(pw.unit)) continue;
      for (const n of p.src || []) {
        if (out.some((o) => o.n === n && o.kind === "engine")) continue;
        const ti = (s.specTables || []).findIndex((t) => t.n === n && t.rows.some((r) => numbersOf(r).includes(pw.min)));
        if (ti < 0) continue;
        const t = s.specTables[ti], line = t.rows.find((r) => numbersOf(r).includes(pw.min)), kind = pw.rating === "prime" || pw.rating === "standby" ? pw.rating : "rated";
        const makes = [];
        for (const m of p.engineMakes || []) for (const b of brandIn(m, ENGINE_BRANDS)) addMake(makes, b, "tên trang");
        // Every rating the row gives (AGG CU1250D5 "1250/1000" ESP and "1125/900" PRP), else the line's one figure.
        const ms = [p.series, ...(p.engineModels || [])], row = rowPowerOf(t, line, pw, ms);
        const both = row && Object.keys(row).length > 1 ? row : colPowerOf(t, line, pw, ms) || sheetPowerOf(t, pw, ms) || acrossPowerOf(t, pw, ms) || namedRowsPowerOf(t, pw, ms) || row;
        out.push({ supplierId: s.id, n, table: ti, title: String(t.title || ""), row: t.rows.indexOf(line), line, genset: isCode(p.series) ? p.series : null, power: both || { [kind]: { [pw.unit]: pw.min } },
          freq: freqIn((p.frequency || []).join(" ")) || freqIn(`${(t.header || []).join(" ")} ${t.title || ""}`), header: t.header || [], specs: [], kind: "engine", model: tidyModel(model, ENGINE_BRANDS), makes, other: null, fromLine: true });
        break;
      }
    }
    out.push(...listedEngineRows(s, out, note));
    out.push(...verticalRecords(s, out, note));
    out.push(...engineLines(s, out, note));
    out.push(...labelAltLines(s, out, note));
    // Fuel of each record (may-khi-2): from its table's signs and its own row; kept on the record, so it reaches `uses` of build().
    const fuelSg = new Map();
    for (const o of out) {
      if (!fuelSg.has(o.table)) { const t0 = s.specTables[o.table]; fuelSg.set(o.table, fuelSigns(t0, ((s.sources || []).find((x) => x.n === t0.n) || {}).url || "")); }
      const sg = fuelSg.get(o.table);
      let f = fuelFrom(sg, o.line || `| ${o.genset || ""}`);
      if (f && f.from === "A" && fuelASkip(s.id, s.specTables[o.table])) f = null; // engine code clashing with a gas set elsewhere: empty
      f = f || fuelPage(s.id, o, s.specTables[o.table]?.header?.[0]) || (!gasSign(sg) && fuelEngine(o));
      if (f) { o.fuel = f.fuel; o.fuelFrom = f.from; o.fuelWhy = f.why; }
    }
    if (notes) silentRows(s, out, notes, note);
    return sheetConfigs(s, powerDoubts(s, titleGensets(s, meccaFreq(s, altMakeAsk(mergeRepeats(splitEngineCells(s, namedPower(s, tableDrops(s, rowExceptions(s, comboCyls(s, headingDoubts(s, columnSpecs(s, out, note)), note), note), note), note), note)))))), note);
  }
  // PDF câu 8 (d), Khoa 13/12/2026: the sheet (a `parts` format of SHEET_FORMATS) of a set the web writes in ONE row with the sheet's
  // engine AND another code ("| HC-BD350 | 350 | 320 | WP10D320E200 6M16G350/5 |", "4M10G83/6 WP4.1D95E201", "6M33G8D3/5
  // (6M33G825/5)": Weichai's and Baudouin's names of one engine) belongs to the configuration of that row, not to one of its own: its
  // records carry `cfgRow` = { n, table, row, name } of the web row, and the configuration rule (configsOf of web/to-may.js, "Genset
  // rows" of suppliers/spec-standard.mjs) takes that row's engine keys for the sheet's row. Only when every web row of the set naming
  // the sheet's engine names it with the SAME other codes, and no web row names the sheet's engine alone (then the sheet is already
  // that row's configuration). The other name must be a CODE (a digit, ≥ 5 characters, as webFit of sheet-datasheets): a web cell
  // writing the sheet's engine with a word that is no code (pauway "403D-15G L", key 403D15GL ≠ the sheet's 403D15G) is NOT linked —
  // the two stay two configurations, each with its own source's figures (điều phối 13/12/2026, soát #1565 N1: "không gộp mã gần
  // giống"; 11 PWP sets). Other sheets, and every other table, are untouched.
  function sheetConfigs(s, list, note) {
    const parts = new Set();
    (s.specTables || []).forEach((t, ti) => { const f = sheetFormatOf(s, t); if (f && f.parts) parts.add(ti); });
    if (!parts.size) return list;
    const web = new Map();
    for (const o of list) {
      if (o.kind !== "engine" || !o.genset || parts.has(o.table)) continue;
      const g = gensetKeyOf(o.genset), id = JSON.stringify([o.n, o.table, o.row, o.genset]);
      if (!web.has(g)) web.set(g, new Map());
      const r = web.get(g).get(id) || { n: o.n, table: o.table, row: o.row, name: o.genset, models: [], keys: new Set() };
      r.models.push(o.model); r.keys.add(keyOf(o.model));
      web.get(g).set(id, r);
    }
    const link = new Map();
    for (const o of list) {
      if (o.kind !== "engine" || !parts.has(o.table) || link.has(o.table)) continue;
      const k = keyOf(o.model), rs = [...(web.get(gensetKeyOf(o.genset)) || new Map()).values()];
      const words = (m) => String(m).split(/[\s+()（）,，]+/).filter(Boolean);
      const isOther = (w) => keyOf(w) !== k && /\d/.test(w) && w.length >= 5;
      // a row reading two engine records (keys.size > 1), or one cell holding the sheet's code as a word next to another CODE
      const hit = rs.filter((r) => (r.keys.has(k) && r.keys.size > 1) || r.models.some((m) => words(m).some((w) => keyOf(w) === k) && words(m).some(isOther)));
      if (!hit.length || rs.some((r) => r.keys.size === 1 && r.keys.has(k))) continue;
      const sig = (r) => [...r.keys].sort().join("+");
      if (new Set(hit.map(sig)).size !== 1) { note(s.specTables[o.table], o.table, o.row ?? null, "tờ của dòng web hai động cơ: các dòng web ghi khác nhau, để cấu hình riêng", hit.map(sig).join(" / ")); continue; }
      link.set(o.table, { n: hit[0].n, table: hit[0].table, row: hit[0].row, name: hit[0].name });
    }
    return link.size ? list.map((o) => (link.has(o.table) ? { ...o, cfgRow: link.get(o.table) } : o)) : list;
  }
  // A machine row (a code cell + at least two figures) of a table that DID give records, which gave none and was not said anywhere
  // (buoc-3-p2, "dòng bị bỏ phải ghi note": kaihua "P086T1-1", fengmao "U I224D", ettes "1104C-44TAG1/ 1104D-E44TAG 1 ★", jianghao
  // "Weichai Steyr P10"): noted, so unread-tables lists it. Not a row whose identical line gave records in another table of the supplier.
  function silentRows(s, out, notes, note) {
    const have = new Set(out.map((o) => `${o.table}|${o.row}`)), lines = new Set(out.map((o) => o.line)), tabs = new Set(out.map((o) => o.table));
    const said = new Set(notes.filter((x) => x.supplierId === s.id && x.row != null).map((x) => `${x.table}|${x.row}`));
    (s.specTables || []).forEach((t, ti) => {
      if (!tabs.has(ti)) return;
      (t.rows || []).forEach((line, ri) => {
        const c = cellsOf(line);
        if (c.length < 3 || have.has(`${ti}|${ri}`) || said.has(`${ti}|${ri}`) || lines.has(line)) return;
        if (!c.some((x) => isCode(x)) || c.filter((x) => NUM.test(x)).length < 2) return;
        note(t, ti, ri, "dòng máy có mã nhưng không dựng được bản ghi (không xác định được ô động cơ / đầu phát)", line);
      });
    });
  }
  // Engine tables Khoa listed one by one (catalog nhóm 3, câu 6 = C, Khoa 20/11/2026): an engine maker's figures on a genset
  // supplier's page, no genset in the row. Keyed by supplier + n + the FIRST header line word for word (a re-crawl that
  // changes it lapses the entry: the table is then read the common way). `cells`: cells of a row; a row with one more cell
  // whose first cell is the brand (`brand`, only the first row: "进口 康明斯 Import Cummins") drops that cell. `specs`:
  // [key, cell, label as the source writes it]; a cell that is not a figure ("/") is left out.
  const ENGINE_TABLES = [
    { supplierId: "yingtai-jiangsu", n: [101, 2003], khoa: "Khoa 20/11/2026",
      header: "| 品 牌 Br and | 发 动 机 型 号 En g ine Ty pe | 功 率 (主用) Power (KW) | 功率 (备用) Po wer (KW) | 缸 数 No Of Cylin ders | 缸径 *行程 Bore /Strokse (MM) | 排 气 量 Exha ust Csp acity (L) | 压 缩 比 Com pression Ratio | 机 油 容 量 Lubri cating Cap acity (L) | 燃油耗 Fuel Consu mptio (G / KW.H) | 燃油消耗率 Fuel Con sum ptio (L/H) | 调 速方式 Type Of Gov ernor | 冷却液容量 Liquid coo lind ca paci ty | 排放等级 Emiss ion l eveis",
      cells: 13, brand: /康明斯|cummins/i, model: 0,
      specs: [["engPower", 1, "功率(主用) Power (KW)"], ["engPower", 2, "功率(备用) Power (KW)"], ["cyl", 3, "缸数 No Of Cylinders"], ["bore", 4, "缸径*行程 Bore/Stroke (MM)"], ["disp", 5, "排气量 Exhaust Capacity (L)"], ["compr", 6, "压缩比 Compression Ratio"]] },
    // Baudouin's "Data Centre Power" tables (buoc-3-r3): the engine model only. DCP is neither prime nor standby, so the kWm,
    // kWe and kVA under it are not read; the speed of the 60 Hz tables has no unit line (its "Speed" title lies one cell off).
    { supplierId: "baudouin", n: [116, 118, 120, 121, 122, 123, 124], khoa: "điều phối 24/11/2026 (bước 3, họ R3)",
      header: "| DCP | Data Centre Engine Power | Data Centre Genset Power", cells: 6, brand: /^$/, model: 0, specs: [] },
  ];
  // Header lines the crawl lost (buoc-3-r3, điều phối 24/11/2026: bước 3 họ R3). On these pages a header cell runs over two
  // lines ("Dimension\nL×W×H（mm)", "Fuel consumption\ng.h") and tablesOf kept only the last header line ("| Open Type | kVA |
  // kW | kVA | kW", "| (KW) | (KVA) | …"): the titles that say which figures are standby / prime and which cell is the engine
  // were gone, and the rows gave nothing. The table itself cannot tell them (a general rule would have to guess the rating
  // and the engine column), so this is an explicit list, NOT a rule: supplier + n + the saved FIRST header line + the first
  // cell of the first row, all word for word (two tables of one page share a header; a re-crawl that changes either lapses
  // the entry, noted). `add`: the lost lines, copied from suppliers/sources/<id>/<n>.md word for word, a cell's line
  // break written as one space; only the lines just above the saved header (test buoc-3-r3 checks each against the source).
  // They are put in front of the saved header for the reading (tidyTable, titledPowers, walkedSpecs); s.specTables is not
  // changed. A line of the source that is one stray cell ("| RATED POWER" under mamo's "ENGINE", hosem's "| /voltage") is not
  // added. `engine` / `alt`: the cell under the source's "Engine Model" / "Alternator Model" title (cellsOf of the row); only
  // that cell is read as the part, and only when it is a code. The outputs of such a table are read by its titles only.
  const HEADER_LINES = [
    // Bản cào 12/12/2026 (PR dữ liệu 4 NCC) ghi dòng mô tả 60 Hz là "generator set s" (dòng 168 của 137.md), chép nguyên văn.
    ...[["KDGC22S", "sets", "50Hz 3 phases+4 wires, 400/230V, pf 0.8."], ["KDGC27S1", "set s", "60Hz 3 phases+4 wires, 220/127V, pf 0.8."]].map(([first, sets, hz]) => ({
      supplierId: "camda-generator", n: 137, header: "| Open Type | kVA | kW | kVA | kW", first, engine: 5, alt: 6,
      add: [`| Camda diesel generator ${sets} powered by Cummins, open type. ${hz}`, "| Genset Model | Standby power | Prime power | Engine Model | Alternator Model | Dimension L×W×H（mm) | Weight (kg)"] })),
    { supplierId: "camda-generator", n: 158, header: "| Open Type | kVA | kW | kVA | kW", first: "KDGP8S", engine: 5,
      add: ["| Camda Diesel Generator Set s powered by Perkins, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8.", "| Genset Model | Standby power | Prime power | Engine Model | Dimension L×W×H（mm) | Weight (kg)"] },
    { supplierId: "camda-generator", n: 158, header: "| Open Type | kVA | kW | kVA | kW", first: "KDGP10S1", engine: 5,
      add: ["| Camda diesel generator sets powered by Perkins, open type. 60Hz 3 phases+4 wires, 220/127V, pf 0.8.", "| 60Hz 3Ph 480V Pf0.8", "| Genset Model | Standby power | Prime power | Engine Model | Dimension L×W×H（mm) | Weight (kg)"] },
    ...[[103, "TF17"], [103, "TF21"]].map(([n, first]) => ({ supplierId: "mamo-power", n, header: "| (KW) | (KVA) | (KW) | (KVA) | (KW)", first, engine: 5,
      add: ["| GENSET MODEL | PRIME POWER | PRIME POWER | STANDBY POWER | STANDBY POWER | ENGINE MODEL | ENGINE | OPEN | SOUNDPROOF | TRAILER"] })),
    { supplierId: "mamo-power", n: 109, header: "| (KW) | (KVA) | (KW) | (KVA) | (KW)", first: "TB550", engine: 5,
      add: ["| GENSET MODEL | PRIME POWER | PRIME POWER | STANDBY POWER | STANDBY POWER | ENGINE MODEL | Engine | OPEN | SOUNDPROOF"] },
    { supplierId: "jet-power", n: 111, header: "| KVA | KW | KVA | KW | (L) | (MM) | (L x W x H) | Kg | (L x W x H) | Kg", first: "K-7D5", engine: 5, alt: 12,
      add: ["| Model | 400V / 50Hz / 1500RPM | KUBOTA Diesel Engine | Alternator | Open type | Silent type", "| Standby output | Prime Output | Model | Emission level | Fuel consumption g.h | No. of Cylinder | Governor | Displacement | Bore×Stroke | Brushless type | Packing (mm) | Weight | Packing (mm) | Weight"] },
    { supplierId: "hosem-power", n: 106, header: "| KW | KVA | Hz/ V | KW/RPM | LXWXH(mm) | (Kgs)", first: "A-WC16M", engine: 4,
      add: ["| Model | Rated power | Frenquency | Engine model | Power/Speed"] },
  ];
  // A re-crawl that kept the LAST lost line (bo-doc-4-ncc, camda 12/12/2026: the saved header is now "| Genset Model | Standby power |
  // …" over "| Open Type | kVA | kW | kVA | kW", the caption "…50Hz 3 phases+4 wires…" above it is still out of the table) matches the
  // same entry: header[0] is the entry's last `add` line word for word and header[1] the entry's `header`; only the `add` lines
  // before it are put back (hlAdd). Any other header lapses the entry as before.
  const hlKept = (x, t) => String(t.header?.[0] ?? "").trim() === x.add[x.add.length - 1] && String(t.header?.[1] ?? "").trim() === x.header;
  const headerLinesOf = (s, t) => HEADER_LINES.find((x) => x.supplierId === s.id && x.n === +t.n && (String(t.header?.[0] ?? "").trim() === x.header || hlKept(x, t)) && (cellsOf(t.rows?.[0] || "")[0] || "") === x.first) || null;
  const hlAdd = (x, t) => (hlKept(x, t) ? x.add.slice(0, -1) : x.add);
  // Table captions that name the frequency (doc-hz-gtl, điều phối 25/11/2026). camda / mecca write "…50Hz 3 phases+4 wires…" /
  // "Powered by … 60HZ 220-480 V …" as a line of its own right above the table; the crawl kept it out of the saved table (header /
  // title), so those tables had no frequency. [supplier, n, the saved FIRST row word for word, the caption line word for word from
  // suppliers/sources/<id>/<n>.md]. An explicit list, NOT a rule: only a caption that heads ITS table (in the source, from the caption
  // down to the table's first row every line is a table line) is listed; a page-level "50HZ | 60HZ" tab label, "Both 50Hz and 60Hz",
  // a catalog page without Hz in its name, or the order of two tables under two tabs says nothing about one table, so those stay null
  // (test doc-hz-gtl checks each line against its source and that exactly one table of cn/ matches). The caption is read like the title.
  const TABLE_CAPTIONS = [
    ["camda-generator", 138, "| KDGC22S | 27 | 22 | 25 | 20 | 4B3.9-G2 | PI144E | 2350×1133×1516", "| | Camda diesel generator sets powered by Cummins, silent type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 155, "| KDGC660S | 800 | 660 | 725 | 580 | 4006-23TAG2A | LSA49.1M6 | 6058×2438×2591 | 10370", "| camda containerized Diesel Generator Set s powered by Perkins 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    // camda lượt cào 12/12/2026 (PR dữ liệu 4 NCC, quyết định điều phối 12/12 câu 4): n157 Perkins silent (bảng 50 Hz + bảng 60 Hz),
    // n167 Yuchai open (16 bảng một dòng dưới MỘT dòng mô tả 50Hz, giữa chỉ là dòng bảng). n160 (khí Yuchai) KHÔNG có dòng mô tả Hz
    // (chỉ "| Frequency | 50Hz / 60Hz" của trang) nên để trống.
    ["camda-generator", 157, "| KDGP8S | 10 | 8 | 9 | 7 | 403D-11G | 2200×1033×1304 | 896", "| Camda diesel generator sets powered by Perkins, silent type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 157, "| KDGP10S1 | 12 | 10 | 11 | 9 | 403D-11G | 2200×1033×1304 | 946", "| Camda diesel generator set s powered by Perkins, silent type. 60Hz 3 phases+4 wires, 220/127V, pf 0.8."],
    ["camda-generator", 167, "| KDGY33S | YC4D60-D21 | 33/30 | EG180-40N2/40KW", "| | camda Diesel Generator Set s powered by Yuchai, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 167, "| KDGY50S | YC4D85Z-D20 | 50/45 | EG225-50N2/50KW", "| | camda Diesel Generator Set s powered by Yuchai, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 167, "| KDGY66S | YC4A110Z-D20 | 66/60 | EG225-60N2/60KW", "| | camda Diesel Generator Set s powered by Yuchai, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 167, "| KDGY88S | YC6B135Z-D20 | 88/80 | EG225-80N2/80KW", "| | camda Diesel Generator Set s powered by Yuchai, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 167, "| KDGY100S | YC6B155L-D21 | 100/90 | EG225-90N2/90KW", "| | camda Diesel Generator Set s powered by Yuchai, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 167, "| KDGY110S | YC6B180L-D20 | 110/100 | EG225-100N2/100KW", "| | camda Diesel Generator Set s powered by Yuchai, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 167, "| KDGY132S | YC6A200Z-D20 | 132/120 | EG280-120N/120KW", "| | camda Diesel Generator Set s powered by Yuchai, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 167, "| KDGY154S | YC6A230L-D20 | 154/140 | EG280-140N/140KW", "| | camda Diesel Generator Set s powered by Yuchai, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 167, "| KDGY165S | YC6A245L-D21 | 165/150 | EG280-160N/160KW", "| | camda Diesel Generator Set s powered by Yuchai, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 167, "| KDGY220S | YC6MK350L-D20 | 220/200 | EG280-200N/200KW", "| | camda Diesel Generator Set s powered by Yuchai, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 167, "| KDGY250S | YC6MK420L-D20 | 250/220 | EG280-230N/230KW", "| | camda Diesel Generator Set s powered by Yuchai, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 167, "| KDGY310S | YC6T550L-D21 | 310/280 | EG315-280N/280KW", "| | camda Diesel Generator Set s powered by Yuchai, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 167, "| KDGY330S | YC6T550L-D21 | 330/300 | EG315-300N/300KW", "| | camda Diesel Generator Set s powered by Yuchai, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 167, "| KDGY400S | YC6T600L-D22 | 400/360 | EG315-360N/360KW", "| | camda Diesel Generator Set s powered by Yuchai, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 167, "| KDGY440S | YC6T660L-D20 | 440/400 | EG315-400N/400KW", "| | camda Diesel Generator Set s powered by Yuchai, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["camda-generator", 167, "| KDGY600S | YC6TD840L-D20 | 600/550 | EG355-560N/560KW", "| | camda Diesel Generator Set s powered by Yuchai, open type. 50Hz 3 phases+4 wires, 400/230V, pf 0.8."],
    ["mecca-power", 101, "| MC22C | 22 | 17.6 | 20 | 16 | 4B3.9-G11 | CN | 5.7 | 4L | 3.9 | M", "| Powered by DCEC CUMMINS Series 50HZ 400/230 V 22-550KVA"],
    ["mecca-power", 101, "| MC28C | 28 | 22 | 25 | 20 | 4B3.9-G11 | CN | 7.1 | 4L | 3.9 | M", "| Powered by DCEC CUMMINS 60HZ 220-480 V 33-550KVA"],
    ["mecca-power", 101, "| MC66C | 66 | 53 | 60 | 48 | QSB3.9-G2 | CN | 18 | 4L | 3.9 | ECU", "| Powered by DCEC CUMMINS Series 50HZ 400/230 V 22-550KVA"],
    ["mecca-power", 101, "| MC425C | 425 | 340 | 388 | 310 | QSZ13-G6 | CN | 88.7 | 6L | 13.0 | ECU", "| Powered by DCEC CUMMINS 60HZ 220-480 V 33-550KVA"],
    ["mecca-power", 102, "| MC28C | 28 | 22 | 25 | 20 | 4B3.9-G1 | CN | 7.1 | 4L | 3.9 | M | 1950*735*1420 | 765", "| Powered by DCEC CUMMINS Series 50HZ 400/230 V 22-550KVA"],
    ["mecca-power", 102, "| MC33C | 33 | 26 | 30 | 24 | 4B3.9-G2 | CN | 8.6 | 4L | 3.9 | E | 1950*735*1420 | 765", "| Powered by DCEC CUMMINS 60HZ 220-480 V 33-550KVA"],
    ["mecca-power", 108, "| MC275C | 275 | 220 | 250 | 200 | NT855-GA | CN | 53.4 | 6L | 14 | E | 2950*1100*1750 | 2715", "| Powered by CCEC CUMMINS Series 50HZ 400/230 V 275-1650KVA"],
    ["mecca-power", 108, "| MC275C | 275 | 220 | N/A | N/A | NT855-GA | CN | 59.4 | 6L | 14.0 | E | 2950*1100*1750 | 2715", "| Powered by CCEC CUMMINS 60HZ 220-480 V 275-1733KVA"],
    ["mecca-power", 129, "| MC69D | 69 | 55 | 63 | 50 | SP344CB | Korea | 13.8 | 4L | 3.4 | ECU | China 3 | 2300*1000*1400 | 850", "| Powered by Doosan 50HZ 400/230 V 60-1000KVA"],
    ["mecca-power", 129, "| MC80D | 80 | 64 | 73 | 58 | SP344CB | Korea | 16.6 | 4L | 3.4 | ECU | China 3 | 2300*1000*1400 | 850", "| Powered by Doosan 60HZ 220-480V 80-1125KVA"],
    ["mecca-power", 151, "| MC55SC | 55 | 44 | 50 | 40 | SC4H95D2 | CN | 15 | 4L | 4.3 | E", "| Powered by SDEC Series 50HZ 400/230 V 55-1100KVA"],
    ["mecca-power", 151, "| MC61SC | 61 | 48 | 55 | 44 | 4HT4.3-G21 | CN | 14.5 | 4L | 4.3 | E", "| Powered by SDEC Series （ Dual Frequency Engine） 50HZ 400/230 V 60-650KVA"],
    ["mecca-power", 151, "| MC69SC | 69 | 55 | 63 | 50 | 4HT4.3-G21 | CN | 14.5 | 4L | 4.3 | E", "| Powered by SDEC Series （ Dual Frequency Engine） 60HZ 220-480V 60-900KVA"],
    ["mecca-power", 180, "| MC1000M | 1000 | 800 | 913 | 730 | 16V2000G25 | 16/V | 31.84 | 198 | 102 | 200 | 5280x1730x2100 | 9500", "| 50HZ 1000-3600KVA |"],
    ["mecca-power", 181, "| MC688MS | 688 | 550 | 625 | 500 | S6R2-PTA-C | CN | 139 | 6L | 30.0 | E", "| Powered by SME 50HZ 220-440 V 688-2500KVA"],
    ["mecca-power", 181, "| MC825MT | 825 | 660 | 750 | 600 | S6R2-PTAA | JP | 170 | 6L | 30.0 | E", "| Powered by Mitsubishi 50HZ 220-440 V 825-2750KVA"],
    ["mecca-power", 187, "| MC41MC | 41 | 33 | 37.5 | 30 | 4BTA3.9-GM47 | 47 | 12.0 | 4L | 3.9 | 1750*750*1130 | 850", "| Powered by CUMMINS Marine Series 50HZ 400/230 V 41-1100KVA"],
    ["mecca-power", 188, "| MC41M | 41 | 33 | 37.5 | 30 | 4BTA3.9-GM47 | 47 | 12.0 | 4L | 3.9 | 1750*750*1130 | 850", "| CUMMINS Marine Series 50HZ 400/230 V 41-1100KVA"],
    ["mecca-power", 190, "| CCFJ-20 | 28 | 22 | 25 | 20 | 4BTA3.9-GM47 | 12 | 4L | 3.9 | E | 1670*850*1270 | 800", "| DCEC Cummins Marine Diesel Generator Set 50HZ 430/230V 20-132KW"],
    ["mecca-power", 190, "| CCFJ-150 | 206 | 165 | 188 | 150 | NT855-D(M) | 47 | 6L | 14 | E | 2760*1000*1790 | 2700", "| CCEC Cummins Marine Diesel Generator Set 50HZ 400/230V 150-1500KW"],
    // web-dot-5 PR 2 (điều phối 13/12/2026, Khoa duyệt đợt 5): dòng một ô ngay trên tiêu đề bảng của minsun-motor "| … QUOTATION (50Hz)",
    // acepow-fuan "| 50HZ YANGDONG DIESEL GENERATOR …", rise-power "| Deutz Series Generator Set 50Hz …". Bỏ, không đưa vào: rise n106
    // "50/60Hz" (hai tần số); minsun n105 bảng GF-C25 "(60Hz)" và n109 bảng GF-S15 "(50Hz)", acepow n101 bảng APYD-20 / YND485D "60HZ …" và
    // n233 "60HZ …" (dòng ngay dưới bảng ghi tần số kia: không rõ dòng nào của bảng nào, để trống); rise n121 (dòng đầu trùng bảng khác của
    // trang). awt-aiweite có chú thích như vậy nhưng tiêu đề / tên trang đã cho tần số, thêm vào không đổi bản ghi nào: không đưa vào.
    // Soát #1568: bỏ minsun n111 bảng GF-P30 thứ hai (nằm dưới "| … QUOTATION (0Hz)", nguồn in sai; trước đây nhận nhầm "(50Hz)" của bảng
    // trên) và hai dòng acepow (n101 YSD490D, n188 APYD-7) không đổi bản ghi nào. minsun n109: xem CAPTION_WINS.
    ["minsun-motor", 101, "| GF-P80 | 80 | 64 | 1104A-44TG2 | SY-A 224G", "| PERKINS DIESEL GENERATOR SET QUOTATION (50Hz)"],
    ["minsun-motor", 101, "| GF-P80 | 80 | 100 | 1104A-44TG2 | SY-A 224G", "| PERKINS DIESEL GENERATOR SET QUOTATION (60Hz)"],
    ["minsun-motor", 105, "| GF-C20 | 20 | 16 | 4B3.9-G11 | SY-A 184ES", "| CUMMINS DIESEL GENERATOR SET QUOTATION (50Hz)"],
    ["minsun-motor", 108, "| GF-W20 | 20 | 16 | WP2.3D25E200 | SY-A 184ES", "| WEICHAI DIESEL GENERATOR SET QUOTATION (50Hz)"],
    ["minsun-motor", 108, "| GF-W20 | 20 | 16 | WP2.3D30E201 | SY-A 184ES", "| WEICHAI DIESEL GENERATOR SET QUOTATION (60Hz)"],
    ["minsun-motor", 109, "| GF-S20 | 20 | 16 | 4Z2.3-G12 | SY-A 184ES", "| SDEC SHANGCHAI DIESEL GENERATOR SET QUOTATION (60Hz)"],
    ["minsun-motor", 111, "| GF-P20 | 20 | 16 | 404A-22G1 | SY-A 184E", "| PERKINS DIESEL GENERATOR SET QUOTATION (50Hz)"],
    ["minsun-motor", 112, "| GF-P9 | 9 | 7 | 403D-11G | SY-A 164B", "| PERKINS DIESEL GENERATOR SET QUOTATION (50Hz)"],
    ["minsun-motor", 112, "| GF-P10 | 10 | 12.5 | 403D-15G | SY-A 164B", "| PERKINS DIESEL GENERATOR SET QUOTATION (60Hz)"],
    ["minsun-motor", 113, "| GF-I15 | 15 | 12 | JE493DB-04 | SY-A 164D", "| ISUZU DIESEL GENERATOR SET QUOTATION (50Hz)"],
    ["minsun-motor", 113, "| GF-I20 | 20 | 16 | JE493DB-03 | SY-A 184ES", "| ISUZU DIESEL GENERATOR SET QUOTATION (60Hz)"],
    ["minsun-motor", 114, "| GF-F15 | 15 | 12 | 4DW81-23D | SY-A 164D", "| FAWDE DIESEL GENERATOR SET QUOTATION (50Hz)"],
    ["minsun-motor", 114, "| GF-F12.5 | 12.5 | 10 | 4DW81-28D | SY-A 164B", "| FAWDE DIESEL GENERATOR SET QUOTATION (60Hz)"],
    ["minsun-motor", 115, "| GF-R25 | 25 | 20 | K4100D | SY-A 184E", "| RICARDO DIESEL GENERATOR SET QUOTATION (50Hz)"],
    ["minsun-motor", 117, "| GF-Y25 | 25 | 20 | YC4V45Z-D20 | SY-A 184E", "| YUCHAI DIESEL GENERATOR SET QUOTATION (50Hz)"],
    ["minsun-motor", 117, "| GF-Y37.5 | 37.5 | 30 | YC4D65-D20 | SY-A 184G", "| YUCHAI DIESEL GENERATOR SET QUOTATION (60Hz)"],
    ["minsun-motor", 118, "| GF-Y10 | 10 | 8 | YD385D | SY-A 164B", "| YANGDONG DIESEL GENERATOR SET QUOTATION (50Hz)"],
    ["minsun-motor", 118, "| GF-Y10 | 10 | 8 | YD380D | SY-A 164A", "| YANGDONG DIESEL GENERATOR SET QUOTATION (60Hz)"],
    ["acepow-fuan", 101, "| APYD-20 | 16 | 17.6 | 20 | 22 | BC184E | 18", "| 50HZ YANGDONG DIESEL GENERATOR 20KVA"],
    ["acepow-fuan", 113, "| APYD-12 | 12 | 13.2 | 15.0 | 16.5 | BC164D | 12.8", "| 50HZ YANGDONG DIESEL GENERATOR 15KVA SPECIFICATION"],
    ["rise-power", 110, "| RDL28 | 28/35 | 30.8/38.5 | D226B-3D | LSA43.2S1 | 1650×760×1350 | 2500×1000×1500 | 720 | 1450", "| Deutz Series Generator Set 50Hz 230V/400V"],
    ["rise-power", 110, "| RDL32-60 | 32/40 | 35.2/44 | D226B-3D | LSA43.2S1 | 1650×760×1350 | 2500×1000×1500 | 720 | 1450", "| Deutz Series Generator Set 60Hz 220V/440V"],
    // web-dot-5 PR 1 (điều phối 13/12/2026, Khoa duyệt đợt 5): walter-yangzhou "| 50HZ" / "| 60 HZ" và ettes-power "| … (50Hz, 1500rpm)"
    // là dòng một ô ngay trên tiêu đề bảng (giữa chỉ có dòng bảng). Bỏ, không đưa vào: ettes n158 "MTU Gensets List (60Hz, 1800rpm)" mà câu
    // dưới bảng ghi "based on standard ratings of 50Hz/400V", n171 bảng EC-30B6 "(50Hz, 1500rpm)" mà câu dưới ghi "based on 60Hz, 1800rpm"
    // (trang tự mâu thuẫn: tần số để trống); ettes n196 dòng Hz có nhiều ô (không phải chú thích của bảng).
    ["walter-yangzhou", 101, "| WET-C2090 | 2090 | 2000 | Cummins | KTA50-G16B | 6200*2300*2550", "| 50HZ"],
    ["walter-yangzhou", 101, "| WET-YC2063 | 2063 | 1875 | Yuchai | YC16VTD2510-D32 | 5300*2400*2600", "| 60 HZ"],
    ["walter-yangzhou", 102, "| WET-C1100 | 1100 | 1000 | Cummins | KTA38-G5 | 4400*1800*2400", "| 50HZ"],
    ["walter-yangzhou", 102, "| WET-CU1038 | 1038 | 938 | Cummins | KTA38-G2B | 4450*1700*2360", "| 60 HZ"],
    ["walter-yangzhou", 103, "| WET-C500 | 500 | 450 | Cummins | KTA19-G3 | 3400*1400*1900", "| 50HZ"],
    ["walter-yangzhou", 103, "| WET-CU525 | 525 | 500 | Cummins | QSZ13-G3 | 3100*1250*1850", "| 60 HZ"],
    ["walter-yangzhou", 104, "| WET-C215 | 215 | 200 | Cummins | 6CTAA8.3-G2 | 2600*900*1560", "| 50HZ"],
    ["walter-yangzhou", 104, "| WET-CU209 | 209 | 190 | Cummins | 6CTA8.3-G2 | 2500*900*1560", "| 60 HZ"],
    ["walter-yangzhou", 105, "| WET-C30 | 30 | 27 | Cummins | 4B3.9-G2 | 1800*850*1300", "| 50HZ"],
    ["walter-yangzhou", 105, "| WET-CU28 | 28 | 25 | Cummins | 4B3.9-G11 | 1900*800*1400", "| 60 HZ"],
    ["walter-yangzhou", 106, "| WET-24 | 30 | 24 | 27 | 22 | 4B3.9-G2 | 1800*850*1300", "| 50HZ"],
    ["walter-yangzhou", 106, "| WET-22 | 28 | 22 | 25 | 20 | 4B3.9-G11 | 1900*800*1400", "| 60HZ"],
    ["walter-yangzhou", 107, "| WET-8 | 10 | 8 | 9 | 7 | 403A-11 G1 | 1350*500*1090", "| 50HZ"],
    ["walter-yangzhou", 107, "| WET-10 | 13 | 10 | 11 | 9 | 403D-11G | 1350*500*1090", "| 60HZ"],
    ["walter-yangzhou", 108, "| WET-23 | 28.75 | 23 | 25 | 20 | WP2.3D25E200 | 1500*750*1050", "| 50HZ"],
    ["walter-yangzhou", 109, "| WET-23 | 28.75 | 23 | 25 | 20 | YC4V35-D20 | 1700*650*1000", "| 50HZ"],
    ["walter-yangzhou", 109, "| WET-22 | 27.5 | 22 | 25 | 20 | YC4V35-D21 | 1400*650*1000", "| 60HZ"],
    ["walter-yangzhou", 110, "| WET-16 | 20 | 16 | 18.75 | 15 | 4Z2.3-G11 |", "| 50Hz"],
    ["walter-yangzhou", 110, "| WET-22 | 27.5 | 22 | 25 | 20 | 4Z2.3-G21 | 1800*820*1247", "| 60Hz"],
    ["walter-yangzhou", 111, "| WET-70 | 87.5 | 70 | 85 | 68 | TAD530GE | 2200*800*1500", "| 50HZ"],
    ["walter-yangzhou", 112, "| WET-550 | 687.5 | 550 | 625 | 500 | S6R2-PTA-C | 3600*1600*2300", "| 50HZ"],
    ["walter-yangzhou", 113, "| WET-6 | 8 | 6 | 7 | 5 | SP103NA | 1500*750*1030", "| 50HZ"],
    ["walter-yangzhou", 113, "| WET-8 | 10 | 8 | 9 | 7 | SP103NE | 1500*750*1050", "| 60HZ"],
    ["walter-yangzhou", 114, "| CCFJ40YW | 40 | 50 | 50/400 | 4BTA3.9-GM47 | 47/1500 | 4 | 102*102 | 3.9 | 10.02 | 1810*730*1280 | 1000", "| 50HZ"],
    ["walter-yangzhou", 115, "| CCFJ24JW | 24 | 30 | 50/400 | D226B-3CD | 30/1500 | 3 | 105*120 | 3.117 | 5.52 | 1580*1200*1180 | 1130", "| 50HZ"],
    ["walter-yangzhou", 115, "| CCFJ24JW | 24 | 30 | 60/440 | D226B-3CD1 | 40/1800 | 3 | 105*120 | 3.117 | 5.52 | 1580*1200*1180 | 1130", "| 60HZ"],
    ["walter-yangzhou", 115, "| CCFJ350JW | 350 | 437.5 | 50/400 | 6M26CD447E200 | 406/1500 | 6 | 150*150 | 15.9 | 69 | 3500*1500*1800 | 4000", "| 50HZ"],
    ["walter-yangzhou", 116, "| CCFJ50JW | 50 | 62.5 | 60/480 | 4BTA3.9-GM65 | 65/1800 | 4 | 102*102 | 3.9 | 12.53 | 1740*850*1270 | 850", "| 60HZ"],
    ["walter-yangzhou", 116, "| CCFJ30JW | 30 | 37.5 | 50/400 | 4BTA3.9-GM47 | 47/1500 | 4 | 102*102 | 3.9 | 6.39 | 1650*850*1270 | 760", "| 50HZ"],
    ["walter-yangzhou", 116, "| CCFJ40JW | 40 | 50 | 50/400 | B3.9CMII64G | 47/1500 | 4 | 102*102 | 3.9 | 8.8 | 1750*850*1350 | 950", "| 50HZ"],
    ["walter-yangzhou", 116, "| CCFJ150JW | 150 | 187.5 | 50/400 | NT855-DM | 180/1500 | 6 | 140*152 | 14 | 28.65 | 300*1050*1650 | 2600", "| 50HZ"],
    ["walter-yangzhou", 2002, "| WET-220 | 275 | 220 | 250 | 200 | YC6MK350L-D20 | 2900*1100*1600", "| 50HZ"],
    ["walter-yangzhou", 2003, "| WET-200 | 250 | 200 | 237.5 | 190 | WP10D238E200 | 2850*1040*1580", "| 50HZ"],
    ["ettes-power", 101, "| EM-66B5 | 66 | 93 | E0834LE322 | 80 | 4.L | 4.6 | 36.5% | 45.0% | 81.5% |", "| MAN Biogas Engine Generator & CHP (50Hz, 1500rpm)"],
    ["ettes-power", 101, "| EM-66B6 | 66 | 93 | E0834LE322 | 80 | 4.L | 4.6 | 36.5% | 45.0% | 81.5% |", "| MAN Biogas Cogeneration & CHP (60Hz, 1800rpm)"],
    ["ettes-power", 102, "| EJ-300N5 | 300 | 375 | JC15DT | 350 | 6.L | 15 | 37.2 % | 46.5 % | 83.1 % |", "| CNPC Series Natural Gas Engine Generators & CHPs (50Hz, 1000rpm)"],
    ["ettes-power", 102, "| EJ-300N6 | 300 | 375 | JC15DT | 350 | 6.L | 15 | 37.2 % | 46.5 % | 83.1 % |", "| CNPC Series Natural Gas Engine Generations & CHPs (60Hz, 1200rpm)"],
    ["ettes-power", 103, "| ※TCG-400N5 | 400 | 404 | TCG3016V08 CG132-8 | 436 | 8.V | 17.5 | 43.1% | 43.6% | 86.7% |", "| MWM Natural Gas Generations & CHPs (50Hz, 1500rpm)"],
    ["ettes-power", 103, "| TCG-400N6 | 400 | 427 | TCG3016V8 CG132-8 | 436 | 8.V | 17.5 | 42.1% | 45.0% | 87.1% |", "| MWM Natural Gas Generating Sets & CHPs (60Hz, 1800rpm)"],
    ["ettes-power", 104, "| ☆EM-35N5 | 35 | / | E0834E312 | 37 | 4.L | 4.6 | 32.0% | / | / |", "| MAN Natural Gas Generators & CHPs (50Hz, 1500rpm)"],
    ["ettes-power", 104, "| EM-50N6 | 50 | 79 | E0834E302 | 62 | 4.L | 4.6 | 34.0% | 49.0% | 83.0% |", "| MAN Natural Gas Generating Sets & CHPs (60Hz, 1800rpm)"],
    ["ettes-power", 105, "| EC-30N5 | 30 | 45 | 4BT3.9-G | 45 | 4.L | 3.9 | 32.5 % | 48.7 % | 81.2 % |", "| Cummins Natural Gas Generators & CHPs (50Hz, 1500rpm)"],
    ["ettes-power", 105, "| EC-30N6 | 30 | 45 | 4BT3.9-G | 45 | 4.L | 3.9 | 32.5 % | 48.7 % | 81.2 % |", "| Cummins Natural Gas Generators & CHPs (60Hz, 1800rpm)"],
    ["ettes-power", 143, "| ET-300 | 220 | 275 | 240 | 300 | 6R1600G10F | 274 | 6.L | TBA | 3120*1180*1800 | 2950 |", "| Models List of MTU Gensets ( 50Hz, 1500rpm)"],
    ["ettes-power", 143, "| ET-880 | 640 | 800 | 704 | 880 | 12V2000G45 | 780 | 12.V | TBA | 3971*1848*2150 | 5080 |", "| Models List of MTU Gensets (60Hz, 1800rpm)"],
    ["ettes-power", 144, "| EC-22 | 18 | 20 | 20 | 22 | 4B3.9-G11 | 22/30 | 4.L | 3.9 | 1820*760*1280 | 850 |", "| Models List of Cummins Diesel Gensets (50Hz, 1500rpm)"],
    ["ettes-power", 144, "| EC-30 | 22 | 28 | 24 | 30 | 4B3.9-G | 30/40 | 4.L | 3.9 | 1820*760*1280 | 876 |", "| Cummins Gensets List (60Hz, 1800rpm)"],
    ["ettes-power", 145, "| EC-40M5 | 40 | 50 | 4BTA3.9-GM47 | 47/63 | 4.L | 3.9 | 1670x850x1270 | 800 |", "| Models List of Cummins Marine Gensets (50Hz, 1500rpm)"],
    ["ettes-power", 145, "| EC-40M6 | 40 | 50 | 4BTA3.9-GM65 | 65/87 | 4.L | 3.9 | 1670x850x1270 | 700 |", "| Models List of Cummins Marine Gensets (60Hz, 1800rpm)"],
    ["ettes-power", 146, "| EP-10 | 7 | 9 | 8 | 10 | 403A-11G1★ | TBA | 3.L | TBA | 1150*500*1100 | 280 |", "| Perinks Gensets List (50Hz, 1500rpm)"],
    ["ettes-power", 146, "| EP-12 | 9 | 11 | 10 | 12 | 403D-11G ★ | TBA | 3.L | TBA | 1300*690*1320 | 280 |", "| Perinks Gensets List (60Hz, 1800rpm)"],
    ["ettes-power", 147, "| EC-28 | 20 | 25 | 22 | 28 | 4B3.9-G | 27/36 | 4.L | 3.9 | 1820*760*1280 | 876 |", "| Models List of Cummins Diesel Gensets (50Hz, 1500rpm)"],
    ["ettes-power", 147, "| EC-30 | 22 | 28 | 24 | 30 | 4B3.9-G | 30/40 | 4.L | 3.9 | 1820*760*1280 | 876 |", "| Cummins Gensets List (60Hz, 1800rpm)"],
    ["ettes-power", 148, "| EH-130M5 | 130 | 163 | TBD234V6 | 186/249 | 6.V | 10.8 | 2300x1122x1800 | 3000 |", "| Deutz Gensets List (50Hz, 1500rpm)"],
    ["ettes-power", 148, "| EH-180M6 | 180 | 225 | TBD234V6 | 222/297 | 6.V | 10.8 | 2300x1122x1800 | 3000 |", "| Deutz Gensets List (60Hz, 1800rpm)"],
    ["ettes-power", 159, "| ES-750 | 546 | 682 | 600 | 750 | S6R2-PTA-C | 635 | 6.L | TBA | 3560*1420*2050 | 5150 |", "| Models List of Mitsubishi Gensets (50Hz, 1500rpm)"],
    ["ettes-power", 159, "| ES-600 | 435 | 544 | 480 | 600 | S6A3-PTA-S | TBA | 6.L | TBA | 3560*1420*2050 | 4885 |", "| Models List of Mitsubishi Gensets (60Hz, 1800rpm)"],
    ["ettes-power", 160, "| EC-40M5 | 40 | 50 | 4BTA3.9-GM47 | 47/63 | 4.L | 3.9 | 1670x850x1270 | 800 |", "| Models List of Cummins Marine Gensets (50Hz, 1500rpm)"],
    ["ettes-power", 160, "| EC-40M6 | 40 | 50 | 4BTA3.9-GM65 | 65/87 | 4.L | 3.9 | 1670x850x1270 | 700 |", "| Models List of Cummins Marine Gensets (60Hz, 1800rpm)"],
    ["ettes-power", 164, "| EP-12 | 9 | 11 | 10 | 12 | 403D-11G ★ | TBA | 3.L | TBA | 1300*690*1320 | 280 |", "| Models List of Perinks Gensets (60Hz, 1800rpm)"],
    ["ettes-power", 171, "| EC-30B5 | 30 | 45 | 4BTA3.9-G | 37 | 4.L | 3.9 | 32.5 % | 48.4 % | 80.9 % |", "| Cummins Biogas Generation & CHPs (50Hz, 1500rpm)"],
    ["ettes-power", 172, "| EJ-500B5 | 500 | 649 | G12V190ZLT | 550 | 12.V | 71 | 36.2 % | 47.0 % | 83.2 % |", "| CNPC Series Biogas Generating Sets & CHPs (50Hz, 1000rpm)"],
    ["ettes-power", 172, "| EJ-500B6 | 500 | 649 | G12V190ZLT | 550 | 12.V | 71 | 36.2 % | 47.0 % | 83.2 % |", "| CNPC Series Biogas Gensets & CHPs (60Hz, 1200rpm)"],
    ["ettes-power", 173, "| ※TCG -400B5 | 400 | 394 | TCG3016V 8CG132-8 | 436 | 8.V | 17.5 | 42.8% | 42.2% | 85.0% |", "| MWM Series Biogas Power Cogenerations (50Hz, 1500rpm)"],
    ["ettes-power", 173, "| ※ TCG-400B6 | 400 | 414 | TCG3016V8 CG132-8 | 436 | 8.V | 17.5 | 42.8% | 42.2% | 85.0% |", "| MWM Series Biogas Gensets & CHPs (60Hz, 1800rpm)"],
    ["ettes-power", 176, "| EC-30N5 | 30 | 45 | 4BTA3.9-G | 45 | 4.L | 3.9 | 32.5% | 48.7% | 81.2% | TBA", "| Models List of Cummins Natural Gas Gensets & CHPs (50Hz, 1500rpm)"],
    ["ettes-power", 176, "| EC-30N6 | 30 | 45 | 4BTA3.9-G | 45 | 4.L | 3.9 | 32.5% | 48.7% | 81.2% |", "| Models List of Cummins Natural Gas Gensets & CHPs (60Hz, 1800rpm)"],
    ["ettes-power", 176, "| EJ-300N5 | 300 | 375 | JC15DT | 350 | 6.L | 15 | 37.2% | 46.5% | 83.1% |", "| Models List of CNPC Natural Gas Gensets & CHPs (50Hz, 1000rpm)"],
    ["ettes-power", 176, "| EJ-300N6 | 300 | 375 | JC15DT | 350 | 6.L | 15 | 37.2% | 46.5% | 83.1% |", "| Models List of CNPC Natural Gas Gensets & CHPs (60Hz, 1200rpm)"],
    ["ettes-power", 176, "| ☆EM-35N5 | 35 | / | E0834E312 | 37 | 4.L | 4.6 | 32.0% | / | / | TBA |", "| MAN Natural Gas Gensets & CHPs (50Hz, 1500rpm)"],
    ["ettes-power", 176, "| EM-50N6 | 50 | 79 | E0834E302 | 62 | 4.L | 4.6 | 34.0% | 49.0% | 83.0% | TBA", "| MAN Natural Gas Gensets & CHPs (60Hz, 1800rpm)"],
    ["ettes-power", 176, "| ※EW-400N5 | 400 | 404 | TCG3016V08/ CG132-8 | 436 | 8.V | 17.5 | 43.1% | 43.6% | 86.7% | TBA", "| MWM Natural Gas Gensets & CHP (50Hz, 1500rpm)"],
    ["ettes-power", 176, "| ※EW-400N6 | 400 | 427 | TCG3016V08/ CG132-V8 | 436 | 8.V | 17.5 | 42.1% | 45.0% | 87.1% | TBA", "| MWM Natural Gas Gensets & CHP (60Hz, 1800rpm)"],
    ["ettes-power", 178, "| EC-24B5 | 24 | 35 | 4BTA3.9-G | 37 | 4.L | 3.9 | 32.4% | 48.3% | 80.7% |", "| Model List of Cummins Biogas Gensets & CHPs (50Hz, 1500rpm)"],
    ["ettes-power", 178, "| EC-24B6 | 24 | 35 | 4BTA3.9-G | 37 | 4.L | 3.9 | 32.4% | 48.3% | 80.7% |", "| Model List of Cummins Biogas Gensets & CHPs (60Hz, 1800rpm)"],
    ["ettes-power", 178, "| EM-66B5 | 66 | 93 | E0834LE302 | 68 | 4.L | 4.6 | 36.5% | 45.0% | 81.5% |", "| Models List of MAN Biogas Gensets & CHPs (50Hz, 1500rpm)"],
    ["ettes-power", 178, "| EM-66B6 | 66 | 93 | E0834LE302 | 68 | 4.L | 4.6 | 36.5% | 45.0% | 81.5% |", "| Models List of MAN Biogas Gensets & CHPs (60Hz, 1800rpm)"],
    ["ettes-power", 178, "| ※ EW-400B5 | 400 | 394 | TCG3016V8/CG132-8 | 436 | 8.V | 17.5 | 42.8% | 42.2% | 85.0% |", "| Models List of MWM Biogas Gensets & CHP (50Hz, 1500rpm)"],
    ["ettes-power", 178, "| ※ EW-400B6 | 400 | 414 | TCG3016V8/CG132-8 | 436 | 8.V | 17.5 | 42.8% | 42.2% | 85.0% |", "| Models List of MWM Biogas Gensets & CHP (60Hz, 1800rpm)"],
    ["ettes-power", 186, "| EM-420M5 | 420 | 525 | 5L 16/24 | 450/603 | 5.L | 24.0 | 4151x1390x2354 | 9500 |", "| Models List of MAN HFO/Diesel Marine Gensets (50Hz, 1000rpm)"],
    ["ettes-power", 186, "| EM-470M5 | 470 | 588 | 5L 16/24 | 500/670 | 5.L | 24.0 | 4151x1390x2354 | 9500 |", "| Models List of MAN HFO/Dieses Marine Gensets (60Hz, 1200 rpm & 900rpm)"],
  ];
  const captionOf = (s, t) => { const r0 = String(t.rows?.[0] ?? "").trim(); const x = TABLE_CAPTIONS.find((e) => e[0] === s.id && e[1] === +t.n && e[2] === r0); return x ? x[3] : ""; };
  // A row written word for word in a table captioned 50 Hz AND in a table captioned 60 Hz of the same page (walter-yangzhou n102 / n106 /
  // n107 "| WET-P1375 | 1375 | 1250 | Perkins | 4012-46TWG2A | …", ettes-power n143 / n186; web-dot-5 PR 1): the page says both, so the
  // caption gives that row no frequency (it stays as the header / title say, here none) instead of two records at 50 and 60 Hz.
  // Only the suppliers listed (CAPTION_BOTH_IDS): mecca-power n151 writes "Dual Frequency Engine" over both tables, its rows stay as before.
  const CAPTION_BOTH_IDS = ["walter-yangzhou", "ettes-power"];
  // Caption over page title (Khoa duyệt 13/12/2026 "theo bảng", soát #1568): minsun-motor n109 is named "50Hz SDEC Shangchai Diesel
  // Generator…" but its second table sits under the heading "60Hz SDEC Diesel Generator Specifications" and the caption "| SDEC SHANGCHAI
  // DIESEL GENERATOR SET QUOTATION (60Hz)": that table is 60 Hz. An explicit list [supplier, n, the saved FIRST row word for word]; elsewhere
  // a caption that disagrees with the title / header still leaves the table without a frequency.
  const CAPTION_WINS = [["minsun-motor", 109, "| GF-S20 | 20 | 16 | 4Z2.3-G12 | SY-A 184ES"]];
  const captionWins = (s, t) => { const r0 = String(t.rows?.[0] ?? "").trim(); return CAPTION_WINS.some((e) => e[0] === s.id && e[1] === +t.n && e[2] === r0) && !!captionOf(s, t); };
  const captionBoth = (s, t, line) => {
    if (!CAPTION_BOTH_IDS.includes(s.id)) return false;
    const hz = (c) => (/\b50\s*hz\b/i.test(c) ? 50 : /\b60\s*hz\b/i.test(c) ? 60 : null);
    const mine = hz(captionOf(s, t)), row = String(line ?? "").trim();
    if (mine == null) return false;
    return (s.specTables || []).some((u) => u !== t && +u.n === +t.n && (u.rows || []).some((r) => String(r).trim() === row) && hz(captionOf(s, u)) === 110 - mine);
  };
  // mecca-power records still without a frequency (mecca-freq-532, Khoa 25/11/2026: "tìm cùng mã trong hệ thống / internet, có thì lấy tần số, không
  // có thì để trống"). An explicit list "n|genset|[prime kVA, kW, standby kVA, kW]|Hz": the SAME code with the SAME power appears in other mecca
  // records whose frequency is stated (catalog page named "(50Hz)" / "(60Hz)", or a TABLE_CAPTIONS line) and all of them give ONE frequency. Evidence
  // per entry in suppliers/mecca-freq-532.json; test mecca-freq-532 checks both. Same code + power at 50 AND 60 Hz, other power, no other record: blank.
  const MECCA_FREQ = [
    "103|MC124D|[113,90,124,99]|50",
    "103|MC138D|[125,100,138,110]|60",
    "103|MC176D|[160,128,176,141]|50",
    "103|MC184D|[168,134,184,147]|60",
    "103|MC198D|[180,144,198,158]|50",
    "103|MC22D|[20,16,22,18]|50",
    "103|MC231D|[210,168,231,185]|60",
    "103|MC303D|[275,220,303,242]|50",
    "103|MC33D|[30,24,33,26]|50",
    "103|MC344D|[313,250,344,275]|50",
    "103|MC385D|[350,280,385,308]|50",
    "103|MC39D|[35,28,39,31]|60",
    "103|MC400D|[363,290,399,319]|60",
    "103|MC481D|[438,350,481,385]|50",
    "103|MC495D|[450,360,495,396]|50",
    "103|MC500D|[450,360,495,396]|60",
    "103|MC523D|[475,380,523,418]|50",
    "103|MC605D|[550,440,605,484]|50",
    "103|MC619D|[563,450,619,495]|50",
    "103|MC83D|[75,60,83,66]|50",
    "103|MC88D|[80,64,88,70]|60",
    "103|MC99D|[90,72,99,79]|50",
    "104|MC1500P|[1350,1080,1500,1200]|50",
    "104|MC1650P|[1500,1200,1650,1320]|50",
    "104|MC220P|[200,160,220,176]|50",
    "104|MC2500P|[2250,1800,2500,2000]|50",
    "104|MC250P|[225,180,250,200]|50",
    "104|MC275P|[250,200,275,220]|50",
    "104|MC550P|[500,400,550,440]|60",
    "104|MC688P|[625,500,688,550]|60",
    "104|MC825P|[750,600,825,660]|50",
    "110|MC110YC|[100,80,110,88]|60",
    "110|MC165YC|[150,120,165,132]|50",
    "110|MC2750YC|[2500,2000,2750,2200]|60",
    "110|MC550YC|[500,400,550,440]|50",
    "110|MC66YC|[60,48,66,53]|50",
    "110|MC88YC|[80,64,88,70]|50",
    "113|MC165D|[150,120,165,132]|50",
    "113|MC186D|[168,134,186,148]|50",
    "113|MC313D|[275,220,313,250]|50",
    "113|MC330D|[300,240,330,264]|50",
    "113|MC335D|[313,250,335,268]|60",
    "113|MC388D|[350,280,388,310]|60",
    "113|MC406D|[365,292,406,324]|50",
    "113|MC450D|[400,320,450,360]|60",
    "113|MC575D|[520,416,575,460]|60",
    "113|MC625D|[565,450,625,500]|50",
    "113|MC625D|[563,450,625,500]|60",
    "113|MC688D|[625,500,688,550]|60",
    "113|MC700D|[625,500,700,560]|50",
    "113|MC875D|[785,628,875,700]|60",
    "113|MC935D|[850,680,935,748]|60",
    "134|MC1320C|[1200,960,1320,1056]|60",
    "134|MC1375C|[1250,1000,1375,1100]|50",
    "134|MC1513C|[1375,1100,1513,1210]|50",
    "134|MC1650C|[1500,1200,1650,1320]|50",
    "134|MC2063C|[1875,1500,2063,1650]|60",
    "134|MC2750C|[2500,2000,2750,2200]|50",
    "134|MC500C|[450,360,495,396]|60",
    "134|MC715C|[650,520,715,572]|50",
    "134|MC825C|[750,600,825,660]|50",
    "134|MC880C|[800,640,880,704]|50",
    "182|MC1100M|[1000,800,1100,880]|50",
    "182|MC1250M|[1138,910,1250,1000]|50",
    "182|MC1375M|[1250,1000,1375,1100]|50",
    "182|MC1500M|[1375,1100,1500,1200]|50",
    "182|MC2000M|[1819,1455,2000,1600]|60",
    "182|MC2200M|[2000,1600,2200,1760]|60",
    "182|MC2750M|[2500,2000,2750,2200]|50",
    "182|MC2875M|[2625,2100,2875,2300]|60",
    "182|MC3125M|[2875,2300,3125,2500]|60",
    "182|MC3300M|[3000,2400,3300,2640]|50",
    "182|MC4000M|[3637.5,2910,4000,3200]|60",
    "182|MC880M|[800,640,880,704]|50",
    "5001|MC138D|[125,100,138,110]|60",
    "5001|MC303D|[275,220,303,242]|50",
    "5001|MC330D|[300,240,330,264]|50",
    "5001|MC385D|[350,280,385,308]|50",
  ];
  const meccaFreq = (s, out) => {
    if (s.id !== "mecca-power") return out;
    const m = new Map(MECCA_FREQ.map((x) => { const [n, g, p, f] = x.split("|"); return [`${n}|${g}|${p}`, +f]; }));
    const pk = (p) => JSON.stringify([p?.prime?.kVA ?? null, p?.prime?.kW ?? null, p?.standby?.kVA ?? null, p?.standby?.kW ?? null]);
    for (const r of out) if (r.freq == null && r.kind === "engine" && r.genset) { const f = m.get(`${r.n}|${r.genset}|${pk(r.power)}`); if (f) r.freq = f; }
    return out;
  };
  // Loose alternator and engine tables (bang-roi-29, chủ dự án 21/11/2026: "đọc cả 29 thành bản ghi đầu phát / động cơ"):
  // an alternator maker's range table, or an engine table, on a page of its own (dau-vao-bang-roi/29-bang.md, lớp A / E).
  // An explicit list checked by hand row by row, NOT a rule: supplier + n + the FIRST header line word for word (a re-crawl
  // that changes it lapses the entry, noted). Each entry names its cells (cellsOf of the row, after `lead` is dropped):
  //   kind: "alternator" | "engine"; rows: [first, last] row indexes read (a page holding two tables in one: keliang
  //     n108 / n124 rows 0–11 are an OCR'd size drawing, the figures come again, clean, below); code: the model a row must
  //     have (a garbled code like "STO7.5" / "7ZH-180AA4-7H", a repeated header line, "ST-7.5/8" two models: left out, noted).
  //   out (alternator): one record per entry { level, freq | freqCell, kW, kVA, pair }: cell indexes; kW and kVA of one
  //     record must fit (fitPair) and kW ≤ kVA, else the record is left out (noted). No kVA cell → kW only (single phase,
  //     a table giving kW only). `rated` = the maker's "Output" / "Rated power" (as ALT_TABLES); the level is prime /
  //     standby only where the header says so (nenjo "常用 Prime power" / "备用 Standby power", xinhengxin n118 "Prime").
  //   specs (engine): [key, cell, label as the source writes it]; a value not of the key's shape is left out.
  //   scope "supplier": the alternator is keyed `supplierId|keyOf(model)` in build(), so it never joins another supplier's
  //     record of the same name: "STC-10", "ST-5", "TFW2-…", "TZH-…" are series names many Chinese factories use for
  //     different machines (62 STC / ST keys already exist from 3 other suppliers). Only jet-power "JET…" and longkai
  //     "LK…" (the supplier's own code, every existing record of the key is that supplier's) and the engines (an engine
  //     maker's model: SDEC SC…, Cummins …-GM…, Changchai ZS…) join the common key.
  //   nameKw (nenjo): the model's number is its 50 Hz prime kW ("HJI-6.5 | 6.5"); a row where it is not ("HJI-1420 | 1520")
  //     is left out (which of the two is wrong is not known).
  // A model written twice in one table with other figures (lanzhou "TZH-280S4-TH" 90 / 100 kW, nenjo "HJI-200") is left
  // out both times (which row is right is not known); twice with the same figures is read twice (zhengdian variants).
  // Not read: longkai n113 rows 56–111 (the voltages 208/416…240/480 V, no frequency written), xinhengxin n108 "Rate
  // Capacity （KW）" (kVA figures under a kW title), weights / sizes / currents (genset-scope keys: they would show as the
  // set's), torque, rise-power n131 cylinders / displacement (all 20 SDEC keys already carry rise-power's and ≥ 12 other
  // suppliers' votes; "25.8" for SC27G755D2 / SC27G830D2 against 26.6 of 16 suppliers).
  const LOOSE_TABLES = (() => {
    const kw = (cell, level = "rated") => [{ level, kW: cell }];
    const two = (kW1, kVA1, kW2, kVA2, level = "rated") => [{ level, freq: 50, kW: kW1, kVA: kVA1 }, { level, freq: 60, kW: kW2, kVA: kVA2 }];
    const NJ = (n) => ({ supplierId: "nenjo-generator", n, kind: "alternator", scope: "supplier", header: "| High base | ModeL | KW | KW", lead: /中心高/, cells: [5], code: /^HJI-\d+(\.\d+)?$/, nameKw: true,
      out: [{ level: "prime", freq: 50, kW: 1 }, { level: "standby", freq: 50, kW: 2 }, { level: "prime", freq: 60, kW: 3 }, { level: "standby", freq: 60, kW: 4 }] });
    const SF = (n, header) => ({ supplierId: "shengfeng-fuan", n, kind: "alternator", scope: "supplier", header, cells: [5], code: /^TFW2-\d+$/, out: [{ level: "rated", kW: 1, kVA: 2 }] });
    const PL = (n) => ({ supplierId: "penlucky", n, kind: "engine", header: "| Model | Rated power output (kW@RPM) | Peak torque (N.m@RPM) | Cylinders | Displacement (L) | Aspiration", cells: [6],
      specs: [["engPower", 1, "Rated power output (kW@RPM)"], ["cyl", 3, "Cylinders"], ["disp", 4, "Displacement (L)"]] });
    const KJ = (n) => ({ supplierId: "kangjin-power", n, kind: "engine", header: "| | Model | Rated Power (kW@rpm) | Max Torque (N·m@rpm)", cells: [3], specs: [["engPower", 1, "Rated Power (kW@rpm)"]] });
    return [
      { supplierId: "eastern-lion-fuan", n: 154, kind: "alternator", scope: "supplier", header: "| | Model | 50Hz Output (kW) | 50Hz Output (kVA) | 60Hz Output (kW) | 60Hz Output (kVA)", cells: [5], code: /^(STC|TZH)-\d+$/, out: two(1, 2, 3, 4) },
      { supplierId: "gordon-power", n: 117, kind: "alternator", scope: "supplier", header: "| Model | Output | Current | Pole | Frq. | Speed", cells: [7], code: /^STC?-\d+(\.\d+)?$/, out: [{ level: "rated", kW: 1, kVA: 2, freqCell: 5 }] },
      { supplierId: "jet-power", n: 119, kind: "alternator", header: "| MODEL | 3-PHASE 50Hz /380V-440V | 3-PHASE 60Hz / 416V-480V | PACKAGE | WEIGHT", cells: [7], code: /^JET\d{3}[A-Z]{1,2}\d?$/, out: two(2, 1, 4, 3) },
      { supplierId: "keliang-fuan", n: 108, kind: "alternator", scope: "supplier", header: "| Model | Output | Installing dimensions | External dimensions", rows: [13, 24], code: /^STC-\d+(\.\d+)?$/, out: [{ level: "rated", kW: 1, kVA: 2 }] },
      { supplierId: "keliang-fuan", n: 124, kind: "alternator", scope: "supplier", header: "| Model | Output (kW) | Installing Dimensions | External Dimensions", rows: [9, 18], code: /^ST-\d+(\.\d+)?$/, out: kw(1) },
      { supplierId: "landtop-fuzhou", n: 114, kind: "alternator", scope: "supplier", header: "| Model | Rated Output (KW) | Current (A) | Voltage (V) | Rated Speed (r/min) | Frequency (Hz) | N,W (kg) | G.W (kg) | Size(cm) | 20″ PCS", cells: [8, 12], code: /^ST-\d+(\.\d+)?$/, out: kw(1) },
      { supplierId: "landtop-fuzhou", n: 115, kind: "alternator", scope: "supplier", header: "| Model | Rated Output (KW) | Rated Capacity (Kva) | Rated Current (A) | Rated Speed (r/min) | Rated Voltage (V) | Frequency (Hz) | N,W (kg) | G.W (kg) | Size(cm) | 20″ PCS", cells: [8, 11], code: /^STC-\d+(\.\d+)?$/, out: [{ level: "rated", kW: 1, kVA: 2 }] },
      { supplierId: "lanzhou-electric", n: 102, kind: "alternator", scope: "supplier", header: "| 型号 | 额定容量 KVA | 额定功率 KW | 额定电流 A | 额定转速 r/min | 效率 % | 重量 kg | 最大功率 KW | 型号 | 额定容量 KVA", cells: [8], code: /^TZH-\d{3}[A-Z]{1,2}\d-TH$/, out: [{ level: "rated", kW: 2, kVA: 1 }] },
      { supplierId: "longkai-power", n: 113, kind: "alternator", header: "| Model | KW/3PH/50Hz | 1PH/50Hz | Dimension(cm) | Weight(kg) | PDF", rows: [1, 55], cells: [7], code: /^LK\d{3}[A-Z]{1,2}(\/S)?$/, out: [{ level: "rated", freq: 50, kW: 2 }] },
      NJ(101), NJ(111),
      { supplierId: "shengfeng-fuan", n: 104, kind: "alternator", scope: "supplier", header: "| 型号 | 额定功率 (kW) | 额定容量 (kVA) | 额定电流 (A) | 功率因数 (cos&Phi;) | 额定转速 (r/min)", cells: [4, 6], code: /^STC-\d+(\.\d+)?$/, out: [{ level: "rated", kW: 1, kVA: 2 }] },
      SF(106, "| 型号 | 额定功率 (KW) | 额定功率 (KVA) | 频率 (HZ) | 电压 (v)"), SF(111, "| Model | Rated Power (KW) | Rated Capacity (KVA) | Fre. (HZ) | Voltage (v)"),
      { supplierId: "xinhengxin-fujian", n: 108, kind: "alternator", scope: "supplier", header: "| MODEL | Rate Power （KW） | Rate Capacity （KW） | Fre. (Hz) | Voltage (V)", cells: [5], code: /^XHX-\d+(\.\d+)?$/, out: kw(1) },
      { supplierId: "xinhengxin-fujian", n: 110, kind: "alternator", scope: "supplier", header: "| Model | Output | Current(A) | Voltage(V) | Rated P.F | No.of poles | Speed(r.p.m) | Volt.regulation", cells: [7, 11], code: /^ST-\d+(\.\d+)?$/, out: kw(1) },
      { supplierId: "xinhengxin-fujian", n: 118, kind: "alternator", scope: "supplier", header: "| Model | Prime | Voltage | Current | No.of pole | Speed | Volt.regulation", cells: [6, 8], code: /^STC-\d+(\.\d+)?$/, out: [{ level: "prime", kW: 1, kVA: 2 }] },
      { supplierId: "yihua-fujian", n: 105, kind: "alternator", scope: "supplier", header: "| Model | Rated Power (KW/KVA) | Rated Volt(V) | Rated Curr. (A) | Rated Speed (r/min) | Frequency (Hz) | Max.directly-starting Motor (kW)", cells: [7], code: /^TFX-\d+$/, out: [{ level: "rated", pair: 1, freqCell: 5 }] },
      { supplierId: "yingtai-jiangsu", n: 115, kind: "alternator", scope: "supplier", header: "| 型号 | 容量KVA | 功率KW | 电压V | 电流A | 相数 | 频率HZ | 防护等级IP | 绝缘等级 | 调压率%", cells: [10], code: /^(STC\d+(\.\d+)?|ST-\d+)$/, out: [{ level: "rated", kW: 2, kVA: 1, freqCell: 6 }] },
      { supplierId: "yingtai-jiangsu", n: 116, kind: "alternator", scope: "supplier", header: "| 型号 | 容量KVA | 功率KW | 电压V | 电流A | 相数 | 频率HZ | 防护等级IP | 绝缘等级 | 调压率%", cells: [10], code: /^YTW\d+(\.\d+)?$/, out: [{ level: "rated", kW: 2, kVA: 1, freqCell: 6 }] },
      KJ(101), KJ(102), PL(116), PL(119), PL(120),
      { supplierId: "rise-power", n: 131, kind: "engine", header: "| Model | Standby Power(kW) | Cylinders | Displacement (L) | Fuel Consumption(L/h) | Oil Consumption(g/kWh) | Lube Capacity(L) | Coolant Capacity(L) | Dimensions", cells: [10], specs: [["engPower", 1, "Standby Power(kW)"]] },
      { supplierId: "zhengdian-zhengzhou", n: 103, kind: "engine", header: "| 产品型号 | 规格 | 功率 KW | 转速 r/min", cells: [4], code: /^Z[SL]\d{3,4}[A-Z\d]*$/, specs: [["engPower", 2, "功率 KW"], ["speed", 3, "转速 r/min"]] },
    ].map((x) => ({ checked: "21/11/2026", ...x }));
  })();
  // The records of one LOOSE_TABLES table (raw rows of the stored table, as ENGINE_TABLES).
  function looseRows(s, x, t, ti, note) {
    const out = [], title = String(t.title || ""), rows = t.rows || [];
    const base = { supplierId: s.id, n: t.n, table: ti, title, header: t.header || [], genset: null, other: null };
    const tEng = brandIn(title.split(/\s[|–-]\s|\|/)[0], ENGINE_BRANDS);
    const cellsAt = (line) => { const c = cellsOf(line); if (x.lead && x.lead.test(c[0] || "")) c.shift(); return c; };
    const fig = (c) => { const v = String(c ?? "").trim(); return /^\d+(\.\d+)?$/.test(v) && +v > 0 ? +v : null; };
    const read = (line) => {
      const cells = cellsAt(line), model = String(cells[0] ?? "").trim();
      if (x.cells && !x.cells.includes(cells.length)) return { bad: "dòng không đúng bố cục cột của bảng" };
      if (x.code ? !x.code.test(model) : !isCode(model)) return { bad: "dòng không có model đọc được" };
      if (x.kind === "engine") {
        const specs = [];
        for (const [key, i, label] of x.specs) { const v = String(cells[i] ?? "").trim(); if (v && SPEC[key].ok.test(v)) specs.push({ key, label, value: v }); }
        return { model, specs, sig: specs.map((p) => `${p.key}=${p.value}`).join(";") };
      }
      if (x.nameKw && fig(cells[1]) !== +model.replace(/^\D+/, "")) return { bad: "số trong model khác công suất 50 Hz của dòng" };
      const recs = [];
      for (const o of x.out) {
        let kW = null, kVA = null;
        if (o.pair != null) { const p = String(cells[o.pair] ?? "").trim().split(/\s*\/\s*/); if (p.length === 2) { kW = fig(p[0]); kVA = fig(p[1]); } if (kW == null || kVA == null) { recs.push({ bad: String(cells[o.pair] ?? "") }); continue; } }
        else { kW = fig(cells[o.kW]); kVA = o.kVA != null ? fig(cells[o.kVA]) : null; if (kW == null || (o.kVA != null && kVA == null)) { recs.push({ bad: `${cells[o.kW] ?? ""} / ${o.kVA != null ? cells[o.kVA] ?? "" : ""}`, skip: o.level === "standby" }); continue; } }
        if (kVA != null && (kW > kVA || !fitPair(kVA, kW))) { recs.push({ bad: `${kW} kW / ${kVA} kVA` }); continue; }
        let freq = o.freq || null;
        if (o.freqCell != null) { const m = String(cells[o.freqCell] ?? "").trim().match(/^(50|60)\s*(?:hz)?$/i); freq = m ? +m[1] : null; }
        recs.push({ level: o.level, freq, p: kVA != null ? { kW, kVA } : { kW } });
      }
      return { model, recs, sig: JSON.stringify(recs) };
    };
    const [r0, r1] = x.rows || [0, rows.length - 1];
    const got = rows.map((line, ri) => (ri < r0 || ri > r1 ? null : read(line)));
    // The same model twice with other figures, or two models that keyOf makes one ("STC-7.5" / "STC-75", "HJI-12.8" /
    // "HJI-128": the dot is dropped) with other figures: neither row (they would join one record in build()).
    const sigs = new Map(), names = new Map();
    got.forEach((g) => { if (g && !g.bad) { const k = keyOf(g.model); sigs.set(k, [...(sigs.get(k) || []), g.sig]); names.set(k, new Set([...(names.get(k) || []), g.model.toUpperCase()])); } });
    got.forEach((g, ri) => {
      if (!g) return;
      const line = rows[ri];
      if (g.bad) { note(ri, g.bad, line); return; }
      if (new Set(sigs.get(keyOf(g.model))).size > 1) { note(ri, names.get(keyOf(g.model)).size > 1 ? "hai model trùng khoá (keyOf bỏ dấu chấm), số khác nhau: không đọc" : "model ghi hai lần với số khác nhau: không đọc", line); return; }
      const keyScope = x.scope === "supplier" ? { keyScope: "supplier" } : {};
      if (x.kind === "engine") {
        const makes = [];
        if (tEng.length === 1) addMake(makes, tEng[0], "tên trang");
        out.push({ ...base, row: ri, line, kind: "engine", model: g.model, power: null, freq: null, specs: g.specs, makes });
        return;
      }
      // One record per frequency; the levels of one frequency go into one record.
      const byFreq = new Map();
      for (const r of g.recs) {
        if (r.bad != null) { if (!r.skip) note(ri, "công suất đầu phát không đọc được", r.bad); continue; }
        const k = r.freq || 0;
        if (!byFreq.has(k)) byFreq.set(k, {});
        byFreq.get(k)[r.level] = r.p;
      }
      for (const [f, power] of byFreq) {
        if (power.prime && power.standby && power.prime.kW > power.standby.kW) { note(ri, "prime lớn hơn standby: để trống cả hai", line); continue; }
        out.push({ ...base, ...keyScope, row: ri, line, kind: "alternator", model: g.model, power, freq: f || null, specs: [], makes: [], own: true });
      }
    });
    return out;
  }
  // Product catalogues of many sets printed as position tables (pdf-edge, Khoa duyệt 13/12/2026; suppliers/pdf-catalog.mjs saves
  // sources/<id>/1001+ as pdftotext -table gives them and stores the table lines word for word, runs of spaces kept). An explicit
  // list by supplier + title; the general readings never see these tables. Layouts:
  //   elcos "set" (GE.SS, GE.TLC, GMV.BF): set | four powers | make | engine code | cooling | stage | governor | size | weight | …
  //     The four powers are, as the column icons say ("LTP kVA" over 50 HZ / 60 HZ, "PRP kVA" over 50 HZ / 60 HZ: the icons are
  //     drawings on the SS and GMV pages, seen on the rendered pages; not in the text), standby 50, standby 60, prime 50, prime 60.
  //     "26,5" is a decimal comma. A row printed with empty cells instead of "-" is placed by the columns of its header line.
  //     60 Hz powers: a record of their own (freq 60), no figure but the power (the others are not said to be the 60 Hz set's).
  //     Not read: governor letter M / E and cooling "W50°" (no legend), switch amps, the 48 VDC sets of TLC (another table).
  //   elcos "echo": portable sets, no level written ("rated"), no frequency (3000-3600 RPM, 50/60HZ): …M A. = single-phase set
  //     (1P column), …T A. = three-phase set (3P column; the 1P figure beside it is "not to be taken simultaneously"). A row whose
  //     engine cell is no code ("Honda | 270") or contradicts its own displacement (GX 390 with 628, 389 elsewhere) is not read.
  //   marathon-generators "alt": generator | continuous NEMA B / F / H | standby NEMA F / H, kW at 60 Hz: rated = continuous NEMA H
  //     (125 °C), standby = NEMA H (150 °C); "N/A" (Class F designs) → no record. Trailing "j" is the catalogue's footnote mark.
  const CATALOG_FORMATS = [
    { supplierId: "elcos", format: "set", title: /^GE\.SS |^GE\.TLC |^GMV\.BF /, code: /^(?:GE|GMV)\.[A-Z0-9]+\.[\d/\\]+\.(?:SS|TLC|BF)$/ },
    { supplierId: "elcos", format: "echo", title: /^GE\.ECHO / },
    { supplierId: "marathon-generators", format: "alt", title: /^Marathon 60 Hz / },
  ];
  const catalogFormatOf = (s, t) => CATALOG_FORMATS.find((x) => x.supplierId === s.id && isSheetNo(+t.n) && x.title.test(String(t.title || "").trim())) || null;
  function catalogRecords(s, x, t, ti, note) {
    const out = [], title = String(t.title || ""), base = { supplierId: s.id, n: t.n, table: ti, title, header: t.header || [] };
    const fig = (c) => { const m = String(c ?? "").trim().match(/^(\d+)(?:,(\d))?$/); return m ? Number(m[2] ? `${m[1]}.${m[2]}` : m[1]) : null; };
    const plain = (v) => (/^\d+(?:\.\d+)?$/.test(v || "") ? Number(v) : null);
    const spec = (key, label, value, unitCell) => (value != null && SPEC[key].ok.test(value) ? [{ key, label, value, ...(unitCell ? { unitCell } : {}) }] : []);
    const engine = (ri, line, genset, make, code, power, freq, specs) => {
      const makes = [], b = brandIn(make, ENGINE_BRANDS);
      if (b.length === 1) addMake(makes, b[0], "dòng bảng");
      return { ...base, row: ri, line, kind: "engine", model: code.replace(/\s+/g, " "), genset, power, freq, specs, makes, other: null };
    };
    const hzAt = [...String((t.header || []).find((l) => /50 HZ +60 HZ +50 HZ +60 HZ/.test(l)) || "").matchAll(/[56]0 HZ/g)].map((m) => m.index);
    (t.rows || []).forEach((line, ri) => {
      if (x.format === "alt") {
        const c = String(line).trim().split(/\s+/), m = c[0].match(/^(\d{3,4}[A-Z]{3}\d{4,5})j?$/);
        if (!m) return;
        if (c.length !== 6) { note(ri, "bảng catalog: dòng sai số ô", line); return; }
        const kW = plain(c[3]), st = plain(c[5]);
        if (!kW) { note(ri, "bảng catalog: không ghi công suất liên tục NEMA H", line); return; }
        out.push({ ...base, row: ri, line, kind: "alternator", model: m[1], genset: null, power: { rated: { kW }, ...(st && st >= kW ? { standby: { kW: st } } : {}) }, freq: 60, specs: [], makes: [{ name: "Marathon", via: "hãng sản xuất" }], other: null, own: true });
        return;
      }
      if (x.format === "echo") {
        const m = String(line).trim().match(/^(GE i?ECHO \d{3} [HYK] [BD]([MT]) A[SE])\s+([\d,]+)\s?\*?\s+([\d,]+)\s+([\d,]+|-)\s+([\d,]+|-)\s+(\d+)\s+(Honda|Yanmar|Kohler)\s+(.+?)\s+(\d{3})\s+\d[LV]\s+(\d+)\s+([\d,]+)\s+(\d{2})\s+(\d+\s+x\s+\d+\s+x\s+\d+)\s+(\d+)\s+[123]$/);
        if (!m) { if (/^\s*GE i?ECHO \d{3}/.test(line)) note(ri, "bảng catalog: dòng không đúng bố cục cột", line); return; }
        const code = m[9].replace(/\s+/g, " ");
        if (!/[A-Z]/.test(code) || (code === "GX 390" && m[10] !== "389")) { note(ri, "bảng catalog: ô động cơ không phải mã hoặc trái dung tích của chính dòng", line); return; }
        const kVA = fig(m[2] === "M" ? m[3] : m[5]), kW = fig(m[2] === "M" ? m[4] : m[6]);
        if (!kVA || !kW || !fitPair(kVA, kW)) { note(ri, "bảng catalog: kW / kVA không khớp một tổ máy", line); return; }
        out.push(engine(ri, line, m[1], m[8], code, { rated: { kVA, kW } }, null, [...spec("tank", "TANK lt", m[11], "lt"), ...spec("noise", "dBA NOISE@7m", m[13]),
          ...spec("dims", "CM DIMENSIONS - L X W X H", m[14].replace(/\s+/g, " "), "cm"), ...spec("weight", "WEIGHT kg", m[15])]));
        return;
      }
      const c = String(line).trim().replace(/Stage\s+(?=\S)/, "Stage ").replace(/No\s+Tank/i, "No Tank").split(/\s{2,}/);
      if (!x.code.test(c[0])) return;
      const ci = c.findIndex((v) => /^(?:W\d+°|Oil|Air)$/.test(v)), num4 = c.slice(1, ci - 2);
      if (ci < 4 || !/^Stage \d[AB]?$/.test(c[ci + 1] || "") || !/^[ME]$/.test(c[ci + 2] || "") || !/^\d+x\d+x\d+$/.test(c[ci + 3] || "")) { note(ri, "bảng catalog: dòng không đúng bố cục cột", line); return; }
      let p = num4;
      if (p.length !== 4) {
        // Empty cells: each figure goes to the nearest "50 HZ" / "60 HZ" of the header line (both lines as printed).
        p = ["-", "-", "-", "-"];
        const end = line.indexOf(c[ci - 2]);
        for (const m of line.slice(0, end).matchAll(/(?<=\s)(?:[\d,]+|-)(?=\s)/g)) if (hzAt.length === 4) p[hzAt.map((h, i) => [Math.abs(h - m.index), i]).sort((a, b) => a[0] - b[0])[0][1]] = m[0];
        note(ri, "bảng catalog: dòng trống ô công suất, đặt theo vị trí cột", p.join(" | "));
      }
      const [s50, s60, p50, p60] = p.map(fig), code = c[ci - 1];
      if (!/^[A-Z0-9][A-Z0-9.\-/]*(?: [A-Z0-9][A-Z0-9.\-/]*){0,3}$/.test(code) || !/\d/.test(code)) { note(ri, "bảng catalog: không đọc được model động cơ", code); return; }
      const level = (sb, pr) => {
        if (sb && pr && pr > sb) { note(ri, "prime lớn hơn standby: để trống cả hai", line); return null; }
        return sb || pr ? { ...(pr ? { prime: { kVA: pr } } : {}), ...(sb ? { standby: { kVA: sb } } : {}) } : null;
      };
      const L = /^GE\.SS /.test(title) ? { dims: "CM L X L X H", weight: "POIDS kg", tank: "RÉSERVOIR lt", noise: "dBA PRESSION ACOUSTIQUE @ 7 m" }
        : { dims: "CM L X W X H", weight: "WEIGHT kg", tank: "TANK lt", noise: "dBA NOISE @ 7 m" };
      const bf = /^GMV\.BF /.test(title);
      const specs = [...spec("emission", "STAGE", c[ci + 1] === "Stage 0" ? null : c[ci + 1]), ...spec("dims", L.dims, c[ci + 3], "cm"), ...spec("weight", L.weight, c[ci + 4]),
        ...spec("tank", L.tank, /^\d+$/.test(c[ci + 5] || "") ? c[ci + 5] : null, "lt"), ...(bf ? [] : spec("noise", L.noise, /^\d{2}$/.test(c[ci + 7] || "") ? c[ci + 7] : null))];
      // The build: the SS pages name the range "SuperSilent … Super soundproofed Canopy", TLC "Super Silent galvanized canopy".
      if (!bf) for (const sp of specs) if (ENC_KEYS.has(sp.key)) sp.build = "enclosed";
      out.push(engine(ri, line, c[0], c[ci - 2], code, level(s50, p50), 50, specs));
      const p2 = level(s60, p60);
      if (p2) out.push(engine(ri, line, c[0], c[ci - 2], code, p2, 60, []));
    });
    return out;
  }
  // Datasheets of ONE genset whose layout the label reading does not follow (gp-cgm-datasheet, Khoa 07/12/2026 "cào tất cả
  // datasheet của green-power và cgm"; điều phối 08/12/2026: bộ đọc riêng cho hai mẫu tờ). An explicit list by supplier and
  // title, NOT a rule: suppliers/sheet-datasheets.mjs saves each sheet (sources/<id>/1001+) and stores, word for word, only the
  // lines `pick` keeps; fromSupplier reads those lines again with the same `pick` (the stored rows are a sub-list of the
  // sheet in its order, so `pick` gives the same reading on both).
  //   green-power-generators (Italian / English / French / Spanish sheet "GP280-SCANIA-ST-0.pdf"): the genset line "| GP280 A/S |
  //     GP280 S/S" (open version first; the summary tables name the set so), "| PRP | PRP | PRP | PRP | 250 kVA" (the 50Hz column:
  //     the line above names "| 50Hz | 60Hz"), the engine's make and model on the two lines after "| Constructeur et modèle |
  //     Costructor y tipo" under "| MOTORE | ENGINE" (no label of their own: why the label reading had nothing), cylinders and
  //     displacement before "| ALTERNATORE | ALTERNATOR". The alternator is not read: the set's sheet writes "(*) = o
  //     equivalente", and one sheet is kept per set (ST, else LE / LI / MC: the engine part of the four is the same).
  //   cgm-italia ("it-en-fr-80B.pdf"): "| 80B | 3~ 50 Hz. 400V" (or "| CGM | -150CU" on the older "SERIE 4" sheets), the figures
  //     under "| PRIME POWER | STAND-BY POWER" / "| kVA | kW" (prime kVA, kW, standby kVA, kW), "| Motore – Engine – Moteur |
  //     BAUDOUIN 4M11G90/5", cylinders, bore × stroke, displacement (their units "mm" / "cc" stand on the next line
  //     of the sheet: the value carries its unit as written, "1131 cc", and the unit line is kept in rows; đo top 30 #1343).
  // A value not of its key's shape (SPEC.ok: "6 in linea – in line – en ligne", "91,4 x 127") is left out, not reshaped.
  // `drop`: figures of one sheet Khoa had dropped (word for word: genset + engine), as a dropspec of ROW_EXCEPTIONS.
  const SHEET_FORMATS = [
    { supplierId: "green-power-generators", format: "gp", title: /^Datasheet: GP ?\S+ [A-Z]{1,3}\/[A-Z]+(-[A-Z]+)?$/,
      // GP10006M31-BAUDOUIN-*-0.pdf: the sheet names the set "GP1000 SM/B" (as GP100012M26-*, the 12M26 set).
      drop: [{ genset: "GP1000 SM/B", engine: "6M31G1000/5", keys: ["cyl", "disp"], khoa: "Khoa 07/12/2026 (điều tra IB2600601829)",
        why: "[green-power GP10006M31] tờ ghi 12 xi lanh / 31800 cc, chép của 12M26G1000/5; 6M31G1000/5 của Baudouin / Weichai là 6 xi lanh, 149 × 177, 18,52 L: bỏ số xi lanh và dung tích, không ghi số thay" },
        // Đo top 30 #1343 (điều phối 08/12/2026, theo Khoa 07/12/2026 "tờ hãng đủ để dropspec bỏ ô sai"): the sheet's figure
        // differs from the ENGINE MAKER's own sheet (stored under sources/): drop only the field that differs, no figure written.
        ...["GP610 A/B", "GP660 A/B"].map((genset) => ({ genset, engine: "8M21G660/5", keys: ["cyl", "disp"], khoa: "Khoa 07/12/2026 (đo top 30 #1343)",
          why: "[green-power 8M21G660/5] tờ ghi 6 xi lanh / 19600 cc (số của 6M33); trang 8M21 của Baudouin (sources/baudouin/117.md) ghi 8 xi lanh, 127x165, 16,72 L: bỏ số xi lanh và dung tích" })),
        { genset: "GP 66 A/B", engine: "4M10G2D0/S", keys: ["disp"], khoa: "Khoa 07/12/2026 (đo top 30 #1343)",
          why: "[green-power 4M10G2D0/S] tờ ghi 4500 cc; tờ PowerKit 4M10 của Baudouin (sources/baudouin/1008.md) ghi 4,1 L, 105 x 118, 4 xi lanh: bỏ dung tích" },
        { genset: "GP1870 SM/B", engine: "16M33G1900/5", keys: ["disp"], khoa: "Khoa 07/12/2026 (đo top 30 #1343)",
          why: "[green-power 16M33G1900/5] tờ ghi 45842 cc; tờ 16M33 của Baudouin (sources/baudouin/1018.md) ghi 52,3 L, 150 x 185, 16 xi lanh: bỏ dung tích" },
        { genset: "GP350 A/V", engine: "TAD843GE", keys: ["disp"], khoa: "Khoa 07/12/2026 (đo top 30 #1343)",
          why: "[green-power TAD843GE] tờ ghi 12780 cc (số của TAD13xx); bản tin TAD843GE của Volvo Penta (sources/volvo-penta/1013.md) ghi 7,7 L, in-line 6: bỏ dung tích" },
        { genset: "GP810 A/V", engine: "TWD1744GE", keys: ["disp"], khoa: "Khoa 07/12/2026 (đo top 30 #1343)",
          why: "[green-power TWD1744GE] tờ ghi 16120 cc (số của TAD16xx); tờ TWD1744GE của Volvo Penta (sources/volvo-penta/1016.md) ghi 17,26 L, in-line 6: bỏ dung tích" }] },
    { supplierId: "cgm-italia", format: "cgm", title: /^Datasheet: \d+[A-Z]+$/ },
  ];
  const SHEET_PICK = {
    gp(lines) {
      const L = lines.map((l) => String(l).trim()), rows = [], o = { specs: [] };
      const keep = (i) => { if (i >= 0 && !rows.includes(L[i])) rows.push(L[i]); return i; };
      // The line naming the set's versions; the PDF may cut its first cell ("| G | P18" then "| A/Y-SV | GP18 SH/Y-SV | …"):
      // then a later cell that is whole is the set's name.
      // "GP 50 A/B" (a space after GP) and a line of one name without "|" ("GP2800 A/M") are written so too.
      const GSET = /^GP ?\S+ [A-Z]{1,3}\/[A-Z]+(-[A-Z]+)?$/;
      const gi = L.findIndex((l) => (l.startsWith("|") ? cellsOf(l) : [l]).some((c) => GSET.test(c)));
      if (gi < 0) return null;
      const cg = L[gi].startsWith("|") ? cellsOf(L[gi]) : [L[gi]];
      o.genset = cg.find((c) => /^GP ?\S+ A\/[A-Z]+(-[A-Z]+)?$/.test(c)) || cg.find((c) => GSET.test(c));
      if (!o.genset) return null;
      keep(gi);
      // The "PERFORMANCES" header may come BEFORE the line naming the set ("GP1120 A/B" written bare after it; the "| MOTEUR | MOTOR |
      // 50Hz | 60Hz" header is another section's): found by its own first cell, wherever it stands (soat #1343).
      const fi = L.findIndex((l) => /^\| PERFORMANCES DU GROUP \| .*\| 50Hz \| 60Hz$/.test(l));
      if (fi >= 0 && L.slice(fi + 1).some((l) => /^\| PRP \| PRP \| PRP \| PRP \| /.test(l))) { keep(fi); o.freq = 50; }
      const power = {};
      for (const [lvl, re] of [["prime", /^\| PRP \| PRP \| PRP \| PRP \| /], ["standby", /^\| ESP \| ESP \| ESP \| ESP \| /]]) {
        for (let i = 0; i < L.length; i++) {
          if (!re.test(L[i])) continue;
          // The unit may stand glued to the figure ("200kW", "743kVA") or in capitals ("200 KVA"): the same unit as written.
          const m = String(cellsOf(L[i])[4] || "").match(/^(\d+(?:[.,]\d+)?)\s*(kVA|kW)$/i), u = m && (m[2].toLowerCase() === "kva" ? "kVA" : "kW");
          if (!m || (power[lvl] || {})[u] != null) continue;
          (power[lvl] = power[lvl] || {})[u] = +m[1].replace(",", ".");
          keep(i);
        }
      }
      o.power = Object.keys(power).length ? power : null;
      const ei = L.findIndex((l) => /^\| MOTORE \| ENGINE$/.test(l)), ai = L.findIndex((l, i) => i > ei && /^\| ALTERNATORE \| ALTERNATOR$/.test(l));
      const end = ai < 0 ? L.length : ai;
      const bi = ei < 0 ? -1 : L.findIndex((l, i) => i > ei && i < end && /^\| Constructeur et mod[eè]le \| Costructor y tipo$/.test(l));
      if (bi >= 0 && L[bi + 1] && L[bi + 2] && !L[bi + 1].startsWith("|") && !L[bi + 2].startsWith("|") && /\d/.test(L[bi + 2])) {
        keep(ei); keep(bi); keep(bi + 1); keep(bi + 2);
        o.brand = L[bi + 1]; o.engine = L[bi + 2]; o.line = L[bi + 2];
      }
      for (let i = ei + 1; ei >= 0 && i < end; i++) {
        const c = cellsOf(L[i]);
        if (/^\| N\. cylindres \| N\. cilindros \| /.test(L[i])) o.specs.push({ key: "cyl", label: c.slice(0, -1).join(" | "), value: c[c.length - 1], i });
        if (/^\| Cylindr[ée]e totale \| Cilindrada \| /.test(L[i])) o.specs.push({ key: "disp", label: c.slice(0, -1).join(" | "), value: c[c.length - 1], i });
      }
      o.specs = o.specs.filter((sp, k, a) => a.findIndex((x) => x.key === sp.key) === k && SPEC[sp.key].ok.test(sp.value) && keep(sp.i) >= 0).map(({ i, ...sp }) => sp);
      o.rows = rows;
      return o;
    },
    cgm(lines) {
      const L = lines.map((l) => String(l).trim()), rows = [], o = { specs: [] };
      const keep = (i) => { if (i >= 0 && !rows.includes(L[i])) rows.push(L[i]); return i; };
      let gi = L.findIndex((l) => /^\| \d+[A-Z]+ \| 3~ (50|60) Hz\. \d+V$/.test(l));
      if (gi >= 0) { o.genset = cellsOf(L[gi])[0]; o.freq = +L[gi].match(/3~ (50|60) Hz/)[1]; }
      else { gi = L.findIndex((l) => /^\| CGM \| -\d+[A-Z]+$/.test(l)); if (gi >= 0) o.genset = cellsOf(L[gi])[1].slice(1); }
      if (gi < 0) return null;
      keep(gi);
      const pi = L.findIndex((l) => /^\| PRIME POWER \| STAND-BY POWER$/.test(l));
      const ki = L.findIndex((l, i) => i > pi && pi >= 0 && /^\| kVA \| kW$/.test(l));
      let vi = ki;
      while (vi >= 0 && /^\| kVA \| kW$/.test(L[vi])) vi++;
      const v = vi >= 0 ? cellsOf(L[vi] || "") : [];
      if (ki >= 0 && v.length >= 4 && v.slice(0, 4).every((x) => /^\d+(,\d+)?$/.test(x))) {
        const [a, b, c, d] = v.slice(0, 4).map((x) => +x.replace(",", "."));
        o.power = { prime: { kVA: a, kW: b }, standby: { kVA: c, kW: d } };
        keep(pi); keep(ki); keep(vi);
      } else o.power = null;
      const ei = L.findIndex((l) => /^\| Motore – Engine – Moteur \| \S+ \S/.test(l) && cellsOf(l).length === 2);
      if (ei >= 0) { const e = cellsOf(L[ei])[1]; keep(ei); o.line = L[ei]; o.brand = e.split(/\s+/)[0]; o.engine = e.slice(o.brand.length).trim(); }
      const ci = L.findIndex((l) => /Nr\. of cylinders/.test(l)), bi = L.findIndex((l) => /\| Alessaggio x corsa – Bore x stroke – Alésage x course \| /.test(l)),
        di = L.findIndex((l) => /^\| Cilindrata – Displacement – Déplacement \| \d+$/.test(l));
      for (const [key, i] of [["cyl", ci], ["bore", bi], ["disp", di]]) {
        if (i < 0) continue;
        const c = cellsOf(L[i]), sp = { key, label: c[c.length - 2], value: c[c.length - 1] };
        // The unit stands alone on the next line of the sheet ("| … Displacement … | 1131" then "cc", bore "77 x 81" then "mm"):
        // the value carries it as written, the source line keeps it (rows), so normFig reads the unit (đo top 30 #1343).
        const unit = { disp: "cc", bore: "mm" }[key];
        const withUnit = unit && L[i + 1] === unit;
        if (withUnit) sp.value = `${sp.value} ${unit}`;
        // "91,4 x 127" (decimal comma, bore): kept as written, spec-norm reads the comma. "6 in linea – in line – en ligne": the sheet's own
        // English words "in line" after the number (SPEC.cyl.ok has no "linea").
        const cm = key === "cyl" && sp.value.match(/^(\d{1,2}) in linea – in line – en ligne$/i);
        if (cm) sp.value = `${cm[1]} in line`;
        const commaBore = key === "bore" && withUnit && /^\d+,\d+ x \d+(,\d+)? mm$/.test(sp.value);
        if (commaBore || SPEC[key].ok.test(sp.value)) { keep(i); if (withUnit) keep(i + 1); o.specs.push(sp); }
      }
      o.rows = rows;
      return o;
    },
  };
  // PDF đợt 1 (Khoa 12/12/2026 "đọc lại tất cả NCC, ưu tiên datasheet PDF"; điều phối 12/12/2026): one reader per supplier's
  // sheet layout, below, each pushed onto SHEET_FORMATS with `parts: true` (partsRecords: engine + alternator + controller +
  // genset figures). Shared reading of "| label | value" sheets:
  //   sheetLabels(L, defs, sections): `sections` = [[re of a whole line, part]]: the part a line belongs to is that of the
  //   last heading above it (null before the first). Each def { key, part, label, value?, join? } takes the cell right after a
  //   cell matching `label` (anchored), on a line of that part (part null: any). `value` (optional) is the shape the cell must
  //   have (SPEC[key].ok is checked after, in partsRecords); `join`: a re of the NEXT line when the sheet writes the unit there ("| Exhaust gas flow |
  //   231 m3/" + "min", "| … | 3.89" + "kg/min"): the value carries it as written (as the cgm sheets' "1131 cc"), both lines
  //   are kept (also when the unit is the FIRST CELL of the next line). `next`: the next line (or its first cell) must be this
  //   (a label the PDF cut: "| Maximum exhaust | 382 °C" + "temperature"). `tag`: two defs of one key that are two figures
  //   (engine prime and standby power), each read on its own. The first reading of a key is kept; the same key read again with ANOTHER value drops both (note): which is
  //   right is not known. A value not of its shape is left out (note), never reshaped.
  // Every value is a cell of a kept line (rows): verify.mjs finds each line in the stored sheet. `notes` gets [reason, key, value]
  // of what is left out (partsRecords writes them as notes of the table).
  // The lines a reader keeps, in the sheet's order (sheetRecords reads the sheet again from these rows only: every line a reader
  // looks at to place a figure, section headings included, must be kept). A line written twice is kept twice: kaihua's "| Fuel |
  // consumption" stands between the load lines, kept once the 75 % and 50 % lines ran together.
  function sheetKeeper(L) {
    const at = new Set();
    return { keep: (i) => { if (i >= 0 && i < L.length) at.add(i); return i; }, rows: () => [...at].sort((a, b) => a - b).map((i) => L[i]) };
  }
  function sheetLabels(L, defs, sections, keep, notes) {
    const partAt = [];
    let part = null;
    L.forEach((l, i) => { const s = sections.find(([re]) => re.test(l)); if (s) { part = s[1]; keep(i); } partAt.push(part); });
    const got = new Map(), bad = new Set();
    for (const d of defs) {
      for (let i = 0; i < L.length; i++) {
        if (d.part && partAt[i] !== d.part) continue;
        const c = L[i].startsWith("|") ? cellsOf(L[i]) : [L[i]];
        const j = c.findIndex((x, k) => k < c.length - 1 && d.label.test(x));
        if (j < 0) continue;
        let value = c[j + 1], add = null;
        // The next line, or its first cell ("| L/h | Exhaust gas flow | 3.89": the unit of the line above, then the next label).
        const nx = L[i + 1] == null ? null : L[i + 1].startsWith("|") ? cellsOf(L[i + 1])[0] : L[i + 1];
        if (d.next && !(nx != null && d.next.test(nx))) continue;
        if (d.next) add = i + 1;
        if (d.join && nx != null && d.join.test(nx)) { value = `${value} ${nx}`.replace(/\/ (?=\S)/, "/"); add = i + 1; }
        // A cell cut by the PDF ("Turbocharged and", "Liquid (water +"): the rest is on another line, not read (K1).
        if (/(\b(and|or|with|of|for|at)|[,(+&/-])$/i.test(value)) { notes.push(["ô bị cắt", d.key, value]); continue; }
        // N/A, "-": no figure written. The shape of the value (SPEC.ok, or the format's `shape`) is checked once, in partsRecords.
        if (/^(n\/a|na|-|—|\/)\S?$/i.test(value) || (d.value && !d.value.test(value))) continue;
        const k = d.key + "|" + (d.build || "") + "|" + (d.tag || "");
        const prev = got.get(k);
        if (prev && prev.value !== value) { bad.add(k); notes.push(["một nhãn hai giá trị: bỏ cả hai", d.key, `${prev.value} / ${value}`]); continue; }
        if (!prev) got.set(k, { key: d.key, label: c[j], value, i, add, build: d.build || null });
      }
    }
    const specs = [];
    for (const [k, sp] of got) {
      if (bad.has(k)) continue;
      keep(sp.i); if (sp.add != null) keep(sp.add);
      specs.push({ key: sp.key, label: sp.label, value: sp.value, ...(sp.build ? { build: sp.build } : {}) });
    }
    return specs;
  }
  // aurora-generators (pdf-edge, Khoa duyệt 13/12/2026): the maker's sheets AGi6Y, AGi28P ("| Make / Model | Perkins 404D-22TG") and the
  // towable AGi25H-T ("| Make | Model | Hatz | 3H50TIC"). The set's power is its name line ("28 kW Standby Generator"; "6 kW Diesel
  // Generator": no level, "rated") or "25,000 watts standby / prime"; the engine's "8 kWe Standby / 7.2 kWe Prime" is the ENGINE column's,
  // not the set's. "135.2 in³ / 2.216 L": the metric half as written. Not read: fuel ("75% - 1.63 gal / 6.16 L" writes no "per hour"),
  // sizes and shipping weight (inches, lb, packed), "< 3500 lb", a displacement in "(cc)" below 20 (AGi6Y "0.99 (cc) / 61 (ci)"), an
  // alternator the sheet names two ways (AGi25H-T: ECP28 VL4 C on page 1, NPE32 L4 C on page 2).
  SHEET_FORMATS.push({ supplierId: "aurora-generators", format: "aurora", parts: true, title: /^Datasheet: AGi\d+[A-Z]+(-[A-Z]+)?$/, shape: { poles: /^4$/ } });
  SHEET_PICK.aurora = (lines) => {
    const L = lines.map((l) => String(l).trim()), { keep, rows } = sheetKeeper(L), o = { specs: [], notes: [], freq: null };
    const ni = L.findIndex((l) => /(?:^|\| )Model - AGi\S+$/.test(l));
    if (ni < 0) return null;
    o.genset = L[ni].match(/Model - (AGi\S+)$/)[1]; o.setLine = L[ni];
    keep(ni);
    const get = (re, from = 0) => { for (let i = from; i < L.length; i++) { const m = L[i].match(re); if (m) { keep(i); return { v: m[1], w: m[2], i }; } } return null; };
    const head = ni > 0 && L[ni - 1].match(/^(\d+) kW (Standby|Diesel) Generator$/);
    if (head) { keep(ni - 1); o.power = { [head[2] === "Standby" ? "standby" : "rated"]: { kW: +head[1] } }; }
    else {
      const sb = get(/^\| ([\d,]+) watts standby \|/), pr = get(/^\| Power \| ([\d,]+) watts prime$/), kw = (x) => +x.v.replace(/,/g, "") / 1000;
      if (sb || pr) o.power = { ...(pr ? { prime: { kW: kw(pr) } } : {}), ...(sb ? { standby: { kW: kw(sb) } } : {}) };
    }
    // Engine: the first "Make & Model" line; the controller's and the alternator's come after.
    const mk = "^\\| Make (?:[/&]|\\|) Model \\| ", en = get(new RegExp(`${mk}(Perkins|Yanmar|Hatz)(?: \\|)? (\\S+)$`));
    if (en) { o.brand = en.v; o.engine = en.w; o.line = L[en.i]; }
    const put = (key, label, m, list = o.specs) => { if (m) list.push({ key, label, value: m.v }); };
    const end = en ? en.i : 0;
    put("cyl", "Cylinders", get(/^\| Cylinders \| (\d+)$/));
    put("asp", "Aspiration", get(/^\| Aspiration \| (Turbocharged|Natural)$/));
    const disp = get(/^\| Displace?ment \| .*?[|/] ([\d.]+ L)$/);
    if (disp) put("disp", "Displacement", disp); else { const x = get(/^\| Displacement \| (.+)$/); if (x) o.notes.push(["dung tích ghi sai đơn vị: không đọc", "disp", x.v]); }
    put("coolant", "Coolant Capacity", get(/Coolant Capacity \| .*?[|/] ([\d.]+ L)$/));
    put("oil", "Lube Oil Capacity", get(/Lube Oil Capacity \| .*?[|/] ([\d.]+ L)$/));
    put("cooling", "Cooling System", get(/^\| Cooling System \| (Radiator water cooled)$/));
    put("emission", "Emissions", get(/^\| Emissions \| (U\.S\. EPA .+)$/));
    put("engPower", "Engine Power", get(/\| Power \| ([\d.]+ kWm)\b/));
    put("tank", "Fuel Tank", get(/^\| Fuel Tank \| .*?[|/] (\d+ L)$/));
    put("noise", "Sound Level", get(/^\| Sound Level \| (<\d+ dB @ 23 ft\.)\*?$/));
    const al = get(new RegExp(`${mk}Mecc Alte(?: \\|)? ([A-Z]+\\d+(?: \\|)? [A-Z0-9 ]+?)\\*?$`), end), p1 = get(/^\| Alternator \| Mecc Alte \| (\S+ \S+)$/);
    if (al && p1) o.notes.push(["tờ ghi hai model đầu phát: không đọc", "đầu phát", `${p1.v} / ${al.v}`]);
    else if (al) {
      o.alt = { brand: "Mecc Alte", model: al.v, specs: [] };
      put("poles", "Type", get(/1800 RPM(?: \/|,) (4) [Pp]ole\b/, al.i), o.alt.specs);
      put("eff", "Efficiency", get(/Efficiency \| ([\d.]+ ?%)$/, al.i), o.alt.specs);
      put("insul", "Insulation", get(/^\| Insulation \| (Class H)$/, al.i), o.alt.specs);
    }
    const ct = get(/^\| Make [/&] Model \| (DynaGen TG350)$/);
    if (ct) o.ctl = { label: "Generator Controller", value: ct.v, i: ct.i };
    o.rows = rows();
    return o;
  };
  // PDF đợt 1a, landtop-fuzhou (landtop.cn, 138 sheets "Web: www.landtop.cn …" / "| LTP-154R | Generator" / "Specification"):
  // page 1 "| LANDTOP-KOFO series | Model | LTP154R", "| Standby Power | 123KW/154KVA", "| Prime Power | 112KW/140KVA", "| Rated
  // Voltage/ Frequency | 400V 50HZ", "| Current | 202A", "| Engine Model | …", "| Alternator Model | …", "| Control Panel | …";
  // the size rows "| <left column text> | Open type | 2300 | 900 | 1400 | 1350" (columns Length / Width / Height / Weight, units
  // "| mm | mm | mm" + "kg"). Page 2 runs the "Engine Data" and "Alternator Data" columns line by line (engine, alternator,
  // engine…): only labels written ONCE are read ("Brand", "Model", "Frequency/Speed", "Rated Power (KW)" are in both columns:
  // not read). Not read: the sizes (three cells, no "L×W×H" cell to keep as written: noted), "Fuel Consumption Rate | ≤205"
  // (its unit "(G/KWH)" two lines below, g/kWh), "Fuel Tank Capacity (L) | About 8 hours fuel tank", "Altitude Condition" (of
  // the set, no genset key). "Cylinder (L) | 6" is the count of cylinders (checked by sheetGates against bore × stroke and
  // displacement). The label carries the unit ("Bore and Stroke (MM) | 110*140", "Displacement (L) | 7.98"): `unitCell`.
  SHEET_FORMATS.push({ supplierId: "landtop-fuzhou", format: "landtopLTP", parts: true, title: /^Datasheet: LTP\S+$/ });
  SHEET_PICK.landtopLTP = (lines) => {
    const L = lines.map((l) => String(l).trim()), { keep, rows } = sheetKeeper(L), o = { specs: [], notes: [] };
    const top = L.findIndex((l) => /^Web: www\.landtop\.cn /.test(l));
    if (top < 0 || !/^\| LTP-?\S+ \| Generator$/.test(L[top + 2] || "") || L[top + 3] !== "Specification") return null;
    for (let k = top; k <= top + 3; k++) keep(k);
    const gi = L.findIndex((l) => /^\| (LANDTOP-\S+ series \| )?Model \| LTP\S+$/.test(l));
    if (gi < 0) return null;
    o.genset = cellsOf(L[gi]).pop(); o.setLine = L[gi]; keep(gi);
    const cell = (re) => { const i = L.findIndex((l) => { const c = cellsOf(l); return l.startsWith("|") && c.length === 2 && re.test(c[0]); }); return i >= 0 ? { i, v: cellsOf(L[i])[1] } : null; };
    const pw = (x) => { const m = x && x.v.match(/^(\d+(?:\.\d+)?)KW\/(\d+(?:\.\d+)?)KVA$/); return m ? { kW: +m[1], kVA: +m[2] } : null; };
    const sb = cell(/^Standby Power$/), pr = cell(/^Prime Power$/);
    if (pw(sb) || pw(pr)) {
      o.power = {};
      if (pw(sb)) { o.power.standby = pw(sb); keep(sb.i); }
      if (pw(pr)) { o.power.prime = pw(pr); keep(pr.i); }
    }
    const vf = cell(/^Rated Voltage\/ Frequency$/), vm = vf && vf.v.match(/^(\d{3}(?:\/\d{3})?V) (50|60)HZ$/);
    if (vm) { o.freq = +vm[2]; keep(vf.i); o.specs.push({ key: "voltage", label: "Rated Voltage", value: vm[1] }); }
    const em = cell(/^Engine Model$/), am = L.findIndex((l) => /^\| (PHOTO FOR REFERENCE ONLY \| )?Alternator Model \| \S/.test(l));
    if (em) { o.engine = em.v; o.line = L[em.i]; keep(em.i); }
    if (am >= 0) { o.alt = { model: cellsOf(L[am]).pop(), brand: "", specs: [] }; keep(am); }
    const cp = cell(/^Control Panel$/);
    if (cp) { o.ctl = { value: cp.v, label: "Control Panel", i: cp.i }; keep(cp.i); }
    // Labels written once on the sheet (part null: the two columns of page 2 run together).
    const D = [
      ["current", /^Current$/], ["phase", /^Phase$/], ["pf", /^Power Factor$/], ["ambient", /^Ambient Temperature$/],
      ["compr", /^Compression Ratio$/], ["bore", /^Bore and Stroke \(MM\)$/, "mm"], ["disp", /^Displacement \(L\)$/, "L"],
      ["engType", /^Engine Character$/], ["cooling", /^Cooling system$/], ["cyl", /^Cylinder \(L\)$/], ["gov", /^Governor$/],
      ["start", /^Start Mode$/], ["asp", /^Intake Way$/], ["oil", /^Oil Capacity \(L\)$/, "L"],
      ["wires", /^Connection$/], ["bearing", /^Bearing Number$/], ["ip", /^Protection Class$/], ["insul", /^Insulation Class$/],
      ["excit", /^Excitation$/], ["pitch", /^Winding\/ Pitch$/], ["avr", /^Voltage-regulating System$/],
    ];
    const unit = new Map(D.filter((d) => d[2]).map((d) => [d[0], d[2]]));
    // "| Intake Way | Turbocharged and air-to-air" + "inter-cooled": a cell the PDF cut (the next line goes on): not read.
    const defs = D.map(([key, label]) => ({ part: null, key, label, ...(key === "asp" ? { value: /^(Turbocharged|Naturally aspirated|Turbocharged and intercooled)$/ } : {}) }));
    defs.push({ part: null, key: "vreg", label: /^Steady State Voltage$/, next: /^Regulation$/ });
    const got = sheetLabels(L, defs, [], keep, o.notes);
    o.specs.push(...got.map((sp) => (unit.has(sp.key) && /^\d+(\.\d+)?(\*\d+(\.\d+)?)?$/.test(sp.value) ? { ...sp, unitCell: unit.get(sp.key) } : sp)));
    // Weights of the two builds: the size rows under the "Length / Width / Height / Weight" and "| mm | mm | mm" + "kg" titles.
    // The column titles stand in the 6 lines above "| mm | mm | mm", run into the left column's text ("| environment
    // temperature. | Length", "| Width | Height", "Weight"): they must read Length, Width, Height, Weight in that order (kept).
    const ui = L.findIndex((l) => l === "| mm | mm | mm");
    // (from the line with "Length": the heading "Dimensions and" + "Weight" stands above it)
    const l0 = ui >= 0 ? [...Array(6).keys()].map((k) => ui - 6 + k).find((k) => k >= 0 && cellsOf(L[k]).includes("Length")) : undefined;
    const tl = l0 == null ? [] : [...Array(ui - l0).keys()].map((k) => l0 + k).filter((k) => cellsOf(L[k]).some((c) => /^(Length|Width|Height|Weight)$/.test(c)));
    const titles = tl.flatMap((k) => cellsOf(L[k]).filter((c) => /^(Length|Width|Height|Weight)$/.test(c))).join(" ");
    if (ui >= 0 && L[ui + 1] === "kg" && titles === "Length Width Height Weight") {
      tl.forEach(keep);
      for (const [re, build] of [[/^Open type$/, "open"], [/^Silent type$/, "enclosed"]]) {
        const i = L.findIndex((l, k) => k > ui && cellsOf(l).some((c) => re.test(c)));
        if (i < 0) continue;
        const c = cellsOf(L[i]), j = c.findIndex((x) => re.test(x)), v = c.slice(j + 1);
        if (v.length !== 4 || !v.every((x) => /^\d+$/.test(x))) { o.notes.push(["dòng kích thước khác mẫu", "weight", L[i]]); continue; }
        keep(ui); keep(ui + 1); keep(i);
        const sp = { key: "weight", label: "Weight", value: v[3], unitCell: "kg", build };
        (build === "open" ? o.specs : (o.encSpecs = o.encSpecs || [])).push(sp);
        o.notes.push(["kích thước ghi ba ô Length / Width / Height: không đọc", "dims", `${build} ${v.slice(0, 3).join(" | ")}`]);
      }
    }
    o.rows = rows();
    return o;
  };
  // PDF đợt 1, kaihua-genset (HiChai, kaihuagenset.com + hichaipower.com): the "GENERATOR SET ∣TECHNICAL SHEETS" sheets
  // (248 of 277 PDFs, file names "hc-…pdf"). Page heads "| MODEL: HC-1000GF | 400V | 1500rpm | 50Hz" (the PDF spaces some
  // letters: "H C -1000GF"), "| ESP | 1375 kVA", "| PRP | 1250 kVA", then a ratings table with one row per voltage
  // "| 400/230 | 50 | 3 | 0.8 | 1913 | 1100/1375 | 1000/1250" (Voltage, Hz, Phase, PF, Standby Amps, Standby kW/kVA, Prime
  // kW/kVA; or "72kW/90kVA"), then ENGINE SPECIFICATION / ALTERNATOR SPECIFICATION / GENERATING SET DATA label lines and the
  // open / soundproof sizes. Read: the row of the head's voltage (power, current, phases, PF, voltage), the label lines, the
  // alternator model of page 1 ("| ENGINE | MTU" "| ALTERNATOR | STAMFORD" "| 12V4000G21R | S6L1D-G4", or "| ENGINE |
  // 4M10G88/5" "| ALTERNATOR | TAL-A44-C"). Not read: the features lists (two columns run together: "Daily fuel tank |
  // Rainproof type" is not a tank), the 20 ft container sizes, the overload sentence (no label).
  // `shape`: the sheet's own way of writing a figure that SPEC.ok does not take and spec-norm reads as written ("1500rpm",
  // "16 in “V”"): only these keys, only this format.
  SHEET_FORMATS.push({ supplierId: "kaihua-genset", format: "kaihuaHC", parts: true, title: /^Datasheet: HC-\S+$/,
    shape: { speed: /^(1500|1800)rpm$/, cyl: /^\d{1,2} in “?V”?$/ } });
  SHEET_PICK.kaihuaHC = (lines) => {
    const L = lines.map((l) => String(l).trim()), { keep, rows } = sheetKeeper(L), o = { specs: [], notes: [] };
    if (keep(L.findIndex((l) => /^GENERATOR SET ∣TECHNICAL SHEETS$/.test(l))) < 0) return null;
    const gi = L.findIndex((l) => /^\| MODEL: [A-Z ]+-\S/.test(l));
    if (gi < 0) return null;
    const head = cellsOf(L[gi]), name = head[0].replace(/^MODEL:\s*/, "");
    // "H C -1000GF": letters the PDF spaced out; the name is read without those spaces only when what remains is one code.
    o.genset = /^H ?C ?-\S+$/.test(name) ? name.replace(/^H ?C ?-/, "HC-") : name;
    o.setLine = L[gi];
    keep(gi);
    L.forEach((l, i) => { if (/^\| \| \| (50|60)Hz$/.test(l)) keep(i); });
    const hz = [...new Set(L.filter((l) => /^\| MODEL: /.test(l) || /^\| \| \| (50|60)Hz$/.test(l)).flatMap((l) => cellsOf(l)).map((c) => (c.match(/^(50|60)Hz$/) || [])[1]).filter(Boolean))];
    if (hz.length === 1) o.freq = +hz[0];
    const volt = (head.find((c) => /^\d{3}V$/.test(c)) || "").replace("V", "");
    // The ratings row of the head's voltage.
    const pair = (c) => { const m = c.match(/^(\d+(?:\.\d+)?)(?:kW)?\/(\d+(?:\.\d+)?)(?:kVA)?$/i); return m ? { kW: +m[1], kVA: +m[2] } : null; };
    const ri = L.findIndex((l) => { const c = cellsOf(l); return l.startsWith("|") && c.length === 7 && c[0].startsWith(volt + "/") && /^(50|60)$/.test(c[1]) && pair(c[5]) && pair(c[6]); });
    const ratingsHead = L.findIndex((l) => /^\| GENERATOR \| RATINGS$/.test(l));
    // The column titles between "| GENERATOR | RATINGS" and the first row, as the PDF splits them (kept): the layouts seen on
    // the 248 sheets. Two sheets title the amps column "Prime … Amps": no current read there (which level is not "Standby").
    const first = ratingsHead >= 0 ? L.findIndex((l, k) => k > ratingsHead && /^\| \d{3}\/\d{3} \|/.test(l)) : -1;
    const titles = first > ratingsHead ? L.slice(ratingsHead + 1, first).join(" ¦ ") : "";
    const HC_TITLES = [
      "| Voltage | Hz ¦ | Phase | PF ¦ | Standby | Standby Ratings ¦ Prime Ratings ¦ | （COSΦ） | Amps ¦ | (kW / kVA) | (kW / kVA)",
      "| PF | Standby ¦ | Standby Ratings | Prime Ratings ¦ | Voltage | Hz ¦ | Phase | （COSΦ） ¦ | Amps | (kW / kVA) | (kW / kVA)",
      "| PF | Standby ¦ | Standby Ratings | Prime Ratings ¦ | Voltage | Hz ¦ | Phase | （COSΦ） ¦ | Amps | (kW / kVA) ¦ ( kW / kVA)",
      "| PF | Standby | Standby ¦ | Ratings | Prime Ratings ¦ | Voltage | Hz ¦ | Phase | （COSΦ） ¦ | Amps | (kW / ¦ | kVA) | ( kW / kVA)",
    ];
    const primeAmps = titles === "| Voltage | Hz ¦ | Phase | PF ¦ | Prime | Standby Ratings ¦ Prime Ratings ¦ | （COSΦ） | Amps ¦ | (kW / kVA) | (kW / kVA)";
    if (ri >= 0 && first >= 0 && ri >= first && ri - ratingsHead < 12 && volt && (HC_TITLES.includes(titles) || primeAmps)) {
      const c = cellsOf(L[ri]), sb = pair(c[5]), pr = pair(c[6]);
      // The head's ESP / PRP kVA must be the row's: otherwise the order of the columns is not sure.
      const esp = L.find((l) => /^\| ESP \| /.test(l)), prp = L.find((l) => /^\| PRP \| /.test(l));
      const kva = (l) => +((l || "").match(/\| (\d+(?:\.\d+)?)\s*kVA$/) || [])[1];
      if (+c[1] === o.freq && kva(esp) === sb.kVA && kva(prp) === pr.kVA) {
        o.power = { standby: sb, prime: pr };
        keep(ri); keep(L.indexOf(esp)); keep(L.indexOf(prp)); keep(ratingsHead);
        for (let k = ratingsHead + 1; k < first; k++) keep(k);
        o.specs.push({ key: "voltage", label: "Voltage", value: c[0] }, { key: "phase", label: "Phase", value: c[2] }, { key: "pf", label: "PF", value: c[3] });
        if (primeAmps) o.notes.push(["cột dòng điện ghi \"Prime … Amps\": không đọc", "current", c[4]]);
        else o.specs.push({ key: "current", label: "Standby Amps", value: c[4] });
      } else o.notes.push(["dòng định mức không khớp ESP / PRP hoặc tần số", "power", L[ri]]);
    } else if (ri >= 0) o.notes.push(["tiêu đề cột định mức khác mẫu: không đọc", "power", titles]);
    const S = [[/^ENGINE SPECIFICATION$/, "engine"], [/^ALTERNATOR SPECIFICATION$/, "alternator"], [/^GENERATING SET DATA$/, "genset"], [/^STANDARD FEATURES$/, null]];
    const D = [
      ["engine", "asp", /^Air intake system$/], ["engine", "fuelsys", /^Fuel system$/], ["engine", "cyl", /^Cylinder arrangement$/],
      ["engine", "disp", /^Displacement$/], ["engine", "bore", /^Bore and stroke$/], ["engine", "compr", /^Compression ratio$/],
      ["engine", "speed", /^Rated speed$/], ["engine", "engPower", /^Max\. Standby power at rated speed$/], ["engine", "gov", /^Governor type$/],
      ["engine", "exhFlow", /^Exhaust gas flow$/, /^min$/], ["engine", "exhTemp", /^Exhaust temperature$/], ["engine", "backPress", /^Max back pressure$/],
      ["engine", "intakeAir", /^Combustion air flow$/], ["engine", "coolAir", /^Air flow required for radiator$/],
      ["engine", "oil", /^Total oil capacity$/], ["engine", "coolant", /^Coolant capacity$/],
      ["alternator", "altPhase", /^Number of Phase$/], ["alternator", "bearing", /^Number of Bearing$/], ["alternator", "ip", /^Protection Class$/],
      ["alternator", "altitude", /^Altitude$/], ["alternator", "excit", /^Exciter Type$/], ["alternator", "insul", /^Insulation Class\/Temperature Rise$/],
      ["alternator", "tif", /^Telephone Influence Factor \(TIF\)$/], ["alternator", "thf", /^THF$/], ["alternator", "eff", /^Alternator Efficiency$/],
      ["genset", "vAdjust", /^Related range of voltage setting$/], ["genset", "freg", /^Steady-state frequency band$/],
    ].map(([part, key, label, join]) => ({ part, key, label, join }));
    o.specs.push(...sheetLabels(L, D, S, keep, o.notes));
    // Fuel: "| @ | 100% (Prime Power) Load | 189g/kWh | 244L/h", or the same run over the next one or two lines ("| … | 189" +
    // "| g/kWh | 244" + "L/h"): the figure written right before "L/h" (g/kWh not read: one figure per load), its load from the line.
    for (const [key, load] of [["fuel", "100%"], ["fuel75", "75%"], ["fuel50", "50%"]]) {
      const i = L.findIndex((l) => l.startsWith(`| @ | ${load} (Prime Power) Load`));
      if (i < 0) continue;
      let j = i + 1;
      while (j < L.length && j <= i + 2 && !/^\| Fuel \||^Oil System$/.test(L[j])) j++;
      const run = L.slice(i, j).join(" | "), m = run.match(/(?:^|\s)(\d+(?:\.\d+)?)\s*(?:\|\s*)?(L\/h)(?:\s*\||$)/i);
      if (!m || (run.match(/L\/h/gi) || []).length !== 1) { o.notes.push(["tiêu hao không đọc được", key, run]); continue; }
      for (let k = i; k <= j; k++) keep(k);
      o.specs.push({ key, label: `${load} (Prime Power) Load`, value: `${m[1]} ${m[2]}` });
    }
    // Engine make + model: "| Manufacturer / Model | MTU/12V4000G21R" or "| … | Volvo TAD1346GE" / "| … | CCEC Cummins KTA19-G4".
    const mi = L.findIndex((l) => /^\| Manufacturer \/ Model \| /.test(l));
    if (mi >= 0) {
      const v = cellsOf(L[mi])[1], m = v.match(/^(.+?)\s*[/ ]\s*([A-Z0-9][A-Z0-9.\-/]*\d[A-Z0-9.\-/]*)$/i);
      if (m) { o.brand = m[1]; o.engine = m[2]; o.line = L[mi]; keep(mi); }
    }
    // The alternator model on page 1: a code of the lines from "| ENGINE |" to "GENERAL FEATURES" that is not the engine.
    const e1 = L.findIndex((l) => /^\| ENGINE \| /.test(l)), f1 = L.findIndex((l) => /^GENERAL FEATURES$/.test(l));
    if (e1 >= 0 && f1 > e1 && f1 - e1 <= 4 && o.engine) {
      const block = L.slice(e1, f1), cs = block.flatMap((l) => cellsOf(l));
      const ai = block.findIndex((l) => /^\| ALTERNATOR \| /.test(l)), altCell = ai >= 0 ? cellsOf(block[ai])[1] : "";
      const codes = cs.filter((c) => c !== "ENGINE" && c !== "ALTERNATOR" && /\d/.test(c) && keyOf(c) !== keyOf(o.engine));
      if (codes.length === 1) {
        o.alt = { model: codes[0], brand: codes[0] === altCell ? "" : altCell, specs: [] };
        for (let k = e1; k <= f1; k++) keep(k);
      }
    }
    // Sizes under "DIMENSIONS & WEIGHT": "Standard Configuration (open type)" (also "(open type with base fuel tank)") → the open
    // build, "Soundproof Type" → the enclosed build; "Soundproof Type (standard 20’ft HQ container)" is a container's size and
    // "Standard Configuration (with base fuel tank)" a third build: not read (noted). Lines: "| Overall Dimensions: 4700×1950×2450
    // | mm", "Overall Dimensions: 3230×1200×1830 mm", "| Overall Dimensions: | 2810×1140×1830" + "mm"; "Weight: 8400 kg".
    const wi = keep(L.findIndex((l) => l === "DIMENSIONS & WEIGHT" || /^\| ?Standard Configuration \(open type/.test(l)));
    let build = null;
    const put = (sp) => (build === "enclosed" ? (o.encSpecs = o.encSpecs || []) : o.specs).push({ ...sp, build });
    for (let i = wi; wi >= 0 && i < L.length; i++) {
      const l = L[i], flat = l.replace(/^\|\s*/, "").replace(/\s*\|\s*/g, " ");
      if (/^Specifications are subject/.test(flat)) { keep(i); break; }
      if (/^Standard Configuration \(open type(\)| with)/.test(flat)) { build = "open"; keep(i); continue; }
      if (/^Soundproof Type$/.test(flat)) { build = "enclosed"; keep(i); continue; }
      if (/^(Soundproof Type \(|Standard Configuration \(with)/.test(flat)) { keep(i); o.notes.push(["bản khác (container / bồn đáy): không đọc", "dims", l]); build = "skip"; continue; }
      if (!build || build === "skip") continue;
      const dm = flat.match(/^Overall Dimensions: (\d+×\d+×\d+)(?: mm)?$/), unitNext = dm && !/ mm$/.test(flat) && L[i + 1] === "mm";
      if (dm && (/ mm$/.test(flat) || unitNext)) { keep(i); if (unitNext) keep(i + 1); put({ key: "dims", label: "Overall Dimensions", value: `${dm[1]} mm` }); continue; }
      const wm = flat.match(/^Weight: (\d+(?:\.\d+)?) ?kg$/);
      if (wm) { keep(i); put({ key: "weight", label: "Weight", value: `${wm[1]} kg` }); }
    }
    // PDF câu 8 PR 2: the genset type of each build the sheet gives a size / weight for, as its heading writes it ("Standard
    // Configuration (open type)" → "open type", "Soundproof Type"); the container build and the option list ("Trailer type") are not.
    if (o.specs.some((sp) => sp.build === "open")) o.specs.push({ key: "gsType", label: "Standard Configuration", value: "open type" });
    if ((o.encSpecs || []).some((sp) => sp.build === "enclosed")) o.specs.push({ key: "gsType", label: "DIMENSIONS & WEIGHT", value: "Soundproof Type" });
    o.rows = rows();
    return o;
  };
  // kaihua-genset, the "DIESEL GENERATOR / DATA SHEET / Powered By Cummins" sheets ("Model: 350kVA KH-280GF"; 27 PDFs of
  // kaihuagenset.com, numbered file names): the ratings row "| KH-280GF | 127/220 60 | 3 | 0.8 | 350 | 280 | 385 | 308" under
  // "Prime Power | Standby Power", "KVA | KW" (voltage and Hz in one cell), the size rows "| KH-280GF | Open | 3060*1100*1710 |
  // 3100" + "| Silent | 3600*1400*2120 | 3850", "Other datas", then Engine / ALTERNATOR label lines. A unit written in the line
  // above a group ("Fuel Consumption (litre/hour)", "Engine output(kW)") is the group's: the value carries it as `unitCell`.
  // Not read: two figures in one cell ("482 / 466", overload / prime), the controller (the sheet names two: "ComAp InteliLite 4
  // AMF 25 or Deepsea DSE6120"), "A.V.R. | Included", "Winding pitch | Two thirds" (not of the keys' shape).
  // breaker: "| Circuit Breaker capacity (A) | 1250" (the label carries the unit; the cell is the bare figure).
  SHEET_FORMATS.push({ supplierId: "kaihua-genset", format: "kaihuaKH", parts: true, title: /^Datasheet: KH-\S+$/, shape: { breaker: /^\d{2,4}$/ } });
  SHEET_PICK.kaihuaKH = (lines) => {
    const L = lines.map((l) => String(l).trim()), { keep, rows } = sheetKeeper(L), o = { specs: [], notes: [] };
    if (!(L[0] === "DIESEL GENERATOR" && L[1] === "DATA SHEET" && /^Powered By /.test(L[2] || ""))) return null;
    keep(0); keep(1); keep(2);
    const gi = L.findIndex((l) => /^Model: \d+(\.\d+)?kVA KH-\S+$/.test(l));
    if (gi < 0) return null;
    o.genset = L[gi].split(" ").pop(); o.setLine = L[gi];
    keep(gi);
    // The row may run the model into the voltage cell ("| KH-150GF 127/220 60 | 3 | …"): its cells are then the same, one fewer.
    const rowCells = (l) => { const c = cellsOf(l); return c.length === 7 && c[0].startsWith(o.genset + " ") ? [o.genset, c[0].slice(o.genset.length + 1), ...c.slice(1)] : c; };
    const ri = L.findIndex((l) => { const c = rowCells(l); return l.startsWith("|") && c.length === 8 && c[0] === o.genset; });
    if (ri >= 0) {
      const c = rowCells(L[ri]), vh = c[1].match(/^(\d{3}\/\d{3}) (50|60)$/), n = c.slice(4).map(Number);
      // The title's kVA ("Model: 187.5kVA KH-150GF") must be the row's prime kVA, the row may round it (188).
      const tk = +((L[gi].match(/^Model: (\d+(?:\.\d+)?)kVA/) || [])[1]);
      if (vh && c.slice(4).every((x) => /^\d+(\.\d+)?$/.test(x)) && n[0] < n[2] && n[1] < n[3] && (tk === n[0] || Math.round(tk) === n[0])) {
        o.power = { prime: { kVA: n[0], kW: n[1] }, standby: { kVA: n[2], kW: n[3] } };
        o.freq = +vh[2];
        keep(ri);
        o.specs.push({ key: "voltage", label: "Voltage (V)", value: vh[1] }, { key: "phase", label: "Phase", value: c[2] }, { key: "pf", label: "P.F.", value: c[3] });
      } else o.notes.push(["dòng định mức không đọc được", "power", L[ri]]);
    }
    // Sizes: "| KH-280GF | Open | 3060*1100*1710 | 3100", "| Silent | 3600*1400*2120 | 3850" (header "L*W*H(mm) | Weight(kg)").
    const hi = L.findIndex((l) => /^\| L\*W\*H\(mm\) \| Weight\(kg\)/.test(l));
    for (let i = hi; hi >= 0 && i < hi + 8 && i < L.length; i++) {
      const c = cellsOf(L[i]), k = c[0] === o.genset ? 1 : 0;
      if (!L[i].startsWith("|") || !/^(Open|Silent)$/.test(c[k] || "") || c.length !== k + 3 || !/^\d+\*\d+\*\d+$/.test(c[k + 1]) || !/^\d+$/.test(c[k + 2])) continue;
      const build = c[k] === "Open" ? "open" : "enclosed", put = (sp) => (build === "open" ? o.specs : (o.encSpecs = o.encSpecs || [])).push({ ...sp, build });
      keep(hi); keep(i);
      put({ key: "dims", label: "L*W*H(mm)", value: c[k + 1], unitCell: "mm" });
      put({ key: "weight", label: "Weight(kg)", value: c[k + 2], unitCell: "kg" });
      // PDF câu 8 PR 2: the build cell of a size row is the genset type as written ("Open", "Silent").
      if (!o.specs.some((sp) => sp.key === "gsType" && sp.value === c[k])) o.specs.push({ key: "gsType", label: "L*W*H(mm)", value: c[k] });
    }
    const S = [[/^\| Other datas \| /, "genset"], [/^GENERAL ENGINE DATA$/, "engine"], [/^ALTERNATOR$/, "alternator"], [/^CONTROL SYSTEM$/, null]];
    const D = [
      ["genset", "breaker", /^Circuit Breaker capacity \(A\)$/], ["genset", "tank", /^Base Fuel Tank Capacity \(L\)$/],
      ["engine", "speed", /^Engine speed \(rpm\)$/], ["engine", "engType", /^Type$/], ["engine", "asp", /^Aspiration$/],
      ["engine", "bore", /^Bore \* Stroke \(mm\)$/], ["engine", "disp", /^Displacment \(litre\)$/], ["engine", "compr", /^Compression Ratio$/],
      ["engine", "backPress", /^Maximum Back Pressure \(kPa\)$/], ["engine", "coolant", /^Coolant Capacity — Engine Only \(liter\)$/],
      ["engine", "elecv", /^Cranking Motor \(Heavy Duty, Positive Engagement\) \(volt\)$/],
      ["alternator", "excit", /^Control system$/], ["alternator", "vreg", /^Voltage regulation$/], ["alternator", "insul", /^Insulation system$/],
      ["alternator", "ip", /^Protection$/], ["alternator", "wires", /^Winding leads$/], ["alternator", "altPhase", /^Phase$/],
      ["alternator", "thf", /^THF$/], ["alternator", "tif", /^TIF$/], ["alternator", "overspeed", /^Max\. overspeed \(Rev\/Min\)$/], ["alternator", "bearing", /^Bearing$/],
    ].map(([part, key, label]) => ({ part, key, label }));
    const got = sheetLabels(L, D, S, keep, o.notes);
    // Breaker / tank: the unit is the label's "(A)" / "(L)"; the cell is a bare figure.
    o.specs.push(...got.map((sp) => (sp.key === "breaker" && /^\d+$/.test(sp.value) ? { ...sp, unitCell: "A" } : sp)));
    // Grouped figures: the unit and level are the group line's ("Engine output(kW)" then "| Standby power rating | 347").
    const group = (head, items) => {
      const h = L.findIndex((l) => l === head);
      if (h < 0) return;
      for (const [key, label, unit] of items) {
        const i = L.findIndex((l, k) => k > h && k <= h + 6 && cellsOf(l)[0] === label && cellsOf(l).length === 2 && /^\d+(\.\d+)?$/.test(cellsOf(l)[1]));
        if (i < 0) continue;
        keep(h); keep(i);
        o.specs.push({ key, label: `${head} ${label}`, value: cellsOf(L[i])[1], unitCell: unit });
      }
    };
    group("Engine output(kW)", [["engPower", "Standby power rating", "kW"], ["engPower", "Prime power rating", "kW"]]);
    group("Fuel Consumption (litre/hour)", [["fuel", "100% output power", "L/h"], ["fuel75", "75% output power", "L/h"], ["fuel50", "50% output power", "L/h"]]);
    const one = (re) => { const i = L.findIndex((l) => re.test(l)); return i >= 0 ? { i, v: cellsOf(L[i])[1] } : null; };
    const eb = one(/^\| Engine brand \| /), em = one(/^\| Engine model \| /), ab = one(/^\| Alternator brand \| /), am = one(/^\| Alternator model \| /);
    if (em) { o.engine = em.v; o.line = L[em.i]; keep(em.i); }
    if (eb) { o.brand = eb.v; keep(eb.i); }
    if (am) { o.alt = { model: am.v, brand: ab ? ab.v : "", specs: [] }; keep(am.i); if (ab) keep(ab.i); }
    // Engine power: two levels under one key, each its own label; the record keeps both as written.
    o.rows = rows();
    return o;
  };
  // PDF đợt 1, pauway-tianjin (pauway.cn, "wp-content/themes/PAUWAY/pdf/<set>.pdf"): two layouts of Chinese sheets, one reader.
  //   "发电机组 / 技术参数表" (PWC, PWY, PWP, PWM, PWS…): head "| 型号：PWC1000 | 400V丨50Hz丨1500RPM", "| 发动机 | 康明斯",
  //     "| 发电机 | 利莱森玛", "| KTA38-G2A | TAL A49 E" (engine | alternator), "| PRP | 730kW", "| ESP | 800kW", "| 主用功率 |
  //     912kVA", "| 备用功率 | 1000kVA"; labels "发动机规格", "制造商 / 型号", "缸径×冲程", "100%（主用功率）负载燃油消耗"…
  //   "柴油发电机组" (PWSC, SDEC engines, PAUWAY alternators): head "| 基本功率 | 720kW", "| 备用功率 | 800kW", "| 900kVA |
  //     1000kVA"; labels "发动机参数", "制造商&型号", "缸径x行程", "燃油消耗@ 100%主用功率"…
  // Both: the ratings row of the head's voltage "| 400/230 | 50 | 3 | 0.8 | 1446 | 730kW | 800kW" (V, Hz, phases, PF, 最大电流,
  // prime kW, standby kW: it must give the head's kW), the open build's size ("标准配置（开式）" / "标准型": "外形尺寸：4375×
  // 2060×2445mm", "重量：7215kg"; 静音型 / 静音箱 "N/A" and the 20 ft container sizes not read). Not read: the level "基本功率"
  // (the sheet does not say it is the prime power: only standby is read for PWSC), "进气系统 | 空气滤清器 & …" of the air section
  // (the second 进气系统 line, not the aspiration), "燃气量（L/S）" (not said to be air), "供油方式 | 电子调速" (a fuel supply label
  // holding a governing word), the controller (the function list names "PEC6.12" only for some functions).
  SHEET_FORMATS.push({ supplierId: "pauway-tianjin", format: "pauway", parts: true, title: /^Datasheet: PW[A-Z]*\d\S*$/ });
  SHEET_PICK.pauway = (lines) => {
    const L = lines.map((l) => String(l).trim()), { keep, rows } = sheetKeeper(L), o = { specs: [], notes: [] };
    // Layout A / B by the sheet's own engine heading ("| 发动机规格 | …" / "| 发动机参数 | …"), not by the title lines "发电机组" /
    // "技术参数表" / "柴油发电机组": those are not kept (a quote must be ≥ 8 characters, verify.mjs), the rows start at the head line.
    const A = L.some((l) => /^\| 发动机规格 \| /.test(l)), B = L.some((l) => /^\| 发动机参数 \| /.test(l));
    if (A === B) return null;
    const gi = L.findIndex((l) => /^\| 型号：PW[A-Z]*\d\S* \| \d{3}V丨(50|60)Hz丨\d{4}RPM$/.test(l));
    if (gi < 0 || L.slice(0, gi).some((l) => l.startsWith("|"))) return null;
    const head = cellsOf(L[gi]), hm = head[1].match(/^(\d{3})V丨(50|60)Hz丨(\d{4})RPM$/);
    o.genset = head[0].replace(/^型号：/, ""); o.freq = +hm[2]; o.setLine = L[gi];
    keep(gi);
    // Every page repeats the head line: all must name the same set.
    if (L.some((l) => /^\| 型号：/.test(l) && cellsOf(l)[0] !== head[0])) return null;
    const end = keep(L.findIndex((l) => /^规格如有变更/.test(l))), H = (re) => { const i = L.findIndex((l, k) => k < end && re.test(l)); return i >= 0 ? i : -1; };
    const fig = (i, unit) => { const m = i >= 0 ? (cellsOf(L[i])[1] || "").match(new RegExp(`^(\\d+(?:\\.\\d+)?)${unit}$`)) : null; return m ? +m[1] : null; };
    // Power: the head's kW / kVA and the ratings row's kW (columns 主用功率 | 备用功率, or 基本功率 | 备用功率). A level's kW is the
    // row's, else the head's ("| PRP | NA", "| PRP | 40W": the row's "40kW"); both written and different → the level is left out.
    // The kVA only from the head ("| 主用功率 | 912kVA", "| 备用功率 | 1000kVA"; B: "| 900kVA | 1000kVA" under 基本功率 | 备用功率).
    const ri = L.findIndex((l) => { const c = cellsOf(l); return l.startsWith("|") && c.length === 7 && c[0].startsWith(hm[1] + "/") && /^(50|60)$/.test(c[1]); });
    const rc = ri >= 0 ? cellsOf(L[ri]) : null, kw = (x) => { const m = String(x || "").match(/^(\d+(?:\.\d+)?)kW$/i); return m ? +m[1] : null; };
    const level = (name, headKW, headKVA, rowKW) => {
      const hk = headKW >= 0 ? fig(headKW, "kW") : null, kva = headKVA;
      if (hk != null && rowKW != null && hk !== rowKW) { o.notes.push(["首页功率与额定参数行不同", "power", `${name}: ${hk} / ${rowKW}`]); return null; }
      const k = rowKW ?? hk;
      if (k == null || kva == null) return null;
      if (headKW >= 0 && hk != null) keep(headKW);
      return { kW: k, kVA: kva };
    };
    const iPA = H(/^\| 主用功率 \| \d/), iSA = H(/^\| 备用功率 \| \d/), iSA2 = H(/^\| 主用功率 \| 备用功率 \| \d/);
    const kvaAt = (i, k = 1) => { const m = i >= 0 ? (cellsOf(L[i])[k] || "").match(/^(\d+(?:\.\d+)?)kVA$/i) : null; return m ? +m[1] : null; };
    let prime = null, standby = null;
    const rowOk = rc && +rc[1] === o.freq;
    if (A) {
      prime = level("prime", H(/^\| PRP \| /), kvaAt(iPA), rowOk ? kw(rc[5]) : null);
      standby = level("standby", H(/^\| ESP \| /), iSA >= 0 ? kvaAt(iSA) : kvaAt(iSA2, 2), rowOk ? kw(rc[6]) : null);
      if (prime) keep(iPA); if (standby) keep(iSA >= 0 ? iSA : iSA2);
    } else {
      const ie = H(/^\| 备用功率 \| \d/), kv = H(/^\| \d+(\.\d+)?kVA \| \d+(\.\d+)?kVA$/), c = kv >= 0 ? cellsOf(L[kv]) : [];
      if (kv === ie + 1 && c.length === 2 && parseFloat(c[0]) < parseFloat(c[1])) { standby = level("standby", ie, parseFloat(c[1]), rowOk ? kw(rc[6]) : null); if (standby) keep(kv); }
    }
    if (ri >= 0 && rowOk && (prime || standby || !o.notes.length)) {
      keep(ri);
      // The column headers as the sheet writes them (B writes "项数" for 相数).
      o.specs.push({ key: "voltage", label: "电压 V", value: rc[0] }, { key: "phase", label: A ? "相数" : "项数", value: rc[2] }, { key: "pf", label: "功率因数", value: rc[3] }, { key: "current", label: "最大电流", value: rc[4], unitCell: "A" });
    }
    o.power = {};
    if (prime) o.power.prime = prime;
    if (standby) o.power.standby = standby;
    // Engine / alternator models of the head: "| KTA38-G2A | TAL A49 E" under "| 发动机 | 康明斯" "| 发电机 | 利莱森玛".
    const ei = H(/^\| 发动机 \| /), ai = H(/^\| 发电机 \| /);
    if (ei >= 0 && ai === ei + 1 && L[ai + 1] && cellsOf(L[ai + 1]).length === 2) {
      const [em, am] = cellsOf(L[ai + 1]);
      o.headEngine = em; o.alt = { model: am, brand: cellsOf(L[ai])[1], specs: [] };
      keep(ei); keep(ai); keep(ai + 1);
    }
    const S = [[/^\| (发动机规格|发动机参数) \| /, "engine"], [/^燃油系统$/, "engsys"], [/^(发电机规格|发电机参数)$/, "alternator"],
      [/^(发电机组数据|发电机组性能参数)$/, "genset"], [/^(控制功能|控制系统功能)$/, null], [/^WAY TO$/, null]];
    const D = [
      ["engine", "engPower", /^主用功率$/, "prime"], ["engine", "engPower", /^备用功率$/, "standby"], ["engine", "speed", /^(额定转速|转速)（r\/min）$/],
      ["engine", "cyl", /^(气缸数|缸数)$/], ["engine", "asp", /^(进气系统|进气方式)$/], ["engine", "gov", /^调速器类型$/],
      ["engine", "bore", /^(缸径×冲程|缸径x行程)$/], ["engine", "disp", /^排量$/], ["engine", "compr", /^压缩比$/],
      ["engsys", "exhFlow", /^(排气流量|排烟量)（L\/S）$/], ["engsys", "exhTemp", /^(排气温度|排烟温度)（℃）$/],
      ["engsys", "backPress", /^(最大背压|最大允许排气背压)（kPa）$/], ["engsys", "intakeAir", /^燃烧空气流量（L\/S）$/],
      ["engsys", "oil", /^(机油总容量|机油容量)（L）$/], ["engsys", "coolant", /^冷却液容量\(L\)$/], ["engsys", "cooling", /^冷却方式$/],
      ["alternator", "eff", /^(发电机效率|效率)\(%\)$/], ["alternator", "bearing", /^轴承数$/], ["alternator", "ip", /^防护等级$/],
      ["alternator", "altitude", /^(海拔|海拔要求)$/], ["alternator", "excit", /^励磁方式$/], ["alternator", "insul", /^(绝缘等级\/温升|绝缘等级\/温升等级)$/],
      ["alternator", "thf", /^(THF|电话谐波系数THF)$/],
      ["genset", "vAdjust", /^(电压设定范围|电压整定范围)$/],
    ].map(([part, key, label, tag]) => ({ part, key, label, tag }));
    // The unit of a label cell ("排气流量（L/S）", "冷却液容量(L)") is the figure's: the label carries it, spec-norm reads it there.
    o.specs.push(...sheetLabels(L, D, S, keep, o.notes));
    // Fuel: "| 100%（主用功率）负载燃油消耗 | 203g/kWh | 198.8L/h": the L/h cell.
    for (const [key, load] of [["fuel", "100"], ["fuel75", "75"], ["fuel50", "50"]]) {
      const i = L.findIndex((l) => new RegExp(`^\\| (${load}%（主用功率）负载燃油消耗|燃油消耗@ ${load}%主用功率) \\| `).test(l));
      const c = i >= 0 ? cellsOf(L[i]) : [];
      if (c.length === 3 && /^\d+(\.\d+)?L\/h$/.test(c[2])) { keep(i); o.specs.push({ key, label: c[0], value: c[2] }); }
    }
    // Engine make + model: "| 制造商 / 型号 | 康明斯 KTA38-G2A", "| 制造商 / 型号 | 康明斯 | 4BTA3.9-G2", "| … | YC6A245-D30",
    // "| … | MTU-12V2000G65S", "| 制造商&型号 | 上柴 6KTAA25-G320": the model is the head's engine cell when the cell ends with it
    // (the make is what stands before, "-" or a space dropped); no head engine: a last word with a digit, the make before it.
    const mi = L.findIndex((l) => /^\| (制造商 \/ 型号|制造商&型号) \| /.test(l));
    if (mi >= 0) {
      const cell = cellsOf(L[mi]).slice(1).join(" "), he = o.headEngine;
      let brand = null, model = null;
      if (he && cell.endsWith(he)) { model = he; brand = cell.slice(0, -he.length).replace(/[\s-]+$/, "") || null; }
      else if (!he) { const m = cell.match(/^(?:(\S+?)[\s-])?([A-Z0-9][A-Z0-9.\-/]*\d[A-Z0-9.\-/]*)$/i); if (m) { brand = m[1] || null; model = m[2]; } }
      if (model) { o.brand = brand || ""; o.engine = model; o.line = L[mi]; keep(mi); }
      else o.notes.push(["首页发动机与规格页不同", "engine", `${he} / ${cell}`]);
    }
    // Sizes of the open build (the two PDF columns run together: the cells are found in the lines of the block).
    const oi = L.findIndex((l) => /^(标准配置（开式）|标准型)$/.test(l));
    let i = oi + 1;
    for (; oi >= 0 && i < L.length && !/^(静音型|静音箱|选配|可选配置|集装箱型|标准20尺普柜)$/.test(L[i]); i++) {
      for (const c of L[i].startsWith("|") ? cellsOf(L[i]) : [L[i]]) {
        const dm = c.match(/^(?:外形)?尺寸：(\d+×\d+×\d+)mm$/), wm = c.match(/^重量：(\d+(?:\.\d+)?)kg$/);
        if (dm) { keep(i); o.specs.push({ key: "dims", label: c.split("：")[0], value: `${dm[1]}mm`, build: "open" }); }
        if (wm) { keep(i); o.specs.push({ key: "weight", label: "重量", value: `${wm[1]}kg`, build: "open" }); }
      }
    }
    if (oi >= 0) { keep(oi); keep(i); }
    // PDF câu 8 PR 2: the open build's heading "标准配置（开式）" with a size or weight under it → genset type "开式" (the heading "标准型"
    // names no build; 静音型 / 静音箱 "N/A" and the option list "◇ 静音型 ◇ 拖车式" are not the set's type).
    if (oi >= 0 && L[oi] === "标准配置（开式）" && o.specs.some((sp) => sp.build === "open")) o.specs.push({ key: "gsType", label: "标准配置", value: "开式" });
    // ISO 8528-5 class, once on every sheet: "| - | 根据ISO 8528-5，发电机组符合G3" (or "| - 根据ISO 8528-5，发电机组符合G2 | -").
    const isoAt = L.map((l, k) => [k, (l.match(/根据ISO 8528-5，发电机组符合(G[1-4])(?=\s*(?:\||$))/) || [])[1]]).filter(([, g]) => g);
    if (isoAt.length && new Set(isoAt.map(([, g]) => g)).size === 1) { for (const [k] of isoAt) keep(k); o.specs.push({ key: "iso8528", label: "根据ISO 8528-5，发电机组符合", value: isoAt[0][1] }); }
    else if (isoAt.length) o.notes.push(["ISO 8528-5 ghi hai cấp khác nhau", "iso8528", isoAt.map(([, g]) => g).join(" / ")]);
    o.rows = rows();
    return o;
  };
  // PDF đợt 1, voltgent: the "DIESEL GENERATOR SET / OPEN + SILENT" sheets (file names are hashes; the set is the sheet's
  // first line, "VC138-5-S3", and every page's foot "| www.voltgent.com | VC138-5-S3 | · 01" must name the same set). Two
  // columns of the PDF run together ("| Prime Power (kVA) | 125 | utility interruption. …", "| L/h | Exhaust gas flow | 3.89" +
  // "kg/min": the unit of the line above, then the next label): only the label's own next cell is read, a unit on the next
  // line joins it. Sizes "| Open set | 2150 × 1050 × 1515 mm | 1323 kg | 260 L" / "| Silent set | …" (the open build in specs,
  // the silent one in encSpecs), the current of the standard voltage's row ("| 400/230V | 199.2 A | 180.4": Standby, Prime),
  // the controller line under "| CONTROL | MODULE" ("Deep Sea DSE6120"). The sheets name no alternator model: none is given.
  SHEET_FORMATS.push({ supplierId: "voltgent", format: "voltgent", parts: true, title: /^Datasheet: V[A-Z]*\d\S*$/ });
  SHEET_PICK.voltgent = (lines) => {
    const L = lines.map((l) => String(l).trim()), { keep, rows } = sheetKeeper(L), o = { specs: [], notes: [] };
    // The set: the name every page's foot prints; the sheet's first line ("VC138-5-S3") must be it when present. That line is
    // not kept (a quote must be ≥ 8 characters, verify.mjs): the kept rows start at "DIESEL GENERATOR SET / OPEN + SILENT".
    const hi = L.findIndex((l) => /^DIESEL GENERATOR SET \//.test(l));
    if (hi < 0 || hi > 1) return null;
    // "| www.voltgent.com | VC55-5 | · 01", "… | VC55-5 · 02", "… | VP180-6 ·02", "… | VC55-5 ·": the set, the page number dropped.
    const foot = L.filter((l) => /^\| www\.voltgent\.com \| /.test(l)).map((l) => cellsOf(l)[1].replace(/\s*·\s*\d*$/, ""));
    if (foot.length < 3 || foot.some((x) => x !== foot[0]) || !/^[A-Z]{1,4}\d[A-Z0-9.\-]*$/.test(foot[0])) return null;
    if (hi === 1 && L[0] !== foot[0]) return null;
    // the record's line: the first foot, unique per set ("DIESEL GENERATOR SET / …" is every sheet's: mergeRepeats would fold them)
    o.genset = foot[0]; o.setLine = L.find((l) => /^\| www\.voltgent\.com \| /.test(l));
    keep(hi);
    // PDF câu 8 PR 2: the builds of the sheet's title as written ("DIESEL GENERATOR SET / OPEN + SILENT" → "OPEN + SILENT").
    const tm = L[hi].match(/^DIESEL GENERATOR SET \/ ((?:OPEN|SILENT)(?: \+ (?:OPEN|SILENT))?)$/);
    if (tm) o.specs.push({ key: "gsType", label: "DIESEL GENERATOR SET", value: tm[1] });
    L.forEach((l, i) => { if (/^\| www\.voltgent\.com \| /.test(l)) keep(i); });
    const S = [[/^\| GENERAL \| CHARACTERISTICS$/, "genset"], [/^ENGINE DATA$/, "engine"], [/^\| ALTERNATOR \| DATA$/, "alternator"], [/^\| CONTROL \| MODULE$/, null]];
    const D = [
      ["genset", "pf", /^Power Factor \(Cos Phi\)$/], ["genset", "phase", /^Phase$/], ["genset", "voltage", /^Standard Voltage \(V\)$/],
      ["genset", "speed", /^Rated Speed \(rpm\)$/],
      ["engine", "bore", /^Bore × stroke$/], ["engine", "disp", /^Displacement$/], ["engine", "engType", /^Engine type$/],
      ["engine", "cooling", /^Cooling system$/], ["engine", "gov", /^Governor type$/], ["engine", "compr", /^Compression ratio$/],
      ["engine", "asp", /^Aspiration type$/], ["engine", "cyl", /^Cylinders and arrangement$/],
      ["engine", "exhTemp", /^Maximum exhaust$/, null, /^temperature$/], ["engine", "exhFlow", /^Exhaust gas flow$/, /^(kg\/min|m³\/min|m3\/min)$/],
      ["engine", "backPress", /^Maximum allowed back$/, null, /^pressure$/], ["engine", "starterKw", /^Starting power$/],
      // A unit the PDF put on the next line ("| Intake air flow | 254" + "| L/s | Recommended battery | …"; "| Total coolant
      // capacity | 9" + "| L | (engine only)"; "| Engine oil capacity | 7" + "L"). "4.8" + "(engine ） L": no unit read.
      ["engine", "intakeAir", /^Intake air flow$/, /^(m³\/min|m3\/min|L\/s)$/], ["engine", "coolAir", /^Cooling air flow$/, /^(m³\/min|m3\/min|L\/s)$/],
      ["engine", "battery", /^Recommended battery$/], ["engine", "elecv", /^Auxiliary voltage$/],
      ["engine", "oil", /^Engine oil capacity$/, /^L$/], ["engine", "coolant", /^Total coolant capacity$/, /^L$/],
      ["engine", "fuel", /^100% load PRP$/, /^L\/h$/], ["engine", "fuel75", /^75% load PRP$/, /^L\/h$/], ["engine", "fuel50", /^50% load PRP$/, /^L\/h$/],
      ["alternator", "altPhase", /^Number of phases$/], ["alternator", "poles", /^Poles$/], ["alternator", "insul", /^Insulation$/],
      ["alternator", "ip", /^Enclosure \(according to IEC 34-5\)$/], ["alternator", "excit", /^Excitation system$/],
      ["alternator", "avr", /^Voltage regulator$/], ["alternator", "bearing", /^Number of bearings$/],
    ].map(([part, key, label, join, next]) => ({ part, key, label, join, next }));
    o.specs.push(...sheetLabels(L, D, S, keep, o.notes));
    // A cut aspiration cell ("| Aspiration type | Turbocharged and" + "| Air filter | Dry" + "Aftercooled"): kept as written,
    // as the old "[EN]" tables had it; spec-standard joins the listed ones (CUT_JOIN_LINES, K1), the others stay not standard.
    const ai = L.map((l, i) => (/^\| Aspiration type \| /.test(l) ? i : -1)).filter((i) => i >= 0);
    const cutAsp = o.notes.findIndex((x) => x[0] === "ô bị cắt" && x[1] === "asp");
    if (ai.length === 1 && cutAsp >= 0 && cellsOf(L[ai[0]]).length === 2 && !o.specs.some((sp) => sp.key === "asp")) {
      keep(ai[0]); o.specs.push({ key: "asp", label: "Aspiration type", value: cellsOf(L[ai[0]])[1] }); o.notes.splice(cutAsp, 1);
    }
    // Power: the four label lines of the genset part, each read once.
    const lv = (re) => { const i = L.findIndex((l) => re.test(cellsOf(l)[0] || "") && l.startsWith("|")); const v = i >= 0 ? cellsOf(L[i])[1] : null; return v && /^\d+(\.\d+)?$/.test(v) ? (keep(i), +v) : null; };
    const sa = lv(/^Standby Power \(kVA\)$/), sw = lv(/^Standby Power \(kW\)$/), pa = lv(/^Prime Power \(kVA\)$/), pw = lv(/^Prime Power \(kW\)$/);
    o.power = {};
    if (sa != null || sw != null) o.power.standby = { kVA: sa, kW: sw };
    if (pa != null || pw != null) o.power.prime = { kVA: pa, kW: pw };
    const fi = L.findIndex((l) => /^\| Frequency \(Hz\) \| (50|60)( \||$)/.test(l));
    if (fi >= 0) { o.freq = +cellsOf(L[fi])[1]; keep(fi); }
    // Engine: "| Engine brand | Cummins", "| Engine model | QSB5.9-G31" (the same code as "| Diesel Engine | …").
    const one = (re) => { const i = L.findIndex((l) => re.test(l)); return i >= 0 ? { i, v: cellsOf(L[i])[1] } : null; };
    const eb = one(/^\| Engine brand \| /), em = one(/^\| Engine model \| /), de = one(/^\| Diesel Engine \| /);
    // "| Diesel Engine | 1506A-": the cell the PDF cut at the dash; the engine model line is whole and starts with it.
    // "| Diesel Engine | BF4M2012C" over "| Engine model | BF4M2012C G1": the summary line writes the code's first word; the model
    // line (its own label) is the engine, when it starts with the summary's text.
    // "| Diesel Engine | R24MANS01.2" over "| Engine model | R24MANS01.23A0", "12V4000G14R" over "12V4000G14RF": the summary
    // cell cut at its width (11 characters) — the model line is the engine when it starts with the whole summary text (it may be
    // cut too: "CURSOR13TE2A." — then it is not the web's engine and the sheet is not taken).
    if (em && (!de || keyOf(de.v) === keyOf(em.v) || (/-$/.test(de.v) && em.v.startsWith(de.v)) || em.v.startsWith(de.v + " ") || (de.v.length >= 10 && em.v.startsWith(de.v)))) { o.engine = em.v; o.line = L[em.i]; keep(em.i); if (de) keep(de.i); }
    else if (em) o.notes.push(["hai dòng động cơ khác nhau", "engine", `${em.v} / ${de.v}`]);
    if (eb) { o.brand = eb.v; keep(eb.i); }
    // Current at the standard voltage: the row "| 400/230V | 199.2 A | 180.4" (Standby first, as the header writes).
    const sv = (o.specs.find((sp) => sp.key === "voltage") || {}).value;
    const ci = sv ? L.findIndex((l) => l.startsWith("|") && cellsOf(l)[0].replace(/\s*V$/, "") === sv && /^\d+(\.\d+)? A$/.test(cellsOf(l)[1] || "")) : -1;
    const rv = ci >= 0 ? L.findIndex((l, k) => k < ci && k >= ci - 8 && /^\| Rated voltage \| Standby/.test(l)) : -1;
    if (rv >= 0) { keep(rv); keep(ci); o.specs.push({ key: "current", label: "Standby current", value: cellsOf(L[ci])[1] }); }
    // Sizes of the two builds.
    for (const [re, build] of [[/^\| Open set \| /, "open"], [/^\| Silent set \| /, "enclosed"]]) {
      const i = L.findIndex((l) => re.test(l)), c = i >= 0 ? cellsOf(L[i]) : [];
      if (c.length !== 4 && c.length !== 3) continue;
      keep(i);
      const put = (sp) => (build === "open" ? o.specs : (o.encSpecs = o.encSpecs || [])).push({ ...sp, build });
      if (/^\d+ × \d+ × \d+ mm$/.test(c[1])) put({ key: "dims", label: "Dimensions (L × W × H)", value: c[1] });
      if (/^\d+(\.\d+)? kg$/.test(c[2])) put({ key: "weight", label: "Dry weight", value: c[2] });
      if (/^\d+(\.\d+)? L$/.test(c[3] || "")) put({ key: "tank", label: "Fuel tank", value: c[3] });
    }
    const ki = L.findIndex((l) => /^\| CONTROL \| MODULE$/.test(l));
    if (ki >= 0 && L[ki + 1] && !L[ki + 1].startsWith("|")) { o.ctl = { label: "CONTROL MODULE", value: L[ki + 1], i: ki + 1 }; keep(ki); keep(ki + 1); }
    o.rows = rows();
    return o;
  };
  // Source numbers of the crawl (suppliers/CLAUDE.md "Số nguồn"): product pages 101–999 then 10001–19999, datasheets
  // 1001–1999 then 20001–29999. The same ranges as isPageNo / isSheetNo of suppliers/crawl-specs.mjs (this file runs in
  // the browser too, so it has its own copy; crawl-so-tran.test.mjs checks both agree on every number).
  const isPageNo = (n) => (n >= 101 && n <= 999) || (n >= 10001 && n <= 19999);
  const isSheetNo = (n) => (n >= 1001 && n <= 1999) || (n >= 20001 && n <= 29999);
  // The format of one stored table (null: not on the list).
  const sheetFormatOf = (s, t) => SHEET_FORMATS.find((x) => x.supplierId === s.id && isSheetNo(+t.n) && x.title.test(String(t.title || "").trim())) || null;
  // For sheet-datasheets.mjs: the reading of a whole sheet (its pdfText lines), or null.
  // A supplier may have more than one format (PDF đợt 1: kaihua's HC and KH sheets): the first that reads the sheet.
  const sheetPick = (supplierId, lines) => { for (const f of SHEET_FORMATS.filter((x) => x.supplierId === supplierId)) { const o = SHEET_PICK[f.format](lines); if (o) return o; } return null; };
  // The record of one listed sheet: the engine (make, model, cylinders, displacement, bore × stroke) with the set's power.
  function sheetRecords(s, x, t, ti, note) {
    const o = SHEET_PICK[x.format](t.rows || []), title = String(t.title || "").trim();
    if (!o || !o.genset) { note(null, "tờ trong danh sách SHEET_FORMATS: không thấy dòng model tổ máy", title); return []; }
    if (title !== `Datasheet: ${o.genset}`) { note(null, "tờ trong danh sách SHEET_FORMATS: tiêu đề khác model tổ máy của tờ", `${title} / ${o.genset}`); return []; }
    // A code written with spaces ("KSD 1403 NA", "DC09 072A 0211", "BF4M 2011") is taken as written, as ENGINE_CELL_TABLES does
    // for the same supplier's summary tables (isCode is not widened): letters, digits, ". - /" and at most three spaces, a digit.
    // Not a model: a displacement ("2.4 L", "6.7LNA", "10 LT" of the PSI gas sets) or two engines ("2X TWD1683GE": a twin set,
    // as the summary tables' "2X DC13…", no record).
    if (/^\d+(?:[.,]\d+)?\s*L(?:T|NA|TA)?$/i.test(o.engine || "")) { note(null, "tờ trong danh sách SHEET_FORMATS: ô động cơ chỉ ghi dung tích", o.engine); return []; }
    if (/^\d+\s*X\s/i.test(o.engine || "")) { note(null, "tờ trong danh sách SHEET_FORMATS: tổ máy nhiều động cơ", o.engine); return []; }
    const spaced = o.engine && /^[A-Z0-9][A-Z0-9.\-\/]*( [A-Z0-9][A-Z0-9.\-\/]*){1,3}$/i.test(o.engine) && /\d/.test(o.engine);
    if (!o.engine || !(isCode(engineCode(o.engine)) || spaced)) { note(null, "tờ trong danh sách SHEET_FORMATS: không đọc được model động cơ", o.engine || ""); return []; }
    const makes = [], b = brandIn(o.brand || "", ENGINE_BRANDS);
    if (b.length === 1) addMake(makes, b[0], "dòng hãng của tờ");
    let specs = o.specs;
    // A displacement the sheet writes with no unit anywhere (33 green-power sheets "| Cylindrée totale | Cilindrada | 8800",
    // cgm "SERIE 4" sheets): left out, not given "cc" by its size; a figure normFig cannot compare votes against the majority of
    // every supplier (đo top 30 #1343).
    // (A unit the sheet writes in the LABEL, landtop's "Displacement (L) | 7.98", comes as the reader's `unitCell`: not bare.)
    const bare = specs.filter((sp) => sp.key === "disp" && /^\d+([.,]\d+)?$/.test(sp.value) && !sp.unitCell);
    // EXCEPTION for the green-power sheets only (Khoa 08/12/2026: 33 sheets write the displacement with no unit, "8800", "18130"): read as cc,
    // the value stays the sheet's figure word for word ("8800", it must be in the stored row) and the spec carries `unitCell: "cc"`, which
    // spec-norm / config-bot / spec-standard already read as the unit cell. Not a rule of spec-norm nor of any other supplier (cgm "SERIE 4"
    // sheets: still left out).
    if (bare.length && x.supplierId === "green-power-generators") { specs = specs.map((sp) => (bare.includes(sp) ? { ...sp, unitCell: "cc" } : sp)); note(null, "tờ trong danh sách SHEET_FORMATS: dung tích không ghi đơn vị, đọc là cc theo Khoa 08/12/2026", bare[0].value); }
    else if (bare.length) { note(null, "tờ trong danh sách SHEET_FORMATS: dung tích không ghi đơn vị, không đọc", bare[0].value); specs = specs.filter((sp) => !bare.includes(sp)); }
    for (const d of x.drop || []) {
      if (d.genset !== o.genset || d.engine !== o.engine || !specs.some((sp) => d.keys.includes(sp.key))) continue;
      note(o.rows.indexOf(o.line), "bỏ thông số theo tờ", `${d.keys.join(", ")}: ${d.khoa}, ${d.why}`);
      specs = specs.filter((sp) => !d.keys.includes(sp.key));
    }
    const power = o.power && o.power.prime && o.power.standby && o.power.prime.kW > o.power.standby.kW ? null : o.power;
    if (o.power && !power) note(null, "prime lớn hơn standby: để trống cả hai", title);
    // The record's line is the sheet's GENSET row: mergeRepeats folds records of one supplier with the same model and line,
    // and two sheets with the same engine (cgm 275CU and 300CU, both QSG12-G2) have the same engine row.
    // parts formats (PDF đợt 1): the sheet's head line naming the set ("| 型号：PWC1000 | 400V丨50Hz丨1500RPM"), as unique.
    const line = (x.parts && o.setLine) || (o.rows || [])[0] || o.line;
    const engine = isCode(engineCode(o.engine)) ? engineCode(o.engine) : o.engine;
    const rec = { supplierId: s.id, n: t.n, table: ti, title, row: (t.rows || []).indexOf(line), line, header: t.header || [], kind: "engine",
      model: engine, makes, genset: o.genset, power, freq: o.freq || null, other: null, specs, lines: { header: t.header || [], rows: t.rows || [] } };
    return x.parts ? partsRecords(x, o, rec, note) : [rec];
  }
  // The records of a sheet read with every part (PDF đợt 1, `parts: true` formats; Khoa 12/12/2026 "đủ mọi trường tờ ghi"):
  // as a table row with an engine and an alternator cell (fromSupplier): the engine record keeps the genset + engine figures
  // and names the alternator in `other`; the alternator record (only when the sheet writes an alternator MODEL, and only a
  // code, isCode / ALT_CODE: a make alone gives none) keeps the genset + alternator figures; both share the sheet's genset
  // row, so the genset doc counts the sheet once. The controller is a genset figure (`controller`) only when the sheet writes
  // a model controllersIn knows ("ComAp InteliNano AMF 5"); a make alone ("Comap standard auto control") gives nothing.
  // `encSpecs`: the figures of the sheet's OTHER build (silent / enclosed set: size, weight), read only by the standard.
  // A power level whose kW / kVA do not fit one set (fitPair) is left out, noted; the frequency is the sheet's own.
  function partsRecords(x, o, rec, note) {
    for (const [reason, key, value] of o.notes || []) note(null, `tờ trong danh sách SHEET_FORMATS: ${reason}`, `${key}: ${value}`);
    // Every figure must have its key's shape (SPEC.ok), whichever line it came from: otherwise left out, noted.
    const shaped = (sp) => { const ok = SPEC[sp.key] && (SPEC[sp.key].ok.test(sp.value) || !!(x.shape && x.shape[sp.key] && x.shape[sp.key].test(sp.value))); if (!ok) note(null, "tờ trong danh sách SHEET_FORMATS: giá trị không đúng dạng", `${sp.key}: ${sp.value}`); return ok; };
    rec = { ...rec, specs: rec.specs.filter(shaped) };
    o = { ...o, encSpecs: (o.encSpecs || []).filter(shaped), alt: o.alt && { ...o.alt, specs: (o.alt.specs || []).filter(shaped) } };
    const ctl = o.ctl && controllersIn(o.ctl.value).find((c) => c.model);
    if (o.ctl && !ctl) note(o.ctl.i ?? null, "tờ trong danh sách SHEET_FORMATS: bộ điều khiển không ghi model", o.ctl.value);
    const gen = [...rec.specs, ...(ctl ? [{ key: "controller", label: o.ctl.label, value: o.ctl.value }] : [])];
    const power = {};
    for (const [lvl, p] of Object.entries(rec.power || {})) {
      if (p.kVA != null && p.kW != null && !(p.kVA >= p.kW && fitPair(p.kVA, p.kW))) { note(null, "tờ trong danh sách SHEET_FORMATS: kW / kVA không khớp một tổ máy", `${lvl} ${p.kW} kW / ${p.kVA} kVA`); continue; }
      power[lvl] = p;
    }
    const freq = sheetGates(gen, o, power, rec, note);
    rec = { ...rec, freq };
    const enc = (o.encSpecs || []).length ? { encSpecs: o.encSpecs } : {};
    const scoped = (sp, part) => SPEC[sp.key] && (SPEC[sp.key].scope === "genset" || SPEC[sp.key].scope === part);
    const alt = o.alt && o.alt.model && isCode(o.alt.model) ? o.alt : null;
    if (o.alt && o.alt.model && !alt) note(null, "tờ trong danh sách SHEET_FORMATS: model đầu phát không đọc được", o.alt.model);
    const eng = { ...rec, power: Object.keys(power).length ? power : null, other: alt ? alt.model : null, specs: gen.filter((sp) => scoped(sp, "engine")), ...enc, sheetParts: true };
    if (!alt) return [eng];
    const am = [], ab = brandIn(alt.brand || "", ALT_BRANDS);
    if (ab.length === 1) addMake(am, ab[0], "dòng hãng của tờ");
    return [eng, { ...eng, kind: "alternator", model: alt.model, makes: am, other: rec.model,
      specs: [...gen.filter((sp) => scoped(sp, "alternator")), ...(alt.specs || []).filter((sp) => scoped(sp, "alternator"))] }];
  }
  // Cross-checks of one sheet (PDF đợt 1, the sheets' own slips: pauway PWP17 "161 L/h" at 12 kW, PWC1250 engine 971 kW under a
  // 1000 kW set): a figure that breaks one is LEFT OUT, never mended, and noted ("tờ: số trái luật kiểm chéo"). Rules, each on the
  // sheet's own figures only: fuel L/h ÷ (set kW × load) in 0.15–0.6 L/kWh, and 100 % > 75 % > 50 % (else the three are left out);
  // current within 4 % of standby or prime kVA ÷ (√3 × V); engine kW of a level ≥ the set's kW of that level and ≤ 1.6 ×; speed
  // 1500 / 3000 rpm at 50 Hz, 1800 / 3600 at 60 Hz (else speed AND frequency are left out); 2–60 kg per kVA; each size 300–16000
  // mm; cylinders × π/4 × bore² × stroke within 5 % of the displacement (else the three are left out); cylinders = the "12V" of
  // the engine code. Returns the frequency to keep.
  function sheetGates(specs, o, power, rec, note) {
    const drop = (sp, why) => { const i = specs.indexOf(sp); if (i >= 0) { specs.splice(i, 1); note(null, "tờ: số trái luật kiểm chéo", `${sp.key} ${sp.value}: ${why}`); } };
    const fig = (sp) => { const m = sp && String(sp.value).replace(",", ".").match(/\d+(?:\.\d+)?/); return m ? +m[0] : null; };
    const one = (k) => specs.filter((sp) => sp.key === k);
    const P = power, setKW = (P.prime || P.standby || {}).kW, setKVA = (P.standby || P.prime || {}).kVA;
    const fuels = [["fuel", 1], ["fuel75", 0.75], ["fuel50", 0.5]].map(([k, ld]) => [one(k)[0], ld]).filter(([sp]) => sp && /l\/h/i.test(`${sp.value} ${sp.unitCell || ""}`));
    for (const [sp, ld] of fuels) { const r = setKW ? fig(sp) / (setKW * ld) : null; if (r != null && (r < 0.15 || r > 0.6)) drop(sp, `${r.toFixed(2)} L/kWh ở ${setKW} kW × ${ld}`); }
    const f3 = ["fuel", "fuel75", "fuel50"].map((k) => one(k)[0]);
    if (f3.every(Boolean) && !(fig(f3[0]) > fig(f3[1]) && fig(f3[1]) > fig(f3[2]))) for (const sp of f3) drop(sp, "100 % > 75 % > 50 % không đúng");
    const v = one("voltage")[0], V = v ? fig(v) : null;
    for (const sp of one("current")) {
      const I = fig(sp), ok = [P.standby, P.prime].some((p) => p && p.kVA && V && Math.abs(I / ((p.kVA * 1000) / (Math.sqrt(3) * V)) - 1) <= 0.04);
      if (V && (P.standby || P.prime) && !ok) drop(sp, `${I} A ≠ kVA ÷ (√3 × ${V} V)`);
    }
    for (const sp of one("engPower")) {
      const lvl = /备用|standby/i.test(sp.label) ? "standby" : /主用|prime/i.test(sp.label) ? "prime" : null, g = lvl && P[lvl] && P[lvl].kW, e = fig(sp);
      if (g && /kw/i.test(`${sp.value} ${sp.unitCell || ""}`) && (e < g || e > 1.6 * g)) drop(sp, `${lvl}: động cơ ${e} kW, tổ máy ${g} kW`);
    }
    let freq = rec.freq;
    for (const sp of one("speed")) {
      const n = fig(sp), fits = (freq === 50 && (n === 1500 || n === 3000)) || (freq === 60 && (n === 1800 || n === 3600));
      if (freq && !fits) { drop(sp, `${n} rpm ở ${freq} Hz`); note(null, "tờ: số trái luật kiểm chéo", `tần số ${freq} Hz: tốc độ ${n} rpm, để trống`); freq = null; }
    }
    for (const sp of [...one("weight"), ...(o.encSpecs || []).filter((x) => x.key === "weight")]) {
      const r = setKVA ? fig(sp) / setKVA : null;
      if (r != null && (r < 2 || r > 60)) { if (specs.includes(sp)) drop(sp, `${r.toFixed(1)} kg/kVA`); else { o.encSpecs.splice(o.encSpecs.indexOf(sp), 1); note(null, "tờ: số trái luật kiểm chéo", `weight ${sp.value}: ${r.toFixed(1)} kg/kVA`); } }
    }
    for (const sp of [...one("dims"), ...(o.encSpecs || []).filter((x) => x.key === "dims")]) {
      const xs = (String(sp.value).match(/\d+/g) || []).map(Number);
      if (xs.length !== 3 || xs.some((x) => x < 300 || x > 16000)) { if (specs.includes(sp)) drop(sp, "kích thước ngoài 300–16000 mm"); else { o.encSpecs.splice(o.encSpecs.indexOf(sp), 1); note(null, "tờ: số trái luật kiểm chéo", `dims ${sp.value}`); } }
    }
    const cyl = one("cyl")[0], bore = one("bore")[0], disp = one("disp")[0];
    const vm = String(rec.model || "").match(/(?:^|[^\d])(8|10|12|16|18|20)V/i);
    if (cyl && vm && fig(cyl) !== +vm[1]) drop(cyl, `mã động cơ ${rec.model} ghi ${vm[1]} xi lanh`);
    const bm = bore && String(bore.value).match(/(\d+(?:\.\d+)?)\s*[×xX*]\s*(\d+(?:\.\d+)?)/), c2 = one("cyl")[0];
    if (c2 && bm && disp && /l/i.test(String(disp.value)) && !/cc|ml/i.test(String(disp.value))) {
      const L = fig(c2) * Math.PI / 4 * (+bm[1]) ** 2 * (+bm[2]) / 1e6, d = fig(disp);
      if (Math.abs(L / d - 1) > 0.05) for (const sp of [c2, bore, disp]) drop(sp, `${fig(c2)} × π/4 × ${bm[1]}² × ${bm[2]} = ${L.toFixed(2)} L ≠ ${d} L`);
    }
    return freq;
  }
  // Genset power from the set's NAME, for tables Khoa listed (câu 7 = C, Khoa 20/11/2026), and the engine's output from a
  // named cell. huatai n111: "输出功率 (KW/KVA)" holds the engine's bore / stroke ("140/165"), no cell gives the set's power;
  // "200GF" … "1000GF" is the set's kW (each row's current is that kW at 400 V, cos φ 0.8; 167 / 167 "NNNGF" rows of huatai's
  // other tables read the same kW), the level is not written → `rated`. Keyed by supplier + n + first header line word for
  // word; every record of the table whose genset is "<kW>GF" and whose `engCell` is its engine model.
  const NAMED_POWER = [
    { supplierId: "huatai-yangzhou", n: 111, khoa: "Khoa 20/11/2026", name: /^(\d{2,4})GF$/i,
      header: "| 组型号Type of set | 输出功率 Power of output (KW/KVA) | 额定电流Rated current (A) | 柴油机参数 Parameters of set | 机组尺寸及重量 Size and weight of machine set",
      engCell: 3, engPower: [4, "柴油机参数 额定功率 power (KW)"] },
  ];
  function namedPower(s, list, note) {
    const ex = NAMED_POWER.filter((x) => x.supplierId === s.id);
    if (!ex.length) return list;
    return list.map((o) => {
      const x = ex.find((x) => x.n === o.n && String(o.header?.[0] ?? "").trim() === x.header);
      if (!x || o.kind !== "engine") return o;
      const m = String(o.genset || "").trim().match(x.name), cells = cellsOf(o.line || "");
      if (!m || String(cells[x.engCell] ?? "").trim() !== String(o.model).trim()) { note({ n: o.n, title: o.title }, o.table, o.row ?? null, "công suất theo tên không áp", o.genset); return o; }
      const ep = String(cells[x.engPower[0]] ?? "").trim();
      const specs = (o.specs || []).filter((sp) => sp.key !== "engPower");
      if (/^\d+(\.\d+)?$/.test(ep)) specs.push({ key: "engPower", label: x.engPower[1], value: ep });
      return { ...o, power: { rated: { kW: +m[1] } }, specs, powerFrom: "tên tổ máy" };
    });
  }
  // Figure columns of tables whose first header line has one cell fewer than the rows (S6-1, điều phối 21/11/2026), an explicit
  // list, not a rule. tecnogen n2001–n2010 (10 tables, 229 rows): "| MODEL | kVA LTP | … | | Regulator | Cylinder | cm3 | …" lost
  // one of its trailing blank cells, so neither header line lines up as a whole and only the second line's "Kg" was read. The
  // first line's cells up to "Cylinder" do line up (the second line puts "Engine" over cell 5, the engine of every record).
  // Read only for the table's engine records whose `engCell` is the record's engine, when the header cells named in `titles`
  // are word for word those (a re-crawl with another header lapses, noted) and the value has the key's shape.
  // S6-6 (Khoa 21/11/2026 "làm các cột còn lại"): "kWm 1500 rpm" / "kWm 1800 rpm" → two `engPower` figures, each with its own
  // label (spec-norm takes the speed from the label: cond.rpm 1500 / 1800), so neither overwrites the other.
  // S8-2 (Khoa 22/11/2026 "làm cc → L"): "cm3" → `disp`, label "cm3" as the header writes it; spec-norm reads the unit cc from
  // the label and turns it into litres with l_from_cc of web/conversions.js (S8-1), so the figure votes in litres. NOT read:
  // "Aspiration" (cells "N" / "T", no legend on the pages, the shape `asp` asks for is not met) and "Cons. 70%" (the catalog has
  // fuel at 100 / 75 / 50 % load only). A dash cell ("--", "- - -") is no value.
  const COLUMN_SPECS = [
    { supplierId: "tecnogen", n: [2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010], why: "điều phối 21/11/2026 (S6-1, S6-6); Khoa 22/11/2026 (S8-2)",
      titles: [[0, 7, "Cylinder"], [0, 8, "cm3"], [0, 9, "kWm 1500 rpm"], [0, 10, "kWm 1800 rpm"], [1, 5, "Engine"]], engCell: 5,
      specs: [["cyl", 7, "Cylinder"], ["disp", 8, "cm3"], ["engPower", 9, "kWm 1500 rpm"], ["engPower", 10, "kWm 1800 rpm"]] },
    // green-power-generators (Ý): bảng "MODELLO MODEL | … | MOTORE ENGINE" mà đường chung đã ra bản ghi động cơ nhưng không đọc cột
    // "CIL." (số xi lanh; tiêu đề ba tầng "CIL." / "N."), Khoa 07/12/2026 (dieu-tra-IB2600601829 mục 4: GP88 A/C ghi 6BTA5.9G5 6 xi
    // lanh mà Gợi ý không loại ở HSMT đòi đúng 4 xi lanh). Dòng đã lưu không có ô trống đầu: ô 4 = động cơ, ô 5 = REG, ô 6 = CIL.
    // n115 / n117 / n126 đọc ở ENGINE_CELL_TABLES (đã có cột này), không liệt kê. Dòng thiếu ô REG (cột lệch) thì ô 6 không có dạng
    // số xi lanh → specFits bỏ, để trống. Cột "REG" (M / E) KHÔNG đọc: trang không chú thích chữ.
    { supplierId: "green-power-generators", n: [105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 116, 118, 119, 120, 121], why: "Khoa 07/12/2026 (cột CIL.)",
      titles: [[0, 4, "MOTORE ENGINE"], [1, 2, "REG"], [1, 3, "CIL."]], engCell: 4,
      specs: [["cyl", 6, "CIL. N."]] },
  ];
  // The count of a "cylinders - bore × stroke" cell (comboSpecs, duong-kinh-hanh-trinh-2): a `cyl` of the record when the row gives no
  // cylinder cell of its own; the same count there → nothing more; another count → neither the count nor the bore × stroke of the cell
  // is read (note; Khoa 01/12/2026: "mâu thuẫn → không đọc từ ô gộp, liệt kê").
  function comboCyls(s, list, note) {
    return list.map((o) => {
      const sp = (o.specs || []).find((x) => x.comboCyl);
      if (!sp) return o;
      const own = o.specs.filter((x) => x.key === "cyl"), z = +sp.comboCyl;
      const { comboCyl, ...bore } = sp;
      if (own.length && own.some((x) => (String(x.value).match(/\d{1,2}/) || [])[0] !== String(z))) {
        note(s.specTables[o.table] || { n: o.n, title: o.title }, o.table, o.row ?? null, "ô gộp xi lanh-đường kính×hành trình: số xi lanh khác ô xi lanh của dòng, không đọc ô gộp", `${sp.joinedCells[0]} ↔ ${own.map((x) => x.value).join(" / ")}`);
        return { ...o, specs: o.specs.filter((x) => x !== sp) };
      }
      return { ...o, specs: [...o.specs.map((x) => (x === sp ? bore : x)), ...(own.length ? [] : [{ key: "cyl", label: sp.label, value: String(z), joinedCells: sp.joinedCells }])] };
    });
  }
  function columnSpecs(s, list, note) {
    const ex = COLUMN_SPECS.filter((x) => x.supplierId === s.id);
    if (!ex.length) return list;
    return list.map((o) => {
      const x = ex.find((x) => x.n.includes(+o.n));
      if (!x || o.kind !== "engine") return o;
      const t = { n: o.n, title: o.title }, hs = (o.header || []).map(cellsOf), cells = cellsOf(o.line || "");
      if (!x.titles.every(([h, i, w]) => String(hs[h]?.[i] ?? "").trim() === w)) { note(t, o.table, o.row ?? null, "cột thông số theo danh sách không áp: đổi tiêu đề", String(o.header?.[0] ?? "")); return o; }
      if (String(cells[x.engCell] ?? "").trim() !== String(o.model).trim()) return o;
      const add = [];
      for (const [key, i, label] of x.specs) {
        const v = specVal(cells[i]);
        if (!v || /^[-–—\s]+$/.test(v) || [...(o.specs || []), ...add].some((sp) => sp.key === key && (key !== "engPower" || sp.label === label))) continue;
        if (!specFits(key, v)) { note(t, o.table, o.row ?? null, "thông số không đúng dạng: để trống", `${key}=${v}`); continue; }
        add.push({ key, label, value: v });
      }
      return add.length ? { ...o, specs: [...(o.specs || []), ...add] } : o;
    });
  }
  // Spec keys of a whole table form left out (catalog-b3, Khoa 20/11/2026), an explicit list, not a rule: matched by supplier
  // AND a title in the table's header. zhengchi-power's tables of "整机编号" (n102+): the "缸数 | 排量(L)" columns disagree with
  // the other suppliers' figures for the same engine (displacement 164 of 321 models, cylinders 57 of 373: WP2.3D25E200
  // "6 | 8.2" against 4 cylinders, 2.3 L), so the figures are not taken for the engine. Everything else of the rows is read
  // as before. The n101 table ("机组型号") is not listed.
  // Make written in the rows of a whole table form counts at the LOWEST level ("tên trang") instead of "dòng bảng"
  // (catalog-b3, Khoa 20/11/2026), an explicit list: matched by supplier AND a title in the table's header. zhengchi-power's
  // "整机编号" tables put the BRAND OF A WHOLE CATALOGUE CATEGORY in the "品牌" cell ("上柴" covers SDEC's own SC-series and the
  // licensed Mitsubishi S12R / S16R; "潍柴" covers WP, M26 / M33, PHF, K41xx, R61xx, D226B, 495D), so it is not the maker of
  // each engine. At row level that one vote turned Mitsubishi / Ricardo / Wudong engines of other suppliers to "chưa rõ" or to
  // another make (22 engines, 3,828 row-turns). As a page-level vote it still names the make where nothing higher exists.
  // Suppliers whose code cells may carry U+FF0D (full-width hyphen) as the hyphen (catalog-b3, Khoa 20/11/2026). Only zhengchi-power
  // (4 rows: n112 / n113 / n114 / n116 "YC12VTD…－D30"); aosif, jiangchai-xuzhou, walter-yangzhou, westinpower write the same in
  // their own codes and were NOT listed (not approved). buoc-3-p2 (điều phối 24/11/2026, brief "gạch ngang toàn chiều rộng" of
  // họ P2) lists them too: only the character changes, the rest of the cell is the source's word for word.
  // Rows that end in a link label with no column title (see the row loop; welland-va-related, điều phối 12/12/2026). The header
  // line is the table's FIRST header line, word for word.
  const LINK_TAIL = [{ supplierId: "welland-power", cell: "View", freqCell: 3, header: "| | GenName | ESP kVA | Phases | Freq | Engine Brand | Engine Model | EU Emissions Level | Radtype | Alternator Brand | Alt. Model |" }];
  const DASH_FIX = [{ supplierId: "zhengchi-power", khoa: "Khoa 20/11/2026" }, ...["aosif", "jiangchai-xuzhou", "walter-yangzhou", "westinpower"].map((supplierId) => ({ supplierId, khoa: "Khoa 25/11/2026 (bước 3, họ P2)" }))];
  // An engine cell naming two codes, the second shortened ("TAD1650GE(1345GE)", sanq-power n111 / n117; Khoa 21/11/2026 "A"): the page
  // does not say what the bracket means, and other suppliers give the two codes different displacements (TAD750GE 7.15 L /
  // TAD532GE 4.76 L, TAD1650GE 16.12 L / TAD1345GE 12.78 L). An explicit list: no engine record, the row's alternator is kept.
  // eastern-lion-fuan n122 / n141 / n146 / n151 (S6-3, điều phối 21/11/2026): "(YD4KD) YD485D", one row each; the tables do not say
  // what the bracket means (YD4KD appears nowhere else on them) and the whole cell was the engine model. Same rule.
  // The codes of a maker's shell columns (open base frame "B20".."B3000", canopy "C20".."C1500" / "CT40" / "SH40", panels "QM45" /
  // "QA1000"): an explicit list (supplier + n), not a rule on the shape: "B800" is a model of other makers (sua-nho-luot-7).
  const SHELL_CELLS = [{ supplierId: "cgm-italia", n: [101, 1001], code: /^(?:B|C|CT|SH|QM|QA)\d{2,4}\+?$/ }];
  // The engine cells of those rows, cell by cell (buoc-3-cgm-fpt, Khoa 25/11/2026 "đọc các ô đó"): cgm-italia n101 writes the make
  // before a code with a space ("FPT N45 SM3", "KOHLER KDI 2504M", "REHLKO KSD 1403TCA"), which isCode does not take, so the row
  // got its shell code ("B100") as the engine until #1244, then no engine. An explicit list (supplier + n + the first header line
  // word for word + the engine cell word for word), NOT a rule: isCode stays as it is for codes with a space in every table.
  // `model` is the cell without the make word, and "NEF" (FPT's series word before a code that starts with a letter) goes as
  // verticalCode drops it ("FPT NEF N67TM4" → "N67TM4"); the key is then the one other suppliers use for the same text
  // (N67TM4, CURSOR13TE2A, KDI2504M, KSD1403TCA…), no near code is merged (N45SM3 is not NEF45SM3). The make is the word of the
  // cell, read through ENGINE_BRANDS (so "REHLKO" is Kohler by the make alias, Khoa 30/11/2026; the cell stays as written). "P158LE" (a Doosan-shaped
  // code the row could not place: the header has fewer cells than the row) has no make in the cell: none. The record is the
  // table row's own (power, specs walked from the engine cell). A cell not on the list stays unread, noted as before.
  const SHELL_ENGINE_HEADER = "| | Model | PDF | PRP | STYB | Engine | M/E | Emissions | No. of cylinders | Net mechanical power | ¾ load consumption | Tank | Open base frame | Soundproof canopy | dB(A) at 7 mt | Manual panel | Automatic panel";
  const SHELL_ENGINE_CELLS = [{ supplierId: "cgm-italia", n: [101], header: SHELL_ENGINE_HEADER, engCell: 6, khoa: "Khoa 25/11/2026", cells: {
    "FPT N45 SM3": ["N45 SM3", "FPT"], "FPT N45 TM2A": ["N45 TM2A", "FPT"], "FPT N45T M3": ["N45T M3", "FPT"], "FPT N45 SM1F": ["N45 SM1F", "FPT"],
    "FPT N67 SM1": ["N67 SM1", "FPT"], "FPT N67 TM4": ["N67 TM4", "FPT"], "FPT NEF N67TM4": ["N67TM4", "FPT"], "FPT NEF N67TM7": ["N67TM7", "FPT"],
    "FPT NEF N67TE8P": ["N67TE8P", "FPT"], "FPT NEF N67TE1PV": ["N67TE1PV", "FPT"], "FPT NEF N67TE3PV": ["N67TE3PV", "FPT"],
    "FPT NEF N67TEVP06.00": ["N67TEVP06.00", "FPT"], "FPT NEF N67 TEVP05.00": ["N67 TEVP05.00", "FPT"],
    "FPT CURSOR87 TE4": ["CURSOR87 TE4", "FPT"], "FPT CURSOR87 TE3F": ["CURSOR87 TE3F", "FPT"], "FPT CURSOR87 TE1PV": ["CURSOR87 TE1PV", "FPT"],
    "FPT CURSOR13 TE2A": ["CURSOR13 TE2A", "FPT"], "FPT CURSOR13 TE3A": ["CURSOR13 TE3A", "FPT"], "FPT CURSOR13 TE6W": ["CURSOR13 TE6W", "FPT"],
    "FPT CURSOR13 TE7W": ["CURSOR13 TE7W", "FPT"], "FPT CURSOR13 TE2F": ["CURSOR13 TE2F", "FPT"], "FPT CURSOR16 TE1W": ["CURSOR16 TE1W", "FPT"],
    "KOHLER KDI 2504M": ["KDI 2504M", "Kohler"], "KOHLER KDI 1903TCR": ["KDI 1903TCR", "Kohler"], "KOHLER KDI 2504TCR": ["KDI 2504TCR", "Kohler"],
    "REHLKO KSD 1403TCA": ["KSD 1403TCA", "REHLKO"], "P158LE": ["P158LE", null],
  } }];
  const TWO_CODE_CELLS = [{ supplierId: "sanq-power", n: [111, 117], code: /^[A-Z]+\d+([A-Z]+)\(\d+\1\)$/, khoa: "Khoa 21/11/2026" },
    { supplierId: "eastern-lion-fuan", n: [122, 141, 146, 151], code: /^\(YD4KD\) YD485D$/, khoa: "điều phối 21/11/2026 (S6-3)" }];
  // An engine cell naming two engines joined by "或" (or): "ZS1110或295D", xingguang-jiangsu n108 (bang-roi-29, điều phối
  // 21/11/2026, same rule as TWO_CODE_CELLS). The cell failed isCode, so the alternator "STC-12" of the next cell was read as
  // the ENGINE. An explicit list (supplier + n + the cell indexes of the header "柴油机型号 | 发电机型号"): no engine record,
  // the code of `altCell` is the alternator, noted "một ô ghi hai mã". n110 writes "或" in the ALTERNATOR cell ("TZHW或TFW")
  // and reads its engine right: not listed.
  // An engine cell that is a bare number ("195", "1100", "4100"), zhengdian-zhengzhou n107 (S6-4, điều phối 21/11/2026): isCode
  // passes it over, so the alternator "STC-5-4" of the next cell was read as the ENGINE (role swap, 6 rows). An explicit list
  // (supplier + n + the header titles of the two cells): the bare number of `engCell` is the engine model as written, the code
  // of `altCell` the alternator. Khoa's rule for "ZS195 / 195": no make (none looked up), no code made up ("195" stays "195").
  // A vertical sheet whose page title names the OTHER frequency (verticalSheet leaves the frequency empty, noted): the sheet's
  // own line is trusted, one sheet at a time (dung-tich-cot-nham, Khoa 30/11/2026 "ok"). Hit only when supplier, n, genset model,
  // the frequency read from the sheet and the line word for word all match. The rule itself does not change.
  const SHEET_FREQ_TRUST = [
    { supplierId: "kubota-japan", n: 125, genset: "J324", freq: 60, line: "| Frequency | Hz | 60", khoa: "Khoa 30/11/2026",
      why: "kubota n125 J324: tin bảng thông số (\"| Frequency | Hz | 60\"), chữ \"50Hz\" trên tên trang không tính" },
  ];
  const BARE_ENGINE_CELLS = [{ supplierId: "zhengdian-zhengzhou", n: [107], engCell: 3, altCell: 4, code: /^\d{3,4}$/, header: "柴油机型号 | 发电机型号", why: "điều phối 21/11/2026 (S6-4)" }];
  // Twin-engine sets read as ONE engine record carrying `units` (baifa n101–n106 TWIN, "2*TAD1355GE"; catalog-doc-4, điều phối 24/11/2026).
  // An explicit list: tecnogen and green-power still give no record for "2 x …" cells (their own tests say so).
  const TWIN_ENGINE_SUPPLIERS = ["baifa-power"];
  // n: null = any page of the supplier (trinh-cao-vong-link, điều phối 12/12/2026): a crawl numbers the pages again, so the
  // jsxggx.com page of n108 became n200 when starlightgenset.com was added and STC-12 / STC-15 went back to the engine's role
  // (role swap). The header then names BOTH cells side by side, word for word, so no other table of the supplier matches.
  const OR_ENGINE_CELLS = [{ supplierId: "xingguang-jiangsu", n: null, engCell: 2, altCell: 3, code: /^[A-Z\d]+或[A-Z\d]+$/, header: "柴油机型号Motor Type | 发电机型号Gen Type", why: "điều phối 21/11/2026; mọi số trang: điều phối 12/12/2026" }];
  // Rows whose alternator code was read as the engine (no-nho-bo-doc, brief điều phối 12/12/2026 mục 2; soát #1453: engine_model of the set
  // doc held an alternator's model). An explicit list of tables (supplier + n + a header text), not a rule:
  // - `noEngine`: the row's engine cell is no code (OCR "WP6D l 32E200", "R6 l 05AZLDS1", "NT AA855-G7 A"; a brand written in front
  //   "SDEC & 6ETAA12.8-G310"; uleengen "12平方米33cd748e200"), so the alternator code next to it was taken: the row gets NO engine record
  //   (the cell is not read as an engine either: thà thiếu), the code is the alternator.
  // - `engineCell`: the row's engine cell is a real engine code that isCode leaves as a "<figure>CC" displacement: Doosan "SP344CC" (soát
  //   #1542 N1: aosif and keypower read it as an engine, SP344CA / CB at 20+ suppliers). That cell is the engine; the code that had been
  //   taken as the engine becomes the alternator when the row had none.
  // - `doosanSwap`: a Doosan "P086TI" / "P126TI-II" / "P158LE" of the Doosan engine column (shaped like a Stamford P-frame) was taken as the
  //   alternator and the alternator ("WHI274G", "JET274F/128KW", "K274I") as the engine: the two are swapped.
  const ROLE_FIX_ROWS = [
    { supplierId: "agestar", n: [101, 102, 103, 107, 110, 118, 121], header: "400-230V | General specifications", noEngine: /^(WP6D l 32E200|4DX2 l -53D-HMS20W|R6 l 05AZLDS1|NT AA855-G7 A)$/ },
    { supplierId: "aj-power", n: [102], header: "Engine Model | Alternator Model", engineCell: /^SP344CC$/ },
    { supplierId: "long-gen", n: [108], header: "Doosan | Longen | TAL", engineCell: /^SP344CC$/, doosanSwap: true },
    { supplierId: "rcg-power", n: [108, 112], header: "Prime Power | Standby Power | Engine | Alternator", noEngine: /^(SDEC & 6ETAA12\.8-G310|Baudouin & 4M12G4D3\/5)$/ },
    { supplierId: "uleengen", n: [115], header: "柴油发动机 | 交流发电机", noEngine: /^12平方米33cd(748|968)e200$/ },
    { supplierId: "jet-power", n: [126], header: "DOOSAN Diesel Engine", doosanSwap: true },
    // kachai n2004 SDK240D "P126TI-" (soát #1542 N2): the cell is cut (SDK220D writes "P126TI"; maybe "P126TI-II", the source does not say):
    // no engine record for that row.
    { supplierId: "kachai-hangzhou", n: [2004], header: "KACHAI | Stamford", doosanSwap: true, noEngine: /^P126TI-$/ },
    // The two below were hidden while the three tables above read the same codes as alternators (spec-diff counts a code read in the other
    // role by ≥ 3 suppliers and by none in this one): sr-genset n2010 (Leroy Somer | SRGENSET | Stamford columns), sanq n105 / n110 (the
    // Doosan column 斗山 writes "P126T I" / "P126T I-II" with a space: the cell as written, its key P126TI / P126TIII as every other supplier's).
    { supplierId: "sr-genset", n: [2010], header: "Leroy Somer | SRGENSET | Stamford", doosanSwap: true },
    { supplierId: "sanq-power", n: [105], header: "发动机型号 | 电机型号", doosanSwap: true, doosan: /^P126T I(?:-II)?$/ },
    { supplierId: "sanq-power", n: [110], header: "Engine Model | Alternator Model", doosanSwap: true, doosan: /^P126T I(?:-II)?$/ },
    // rise-power n120 RDL140 "P086TⅠ-1" (Roman numeral Ⅰ, the other rows of the table write "P086TI-1"): read as written.
    { supplierId: "rise-power", n: [120], header: "Engine Model | Alternator Model | Dimension | Weight", doosanSwap: true, doosan: /^P086TⅠ-1$/ },
  ];
  // "YD4KD(YD485D)" of comappower n113 / yanan-power n111 (S6-5, điều phối 21/11/2026; 4 rows, tables with no alternator column): the
  // pages do not say what the bracket means. Same rule as TWO_CODE_CELLS above (kept apart from its declaration on purpose).
  TWO_CODE_CELLS.push(
    { supplierId: "comappower", n: [113], code: /^YD4KD\(YD485D\)$/, khoa: "điều phối 21/11/2026 (S6-5)" },
    { supplierId: "yanan-power", n: [111], code: /^YD4KD\(YD485D\)$/, khoa: "điều phối 21/11/2026 (S6-5)" });
  // One engine cell naming several codes (ma-dong-co-trung PR 2, Khoa 20/11/2026 "1. b"): an explicit list "cell=code+code", not a
  // rule ("6M11G150/5", "4D24TG2/A", "8300D/M-2" are one code). Each code gets its own record; figures of the engine are left out
  // (`splitEngineCells`: the row does not say which code they belong to). "cell=code": the bracket is the supplier's own code that
  // no other key uses, so the code outside it stays, with its figures. Not listed (no source says what they are): "DE2V1000 (2V92)",
  // koop "X:KD156FA/XE:KD186FAE", "(M)", "(E)", a bare figure in brackets. Nor sunny-weifang "ZS1110/295D", "ZS1115/2100D": two makers
  // in one cell, and the row's one make on both records took the make off all four keys (Changchai, Ricardo).
  const ENGINE_CELL_LIST = [
    "1104A-44TG1/ 1104D-E44TG1=1104A-44TG1+1104D-E44TG1", "1104C-44TAG2/ 1104D-E44TAG2=1104C-44TAG2+1104D-E44TAG2", "1104D-44TG1/ 1103A-33TG2=1104D-44TG1+1103A-33TG2",
    "1106A-70TAG2/ 1106D-E70TAG2=1106A-70TAG2+1106D-E70TAG2", "1106A-70TG1/ 1106D-E70TAG3=1106A-70TG1+1106D-E70TAG3", "12M33G14D3/5 (12M33G1650/5)=12M33G14D3/5+12M33G1650/5",
    "2206D-E13TAG3 /2206A-E13TAG6=2206D-E13TAG3+2206A-E13TAG6", "4012-46TWG3A/ 4012-46TAG1A=4012-46TWG3A+4012-46TAG1A", "4012-46TWG4A/ 4012-46TAG2A=4012-46TWG4A+4012-46TAG2A",
    "403A-11G1/ 403D-11G=403A-11G1+403D-11G", "403A-15G1/ 403D-15G=403A-15G1+403D-15G", "404A-22G1/ 404D-22G=404A-22G1+404D-22G", "4B3.9-G1/ 4B3.9-G2=4B3.9-G1+4B3.9-G2",
    "4BT3.9-G1/ 4BT3.9-G2=4BT3.9-G1+4BT3.9-G2", "4M10G100/6 WP4.1D115E201=4M10G100/6+WP4.1D115E201", "4M10G83/6 WP4.1D95E201=4M10G83/6+WP4.1D95E201",
    "6LTAA8.9-G2/ 6LTAA8.9-G3=6LTAA8.9-G2+6LTAA8.9-G3", "6M11G110/6 WP6D132E201=6M11G110/6+WP6D132E201", "6M11G135/6 WP6D158E201=6M11G135/6+WP6D158E201",
    "6M33G8D3/5 (6M33G825/5)=6M33G8D3/5+6M33G825/5", "P126TI-II / P126TI=P126TI-II+P126TI", "S16R2-PTA/S16R2-PTAW=S16R2-PTA+S16R2-PTAW",
    "DX22 (DP222CC)=DX22+DP222CC", "DX37 (DP372CC)=DX37+DP372CC",
    "12V4000G14F(3B) 12V4000G74F(3D)=12V4000G14F+12V4000G74F", "12V4000G14S(3B) 12V4000G74S(3D)=12V4000G14S+12V4000G74S", "12V4000G24F(3B) 12V4000G84F(3D)=12V4000G24F+12V4000G84F",
    "12V4000G24S(3B) 12V4000G84S(3D)=12V4000G24S+12V4000G84S", "16V4000G14F(3B) 16V4000G74F(3D)=16V4000G14F+16V4000G74F", "16V4000G14S(3B) 16V4000G74S(3D)=16V4000G14S+16V4000G74S",
    "16V4000G24F(3B) 16V4000G84F(3D)=16V4000G24F+16V4000G84F", "20V4000G14F(3B) 20V4000G64F(3D)=20V4000G14F+20V4000G64F", "20V4000G14S(3B) 20V4000G64S(3D)=20V4000G14S+20V4000G64S",
    "20V4000G24F(3B) 20V4000G74F(3D)=20V4000G24F+20V4000G74F", "20V4000G24S(3B) 20V4000G74S(3D)=20V4000G24S+20V4000G74S", "20V4000G34F(3B) 20V4000G84F(3D)=20V4000G34F+20V4000G84F",
    "20V4000G44S(3B) 20V4000G94S(3D)=20V4000G44S+20V4000G94S",
    // The second code written short.
    "10V1600G10F/G70F=10V1600G10F+10V1600G70F", "10V1600G10S/G70S=10V1600G10S+10V1600G70S", "10V1600G20F/G80F=10V1600G20F+10V1600G80F", "10V1600G20S/G80S=10V1600G20S+10V1600G80S",
    "12V1600G10F/G70F=12V1600G10F+12V1600G70F", "12V1600G10S/G70S=12V1600G10S+12V1600G70S", "12V1600G20F/G80F=12V1600G20F+12V1600G80F", "12V1600G20S/G80S=12V1600G20S+12V1600G80S",
    "18V2000G26F/G76F=18V2000G26F+18V2000G76F", "1103D-33G3/G2=1103D-33G3+1103D-33G2", "1104D-44TG3/G2=1104D-44TG3+1104D-44TG2", "1206J-E70TTAG3/4=1206J-E70TTAG3+1206J-E70TTAG4",
    "2206A/C-E13TAG2=2206A-E13TAG2+2206C-E13TAG2", "2206A/C-E13TAG3=2206A-E13TAG3+2206C-E13TAG3", "2206C-E13TAG2/3=2206C-E13TAG2+2206C-E13TAG3", "2206C/D-E13TAG2=2206C-E13TAG2+2206D-E13TAG2",
    "2506A/C-E15TAG1=2506A-E15TAG1+2506C-E15TAG1", "2506A/C-E15TAG2=2506A-E15TAG2+2506C-E15TAG2", "2506C-E15TAG1/2=2506C-E15TAG1+2506C-E15TAG2", "2506C/D-E15TAG1=2506C-E15TAG1+2506D-E15TAG1",
    "2606A/C-E13TAG2=2606A-E13TAG2+2606C-E13TAG2", "2606A/C-E13TAG3=2606A-E13TAG3+2606C-E13TAG3", "2806A-E18TTAG4/5=2806A-E18TTAG4+2806A-E18TTAG5", "2806A/C-E18TAG1A=2806A-E18TAG1A+2806C-E18TAG1A",
    "2806A/C-E18TAG2=2806A-E18TAG2+2806C-E18TAG2", "2806A/C-E18TAG3=2806A-E18TAG3+2806C-E18TAG3", "4008-TAG2A/2=4008-TAG2A+4008-TAG2", "4008TAG1A/1=4008TAG1A+4008TAG1",
    "4B3.9-G1/G2=4B3.9-G1+4B3.9-G2", "4BT3.9-G1/G2=4BT3.9-G1+4BT3.9-G2", "4Z2.3-G11/G21=4Z2.3-G11+4Z2.3-G21", "4Z2.3-G12/21=4Z2.3-G12+4Z2.3-G21", "4Z2.7-G11/21=4Z2.7-G11+4Z2.7-G21",
    "4Z2.7-G12/21=4Z2.7-G12+4Z2.7-G21", "4Z3.0-G11/21=4Z3.0-G11+4Z3.0-G21", "4Z3.0-G12/21=4Z3.0-G12+4Z3.0-G21", "4Z3.2-G12/21=4Z3.2-G12+4Z3.2-G21", "4ZT3.2-G11/21=4ZT3.2-G11+4ZT3.2-G21",
    "4ZT3.2-G12/21=4ZT3.2-G12+4ZT3.2-G21", "6BT5.9-G1/2=6BT5.9-G1+6BT5.9-G2", "6BT5.9-G1/G2=6BT5.9-G1+6BT5.9-G2", "6CTA8.3-G1/2=6CTA8.3-G1+6CTA8.3-G2",
    "BF8M1015CP-G3/4/5=BF8M1015CP-G3+BF8M1015CP-G4+BF8M1015CP-G5", "E3262LE202/212=E3262LE202+E3262LE212", "E3262LE212/202=E3262LE212+E3262LE202", "HC12V132ZL-LAG1/2A=HC12V132ZL-LAG1+HC12V132ZL-LAG2A",
    "KTA19-G3A/G4=KTA19-G3A+KTA19-G4", "KTA19-G4/G3A=KTA19-G4+KTA19-G3A", "KTA50-GS8/G8=KTA50-GS8+KTA50-G8", "QSK38-G3/G5=QSK38-G3+QSK38-G5", "QSK50-G4/G11=QSK50-G4+QSK50-G11",
    "QSK60-G3/G7=QSK60-G3+QSK60-G7", "QSK60-G4/G11=QSK60-G4+QSK60-G11", "QSK60-G6/G7=QSK60-G6+QSK60-G7",
    // The bracket is the supplier's own code.
    "4BTA3.9-G2 (QC50/60E)=4BTA3.9-G2", "4BTA3.9-G2 (QC58/67E)=4BTA3.9-G2", "4BTA3.9-G2(G45E1)=4BTA3.9-G2", "4BTA3.9-G2(G52E1)=4BTA3.9-G2", "6BT5.9-G1(G75M1)=6BT5.9-G1",
    "6BT5.9-G2 (QC86/100E)=6BT5.9-G2", "6BT5.9-G2 (QC96/115E)=6BT5.9-G2", "6BT5.9-G2(G75E1)=6BT5.9-G2", "6BT5.9-G2(G84E1)=6BT5.9-G2", "6BTA5.9-G2(G75E1)=6BTA5.9-G2",
    "PHF4056ZD1(R1J01)=PHF4056ZD1", "PHF4075ZLD1(R4J01)=PHF4075ZLD1", "PHF6084ZD1(R1J01)=PHF6084ZD1", "PHF6100ZLD1(R1J01)=PHF6100ZLD1", "PHF6110ZLD1(R2J01)=PHF6110ZLD1", "PHF6132ZLD1(R4J01)=PHF6132ZLD1",
    // ma-dong-co-trung PR 3: one code on two keys, the bracket form and the bare form. Listed only when no figure of the two keys
    // disagrees and the row's genset power lies in the bare key's range. What "(3B)", "(3D)" mean is not read: the row keeps
    // them in its own words. Not listed: zc-power "186FA(E)", "192F(E)" (compression), "1100F(E)" (power); a bare figure in brackets.
    "12V4000G14F(3B)=12V4000G14F", "12V4000G14S(3B)=12V4000G14S", "12V4000G24F(3B)=12V4000G24F", "12V4000G24S(3B)=12V4000G24S",
    "16V4000G14F(3B)=16V4000G14F", "16V4000G14S(3B)=16V4000G14S", "16V4000G24F(3B)=16V4000G24F", "16V4000G24S(3B)=16V4000G24S",
    "20V4000G14F(3B)=20V4000G14F", "20V4000G14S(3B)=20V4000G14S", "20V4000G24F(3B)=20V4000G24F", "20V4000G24S(3B)=20V4000G24S",
    "20V4000G34F(3B)=20V4000G34F", "20V4000G44S(3B)=20V4000G44S",
    "12V4000G74F(3D)=12V4000G74F", "12V4000G74S(3D)=12V4000G74S", "12V4000G84F(3D)=12V4000G84F", "12V4000G84S(3D)=12V4000G84S",
    "16V4000G74F(3D)=16V4000G74F", "16V4000G74S(3D)=16V4000G74S", "16V4000G84F(3D)=16V4000G84F",
    "20V4000G64F(3D)=20V4000G64F", "20V4000G64S(3D)=20V4000G64S", "20V4000G74F(3D)=20V4000G74F", "20V4000G74S(3D)=20V4000G74S",
    "20V4000G84F(3D)=20V4000G84F", "20V4000G94S(3D)=20V4000G94S",
    // Khoa 24/11/2026: the six Cummins "(M)" codes (4BTA3.9-G2, 6BT5.9-G2, KTA19-G3, KTA19-G4, KTA38-G, NTA855-G2) stay on their own keys.
    // Same code written two ways (gop-trung-ma, Khoa 24/11/2026: 6 nhóm có bằng chứng, trung-ma-28.md). Explicit cells, not a rule:
    // the "-G…(M)" Cummins codes (4BTA3.9-G2(M), 6BT5.9-G2(M), KTA19-G3(M), KTA19-G4(M), KTA38-G(M), NTA855-G2(M)) stay apart.
    // 4BTA3.9-GM4/7: kangwo n108 r1 (1 row), the row above in the same table and fengfa n101 r1 (same set CCFJ40JW) write "4BTA3.9-GM47".
    // 4HTAA4.3*G34: frs-shenyang n106 r23 (1 row), 21 uses by 16 suppliers write "4HTAA4.3-G34"; the same table writes "-G34" on its 6HTAA6.5 row.
    // KTA19-D(M), KTA38-D(M), NTA855-D(M): walter-yangzhou writes both in the same sets (n116 "(M)" ↔ n114 "-DM", same kW and consumption);
    // mecca-power (KTA19, KTA38) goes with it by Khoa's choice. (YD485D): acepow-fuan n114 r19 (1 row), 6 uses by 4 suppliers write "YD485D".
    "4BTA3.9-GM4/7=4BTA3.9-GM47", "4HTAA4.3*G34=4HTAA4.3-G34", "KTA19-D(M)=KTA19-DM", "KTA38-D(M)=KTA38-DM", "NTA855-D(M)=NTA855-DM", "(YD485D)=YD485D",
  ];
  // Alternator cells written two ways for the same code (gop-trung-ma, Khoa 24/11/2026): endress "ECP 28-M/4C" (n113, n114, n1013, n1024)
  // and "ECP28 M4C" / "ECP28 M4 C" / "ECP28-M4 C" (n133, n140, n144, n148): one supplier, the same set (n114 ↔ n144 share 50 Hz, PRP 18,3/14,6 kVA/kW,
  // 2190 cc), the maker's sheet writes "ECP28 M4 C".
  // Mecc Alte codes that differ only by "/", "-", "." and spaces, every other character the same (Khoa 30/11/2026 B1 "gộp", six groups,
  // explicit cells, NOT a rule "drop /"): energy-gruppi "ECO40-2L/4 C" (n2010), "-2S/4 C" (n2008), "-3S/4 C" (n2009), "-VL/4 C" (n2011)
  // ↔ jet-power / welland "ECO40 2L4C", "2S4C", "3S4C", "VL4C"; endress "ECP 28-2S/4C" (n120, n141, n1012) ↔ himoinsa / welland
  // "ECP28.2S4C"; endress "ECP32-2S/4C" (n118, n125, n1020) ↔ endress "ECP32 2S4 C" (n109, n1017). "ECO40-2L" / "ECO40-VL" (gti, no
  // pole / type) and "ECP32-2SC" stay apart.
  // UCI274C(80KW) (jinlongteng-fujian n101, 4 rows; the supplier adds "(nnKW)" to every alternator of its table) ↔ "UCI274C-80KW"
  // (yihua-fujian n106, 2 rows "Rated Output 80KW", voltage series equal to Stamford's UCI274C-311 sheet): one code with its 80 kW level,
  // written two ways (Khoa 24/11/2026, trung-ma-28.md nhóm 4). Joined with each other only, NOT to the bare "UCI274C" (150+ uses by 37
  // suppliers; the maker's sheet gives no kW). The other "(nnKW)" cells of jinlongteng (UCI224E(48KW), UCI274D(96KW), ...) are not touched.
  // KH420-14 (pingchang-yangzhou n140, quyet-13-12-ncc, Khoa duyệt 13/12/2026 câu 2): the pages n139 ("KH420-1-4") and n140 ("KH420-14")
  // write the same alternator word for word otherwise (备用功率 420 kW, 230/400 V, the same set PC-Y400), and the supplier's summary
  // tables n101 / n102 write "KH420-1-4" on both rows: one alternator KH420-1-4. No other supplier writes "KH420-14" (cn/ 13/12/2026).
  const ALT_CELL_LIST = ["ECP 28-M/4C=ECP28 M4C", "UCI274C(80KW)=UCI274C-80KW",
    "ECO40-2L/4 C=ECO40 2L4C", "ECO40-2S/4 C=ECO40 2S4C", "ECO40-3S/4 C=ECO40 3S4C", "ECO40-VL/4 C=ECO40 VL4C", "ECP 28-2S/4C=ECP28.2S4C", "ECP32-2S/4C=ECP32 2S4 C",
    "KH420-14=KH420-1-4"];
  // Cells of ALT_CELL_LIST whose code also replaces an engine record's `other` (splitEngineCells): the six B1 groups only.
  const ALT_OTHER_CELLS = ["ECO40-2L/4 C", "ECO40-2S/4 C", "ECO40-3S/4 C", "ECO40-VL/4 C", "ECP 28-2S/4C", "ECP32-2S/4C"];
  // The same for ONE supplier's tables only ("supplierId:n:cell"): jinlongteng-fujian n101's 4 rows "UCI274C(80KW)" (JDC105, JDC110,
  // JDC103, JDC94) find the alternator UCI274C-80KW (Khoa 30/11/2026 22:20Z "ok", dung-tich-cot-nham). Not a rule: no other cell.
  const ALT_OTHER_SUP_CELLS = ["jinlongteng-fujian:101:UCI274C(80KW)", "pingchang-yangzhou:140:KH420-14"];
  // The genset code of a row written two ways inside one supplier (gop-trung-ma, Khoa 24/11/2026, trung-ma-28.md nhóm 21): kaihua-genset
  // n111 r40 "KH*2000GF" (the only "*" of that table, between KH-1800GF and KH-2200GF; 2750/2500 kVA/kW as in the 5 tables that write "KH-2000GF").
  // "supplierId:cell=code"; the field `genset` of the row's records only. KH-2000GF2 (n109) is another code and stays apart.
  const GENSET_CELL_LIST = ["kaihua-genset:KH*2000GF=KH-2000GF"];
  let engineCellCodes = null, altCellCodes = null, altOtherKeys = null, gensetCellCodes = null; // built on first use: `keyOf` is declared further down
  function splitEngineCells(s, list, note) {
    engineCellCodes ||= new Map(ENGINE_CELL_LIST.map((x) => { const [cell, codes] = x.split("="); return [keyOf(cell), codes.split("+")]; }));
    altCellCodes ||= new Map(ALT_CELL_LIST.map((x) => { const [cell, codes] = x.split("="); return [keyOf(cell), codes.split("+")]; }));
    altOtherKeys ||= new Set(ALT_OTHER_CELLS.map(keyOf));
    gensetCellCodes ||= new Map(GENSET_CELL_LIST.map((x) => { const [from, to] = x.split("="), [sid, cell] = from.split(":"); return [`${sid}:${keyOf(cell)}`, to]; }));
    const engineKeys = new Set(SPECS.filter((x) => x[1] === "engine").map((x) => x[0])), out = [];
    for (let o of list) {
      const gc = o.genset ? gensetCellCodes.get(`${s.id}:${keyOf(o.genset)}`) : null;
      if (gc) o = { ...o, genset: gc };
      // The engine record's `other` (the row's alternator cell, word for word: labelAltLines, horizontal tables) takes the same
      // ALT_CELL_LIST code as the row's alternator record, so config-bot altOf finds the joined key (trung-ma-30-11 B1: energy-gruppi
      // n2008–n2011 "ECO40-2S/4 C" lost its alternator once the record became "ECO40 2S4C"). ONLY the six B1 Mecc Alte cells
      // (ALT_OTHER_CELLS) and jinlongteng n101 "UCI274C(80KW)" (ALT_OTHER_SUP_CELLS, Khoa 30/11/2026 22:20Z: its 4 rows find the
      // alternator UCI274C-80KW). "ECP 28-M/4C": no engine record carries it in `other`.
      const supCell = o.kind === "engine" && o.other && ALT_OTHER_SUP_CELLS.some((x) => { const [sid, n, cell] = x.split(":"); return sid === s.id && +n === o.n && keyOf(cell) === keyOf(o.other); });
      const oc = o.kind === "engine" && o.other && (altOtherKeys.has(keyOf(o.other)) || supCell) ? altCellCodes.get(keyOf(o.other)) : null;
      if (oc?.length === 1) o = { ...o, other: oc[0] };
      const codes = o.kind === "engine" ? engineCellCodes.get(keyOf(o.model)) : o.kind === "alternator" ? altCellCodes.get(keyOf(o.model)) : null;
      if (!codes) { out.push(o); continue; }
      if (codes.length === 1) { out.push({ ...o, model: codes[0] }); continue; }
      note({ n: o.n, title: o.title }, o.table, o.row ?? null, "một ô ghi hai mã", `tách thành ${codes.join(", ")}; bỏ thông số động cơ của dòng`);
      const specs = (o.specs || []).filter((sp) => !engineKeys.has(sp.key));
      for (const model of codes) out.push({ ...o, model, specs: [...specs] });
    }
    return out;
  }
  const MAKE_LEVEL_LOW = [
    { supplierId: "zhengchi-power", title: /整机编号/, khoa: "Khoa 20/11/2026", why: "ô 品牌 là nhãn của cả danh mục (上柴 gồm SC-series lẫn S12R / S16R; 潍柴 gồm WP, M26, PHF, K41xx, R61xx...)" },
  ];
  const TABLE_DROPS = [
    { supplierId: "zhengchi-power", title: /整机编号/, keys: ["cyl", "disp"], khoa: "Khoa 20/11/2026", why: "cột 缸数 / 排量 của bảng lệch số của NCC khác cho cùng động cơ (dung tích 164 / 321 model)" },
  ];
  function tableDrops(s, list, note) {
    const ds = TABLE_DROPS.filter((x) => x.supplierId === s.id);
    if (!ds.length) return list;
    return list.map((o) => {
      const d = ds.find((x) => (o.header || []).some((h) => x.title.test(h)));
      if (!d || !(o.specs || []).some((sp) => d.keys.includes(sp.key))) return o;
      note({ n: o.n, title: o.title }, o.table, o.row ?? null, "bỏ thông số theo bảng", `${d.keys.join(", ")}: ${d.khoa}, ${d.why}`);
      return { ...o, specs: o.specs.filter((sp) => !d.keys.includes(sp.key)) };
    });
  }
  // dung-tich-cot-nham (Khoa 30/11/2026 (9) "tìm cách đọc hết thông số", (10) QSL9-G2 / G3): ROW_EXCEPTIONS entries of the
  // displacement review (buoc-5-disp), kept apart from ROW_EXCEPTIONS only so the two lists are edited without clashing; applied
  // right after it, same matching. Report: dieu-phoi nghiem-thu/dung-tich-cot-nham.md. Test: suppliers/dung-tich-cot-nham.test.mjs.
  //
  // (1) bdadl n129 and fukangsi n2009 (the same table, 14 Mitsubishi rows): header and row both have 12 cells and line up, but the
  // PAGE writes the cylinder count again under "排量L" and the displacement under "机油容积L" (the oil capacity is missing). So
  // the oil spec is dropped on every row, and the displacement is `fixspec` "cylinders" → the figure under 机油容积L ONLY where
  // (a) bore × stroke × cylinders of the row itself gives it within 2 % and (b) ≥ 2 other suppliers write it; else `dropspec`:
  // S6R-PTA (the row repeats S6R2's 170 × 220 and 29.96; 24.5 L elsewhere), S12A2-PTA2 and S16R2-PTAW-E (one other supplier
  // only), S12H-PTA (bore 157 gives 40.66 L, not 37.10; others write 150 × 175: the bore goes too).
  const MITSU_129 = [
    // [engine, cells after the engine model (bdadl), the same for fukangsi (fuel cell without "≤"), fix to | null, sources (b)]
    ["S6R-PTA", "BDA-SL500 | 450 /500", "FKS-SL500 | 450 /500", "6 | 170 | 220 | 6 | 29.96 | ≤205 | 3600×1550×2300 | 4600", null, "hàng lặp 170 × 220 và 29.96 của S6R2; depco n2252, jinjia n108, wintpower n102 ghi 24.5 / 24.51"],
    ["S6R2-PTA", "BDA-SL600 | 540 /600", "FKS-SL600 | 540 /600", "6 | 170 | 220 | 6 | 29.96 | ≤205 | 3600×1550×2300 | 4600", "29.96", "170 × 220 × 6 = 29.96 L; depco n2251 29.96, jinjia n108 29.96, wintpower n102 30"],
    ["S6R2-PTAA", "BDA-SL660 | 600 /660", "FKS-SL660 | 600 /660", "6 | 170 | 220 | 6 | 29.96 | ≤211 | 4275×1752×2500 | 6600", "29.96", "170 × 220 × 6 = 29.96 L; depco n2250 29.96, jinjia n108 30"],
    ["S12A2-PTA", "BDA-SL700 | 600 /660", "FKS-SL700 | 600 /660", "12 | 150 | 160 | 12 | 33.93 | ≤217 | 4275×1752×2500 | 6600", "33.93", "150 × 160 × 12 = 33.93 L; depco n2121 / n2249 33.93, wintpower n102 33.9"],
    ["S12A2-PTA2", "BDA-SL710 | 640 /710", "FKS-SL710 | 640 /710", "12 | 150 | 160 | 12 | 33.93 | ≤224 | 4275×1752×2500 | 6600", null, "150 × 160 × 12 = 33.93 L nhưng chỉ depco n2120 / n2247 ghi (một NCC khác)"],
    ["S12H-PTA", "BDA-SL880 | 800 /880", "FKS-SL880 | 800 /880", "12 | 157 | 175 | 12 | 37.10 | ≤209 | 4300×2056×2358 | 7200", null, "157 × 175 × 12 = 40.66 L ≠ 37.10; depco n2246, jianghao n108 ghi 150 × 175 (bỏ cả đường kính)"],
    ["S12R-PTA", "BDA-SL1100 | 1000/1100", "FKS-SL1100 | 1000/1100", "12 | 170 | 180 | 12 | 49.03 | ≤197 | 4300×1950×2350 | 7100", "49.03", "170 × 180 × 12 = 49.03 L; depco n2118 / n2245 49.03, jinjia n108 49.03, wintpower n102 49"],
    ["S12R-PTA2", "BDA-SL1200 | 1100/1200", "FKS-SL1200 | 1100/1200", "12 | 170 | 180 | 12 | 49.03 | ≤207 | 5000×2000×2500 | 9500", "49.03", "170 × 180 × 12 = 49.03 L; depco n2117 / n2244 49.03, jinjia n108 49, wintpower n102 49"],
    ["S12R-PTAA2", "BDA-SL1320 | 1200/1320", "FKS-SL1320 | 1200/1320", "12 | 170 | 180 | 12 | 49.03 | ≤199 | 5763×2138×2530 | 11100", "49.03", "170 × 180 × 12 = 49.03 L; depco n2116 / n2243 49.03, jinjia n108 49.03, wintpower n102 49"],
    ["S16R-PTA", "BDA-SL1500 | 1350/1500", "FKS-SL1500 | 1350/1500", "16 | 170 | 180 | 16 | 65.37 | ≤200 | 5700×2220×2610 | 14300", "65.37", "170 × 180 × 16 = 65.37 L; depco n2115 / n2242 65.37, jinjia n108 65.4, wintpower n102 65.4"],
    ["S16R-PTA2", "BDA-SL1650 | 1500/1650", "FKS-SL1650 | 1500/1650", "16 | 170 | 180 | 16 | 65.37 | ≤208 | 5730×2670×2930 | 14900", "65.37", "170 × 180 × 16 = 65.37 L; depco n2114 / n2241 65.37, jinjia n108 65.37, wintpower n102 65.4"],
    ["S16R-PTAA2", "BDA-SL1760 | 1600/1760", "FKS-SL1760 | 1600/1760", "16 | 170 | 180 | 16 | 65.37 | ≤199 | 5830×2670×2998 | 16200", "65.37", "170 × 180 × 16 = 65.37 L; depco n2113 / n2240 65.37, jinjia n108 65.4, wintpower n102 65.4"],
    ["S16R2-PTAW", "BDA-SL2000 | 1800/2000", "FKS-SL2000 | 1800/2000", "16 | 170 | 220 | 16 | 79.9 | ≤210 | 6700×2715×3234 | 19600", "79.9", "170 × 220 × 16 = 79.90 L; depco n2239 79.9, jinjia n108 79.9, wintpower n102 79.9"],
    ["S16R2-PTAW-E", "BDA-SL2100 | 1900/2100", "FKS-SL2100 | 1900/2100", "16 | 170 | 220 | 16 | 79.9 | ≤223 | 6700×2715×3234 | 19600", null, "170 × 220 × 16 = 79.90 L nhưng chỉ depco n2238 ghi (một NCC khác)"],
  ];
  // dung-tich-285 (Khoa 01/12/2026: một lượt `dropspec` TỪNG DÒNG cho dung tích còn nghi sai, cùng cách #1283; báo cáo
  // dieu-phoi nghiem-thu/dung-tich-285.md + .tsv; test suppliers/dung-tich-285.test.mjs). Mỗi mục: [nhóm, NCC, n, "g:<tổ máy>" | "m:<động cơ>",
  // khoá bỏ, dòng nguồn NGUYÊN VĂN (bảng nhãn: dòng của thông số), lý do | khoá bảng N2]. Không `fixspec`, không ghi số thay.
  // N1: dung tích lệch > 5 % hình học đường kính × hành trình × số xi lanh GHI TRONG CHÍNH DÒNG, không NCC khác (bản chép bdadl / fukangsi /
  //     pengpai tính một) ghi số đó, NCC khác không ghi đường kính cho ra số đó, số xi lanh của dòng không phải chỗ sai → bỏ dung tích.
  // N1b: dòng tự mâu thuẫn mà dung tích của dòng khớp ≥ 2 NCC khác, đường kính của dòng ít NCC ghi hơn đường kính cho ra đúng dung tích
  //     → bỏ riêng đường kính × hành trình (điều phối 01/12/2026), giữ dung tích.
  // N2: bảng lệch cả khối (quy luật chứng minh trên nhiều dòng, DISP_285_TABLES) → bỏ dung tích của từng dòng trong khối khác số đông.
  // Không ở đây: dòng tự khớp hình học / chỉ khác số đông (N3), dòng tự mâu thuẫn mà không chắc ô nào sai hay sai số xi lanh (N1k / N1z),
  // và 6LTAA9.5-G1 / G3 (depco n2509, hanyang n102, jiuan n119 / n145): Khoa 24/11/2026 để nguyên, chờ tab "Giá trị nghi sai" (bo-o-lech-126).
  // Gỡ sau soát độc lập (PR #1293, 01/12/2026): 29 mục N1 không có ở đây. 10 mục dung tích của dòng mới là ô đúng (depco n2165 / n2166 4D35ZD,
  // n2574 A495BD, n2300 CA6DF2-21D, n2312 4DW92-45D; haifeng n2010 HF-30GF / HF-50GF; huipu n103 HP-C2000; kangwo n104 GKW-80GF; yunding n2007
  // YDS-64GF): đường kính × hành trình mới nghi sai, để lượt sau. 19 mục thiếu căn cứ (hanyang n120 ×3, huipu n101 ×11, huipu n104 ×2,
  // kangwo n110 ×4: không NCC khác ghi model đó, chưa chứng minh được dung tích sai) → đọc như main.
  const DISP_285_TABLES = {
    agestar: "bảng agestar n104 b4/b5, n118 b28/b29 lệch cả khối cột bên phải: b5/b29 mang TỪNG dòng dung tích, đầu phát, kích thước, khối lượng của b4/b28 dù model khác; b4/b28 lệch theo nhóm model (NTA855 ghi 13 của 6ZTAA13, 6ZTAA13-G2/G4 ghi 14 của NTA855, KT38-G ghi 18.9 của KTA19, QSK60 ghi 50.3 của KTA50)",
    "mingbang-mbkl": "bảng mingbang n124 (Mitsubishi) cột dung tích trượt xuống 4 dòng: 30 của S6R2-PTA/PTAA ở S12R-PTA/PTA2, 33.9 của S12A2-PTA ở S12R-PTAA2, 37.1 của S12H-PTA ở S16R-PTA, 49 của S12R ở S16R-PTA2/PTAA2/S16R2-PTAW; 4 dòng đầu mang 14.6/18.6/18.6/24.5",
    "victory-generator": "bảng victory n114 b23 từ V64F, b24 từ V88F: mọi dòng ghi cùng khối ô \"6 | 105 | 120 | 6.25\" cho WP4D, WP6D, WP10D, WP12D, WP13D (4.1–12.5 L ở NCC khác): khối ô chép, không phải số của model",
  };
  const DISP_285 = [
    ["N2", "agestar", 104, "g:GC-175(S)", "disp", "| GC-175(S) | 175 | 140 | 160 | 128 | 6BTAA5.9-G12 | 30 | Electrical | 8.3 | ASG274E | 3200*1130*1600 | 2000", "agestar"],
    ["N2", "agestar", 104, "g:GC-350(S)", "disp", "| GC-350(S) | 350 | 280 | 313 | 250 | MTAA11-G3 | 62 | Electrical | 13 | ASG444D | 4300*1430*2160 | 3700", "agestar"],
    ["N2", "agestar", 104, "g:GC-413(S)", "disp", "| GC-413(S) | 413 | 330 | 375 | 300 | KTA19-G2 | 111 | Electrical | 13 | ASG444F | 4700*1630*2400 | 4450", "agestar"],
    ["N2", "agestar", 104, "g:GC-688(S)", "disp", "| GC-688(S) | 688 | 550 | 625 | 500 | KT38-G | 202 | Electrical | 18.9 | ASG634BS | 4800*1830*2500 | 5700", "agestar"],
    ["N2", "agestar", 104, "g:GC138(S)", "disp", "| GC138(S) | 138 | 110 | 125 | 100 | 6BTA5.9-G2 | 21 | Electrical | 8.3 | ASG274E | 3200*1130*1600 | 2000", "agestar"],
    ["N2", "agestar", 104, "g:GC151(S)", "disp", "| GC151(S) | 151 | 121 | 138 | 110 | 6BT AA5.9-G2 | 24 | Electrical | 8.3 | ASG274F | 3250*1130*1600 | 2150", "agestar"],
    ["N2", "agestar", 104, "g:GC162(S)", "disp", "| GC162(S) | 162 | 130 | 148 | 118 | 6BTAA5.9-G2 | 24 | Electrical | 8.3 | ASG274G | 3300*1150*1650 | 2250", "agestar"],
    ["N2", "agestar", 104, "g:GC220(S)", "disp", "| GC220(S) | 220 | 176 | 200 | 160 | 6CTA8.3-G2 | 40 | Electrical | 13 | ASG274J | 3700*1300*1900 | 2690", "agestar"],
    ["N2", "agestar", 104, "g:GC248(S)", "disp", "| GC248(S) | 248 | 198 | 225 | 180 | 6CTAA8.3-G2 | 45 | Electrical | 14 | ASG274K | 3800*1300*1950 | 3000", "agestar"],
    ["N2", "agestar", 104, "g:GC309(S)", "disp", "| GC309(S) | 309 | 248 | 281 | 225 | 6LT AA8.9-G2 | 62 | Electrical | 14 | ASG274K | 4300*1430*2160 | 3000", "agestar"],
    ["N2", "agestar", 104, "g:GC413(S)", "disp", "| GC413(S) | 413 | 330 | 375 | 300 | KTA19-G2 | 111 | Electrical | 13 | ASG444D | 4600*1630*2350 | 3750", "agestar"],
    ["N2", "agestar", 104, "g:GC500(S)", "disp", "| GC500(S) | 500 | 400 | 450 | 360 | KTA19-G3 | 135 | Electrical | 13 | ASG444E | 4600*1630*2350 | 3800", "agestar"],
    ["N2", "agestar", 104, "g:GC578(S)", "disp", "| GC578(S) | 578 | 462 | 525 | 420 | KTA19-G3 | 135 | Electrical | 13 | ASG444FS | 4600*1630*2350 | 4200", "agestar"],
    ["N2", "agestar", 104, "g:GC624(S)", "disp", "| GC624(S) | 624 | 499 | 568 | 454 | KTA19-G3A | 135 | Electrical | 13 | ASG444F | 4700*1630*2400 | 4450", "agestar"],
    ["N2", "agestar", 104, "g:GC624(S)", "disp", "| GC624(S) | 624 | 499 | 568 | 454 | KTA19-G4 | 148 | Electrical | 13 | ASG544C | 4700*1630*2400 | 4600", "agestar"],
    ["N2", "agestar", 104, "g:GC825(S)", "disp", "| GC825(S) | 852 | 682 | 775 | 620 | KT38-G | 202 | Electrical | 18.9 | ASG544E | 4900*1830*2500 | 5050", "agestar"],
    ["N2", "agestar", 104, "g:GC941(S)", "disp", "| GC941(S) | 941 | 752 | 855 | 684 | KTA38-G2 | 216 | Electrical | 18.9 | ASG544E | 4900*1830*2500 | 8860", "agestar"],
    ["N2", "agestar", 104, "g:GC1018(S)", "disp", "| GC1018(S) | 1018 | 814 | 925 | 740 | KTA38-G2 | 216 | Electrical | 18.9 | ASG544FS | 4900*1830*2500 | 9000", "agestar"],
    ["N2", "agestar", 104, "g:GC1148(S)", "disp", "| GC1148(S) | 1148 | 919 | 1044 | 835 | KTA38-G2A | 243 | Electrical | 18.9 | ASG544FS | 6060*2238*2595 | 10600", "agestar"],
    ["N2", "agestar", 104, "g:GC1547(S)", "disp", "| GC1547(S) | 1547 | 1238 | 1406 | 1125 | KTA50-G3 | 280 | Electrical | 18.9 | ASG634BS | 6060*2238*2595 | 13000", "agestar"],
    ["N2", "agestar", 104, "g:GC1877(S)", "disp", "| GC1877(S) | 1877 | 1502 | 1706 | 1365 | KTA50-G9 | 289 | Electrical | 37.8 | ASG634B | 6360*2438*2600 | 14200", "agestar"],
    ["N2", "agestar", 118, "g:GC-175", "disp", "| GC-175 | 175 | 140 | 160 | 128 | 6BTAA5.9-G 12 | 30 | Electrical | 8.3 | ASG274E | 3200*1130*1600 | 1900", "agestar"],
    ["N2", "agestar", 118, "g:GC-350", "disp", "| GC-350 | 350 | 280 | 313 | 250 | MTAA11-G3 | 62 | Electrical | 13 | ASG444D | 4300*1430*2160 | 3590", "agestar"],
    ["N2", "agestar", 118, "g:GC-413", "disp", "| GC-413 | 413 | 330 | 375 | 300 | KTA19-G2 | 111 | Electrical | 13 | ASG444F | 4700*1630*2400 | 4250", "agestar"],
    ["N2", "agestar", 118, "g:GC-688", "disp", "| GC-688 | 688 | 550 | 625 | 500 | KT38-G | 202 | Electrical | 18.9 | ASG634BS | 4800*1830*2500 | 5600", "agestar"],
    ["N2", "agestar", 118, "g:GC138(S)", "disp", "| GC138(S) | 138 | 110 | 125 | 100 | 6BTA5.9-G2 | 21 | Electrical | 8.3 | ASG274E | 3200*1130*1600 | 1900", "agestar"],
    ["N2", "agestar", 118, "g:GC151(S)", "disp", "| GC151(S) | 151 | 121 | 138 | 110 | 6BT AA5.9-G2 | 24 | Electrical | 8.3 | ASG274F | 3250*1130*1600 | 2000", "agestar"],
    ["N2", "agestar", 118, "g:GC162(S)", "disp", "| GC162(S) | 162 | 130 | 148 | 118 | 6BTAA5.9-G2 | 24 | Electrical | 8.3 | ASG274G | 3300*1150*1650 | 2130", "agestar"],
    ["N2", "agestar", 118, "g:GC220(S)", "disp", "| GC220(S) | 220 | 176 | 200 | 160 | 6CTA8.3-G2 | 40 | Electrical | 13 | ASG274J | 3700*1300*1900 | 2590", "agestar"],
    ["N2", "agestar", 118, "g:GC248(S)", "disp", "| GC248(S) | 248 | 198 | 225 | 180 | 6CTAA8.3-G2 | 45 | Electrical | 14 | ASG274K | 3800*1300*1950 | 2860", "agestar"],
    ["N2", "agestar", 118, "g:GC309(S)", "disp", "| GC309(S) | 309 | 248 | 281 | 225 | 6LT AA8.9-G2 | 62 | Electrical | 14 | ASG274K | 4300*1430*2160 | 2860", "agestar"],
    ["N2", "agestar", 118, "g:GC413(S)", "disp", "| GC413(S) | 413 | 330 | 375 | 300 | KTA19-G2 | 111 | Electrical | 13 | ASG444D | 4600*1630*2350 | 3590", "agestar"],
    ["N2", "agestar", 118, "g:GC500(S)", "disp", "| GC500(S) | 500 | 400 | 450 | 360 | KTA19-G3 | 135 | Electrical | 13 | ASG444E | 4600*1630*2350 | 3700", "agestar"],
    ["N2", "agestar", 118, "g:GC578(S)", "disp", "| GC578(S) | 578 | 462 | 525 | 420 | KTA19-G3 | 135 | Electrical | 13 | ASG444FS | 4600*1630*2350 | 4130", "agestar"],
    ["N2", "agestar", 118, "g:GC624(S)", "disp", "| GC624(S) | 624 | 499 | 568 | 454 | KTA19-G3A | 135 | Electrical | 13 | ASG444F | 4700*1630*2400 | 5200", "agestar"],
    ["N2", "agestar", 118, "g:GC624(S)", "disp", "| GC624(S) | 624 | 499 | 568 | 454 | KTA19-G4 | 148 | Electrical | 13 | ASG544C | 4700*1630*2400 | 5500", "agestar"],
    ["N2", "agestar", 118, "g:GC825(S)", "disp", "| GC825(S) | 852 | 682 | 775 | 620 | KT38-G | 202 | Electrical | 18.9 | ASG544E | 4900*1830*2500 | 5600", "agestar"],
    ["N2", "agestar", 118, "g:GC941(S)", "disp", "| GC941(S) | 941 | 752 | 855 | 684 | KTA38-G2 | 216 | Electrical | 18.9 | ASG544E | 4900*1830*2500 | 7896", "agestar"],
    ["N2", "agestar", 118, "g:GC1018(S)", "disp", "| GC1018(S) | 1018 | 814 | 925 | 740 | KTA38-G2 | 216 | Electrical | 18.9 | ASG544FS | 4900*1830*2500 | 8810", "agestar"],
    ["N2", "agestar", 118, "g:GC1148(S)", "disp", "| GC1148(S) | 1148 | 919 | 1044 | 835 | KTA38-G2A | 243 | Electrical | 18.9 | ASG544FS | 6060*2238*2595 | 8796", "agestar"],
    ["N2", "agestar", 118, "g:GC1547(S)", "disp", "| GC1547(S) | 1547 | 1238 | 1406 | 1125 | KTA50-G3 | 280 | Electrical | 18.9 | ASG634BS | 6060*2238*2595 | 14000", "agestar"],
    ["N2", "agestar", 118, "g:GC1877(S)", "disp", "| GC1877(S) | 1877 | 1502 | 1706 | 1365 | KTA50-G9 | 289 | Electrical | 37.8 | ASG634B | 6360*2438*2600 | 14190", "agestar"],
    ["N1", "aosif", 1021, "m:QSB5.9-G30", "disp", "| Displacement | 3.9 L", "nguồn tự mâu thuẫn hình học: π/4 × 102² × 120 × 6 = 5.88 L (ghi 3.9, lệch -34 %); không NCC khác ghi 3.9"],
    ["N1", "aosif", 1068, "m:QSB5-G3", "disp", "| Displacement | 3.9L", "nguồn tự mâu thuẫn hình học: π/4 × 107² × 124 × 4 = 4.46 L (ghi 3.9, lệch -13 %); không NCC khác ghi 3.9"],
    ["N1", "bdadl-shanghai", 133, "g:BDA-650GF", "disp", "| BDA-650GF | 650 | 812.5 | 韩国斗山 | P222FE-II | 12 | 128*142 | 25.42 | 207 | 3600×1400×1850 | 4500", "nguồn tự mâu thuẫn hình học: π/4 × 128² × 142 × 12 = 21.93 L (ghi 25.42, lệch 16 %); không NCC khác ghi 25.42"],
    ["N1", "depco-power", 2061, "g:DPK-DTY-250S", "disp", "| Governor | Electrical | Displacement(L) | 11.596", "nguồn tự mâu thuẫn hình học: π/4 × 126² × 130 × 6 = 9.73 L (ghi 11.596, lệch 19 %); không NCC khác ghi 11.596"],
    ["N1", "depco-power", 2299, "g:DPK-DFAW-227", "disp", "| Governor | Electrical | Displacement(L) | 7.13", "nguồn tự mâu thuẫn hình học: π/4 × 110² × 115 × 6 = 6.56 L (ghi 7.13, lệch 9 %); không NCC khác ghi 7.13"],
    ["N1", "depco-power", 2302, "g:DPK-DFAW-130", "disp", "| Governor | Mechanical | Displacement(L) | 7.13", "nguồn tự mâu thuẫn hình học: π/4 × 110² × 115 × 4 = 4.37 L (ghi 7.13, lệch 63 %); không NCC khác ghi 7.13"],
    ["N1", "depco-power", 2383, "g:DPK-DB-1000", "disp", "| Governor | Electrical | Displacement(L) | 31.8", "nguồn tự mâu thuẫn hình học: π/4 × 150² × 150 × 8 = 21.21 L (ghi 31.8, lệch 50 %); không NCC khác ghi 31.8"],
    ["N1", "depco-power", 2407, "g:DPK-DB-1000", "disp", "| Governor | Electrical | Displacement(L) | 31.8", "nguồn tự mâu thuẫn hình học: π/4 × 150² × 150 × 8 = 21.21 L (ghi 31.8, lệch 50 %); không NCC khác ghi 31.8"],
    ["N1", "depco-power", 2545, "g:DPK-DTY-40S", "disp", "| Governor | Mechanical | Displacement(L) | 3.12", "nguồn tự mâu thuẫn hình học: π/4 × 108² × 120 × 3 = 3.30 L (ghi 3.12, lệch -5 %); không NCC khác ghi 3.12"],
    ["N1b", "fengfa-taizhou", 101, "g:CCFJ30JW", "bore", "| CCFJ30JW | 30 | 37.5 | 4BTA3.9-GM47 | 102×102 | 4 | 3.9 | 17.3:1 | 6.39 | 1650*850*1270 | 760", "dòng tự mâu thuẫn hình học (π/4 × 102² × 102 × 4 = 3.33 L (ghi 3.9, lệch 17 %)); dung tích của dòng khớp 3 NCC khác: bỏ riêng đường kính × hành trình"],
    ["N1b", "fengfa-taizhou", 101, "g:CCFJ40JW", "bore", "| CCFJ40JW | 40 | 50 | 4BTA3.9-GM47 | 102×102 | 4 | 3.9 | 17.3:1 | 10.02 | 1740*850*1270 | 800", "dòng tự mâu thuẫn hình học (π/4 × 102² × 102 × 4 = 3.33 L (ghi 3.9, lệch 17 %)); dung tích của dòng khớp 3 NCC khác: bỏ riêng đường kính × hành trình"],
    ["N1", "fukangsi-yangzhou", 2008, "g:FKS-650GF", "disp", "| FKS-650GF | 650 | 812.5 | 1170 | P222FE-II | 12 | 128*142 | 25.42 | 207 | 3600×1400×1850 | 4500", "nguồn tự mâu thuẫn hình học: π/4 × 128² × 142 × 12 = 21.93 L (ghi 25.42, lệch 16 %); không NCC khác ghi 25.42"],
    ["N1b", "genlitec", 121, "m:4Z2.3-G11", "bore", "| Bore x Stroke | 85 x 110 mm", "dòng tự mâu thuẫn hình học (π/4 × 85² × 110 × 4 = 2.50 L (ghi 2.3, lệch -8 %)); dung tích của dòng khớp 4 NCC khác: bỏ riêng đường kính × hành trình"],
    ["N1b", "genlitec", 1012, "g:GSC15S5-I", "bore", "| Bore x Stroke (mm) | 85 x110", "dòng tự mâu thuẫn hình học (π/4 × 85² × 110 × 4 = 2.50 L (ghi 2.3, lệch -8 %)); dung tích của dòng khớp 4 NCC khác: bỏ riêng đường kính × hành trình"],
    ["N1", "haifeng-taizhou", 2010, "g:HF-1200GF", "disp", "| HF-1200GF | 1500 | 1200 | 16M33D1400E310 | 16V | 180/215 | 65.65 | 195 | 7210*2250*2450 | 11000", "nguồn tự mâu thuẫn hình học: π/4 × 180² × 215 × 16 = 87.54 L (ghi 65.65, lệch -25 %); không NCC khác ghi 65.65"],
    ["N1b", "hanyang-weifang", 107, "g:HY-75", "bore", "| HY-75 | YC4A140L-D25 | 100 | 110 | 4 | 108*115 | 4.84 | 210 | 2300*900*1500 | 1250 | T2", "dòng tự mâu thuẫn hình học (π/4 × 108² × 115 × 4 = 4.21 L (ghi 4.84, lệch 15 %)); dung tích của dòng khớp 3 NCC khác: bỏ riêng đường kính × hành trình"],
    ["N1", "hanyang-weifang", 113, "g:HY-80", "disp", "| HY-80 | WP4.1D100E200 | 90 | 100 | 4 | 105*118 | 6.75 | 210 | 2250*800*1300 | 950 | T2", "nguồn tự mâu thuẫn hình học: π/4 × 105² × 118 × 4 = 4.09 L (ghi 6.75, lệch 65 %); không NCC khác ghi 6.75"],
    ["N1", "huatai-yangzhou", 102, "g:250GF", "disp", "| 250GF | 250 | WD12D255E10 | 6L | 126/155 | 9.73 | 30 | 2300 | 2900*850*1800", "nguồn tự mâu thuẫn hình học: π/4 × 126² × 155 × 6 = 11.60 L (ghi 9.73, lệch -16 %); không NCC khác ghi 9.73"],
    ["N1", "huipu-power", 101, "g:HP-Z200", "disp", "| HP-Z200 | 180 | 200 | HP9D310D2 | 6 | 135*150 | 2.88 | 47.7 | 78 | 22 | 2950*980*1650 | 2050", "nguồn tự mâu thuẫn hình học: π/4 × 135² × 150 × 6 = 12.88 L (ghi 2.88, lệch -78 %); không NCC khác ghi 2.88"],
    ["N1", "huipu-power", 102, "g:HP-K2420", "disp", "| HP-K2420 | 2200 | 2420 | QTA5400G3 | 20 | 170*195 | 38.5 | 554.85 | 200 | 300 | 8300*3470*3850 | 21318", "nguồn tự mâu thuẫn hình học: π/4 × 170² × 195 × 20 = 88.52 L (ghi 38.5, lệch -57 %); không NCC khác ghi 38.5"],
    ["N1", "jianghao-genset", 107, "g:JHY-80GF", "disp", "| JHY-80GF | 100 | 80 | YC6B130Z-D20 | 6L | 108*125 | 6.35 | 15 | 197 | 1270*760*1080 | 600", "nguồn tự mâu thuẫn hình học: π/4 × 108² × 125 × 6 = 6.87 L (ghi 6.35, lệch -8 %); không NCC khác ghi 6.35"],
    ["N1b", "kangwo-guangdong", 104, "g:GKW-64GF", "bore", "| GKW-64GF | 64 | 80 | 115.2 | 1104C-44TAG1 | 4 | 100*127 | 4.41 | 207 | 1850*780*1200 | 1250 | 获取", "dòng tự mâu thuẫn hình học (π/4 × 100² × 127 × 4 = 3.99 L (ghi 4.41, lệch 11 %)); dung tích của dòng khớp 8 NCC khác: bỏ riêng đường kính × hành trình"],
    ["N1", "mingbang-mbkl", 123, "g:MB-Y30", "disp", "| 1 | MB-Y30 | 37.5 | 30 | 41.25 | 33 | YC4FA40Z-D20 | 4 | 2.2 | 96*103 | 215 | 2200×1000×1530", "nguồn tự mâu thuẫn hình học: π/4 × 96² × 103 × 4 = 2.98 L (ghi 2.2, lệch -26 %); không NCC khác ghi 2.2"],
    ["N1", "mingbang-mbkl", 123, "g:MB-Y40", "disp", "| 2 | MB-Y40 | 50 | 40 | 55 | 44 | YC4FA55Z-D20 | 4 | 2.5 | 96*103 | 215 | 2400×1000×1530", "nguồn tự mâu thuẫn hình học: π/4 × 96² × 103 × 4 = 2.98 L (ghi 2.5, lệch -16 %); không NCC khác ghi 2.5"],
    ["N1", "mingbang-mbkl", 123, "g:MB-Y50", "disp", "| 3 | MB-Y50 | 62.5 | 50 | 68.75 | 55 | YC4FA75L-D20 | 4 | 2.5 | 96*103 | 215 | 2400×1000×1530", "nguồn tự mâu thuẫn hình học: π/4 × 96² × 103 × 4 = 2.98 L (ghi 2.5, lệch -16 %); không NCC khác ghi 2.5"],
    ["N1", "mingbang-mbkl", 123, "g:MB-Y70", "disp", "| 7 | MB-Y70 | 87.5 | 70 | 96.25 | 77 | YC4A100Z-D20 | 4 | 4.2 | 108*125 | 215 | 3000×1200×1740", "nguồn tự mâu thuẫn hình học: π/4 × 108² × 125 × 4 = 4.58 L (ghi 4.2, lệch -8 %); không NCC khác ghi 4.2"],
    ["N1", "mingbang-mbkl", 123, "g:MB-Y100", "disp", "| 8 | MB-Y100 | 125 | 100 | 137.5 | 110 | YC4A140L-D20 | 4 | 6.9 | 108*125 | 215 | 3000×1200×1740", "nguồn tự mâu thuẫn hình học: π/4 × 108² × 125 × 4 = 4.58 L (ghi 6.9, lệch 51 %); không NCC khác ghi 6.9"],
    ["N1b", "mingbang-mbkl", 123, "g:MB-Y500", "bore", "| 21 | MB-Y500 | 625 | 500 | 687.5 | 550 | YC6TD780L-D20 | 6 | 19.5 | 145*165 | 195 | 4700×2100×2600", "dòng tự mâu thuẫn hình học (π/4 × 145² × 165 × 6 = 16.35 L (ghi 19.5, lệch 19 %)); dung tích của dòng khớp 6 NCC khác: bỏ riêng đường kính × hành trình"],
    ["N2", "mingbang-mbkl", 124, "g:MB-M540", "disp", "| 1 | MB-M540 | 675 | 540 | 750 | 600 | S6R2-PTA | 6 | 14.6 | 17×220 | 205 | 6000×2300×2930", "mingbang-mbkl"],
    ["N2", "mingbang-mbkl", 124, "g:MB-M600", "disp", "| 2 | MB-M600 | 750 | 600 | 825 | 660 | S6R2-PTAA | 6 | 18.6 | 170×220 | 205 | 6000×2300×2930", "mingbang-mbkl"],
    ["N2", "mingbang-mbkl", 124, "g:MB-M620", "disp", "| 3 | MB-M620 | 775 | 620 | 875 | 700 | S12A2-PTA | 12 | 18.6 | 156×160 | 208 | 6000×2300×2930", "mingbang-mbkl"],
    ["N2", "mingbang-mbkl", 124, "g:MB-M800", "disp", "| 4 | MB-M800 | 1000 | 800 | 1100 | 880 | S12H-PTA | 12 | 24.5 | 156×175 | 206 | 6000×2300×2930", "mingbang-mbkl"],
    ["N2", "mingbang-mbkl", 124, "g:MB-M900", "disp", "| 5 | MB-M900 | 1125 | 900 | 1250 | 1000 | S12R-PTA | 12 | 30 | 170×180 | 200 | /", "mingbang-mbkl"],
    ["N2", "mingbang-mbkl", 124, "g:MB-M1000", "disp", "| 6 | MB-M1000 | 1250 | 1000 | 1375 | 1100 | S12R-PTA2 | 12 | 30 | 170×180 | 207 | /", "mingbang-mbkl"],
    ["N2", "mingbang-mbkl", 124, "g:MB-M1200", "disp", "| 7 | MB-M1200 | 1500 | 1200 | 1650 | 1320 | S12R-PTAA2 | 12 | 33.9 | 170×180 | 207 | /", "mingbang-mbkl"],
    ["N2", "mingbang-mbkl", 124, "g:MB-M1300", "disp", "| 8 | MB-M1300 | 1625 | 1300 | 1812.5 | 1450 | S16R-PTA | 16 | 37.1 | 170×180 | 200 | /", "mingbang-mbkl"],
    ["N2", "mingbang-mbkl", 124, "g:MB-M1500", "disp", "| 9 | MB-M1500 | 1875 | 1500 | 2062.5 | 1650 | S16R-PTA2 | 16 | 49 | 170×180 | 200 | /", "mingbang-mbkl"],
    ["N2", "mingbang-mbkl", 124, "g:MB-M1600", "disp", "| 10 | MB-M1600 | 2000 | 1600 | 2250 | 1800 | S16R-PTAA2 | 16 | 49 | 170×180 | 200 | /", "mingbang-mbkl"],
    ["N2", "mingbang-mbkl", 124, "g:MB-M1800", "disp", "| 11 | MB-M1800 | 2250 | 1800 | 2500 | 2000 | S16R2-PTAW | 16 | 49 | 170×220 | 200 | /", "mingbang-mbkl"],
    ["N1b", "powerpack", 190, "g:PG22-P", "bore", "| Bore | mm | 84", "dòng tự mâu thuẫn hình học (π/4 × 84² × 90 × 4 = 2.00 L (ghi 2.216, lệch 11 %)); dung tích của dòng khớp 15 NCC khác: bỏ riêng đường kính × hành trình"],
    ["N1b", "superwatt-swt", 103, "g:SP220", "bore", "| Bore × Stroke | 105 mm × 127 mm", "dòng tự mâu thuẫn hình học (π/4 × 105² × 127 × 6 = 6.60 L (ghi 7.01, lệch 6 %)); dung tích của dòng khớp 2 NCC khác: bỏ riêng đường kính × hành trình"],
    ["N1", "taihai-taizhou", 108, "g:TH-90GF", "disp", "| TH-90GF | 90 | 112.5 | 162 | 6135D-3 | 6 | 135*150 | 8.6 | 28 | 225 | 2600*900*1500 | 2000", "nguồn tự mâu thuẫn hình học: π/4 × 135² × 150 × 6 = 12.88 L (ghi 8.6, lệch -33 %); không NCC khác ghi 8.6"],
    ["N1", "taihai-taizhou", 109, "g:TH-350GF", "disp", "| TH-350GF | 350 | 437.5 | 630 | YC6K550L-D30 | 6 | 129×165 | 16.35 | 52 | ≤195 | 3250*1250*1750 | 3250", "nguồn tự mâu thuẫn hình học: π/4 × 129² × 165 × 6 = 12.94 L (ghi 16.35, lệch 26 %); không NCC khác ghi 16.35"],
    ["N2", "victory-generator", 114, "g:V64F", "disp", "| V64F | 50 | 58 | 73 | 64 | 80 | WP4D100E200 | 227 | 6 | 105 | 120 | 6.25 | 10.25 | 16.8 | 24 V | 1950 x 1000 x 1450 | 1200", "victory-generator"],
    ["N2", "victory-generator", 114, "g:V75F", "disp", "| V75F | 50 | 68 | 85 | 75 | 93 | WP4D100E200 | 227 | 6 | 105 | 120 | 6.25 | 10.25 | 16.8 | 24 V | 1950 x 1000 x 1450 | 1200", "victory-generator"],
    ["N2", "victory-generator", 114, "g:V88F", "disp", "| V88F | 50 | 80 | 100 | 88 | 110 | WP4D100E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1200", "victory-generator"],
    ["N2", "victory-generator", 114, "g:V176F", "disp", "| V176F | 50 | 160 | 200 | 176 | 220 | WP10D200E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2500 x 1000 x 1600 | 2000", "victory-generator"],
    ["N2", "victory-generator", 114, "g:V220F", "disp", "| V220F | 50 | 200 | 250 | 220 | 275 | WP10D238E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2800 x 1100 x 1800 | 2300", "victory-generator"],
    ["N2", "victory-generator", 114, "g:V240F", "disp", "| V240F | 50 | 220 | 275 | 240 | 300 | WP10D264E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2800 x 1100 x 1800 | 2400", "victory-generator"],
    ["N2", "victory-generator", 114, "g:V280F", "disp", "| V280F | 50 | 250 | 313 | 280 | 350 | WP12D317E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2900 x 1100 x 1800 | 2500", "victory-generator"],
    ["N2", "victory-generator", 114, "g:V350F", "disp", "| V350F | 50 | 320 | 400 | 350 | 438 | WP13D385E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2900 x 1100 x 1800 | 2650", "victory-generator"],
    ["N1", "victory-generator", 117, "g:VGH30-G", "disp", "| VGH30-G | 30 | 37.5 | HG4B | 4.92 | 4L | 102*120 | 11.5:1 | 36 | 0.3/0.6 | ≤1.0g/kw.h | ≤680°C | Natural | 900 | 1800*720*1280", "nguồn tự mâu thuẫn hình học: π/4 × 102² × 120 × 4 = 3.92 L (ghi 4.92, lệch 25 %); không NCC khác ghi 4.92"],
    ["N1b", "yunding-jiangsu", 2006, "g:YDY-50GF", "bore", "| YDY-50GF | 50 | 62.5 | 90 | YC4D80-D34 | 4 | 105*118 | 3.86 | 12 | 210 | 1850*750*1200 | 800", "dòng tự mâu thuẫn hình học (π/4 × 105² × 118 × 4 = 4.09 L (ghi 3.86, lệch -6 %)); dung tích của dòng khớp 3 NCC khác: bỏ riêng đường kính × hành trình"],
    ["N1", "yunding-jiangsu", 2007, "g:YDS-58GF", "disp", "| YDS-58GF | 58 | 72.5 | 104.4 | 4ZTAA3.2-G31 | 4 | 98*105 | 3.5 | 7 | 213 | 1600*600*1100 | 750", "nguồn tự mâu thuẫn hình học: π/4 × 98² × 105 × 4 = 3.17 L (ghi 3.5, lệch 10 %); không NCC khác ghi 3.5"],
    ["N2", "agestar", 104, "g:GC-215(S)", "disp", "| GC-215(S) | 215 | 172 | 200 | 160 | 6CT AA8.3-G2 | 45 | Electrical | 8.9 | ASG274G | 3300*1150*1650 | 2350", "agestar"],
    ["N2", "agestar", 104, "g:GC-480(S)", "disp", "| GC-480(S) | 480 | 385 | 437 | 350 | 6ZTAA13-G2 | 98 | Electrical | 14 | ASG274K | 3800*1300*1950 | 3000", "agestar"],
    ["N2", "agestar", 104, "g:GC-495(S)", "disp", "| GC-495(S) | 495 | 396 | 450 | 360 | 6ZTAA13-G4 | 100 | Electrical | 14 | ASG274K | 4300*1430*2160 | 3000", "agestar"],
    ["N2", "agestar", 104, "g:GC-313(S)", "disp", "| GC-313(S) | 313 | 250 | 275 | 220 | NTA855-G1A | 84 | Electrical | 13 | ASG274K | 4300*1430*2160 | 3500", "agestar"],
    ["N2", "agestar", 104, "g:GC-350(S)", "disp", "| GC-350(S) | 350 | 280 | 313 | 250 | NTA855-G1B | 94 | Electrical | 13 | ASG444D | 4300*1430*2160 | 3700", "agestar"],
    ["N2", "agestar", 104, "g:GC-388(S)", "disp", "| GC-388(S) | 388 | 310 | 350 | 280 | NTA855-G2A | 94 | Electrical | 13 | ASG444D | 4600*1630*2350 | 3750", "agestar"],
    ["N2", "agestar", 104, "g:GC-388(S)", "disp", "| GC-388(S) | 388 | 310 | 350 | 280 | NTA855-G4 | 97 | Electrical | 13 | ASG444E | 4600*1630*2350 | 3800", "agestar"],
    ["N2", "agestar", 104, "g:GC-413(S)", "disp", "| GC-413(S) | 413 | 330 | 375 | 300 | NTAA855-G7 | 101 | Electrical | 13 | ASG444FS | 4600*1630*2350 | 4200", "agestar"],
    ["N2", "agestar", 104, "g:GC-450(S)", "disp", "| GC-450(S) | 450 | 360 | 413 | 330 | NTAA855-G7A | 121 | Electrical | 13 | ASG544C | 4700*1630*2400 | 4600", "agestar"],
    ["N2", "agestar", 104, "g:GC-2035(S)", "disp", "| GC-2035(S) | 2063 | 1650 | 1875 | 1500 | QSK60-G3 | 370 | Electrical | 50.3 | ASG734A | 7500*2300*2695 | 14200", "agestar"],
    ["N2", "agestar", 104, "g:GC-2200(S)", "disp", "| GC-2200(S) | 2200 | 1760 | 2000 | 1600 | QSK60-G4 | 390 | Electrical | 50.3 | ASG734A | 7500*2300*2695 | 14200", "agestar"],
    ["N2", "agestar", 104, "g:GC186(S)", "disp", "| GC186(S) | 186 | 149 | 169 | 135 | 6CTA8.3-G2 | 32 | Electrical | 8.9 | ASG274G | 3300*1150*1650 | 2350", "agestar"],
    ["N2", "agestar", 104, "g:GC198(S)", "disp", "| GC198(S) | 198 | 158 | 180 | 144 | 6CTA8.3-G2 | 40 | Electrical | 8.9 | ASG274H | 3300*1150*1650 | 2400", "agestar"],
    ["N2", "agestar", 104, "g:GC330(S)", "disp", "| GC330(S) | 330 | 264 | 300 | 240 | NTA855-G1 | 67 | Electrical | 13 | ASG274K | 4300*1430*2160 | 3500", "agestar"],
    ["N2", "agestar", 104, "g:GC385(S)", "disp", "| GC385(S) | 385 | 308 | 350 | 280 | NTA855-G1B | 94 | Electrical | 13 | ASG444D | 4300*1430*2160 | 3700", "agestar"],
    ["N2", "agestar", 104, "g:GC440(S)", "disp", "| GC440(S) | 440 | 352 | 400 | 320 | NTA855-G3 | 94 | Electrical | 13 | ASG444D | 4300*1430*2160 | 3700", "agestar"],
    ["N2", "agestar", 118, "g:GC-215", "disp", "| GC-215 | 215 | 172 | 200 | 160 | 6CT AA8.3-G2 | 45 | Electrical | 8.9 | ASG274G | 3300*1150*1650 | 2200", "agestar"],
    ["N2", "agestar", 118, "g:GC-480", "disp", "| GC-480 | 480 | 385 | 437 | 350 | 6ZTAA13-G2 | 98 | Electrical | 14 | ASG274K | 3800*1300*1950 | 2860", "agestar"],
    ["N2", "agestar", 118, "g:GC-495", "disp", "| GC-495 | 495 | 396 | 450 | 360 | 6ZTAA13-G4 | 100 | Electrical | 14 | ASG274K | 4300*1430*2160 | 2860", "agestar"],
    ["N2", "agestar", 118, "g:GC-313", "disp", "| GC-313 | 313 | 250 | 275 | 220 | NTA855-G1A | 84 | Electrical | 13 | ASG274K | 4300*1430*2160 | 3386", "agestar"],
    ["N2", "agestar", 118, "g:GC-350", "disp", "| GC-350 | 350 | 280 | 313 | 250 | NTA855-G1B | 94 | Electrical | 13 | ASG444D | 4300*1430*2160 | 3590", "agestar"],
    ["N2", "agestar", 118, "g:GC-388", "disp", "| GC-388 | 388 | 310 | 350 | 280 | NTA855-G2A | 94 | Electrical | 13 | ASG444D | 4600*1630*2350 | 3590", "agestar"],
    ["N2", "agestar", 118, "g:GC-388", "disp", "| GC-388 | 388 | 310 | 350 | 280 | NTA855-G4 | 97 | Electrical | 13 | ASG444E | 4600*1630*2350 | 3700", "agestar"],
    ["N2", "agestar", 118, "g:GC-413", "disp", "| GC-413 | 413 | 330 | 375 | 300 | NTAA855-G7 | 101 | Electrical | 13 | ASG444FS | 4600*1630*2350 | 4130", "agestar"],
    ["N2", "agestar", 118, "g:GC-2035", "disp", "| GC-2035 | 2063 | 1650 | 1875 | 1500 | QSK60-G3 | 370 | Electrical | 50.3 | ASG734A | 7500*2300*2695 | 14000", "agestar"],
    ["N2", "agestar", 118, "g:GC-2200", "disp", "| GC-2200 | 2200 | 1760 | 2000 | 1600 | QSK60-G4 | 390 | Electrical | 50.3 | ASG734A | 7500*2300*2695 | 14190", "agestar"],
    ["N2", "agestar", 118, "g:GC186(S)", "disp", "| GC186(S) | 186 | 149 | 169 | 135 | 6CTA8.3-G2 | 32 | Electrical | 8.9 | ASG274G | 3300*1150*1650 | 2200", "agestar"],
    ["N2", "agestar", 118, "g:GC198(S)", "disp", "| GC198(S) | 198 | 158 | 180 | 144 | 6CTA8.3-G2 | 40 | Electrical | 8.9 | ASG274H | 3300*1150*1650 | 2300", "agestar"],
    ["N2", "agestar", 118, "g:GC330(S)", "disp", "| GC330(S) | 330 | 264 | 300 | 240 | NTA855-G1 | 67 | Electrical | 13 | ASG274K | 4300*1430*2160 | 3386", "agestar"],
    ["N2", "agestar", 118, "g:GC385(S)", "disp", "| GC385(S) | 385 | 308 | 350 | 280 | NTA855-G1B | 94 | Electrical | 13 | ASG444D | 4300*1430*2160 | 3590", "agestar"],
    ["N2", "agestar", 118, "g:GC440(S)", "disp", "| GC440(S) | 440 | 352 | 400 | 320 | NTA855-G3 | 94 | Electrical | 13 | ASG444D | 4300*1430*2160 | 3590", "agestar"],
    ["N2", "victory-generator", 114, "g:V100F", "disp", "| V100F | 50 | 90 | 113 | 100 | 125 | WP4D118E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1450", "victory-generator"],
    ["N2", "victory-generator", 114, "g:V110F", "disp", "| V110F | 50 | 100 | 125 | 110 | 138 | WP6D132E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1560", "victory-generator"],
    ["N2", "victory-generator", 114, "g:V132F", "disp", "| V132F | 50 | 120 | 150 | 132 | 165 | WP6D152E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1700", "victory-generator"],
    ["N2", "victory-generator", 114, "g:V88F", "disp", "| V88F | 60 | 80 | 100 | 88 | 110 | WP4D100E201 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1450", "victory-generator"],
    ["N2", "victory-generator", 114, "g:V110F", "disp", "| V110F | 60 | 100 | 125 | 110 | 138 | WP4D118E201 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1450", "victory-generator"],
    ["N2", "victory-generator", 114, "g:V120F", "disp", "| V120F | 60 | 110 | 138 | 120 | 150 | WP6D132E201 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1600", "victory-generator"],
    ["N2", "victory-generator", 114, "g:V140F", "disp", "| V140F | 60 | 128 | 160 | 140 | 175 | WP6D158E201 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24V | 2300x 1000 x 1600 | 1750", "victory-generator"],
    ["N2", "victory-generator", 114, "g:V160F", "disp", "| V160F | 60 | 145 | 181 | 160 | 200 | WP6D180E201 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24V | 2300x 1000 x 1600 | 1800", "victory-generator"],
  ];
  const DISP_EXCEPTIONS = [
    ...MITSU_129.flatMap(([model, bda, fks, rest, to, src]) => [["bdadl-shanghai", 129, bda, rest], ["fukangsi-yangzhou", 2009, fks, rest.replace(/≤/, "")]].flatMap(([supplierId, n, head, cells]) => {
      const genset = head.split("|")[0].trim(), line = `| ${head} | 日本三菱 | ${model} | ${cells}`, from = cells.split("|")[3].trim();
      const base = { supplierId, n, genset, line, khoa: "Khoa 30/11/2026" };
      return [
        { ...base, act: "dropspec", keys: to ? ["oil"] : model === "S12H-PTA" ? ["oil", "disp", "bore"] : ["oil", "disp"],
          why: `trang ghi số xi lanh dưới 排量L, dung tích dưới 机油容积L (cả bảng): bỏ dung tích dầu${to ? "" : `, bỏ dung tích${model === "S12H-PTA" ? " và đường kính" : ""} (${src})`}` },
        ...(to ? [{ ...base, act: "fixspec", fixes: [{ key: "disp", from, to, why: "trang ghi số xi lanh dưới 排量L, dung tích ở ô 机油容积L của chính dòng", src }],
          why: `dung tích ${from} → ${to} (ô 机油容积L): ${src}` }] : []),
      ];
    })),
    // (2) Displacement equal to the row's cylinder count, the page's own figure (cells line up): no bore × stroke on the row to
    // check a figure against (aoke, wintpower) or the row repeats another engine's cells (mingbang), so `dropspec`.
    ...[134, 136].map((n) => ({ supplierId: "aoke-yangzhou", n, genset: "AOKE-P160", line: `| AOKE-P160 | 145KW | 160KW | 珀金斯 | 1106A-70TAG3 | 6 | 6 | ${n === 134 ? "2419" : "19"} | 200 | 2500×1120×1470 | 1602 | | 详细参数`,
      act: "dropspec", keys: n === 134 ? ["disp", "oil"] : ["disp"], khoa: "Khoa 30/11/2026",
      why: `nguồn ghi 6 L cho 1106A-70TAG3 (25 / 26 NCC khác ghi 7 / 7.01)${n === 134 ? "; dung tích dầu 2419 L vô lý (n136 cùng dòng ghi 19)" : ""}` })),
    ...[["WT-P138", "| WT-P138 | 137.5/110 | 125/100 | 29.9 | 1106A-70TG1 | 6L | 6 | 12 | 137 | Mech. | 2620*770*1570 | 1416"],
      ["WT-P150", "| WT-P150 | 150/120 | 135/108 | 29.9 | 1106A-70TG1 | 6L | 6 | 12 | 137 | Mech. | 2620*770*1570 | 1416"],
      ["WT-P165", "| WT-P165 | 165/132 | 150/120 | 45.8 | 1106A-70TAG2 | 6L | 6 | 12 | 153.6 | Elec. | 2800*790*1650 | 1699"]].map(([genset, line]) => (
      { supplierId: "wintpower", n: 109, genset, line, act: "dropspec", keys: ["disp"], khoa: "Khoa 30/11/2026",
        why: "nguồn ghi 6 L cho 1106A-70 (bảng khác cùng trang ghi 7.01; 20 / 24 NCC ghi 7 / 7.01)" })),
    // mingbang n126 1106C-E66TAG2 ("6 | 6.0 | 100*127": 100 × 127 × 6 = 5.98 L) is NOT listed: the row matches its own geometry, so it is
    // read as on main (soát độc lập 01/12/2026: no dropping a figure only because the sibling models TAG3 / TAG4 differ).
    ...[["MB-P120", "| 18 | MB-P120 | 150 | 120 | 165 | 132 | 1106C-E66TAG3 | 6 | 6.0 | 105*127 | 209.4 | 3000×1200×1740"],
      ["MB-P144", "| 19 | MB-P144 | 180 | 144 | 200 | 160 | 1106C-E66TAG4 | 6 | 6.0 | 105*127 | 206.9 | 3300×1400×1940"]].map(([genset, line]) => (
      { supplierId: "mingbang-mbkl", n: 126, genset, line, act: "dropspec", keys: ["disp"], khoa: "Khoa 30/11/2026",
        why: "nguồn ghi 6.0 L, hình học 105 × 127 × 6 của chính dòng ra 6.60 L (không có số 6.6 trong dòng: không sửa)" })),
    // (3) huachai-deutz n112 F3L912D "2.282L": 100 × 120 × 3 of the sheet = 2.83 L; only victory n125 writes 2.828 for F3L912D, and
    // 2.282 is not a lost decimal point: `dropspec`, not `fixspec`.
    { supplierId: "huachai-deutz", n: 112, model: "F3L912D", line: "| Dimension (mm) | 1350×770×1100 | Displacement | 2.282L", act: "dropspec", keys: ["disp"], khoa: "Khoa 30/11/2026",
      why: "nguồn ghi 2.282 L, hình học 100 × 120 × 3 của tờ ra 2.83 L; một NCC khác (victory n125) ghi 2.828: bỏ riêng dung tích" },
    // (4) QSL9-G2 / G3 "8.8": 114 × 145 × 6 = 8.88 L, Cummins writes 8.9; 8.8 is the truncation (same as tecnogen n2002 / yingtai QSL9G7).
    ...[[1020, "FDK-CG250/H1"], [1021, "FDK-CG275/H1"]].map(([n, genset]) => (
      { supplierId: "fdk-energy", n, genset, line: "| Displacement | 8.8L", act: "dropspec", keys: ["disp"], khoa: "Khoa 30/11/2026",
        why: "nguồn ghi 8.8 L cho QSL9 (114 × 145 × 6 = 8.88 L, Cummins ghi 8.9; 8.8 là cắt cụt): bỏ riêng dung tích" })),
    ...[101, 2003].flatMap((n) => [
      ["QSL9G2", "| QSL9G2 | 206 | 239 | 6 | 114X145 | 8.8 | 17.8:1 | 24 | 220 | 62 | 电喷 | 28.5 | 国三"],
      ["QSL9G3", "| QSL9G3 | 227 | 257 | 6 | 114X145 | 8.8 | 17.8:1 | 24 | 221 | 59 | 电喷 | 28.5 | 国三"],
    ].map(([model, line]) => ({ supplierId: "yingtai-jiangsu", n, model, line, act: "dropspec", keys: ["disp"], khoa: "Khoa 30/11/2026",
      why: "nguồn ghi 8.8 L cho QSL9 (114 × 145 × 6 = 8.88 L, Cummins ghi 8.9; 8.8 là cắt cụt): bỏ riêng dung tích" }))),
    ...DISP_285.map(([group, supplierId, n, who, keys, line, why]) => ({ supplierId, n, [who[0] === "g" ? "genset" : "model"]: who.slice(2), line, act: "dropspec",
      keys: keys.split("+"), khoa: "Khoa 01/12/2026 (dung-tich-285)", group, why: `[${group}] ${group === "N2" ? DISP_285_TABLES[why] : why}${keys === "bore" ? "" : ": bỏ riêng dung tích, giữ dòng, không ghi số thay"}` })),
    // duong-kinh-hanh-trinh-2 (Khoa 01/12/2026 câu 5): cùng các dòng N2 của victory n114, đường kính × hành trình "105 × 120" (đọc từ hai cột
    // từ boreStroke) cũng là của khối chép, không phải của WP4D…WP13D → bỏ cả `bore`. Dòng WP4D66 (4 xi lanh, 4.16 L) không thuộc N2: để nguyên.
    ...DISP_285.filter(([group, supplierId]) => group === "N2" && supplierId === "victory-generator").map(([group, supplierId, n, who, , line, why]) => ({
      supplierId, n, genset: who.slice(2), line, act: "dropspec", keys: ["bore"], khoa: "Khoa 01/12/2026 (duong-kinh-hanh-trinh-2, câu 5)", group,
      why: `[${group}] ${DISP_285_TABLES[why]}: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay` })),
    // duong-kinh-hanh-trinh-3 (chủ dự án quyết 01/12/2026, báo cáo dieu-phoi nghiem-thu/duong-kinh-hanh-trinh-2.md mục "Giá trị nghi sai" 2, 5, 6, 8):
    // từng dòng nguồn nguyên văn, bỏ riêng số nghi sai, giữ dòng và các số khác, không ghi số thay. Nhóm 3, 4, 7: giữ, không có mục nào.
    // Nhóm 1 (wintpower n103 6126-42DE / 42D / 68D, 9.73 L): KHÔNG có mục (Khoa 01/12/2026 đổi quyết định sau soát độc lập #1303):
    // gordon n101 ghi "6-126×130 | 9.73" cho đúng mã (6 × 126 × 130 = 9,73 L), luật DISP_285 không bỏ dung tích khớp đường kính NCC
    // khác ghi; 136 × 130 của wintpower cũng giữ (1 NCC ↔ 1 NCC).
    // Nhóm 2: wintpower n103 4RT55, dung tích của dòng mâu thuẫn hình học của CHÍNH dòng, không NCC khác ghi số đó.
    ...[
      ["WT-R100", "| WT-R100 | 100/80 | 90/72 | ≤218 | 4RT55-88D | 4 | 105 | 125 | 6.49 | Mechinical | 2500*980*1450 | 1050", "4 × 105 × 125 của chính dòng = 4,33 L, lệch 33–36 % so với 6.49 L; powerpack / waeta ghi 5,32 L"],
      ["WT-R110", "| WT-R110 | 110/88 | 100/80 | ≤215 | 4RT55-110D | 4 | 105 | 125 | 6.75 | Mechinical | 2500*980*1450 | 1050", "4 × 105 × 125 của chính dòng = 4,33 L, lệch 33–36 % so với 6.75 L; powerpack / waeta ghi 5,32 L"],
      ["WT-R120", "| WT-R120 | 120/96 | 110/88 | ≤215 | 4RT55-110D | 4 | 105 | 125 | 6.75 | Mechinical | 2500*980*1450 | 1050", "4 × 105 × 125 của chính dòng = 4,33 L, lệch 33–36 % so với 6.75 L; powerpack / waeta ghi 5,32 L"],
    ].map(([genset, line, why]) => ({ supplierId: "wintpower", n: 103, genset, line, act: "dropspec", keys: ["disp"], khoa: "chủ dự án quyết 01/12/2026 (duong-kinh-hanh-trinh-3, nhóm 2)", why: `[wintpower n103] ${why}: bỏ riêng dung tích, giữ dòng, không ghi số thay` })),
    // Nhóm 5: jinlongteng n101 KTA38-GA, ô gộp "6×159×159": số xi lanh 6 trái 12 của 7 NCC (KTA38 = 12 xi lanh) và dòng tự mâu thuẫn (18,9 ↔ 37,8 L) → bỏ riêng xi lanh, giữ đường kính 159 × 159.
    { supplierId: "jinlongteng-fujian", n: 101, genset: "JCC798", line: "| JCC798 | 580 | 725 | 638 | 798 | KTA38-GA | 647 | 711 | 211 | 161 | 6×159×159 | 37.8 | 14.5:1 | 135 | 200 | JLT634B(600KW) | S5L1D-H4(600KW) | 6200*2200*2550 (No fuel tank) | 9500 | 4550*1700*2320 (No fuel tank) | 6750",
      act: "dropspec", keys: ["cyl"], khoa: "chủ dự án quyết 01/12/2026 (duong-kinh-hanh-trinh-3, nhóm 5)", why: "[jinlongteng n101] ô gộp \"6×159×159\" cho 6 xi lanh, 7 NCC ghi 12 xi lanh cho KTA38-GA, 6 × 159 × 159 = 18,9 L trái 37,8 L của chính dòng: bỏ riêng số xi lanh, giữ đường kính × hành trình 159 × 159" },
    // Nhóm 6: weiman n110 QSKT19-G3, ô gộp "6×170×170": 170 × 170 × 6 = 23,15 L lệch 21,9 % so với 19.0 L của dòng; QSK19 các NCC khác 159 × 159.
    { supplierId: "weiman-fujian", n: 110, genset: "WT-C729", line: "| WT-C729 | 530 | 663 | 583 | 729 | QSKT19-G3 | 574 | 634 | 206 | 139.11 | 6×170×170 | 19.0 | 16.0:1 | TC | More data",
      act: "dropspec", keys: ["bore"], khoa: "chủ dự án quyết 01/12/2026 (duong-kinh-hanh-trinh-3, nhóm 6)", why: "[weiman n110] ô gộp \"6×170×170\": 6 × 170 × 170 = 23,15 L lệch 21,9 % so với 19.0 L của chính dòng, QSK19 các NCC khác ghi 159 × 159: bỏ riêng đường kính × hành trình, giữ dòng" },
    // Nhóm 8: victory n114 ba dòng WP4D66 ngoài N2: "105 | 120" từ lượt trước, NCC khác (6) ghi WP4D66 thật 105 × 130 → bỏ riêng bore, như câu 5.
    ...[
      ["V45F", "| V45F | 50 | 40 | 50 | 45 | 56 | WP4D66E200 | 225 | 4 | 105 | 120 | 4.16 | 10.25 | 16.8 | 24 V | 1950 x 1000 x 1450 | 1020"],
      ["V55F", "| V55F | 50 | 50 | 63 | 55 | 69 | WP4D66E200 | 225 | 4 | 105 | 120 | 4.16 | 10.25 | 16.8 | 24 V | 1950 x 1000 x 1450 | 1020"],
      ["V55F", "| V55F | 60 | 50 | 63 | 55 | 69 | WP4D66E201 | 225 | 4 | 105 | 120 | 4.16 | 10.25 | 16.8 | 24 V | 1950 x 1000 x 1450 | 1150"],
    ].map(([genset, line]) => ({ supplierId: "victory-generator", n: 114, genset, line, act: "dropspec", keys: ["bore"], khoa: "chủ dự án quyết 01/12/2026 (duong-kinh-hanh-trinh-3, nhóm 8)",
      why: "[victory n114] đường kính × hành trình \"105 × 120\" của WP4D66 (cùng chỗ với khối N2 câu 5): 6 NCC ghi WP4D66 thật 105 × 130: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" })),
    // cil-green-power (Khoa 07/12/2026 "1. Ok"): cột CIL. của bảng tổng green-power ghi sai số xi lanh ở 3 dòng → bỏ riêng `cyl`, giữ dòng.
    // DC09 / DC13: tờ PDF riêng của chính green-power (GP280-SCANIA-ST-0.pdf, GP560-SCANIA-ST-0.pdf) ghi 5 / 6, tecnogen cũng 5 / 6.
    // 6M31G1000/5: bảng và tờ PDF (GP10006M31-BAUDOUIN-ST-0.pdf, "12 | 31800 cc") chép số của dòng 12M26G1000/5 ngay trên;
    // Baudouin / Weichai ghi 6 xi lanh, 149 × 177, 18,52 L.
    ...[
      [111, "g:GP280 A/S", "| GP280 A/S | O | 250 | 275 | DC09 072A 02 11 | E | 6 | 39 | 150 | 3000 | 1100 | 1750 | 1950 | | | |",
        "bảng ghi 6 xi lanh cho DC09 072A 02 11; tờ PDF GP280 của chính green-power ghi 5 (9300 cc), tecnogen ghi 5"],
      [111, "g:GP560 A/S", "| GP560 A/S | O | 500 | 550 | DC13 072A 02 14 | E | 8 | 72 | 170 | 3300 | 1100 | 2200 | 3120 | | | |",
        "bảng ghi 8 xi lanh cho DC13 072A 02 14; tờ PDF GP560 của chính green-power ghi 6 (12700 cc), tecnogen ghi 6, các dòng DC13 khác của bảng ghi 6"],
      // Tên tổ máy "GP1000 A/B (*)" không đọc nguyên văn: khớp theo mã động cơ của dòng.
      [110, "m:6M31G1000/5", "| GP1000 A/B (*) | O | 900 | 1000 | 6M31G1000/5 | E | 12 | 147,2 | 400 | 4500 | 2050 | 2460 | 7700 | | | |",
        "bảng (và tờ PDF) ghi 12 xi lanh cho 6M31G1000/5, chép \"12 | 147,2\" của dòng 12M26G1000/5 ngay trên; Baudouin / Weichai ghi 6"],
      // 8M21G660/5: luật chung Khoa 07/12/2026 "một tờ hãng đủ để dropspec bỏ ô sai" (bộ nhớ chuan-hoa-datasheet). Tờ hãng:
      // sources/baudouin/117.md (baudouin.com/engine_product/8m21/, engine_maker) "Cylinders: 8 | Bore & Stroke 127x165 | 16.72 L".
      // Bảng (và tờ PDF GP610-BAUDOUIN-ST-0.pdf, "6 | 19600 cc") ghi 6. Bảng không có cột dung tích → chỉ bỏ `cyl`.
      [110, "g:GP610 A/B", "| GP610 A/B | O | 550 | 600 | 8M21G660/5 | E | 6 | 92,8 | 320 | 3400 | 1400 | 2200 | 4000 | | | |",
        "bảng (và tờ PDF GP610) ghi 6 xi lanh cho 8M21G660/5; tờ hãng Baudouin (sources/baudouin/117.md) ghi 8 xi lanh, 127 × 165, 16,72 L",
        "Khoa 07/12/2026 (luật chung tờ hãng → dropspec, chuan-hoa-datasheet)"],
    ].map(([n, who, line, why, khoa = "Khoa 07/12/2026 (cil-green-power)"]) => ({ supplierId: "green-power-generators", n, [who[0] === "g" ? "genset" : "model"]: who.slice(2), line, act: "dropspec", keys: ["cyl"], khoa,
      why: `[green-power n${n}] ${why}: bỏ riêng số xi lanh, giữ dòng, không ghi số thay` })),
  ];
  // changchai n2002 / n2003 (Khoa 02/12/2026, đo lượt 17: ZN390 đọc 4 xi lanh, nguồn ghi 3): bảng dọc mà dòng "发动机 | 柴油机型号" có HAI ô nhãn
  // còn dòng số liệu chỉ MỘT ô nhãn → số của cột đứng sau bị gán cho model đứng trước (lệch một cột). Số đúng lấy từ chính ô nguồn,
  // đối chiếu tên model (ZN390 = 3-90) và hình học (xi lanh × π/4 × bore² × hành trình = dung tích của cột). n2003 chỉ có 2 / 3 ô cho
  // 6 model (ô gộp): chỉ model đứng đầu giữ, model sau bỏ (không đoán ô nào của model nào). 4L68 không có số đọc nên không đổi.
  const CHANGCHAI_COT = (() => {
    const K = "Khoa 02/12/2026 (đo lượt 17)", L2002 = "| 发动机 | 柴油机型号 | ZN390 | ZN485 | 7N490B | 4L68", L2003 = "| 柴油机型号 | 4G33 | 4G33TC | 4G33TCl | 4G33V16 | 4H11 | 4H11V16";
    const src = "sources/changchai/2002.md (缸数-缸径×行程, 排量(L), 润滑油容量(L), cột của model)";
    const fx = (model, list) => ({ supplierId: "changchai", n: 2002, model, line: L2002, act: "fixspec", khoa: K,
      fixes: list.map(([key, from, to]) => ({ key, from, to, why: `bảng dọc lệch một cột: số của model ${model} là ô của chính cột model, bộ đọc lấy ô kế tiếp`, src })),
      why: `[changchai n2002] ${model}: ${list.map(([key, from, to]) => `${key} ${from} → ${to}`).join(", ")} (số nguồn của chính cột model)` });
    return [
      fx("ZN390", [["cyl", "4", "3"], ["bore", "85 × 95", "90 × 95"], ["disp", "2.156", "1.813"], ["oil", "6.2", "3.5"]]),
      fx("ZN485", [["bore", "90 × 100", "85 × 95"], ["disp", "2.545", "2.156"], ["oil", "6.5", "6.2"]]),
      fx("7N490B", [["disp", "2.834", "2.545"], ["oil", "7", "6.5"]]),
      // 7N490B: số đúng là "4-90×100" nhưng số đọc lệch "95 × 100" là ô "4-95x100" (chữ x thường): `fixspec` đòi `from` có nguyên văn trong bảng
      // (spec-standard.test), nên đường kính × hành trình của 7N490B chỉ BỎ, không thay.
      { supplierId: "changchai", n: 2002, model: "7N490B", line: L2002, act: "dropspec", keys: ["bore"], khoa: K,
        why: "[changchai n2002] 7N490B: đường kính × hành trình đọc lệch một cột (95 × 100 là ô của 4L68; số đúng 90 × 100): bỏ" },
      { supplierId: "changchai", n: 2003, model: "4G33TC", line: L2003, act: "dropspec", keys: ["bore", "disp", "oil", "cyl"], khoa: K,
        why: "[changchai n2003] bảng 6 model nhưng số xi lanh / đường kính × hành trình / dung tích chỉ 2 ô, dầu 3 ô (ô gộp): không biết ô nào của 4G33TC, bỏ" },
      { supplierId: "changchai", n: 2003, model: "4G33TCl", line: L2003, act: "dropspec", keys: ["oil"], khoa: K,
        why: "[changchai n2003] dầu 3 ô cho 6 model (ô gộp): không biết ô nào của 4G33TCl, bỏ" },
      // Dòng điện cũng lệch một cột (k2-cap-tan-so, điều phối giao 03/12/2026 theo bẫy web/CLAUDE.md, đo lượt 18): "| 额定电流A) | 14.4 | 17.3 | 23.1 |
      // 28.9" (4 ô ↔ 4 cột động cơ, cùng thứ tự với dòng công suất "额定功率((Kw) | 10 | 12 | 16 | 20": kW ÷ (√3 × 0,4) = 14,4 / 17,3 / 23,1 / 28,9).
      // Độ ồn "86 ≤69" giống nhau ở cả bốn ô: lệch cột không đổi số, không cần mục. 4L68 không có số đọc nên không thêm (như trên).
      ...[["ZN390", "17.3", "14.4"], ["ZN485", "23.1", "17.3"], ["7N490B", "28.9", "23.1"]].map(([model, from, to]) => ({ supplierId: "changchai", n: 2002, model, line: L2002, act: "fixspec",
        khoa: "điều phối giao 03/12/2026 (k2-cap-tan-so; bẫy web/CLAUDE.md, đo lượt 18)",
        fixes: [{ key: "current", from, to, why: `bảng dọc lệch một cột: dòng điện của model ${model} là ô của chính cột model (${to}), bộ đọc lấy ô kế tiếp (${from})`, src: "sources/changchai/2002.md (额定电流A), cột của model)" }],
        why: `[changchai n2002] ${model}: current ${from} → ${to} (số nguồn của chính cột model)` })),
      // changchai-n2002 (Khoa 07/12/2026 duyệt Q1 của soát #1320): công suất và model tổ máy cũng lệch. Dòng tổ máy "| 机组型号 | CC12M | CC15M |
      // CC15MS | CC20M | CC20MS | CC25M" là khung cột (6 mã) nhưng mọi dòng số liệu chỉ 4 ô (một ô / động cơ): ô thứ i rơi vào cột tổ máy thứ i,
      // còn dòng động cơ (hai ô nhãn) đứng lệch sang phải một cột → ZN390 mang standby 18 kVA / rated 12 kW + CC15M (cột 2; cột của ZN390 ghi
      // 12 / 13 kVA, 10 / 11 kW). Sửa bộ đọc chung không được: nới `wjoin` cho bảng này đổi 772 dòng-bản ghi ở 5 NCC (genlitec, lees, longkai,
      // xinhengxin) mà 6 tên tổ máy trên 4 cột vẫn không biết tên nào của cột nào. Không NCC khác ghi các mã này (yongcai n170 ghi 4L68, không
      // công suất tổ máy) và changchai là hãng → theo luật Khoa chỉ BỎ ô sai, không ghi số thay: `nopower` ba model, `dropspec` điện áp ZN390
      // ("230" là nửa sau của ô "400/230" gộp trên bốn cột, bị tách làm hai ô).
      // Tên tổ máy: Khoa 07/12/2026 (qua điều phối) "gán ngoại lệ cho ca này" → `setgenset` gán theo kVA, CHỈ bảng này, không phải luật: tên
      // CCnnM ghi đúng số kVA của dòng "| 机组参数 | 额定功率(Kva) | 12 | 15 | 20 | 25" ở cột của động cơ: CC12M = 12 kVA (cột 1, ZN390),
      // CC15M / CC15MS = 15 kVA (cột 2, ZN485), CC20M / CC20MS = 20 kVA (cột 3, 7N490B), CC25M = 25 kVA (cột 4, 4L68). Cột có hai tên
      // (*MS) cho hai bản ghi cùng số, mỗi tên một bản ghi. Chỉ khi tên đọc được đúng là `from` (cách đọc lệch cũ).
      ...[["ZN390", "standby 18 kVA, rated 12 kW (cột 2; cột của ZN390: 12 / 13 kVA, 10 / 11 kW)"], ["ZN485", "standby 18 kW / 22 kVA, rated 16 kW (cột 3; cột của ZN485: 15 / 18 kVA, 12 / 13 kW)"],
        ["7N490B", "standby 22 kW / 28 kVA, rated 20 kW (cột 4; cột của 7N490B: 20 / 22 kVA, 16 / 18 kW)"]].map(([model, what]) => ({ supplierId: "changchai", n: 2002, model, line: L2002, act: "nopower",
        khoa: "Khoa 07/12/2026 (changchai-n2002, Q1 soát #1320)", why: `[changchai n2002] ${model}: công suất đọc lệch một cột, ${what}; không NCC khác ghi mã (luật chỉ bỏ): để trống công suất` })),
      ...[["ZN390", "CC15M", ["CC12M"], 12], ["ZN485", "CC15MS", ["CC15M", "CC15MS"], 15], ["7N490B", "CC20M", ["CC20M", "CC20MS"], 20], ["4L68", "CC20MS", ["CC25M"], 25]].map(([model, from, to, kva]) => ({
        supplierId: "changchai", n: 2002, model, line: L2002, act: "setgenset", from, to, khoa: "Khoa 07/12/2026 (changchai-n2002, qua điều phối: \"gán ngoại lệ cho ca này\")",
        why: `[changchai n2002] ${model}: model tổ máy đọc lệch cột ${from} → ${to.join(" / ")} (tên ghi ${kva} kVA = ô "额定功率(Kva)" ${kva} ở cột của ${model})` })),
      { supplierId: "changchai", n: 2002, model: "ZN390", line: L2002, act: "dropspec", keys: ["voltage"], khoa: "Khoa 07/12/2026 (changchai-n2002, Q1 soát #1320)",
        why: "[changchai n2002] ZN390: điện áp \"230\" là nửa sau của ô \"400/230\" (gộp trên bốn cột, bị tách thành \"400/ | 230\") rơi vào cột 2: bỏ" },
    ];
  })();
  // cot-chep-lech (Khoa 01/12/2026 "gói 2" + đầu phát mức A; báo cáo dieu-phoi nghiem-thu/cot-chep-lech.md + .tsv; báo cáo sửa
  // nghiem-thu/sua-cot-chep-lech.md; test suppliers/cot-chep-lech.test.mjs): khối ô bị CHÉP sang dòng khác trong bảng của victory-generator
  // n114 và agestar (n104 / n118 / n110 / n103 / n107). Cùng khuôn DISP_285: khớp dòng nguồn NGUYÊN VĂN + tổ máy, `dropspec` bỏ riêng ô
  // sai (một mục khoá cả bản engine lẫn alternator của dòng), giữ dòng, không ghi số thay. Chỉ mức căn cứ A / A1 / A2 của báo cáo.
  // Mỗi mục: [nhóm, NCC, n, "g:<tổ máy>", khoá bỏ (nối "+"), dòng nguồn NGUYÊN VĂN, lý do | khoá nhóm COT_CHEP_WHY]. Để lại (chưa áp):
  // victory nước làm mát (mức B), agestar b4 / b28 dòng GC-440 / 480 / 495 (mức C), victory tiêu hao 227 g/kWh, 26 dòng đầu phát mức A2,
  // agestar khối lượng GW344(S) / GW413(S) n103 b3 và GW344 / GW413 n107 b11 (nguồn tự mâu thuẫn, không biết ô nào sai: không bỏ).
  const COT_CHEP_WHY = {
    C1: "victory n114 b23 / b24: khối ô \"6 | 105 | 120 | 6.25 | 14 | 25.8\" (6 xi lanh, của động cơ 226B 6 xi lanh, không phải D226B-3D / TD226B-3D 3 xi lanh của cùng bảng) chép sang động cơ khác; dòng WP4D66 ghi 4.16 = 105 × 120 × 4, NCC khác ghi 4.5 L (105 × 130 × 4)",
    C2: "victory n114 b23 / b24: ô dầu bôi trơn \"14\" của khối chép lặp ở WP4D100 … WP13D (NCC khác ghi 10, 18, 20–24, 22–28, 33–36 L; WP4D118E200 không NCC nào ghi nhưng nằm trong khối chép)",
    C3: "agestar n104 b5 / n118 b29 chép phần phải (điều tốc, dung tích, đầu phát, kích thước, khối lượng) từ dòng cùng chỉ số của b4 / b28 dù tổ máy khác: phần phải của dòng giống hệt dòng đó",
    C4: "agestar n110 b15 (60 Hz, bản mở) ghi kích thước 2050*850*1150 = của bản có vỏ cách âm n121 b33 ở 33 / 33 dòng; bảng 50 Hz b14 cùng tổ máy, cùng động cơ, cùng khối lượng ghi kích thước bản mở khác",
    C6: "agestar n104 b5 / n118 b29: đầu phát chép từ dòng cùng chỉ số của b4 / b28 (cùng mã tổ máy, cùng công suất, cùng động cơ nhưng b4 / b28 ghi đầu phát khác)",
  };
  const COT_CHEP = [
    ["C1", "victory-generator", 114, "g:V45F", "disp", "| V45F | 50 | 40 | 50 | 45 | 56 | WP4D66E200 | 225 | 4 | 105 | 120 | 4.16 | 10.25 | 16.8 | 24 V | 1950 x 1000 x 1450 | 1020", "C1"],
    ["C1", "victory-generator", 114, "g:V55F", "disp", "| V55F | 50 | 50 | 63 | 55 | 69 | WP4D66E200 | 225 | 4 | 105 | 120 | 4.16 | 10.25 | 16.8 | 24 V | 1950 x 1000 x 1450 | 1020", "C1"],
    ["C1", "victory-generator", 114, "g:V55F", "disp", "| V55F | 60 | 50 | 63 | 55 | 69 | WP4D66E201 | 225 | 4 | 105 | 120 | 4.16 | 10.25 | 16.8 | 24 V | 1950 x 1000 x 1450 | 1150", "C1"],
    ["C2", "victory-generator", 114, "g:V88F", "oil", "| V88F | 50 | 80 | 100 | 88 | 110 | WP4D100E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1200", "C2"],
    ["C2", "victory-generator", 114, "g:V100F", "oil", "| V100F | 50 | 90 | 113 | 100 | 125 | WP4D118E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1450", "C2"],
    ["C2", "victory-generator", 114, "g:V110F", "oil", "| V110F | 50 | 100 | 125 | 110 | 138 | WP6D132E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1560", "C2"],
    ["C2", "victory-generator", 114, "g:V132F", "oil", "| V132F | 50 | 120 | 150 | 132 | 165 | WP6D152E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1700", "C2"],
    ["C2", "victory-generator", 114, "g:V176F", "oil", "| V176F | 50 | 160 | 200 | 176 | 220 | WP10D200E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2500 x 1000 x 1600 | 2000", "C2"],
    ["C2", "victory-generator", 114, "g:V220F", "oil", "| V220F | 50 | 200 | 250 | 220 | 275 | WP10D238E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2800 x 1100 x 1800 | 2300", "C2"],
    ["C2", "victory-generator", 114, "g:V240F", "oil", "| V240F | 50 | 220 | 275 | 240 | 300 | WP10D264E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2800 x 1100 x 1800 | 2400", "C2"],
    ["C2", "victory-generator", 114, "g:V280F", "oil", "| V280F | 50 | 250 | 313 | 280 | 350 | WP12D317E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2900 x 1100 x 1800 | 2500", "C2"],
    ["C2", "victory-generator", 114, "g:V350F", "oil", "| V350F | 50 | 320 | 400 | 350 | 438 | WP13D385E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2900 x 1100 x 1800 | 2650", "C2"],
    ["C2", "victory-generator", 114, "g:V88F", "oil", "| V88F | 60 | 80 | 100 | 88 | 110 | WP4D100E201 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1450", "C2"],
    ["C2", "victory-generator", 114, "g:V110F", "oil", "| V110F | 60 | 100 | 125 | 110 | 138 | WP4D118E201 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1450", "C2"],
    ["C2", "victory-generator", 114, "g:V120F", "oil", "| V120F | 60 | 110 | 138 | 120 | 150 | WP6D132E201 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1600", "C2"],
    ["C2", "victory-generator", 114, "g:V140F", "oil", "| V140F | 60 | 128 | 160 | 140 | 175 | WP6D158E201 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24V | 2300x 1000 x 1600 | 1750", "C2"],
    ["C2", "victory-generator", 114, "g:V160F", "oil", "| V160F | 60 | 145 | 181 | 160 | 200 | WP6D180E201 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24V | 2300x 1000 x 1600 | 1800", "C2"],
    ["C3", "agestar", 104, "g:GC75(S)", "dims+weight", "| GC75(S) | 75 | 60 | 68 | 54 | 4BTA3.9-G2 | 11.28 | Electrical | 5.9 | ASG274C | 2750*1020*1550 | 1830", "C3"],
    ["C3", "agestar", 104, "g:GC138(S)", "dims+weight", "| GC138(S) | 138 | 110 | 125 | 100 | 6BTA5.9-G2 | 21 | Electrical | 8.3 | ASG274E | 3200*1130*1600 | 2000", "C3"],
    ["C3", "agestar", 104, "g:GC151(S)", "dims+weight", "| GC151(S) | 151 | 121 | 138 | 110 | 6BT AA5.9-G2 | 24 | Electrical | 8.3 | ASG274F | 3250*1130*1600 | 2150", "C3"],
    ["C3", "agestar", 104, "g:GC162(S)", "dims+weight", "| GC162(S) | 162 | 130 | 148 | 118 | 6BTAA5.9-G2 | 24 | Electrical | 8.3 | ASG274G | 3300*1150*1650 | 2250", "C3"],
    ["C3", "agestar", 104, "g:GC186(S)", "dims+weight", "| GC186(S) | 186 | 149 | 169 | 135 | 6CTA8.3-G2 | 32 | Electrical | 8.9 | ASG274G | 3300*1150*1650 | 2350", "C3"],
    ["C3", "agestar", 104, "g:GC198(S)", "dims+weight", "| GC198(S) | 198 | 158 | 180 | 144 | 6CTA8.3-G2 | 40 | Electrical | 8.9 | ASG274H | 3300*1150*1650 | 2400", "C3"],
    ["C3", "agestar", 104, "g:GC220(S)", "dims+weight", "| GC220(S) | 220 | 176 | 200 | 160 | 6CTA8.3-G2 | 40 | Electrical | 13 | ASG274J | 3700*1300*1900 | 2690", "C3"],
    ["C3", "agestar", 104, "g:GC248(S)", "dims+weight", "| GC248(S) | 248 | 198 | 225 | 180 | 6CTAA8.3-G2 | 45 | Electrical | 14 | ASG274K | 3800*1300*1950 | 3000", "C3"],
    ["C3", "agestar", 104, "g:GC309(S)", "dims+weight", "| GC309(S) | 309 | 248 | 281 | 225 | 6LT AA8.9-G2 | 62 | Electrical | 14 | ASG274K | 4300*1430*2160 | 3000", "C3"],
    ["C3", "agestar", 104, "g:GC330(S)", "dims+weight", "| GC330(S) | 330 | 264 | 300 | 240 | NTA855-G1 | 67 | Electrical | 13 | ASG274K | 4300*1430*2160 | 3500", "C3"],
    ["C3", "agestar", 104, "g:GC385(S)", "dims+weight", "| GC385(S) | 385 | 308 | 350 | 280 | NTA855-G1B | 94 | Electrical | 13 | ASG444D | 4300*1430*2160 | 3700", "C3"],
    ["C3", "agestar", 104, "g:GC440(S)", "dims+weight", "| GC440(S) | 440 | 352 | 400 | 320 | NTA855-G3 | 94 | Electrical | 13 | ASG444D | 4300*1430*2160 | 3700", "C3"],
    ["C3", "agestar", 104, "g:GC413(S)", "dims+weight", "| GC413(S) | 413 | 330 | 375 | 300 | KTA19-G2 | 111 | Electrical | 13 | ASG444D | 4600*1630*2350 | 3750", "C3"],
    ["C3", "agestar", 104, "g:GC500(S)", "dims+weight", "| GC500(S) | 500 | 400 | 450 | 360 | KTA19-G3 | 135 | Electrical | 13 | ASG444E | 4600*1630*2350 | 3800", "C3"],
    ["C3", "agestar", 104, "g:GC578(S)", "dims+weight", "| GC578(S) | 578 | 462 | 525 | 420 | KTA19-G3 | 135 | Electrical | 13 | ASG444FS | 4600*1630*2350 | 4200", "C3"],
    ["C3", "agestar", 104, "g:GC624(S)", "dims+weight", "| GC624(S) | 624 | 499 | 568 | 454 | KTA19-G3A | 135 | Electrical | 13 | ASG444F | 4700*1630*2400 | 4450", "C3"],
    ["C3", "agestar", 104, "g:GC624(S)", "dims+weight", "| GC624(S) | 624 | 499 | 568 | 454 | KTA19-G4 | 148 | Electrical | 13 | ASG544C | 4700*1630*2400 | 4600", "C3"],
    ["C3", "agestar", 118, "g:GC75(S)", "dims+weight", "| GC75(S) | 75 | 60 | 68 | 54 | 4BTA3.9-G2 | 11.28 | Electrical | 5.9 | ASG274C | 2750*1020*1550 | 1730", "C3"],
    ["C3", "agestar", 118, "g:GC138(S)", "dims+weight", "| GC138(S) | 138 | 110 | 125 | 100 | 6BTA5.9-G2 | 21 | Electrical | 8.3 | ASG274E | 3200*1130*1600 | 1900", "C3"],
    ["C3", "agestar", 118, "g:GC151(S)", "dims+weight", "| GC151(S) | 151 | 121 | 138 | 110 | 6BT AA5.9-G2 | 24 | Electrical | 8.3 | ASG274F | 3250*1130*1600 | 2000", "C3"],
    ["C3", "agestar", 118, "g:GC162(S)", "dims+weight", "| GC162(S) | 162 | 130 | 148 | 118 | 6BTAA5.9-G2 | 24 | Electrical | 8.3 | ASG274G | 3300*1150*1650 | 2130", "C3"],
    ["C3", "agestar", 118, "g:GC186(S)", "dims+weight", "| GC186(S) | 186 | 149 | 169 | 135 | 6CTA8.3-G2 | 32 | Electrical | 8.9 | ASG274G | 3300*1150*1650 | 2200", "C3"],
    ["C3", "agestar", 118, "g:GC198(S)", "dims+weight", "| GC198(S) | 198 | 158 | 180 | 144 | 6CTA8.3-G2 | 40 | Electrical | 8.9 | ASG274H | 3300*1150*1650 | 2300", "C3"],
    ["C3", "agestar", 118, "g:GC220(S)", "dims+weight", "| GC220(S) | 220 | 176 | 200 | 160 | 6CTA8.3-G2 | 40 | Electrical | 13 | ASG274J | 3700*1300*1900 | 2590", "C3"],
    ["C3", "agestar", 118, "g:GC248(S)", "dims+weight", "| GC248(S) | 248 | 198 | 225 | 180 | 6CTAA8.3-G2 | 45 | Electrical | 14 | ASG274K | 3800*1300*1950 | 2860", "C3"],
    ["C3", "agestar", 118, "g:GC309(S)", "dims+weight", "| GC309(S) | 309 | 248 | 281 | 225 | 6LT AA8.9-G2 | 62 | Electrical | 14 | ASG274K | 4300*1430*2160 | 2860", "C3"],
    ["C3", "agestar", 118, "g:GC330(S)", "dims+weight", "| GC330(S) | 330 | 264 | 300 | 240 | NTA855-G1 | 67 | Electrical | 13 | ASG274K | 4300*1430*2160 | 3386", "C3"],
    ["C3", "agestar", 118, "g:GC385(S)", "dims+weight", "| GC385(S) | 385 | 308 | 350 | 280 | NTA855-G1B | 94 | Electrical | 13 | ASG444D | 4300*1430*2160 | 3590", "C3"],
    ["C3", "agestar", 118, "g:GC440(S)", "dims+weight", "| GC440(S) | 440 | 352 | 400 | 320 | NTA855-G3 | 94 | Electrical | 13 | ASG444D | 4300*1430*2160 | 3590", "C3"],
    ["C3", "agestar", 118, "g:GC413(S)", "dims+weight", "| GC413(S) | 413 | 330 | 375 | 300 | KTA19-G2 | 111 | Electrical | 13 | ASG444D | 4600*1630*2350 | 3590", "C3"],
    ["C3", "agestar", 118, "g:GC500(S)", "dims+weight", "| GC500(S) | 500 | 400 | 450 | 360 | KTA19-G3 | 135 | Electrical | 13 | ASG444E | 4600*1630*2350 | 3700", "C3"],
    ["C3", "agestar", 118, "g:GC578(S)", "dims+weight", "| GC578(S) | 578 | 462 | 525 | 420 | KTA19-G3 | 135 | Electrical | 13 | ASG444FS | 4600*1630*2350 | 4130", "C3"],
    ["C4", "agestar", 110, "g:GR11", "dims", "| GR11 | 11 | 9 | 10 | 8 | Y480BD | 1.81 | Mechanical | ASG164B | 2050*850*1150 | 359", "C4"],
    ["C4", "agestar", 110, "g:GR14", "dims", "| GR14 | 14 | 11 | 13 | 10 | Y480BD | 1.81 | Mechanical | ASG164C | 2050*850*1150 | 380", "C4"],
    ["C4", "agestar", 110, "g:GR17", "dims", "| GR17 | 17 | 13 | 15 | 12 | Y480BD | 1.81 | Mechanical | ASG164D | 2050*850*1150 | 390", "C4"],
    ["C4", "agestar", 110, "g:GR21", "dims", "| GR21 | 21 | 16 | 19 | 15 | Y485BD | 3.61 | Mechanical | ASG184ES | 2030*9000*1150 | 467", "C4"],
    ["C4", "agestar", 110, "g:GR25", "dims", "| GR25 | 25 | 20 | 23 | 18 | Y485BZD | 3.61 | Mechanical | ASG184E | 2030*9000*1150 | 487", "C4"],
    ["C4", "agestar", 110, "g:GR28", "dims", "| GR28 | 28 | 22 | 25 | 20 | Y485BZD | 3.61 | Mechanical | ASG184F | 2030*9000*1150 | 490", "C4"],
    ["C4", "agestar", 110, "g:GR28", "dims", "| GR28 | 28 | 22 | 25 | 20 | Y485BZLD | 3.85 | Mechanical | ASG184F | 2030*9000*1150 | 490", "C4"],
    ["C4", "agestar", 110, "g:GR33", "dims", "| GR33 | 33 | 26 | 30 | 24 | Y485BZLD | 3.85 | Mechanical | ASG184G | 2280*1000*1250 | 700", "C4"],
    ["C4", "agestar", 110, "g:GR28", "dims", "| GR28 | 28 | 22 | 25 | 20 | N4100DS-26 | 3.85 | Mechanical | ASG184F | 2030*9000*1150 | 490", "C4"],
    ["C4", "agestar", 110, "g:GR33", "dims", "| GR33 | 33 | 26 | 30 | 24 | N4100DS-30 | 3.85 | Mechanical | ASG184G | 2280*1000*1250 | 700", "C4"],
    ["C4", "agestar", 110, "g:GR41", "dims", "| GR41 | 41 | 33 | 38 | 30 | N41050S-38 | 3.85 | Mechanical | ASG184H | 2290*1030*1260 | 790", "C4"],
    ["C4", "agestar", 110, "g:GR55", "dims", "| GR55 | 55 | 44 | 50 | 40 | N4105DS-46 | 3.85 | Mechanical | ASG224D | 2290*1050*1280 | 840", "C4"],
    ["C4", "agestar", 110, "g:GR55", "dims", "| GR55 | 55 | 44 | 50 | 40 | N4105ZD | 3.85 | Mechanical | ASG224D | 2290*1050*1280 | 840", "C4"],
    ["C4", "agestar", 110, "g:GR69", "dims", "| GR69 | 69 | 55 | 62 | 50 | N4105ZD | 4.33 | Electrical | ASG224E | 2600*1000*1250 | 900", "C4"],
    ["C4", "agestar", 110, "g:GR69", "dims", "| GR69 | 69 | 55 | 62 | 50 | N4105ZLD | 4.33 | Mechanical | ASG224E | 2600*1000*1250 | 900", "C4"],
    ["C4", "agestar", 110, "g:GR83", "dims", "| GR83 | 83 | 66 | 75 | 60 | N4105ZLD | 4.95 | Electrical | ASG224F | 2600*1000*1250 | 920", "C4"],
    ["C4", "agestar", 110, "g:GR55", "dims", "| GR55 | 55 | 44 | 50 | 40 | R4105ZD1 | 4.95 | Mechanical | ASG224D | 2290*1050*1280 | 840", "C4"],
    ["C4", "agestar", 110, "g:GR69", "dims", "| GR69 | 69 | 55 | 62 | 50 | R4105ZD1 | 4.85 | Electrical | ASG224E | 2600*1000*1250 | 900", "C4"],
    ["C4", "agestar", 110, "g:GR69", "dims", "| GR69 | 69 | 55 | 62 | 50 | R4105ZLDS1 | 4.85 | Mechanical | ASG224E | 2600*1000*1250 | 900", "C4"],
    ["C4", "agestar", 110, "g:GR83", "dims", "| GR83 | 83 | 66 | 75 | 60 | R4105ZLDS1 | 4.95 | Electrical | ASG224F | 2600*1000*1250 | 920", "C4"],
    ["C4", "agestar", 110, "g:GR69", "dims", "| GR69 | 69 | 55 | 62 | 50 | R4105BZDS1 | 4.85 | Mechanical | ASG224E | 2600*1000*1250 | 900", "C4"],
    ["C4", "agestar", 110, "g:GR83", "dims", "| GR83 | 83 | 66 | 75 | 60 | R4105BZLDS1 | 4.95 | Electrical | ASG224F | 2600*1000*1250 | 920", "C4"],
    ["C4", "agestar", 110, "g:GR88", "dims", "| GR88 | 88 | 70 | 80 | 64 | R6105ZDS1 | 4.95 | Electrical | ASG224G | 2600*1000*1250 | 920", "C4"],
    ["C4", "agestar", 110, "g:GR103", "dims", "| GR103 | 103 | 82 | 94 | 75 | R6105ZDS1 | 7 | Electrical | ASG274C | 2900*1080*1650 | 1150", "C4"],
    ["C4", "agestar", 110, "g:GR124", "dims", "| GR124 | 124 | 99 | 113 | 90 | R6105ZLDS1 | 6.75 | Electrical | ASG274D | 2930*1090*1680 | 1190", "C4"],
    ["C4", "agestar", 110, "g:GR138", "dims", "| GR138 | 138 | 110 | 125 | 100 | R6 l 05AZLDS1 | 6.75 | Electrical | ASG274E | 3120*1130*1750 | 1300", "C4"],
    ["C4", "agestar", 110, "g:GR165", "dims", "| GR165 | 165 | 132 | 150 | 120 | R6105BZLDS1 | 7 | Electrical | ASG274F | 3120*1130*1750 | 1400", "C4"],
    ["C4", "agestar", 110, "g:GR206", "dims", "| GR206 | 206 | 165 | 188 | 150 | R6110ZLDS | 7.41 | Electrical | ASG274G | 3190*1130*1780 | 1580", "C4"],
    ["C4", "agestar", 110, "g:GR220", "dims", "| GR220 | 220 | 176 | 200 | 160 | 6126-68D | 7.8 | Electrical | ASG274H | 3300*1130*1800 | 1580", "C4"],
    ["C4", "agestar", 110, "g:GR248", "dims", "| GR248 | 248 | 198 | 225 | 180 | 6126-42D | 8.1 | Electrical | ASG274J | 3300*1240*1800 | 1650", "C4"],
    ["C4", "agestar", 110, "g:GR275", "dims", "| GR275 | 275 | 220 | 250 | 200 | 6126-260D | 8.9 | Electrical | ASG274K | 3600*1240*1800 | 1700", "C4"],
    ["C4", "agestar", 110, "g:GR303", "dims", "| GR303 | 303 | 242 | 275 | 220 | 6126-275D | 9.3 | Electrical | ASG314C | 3900*1240*1800 | 2400", "C4"],
    ["C4", "agestar", 110, "g:GR358", "dims", "| GR358 | 358 | 286 | 325 | 260 | STD12D-308 | 10.6 | Electrical | ASG314D | 4400*1450*2250 | 2450", "C4"],
    ["C5", "agestar", 107, "g:GW413", "weight", "| GW413 | 413 | 330 | 375 | 300 | WP13D385E200 | 71.1 | Electrical | ASG314F | 4400*1430*2250 | 4850", "bản mở GW413 ghi 4850 kg, nặng hơn bản có vỏ cách âm cùng mã GW413(S) ở n103 b2 (3300 kg)"],
    // Đầu phát mức A (Khoa 01/12/2026: 6 dòng, 3 cặp động cơ → đầu phát; 26 dòng mức A2 CHƯA làm). `dropalt`: bản engine của dòng mất `other`
    // (mã đầu phát), bản alternator của dòng không còn; mọi thứ khác của dòng giữ. Phải đo `candidates` (điểm đầu phát) trước khi PR sẵn sàng.
    ["C6", "agestar", 104, "g:GC198(S)", "alt", "| GC198(S) | 198 | 158 | 180 | 144 | 6CTA8.3-G2 | 40 | Electrical | 8.9 | ASG274H | 3300*1150*1650 | 2400", "C6"],
    ["C6", "agestar", 104, "g:GC413(S)", "alt", "| GC413(S) | 413 | 330 | 375 | 300 | KTA19-G2 | 111 | Electrical | 13 | ASG444D | 4600*1630*2350 | 3750", "C6"],
    ["C6", "agestar", 104, "g:GC500(S)", "alt", "| GC500(S) | 500 | 400 | 450 | 360 | KTA19-G3 | 135 | Electrical | 13 | ASG444E | 4600*1630*2350 | 3800", "C6"],
    ["C6", "agestar", 118, "g:GC198(S)", "alt", "| GC198(S) | 198 | 158 | 180 | 144 | 6CTA8.3-G2 | 40 | Electrical | 8.9 | ASG274H | 3300*1150*1650 | 2300", "C6"],
    ["C6", "agestar", 118, "g:GC413(S)", "alt", "| GC413(S) | 413 | 330 | 375 | 300 | KTA19-G2 | 111 | Electrical | 13 | ASG444D | 4600*1630*2350 | 3590", "C6"],
    ["C6", "agestar", 118, "g:GC500(S)", "alt", "| GC500(S) | 500 | 400 | 450 | 360 | KTA19-G3 | 135 | Electrical | 13 | ASG444E | 4600*1630*2350 | 3700", "C6"],
  ];
  const COT_CHEP_LECH = COT_CHEP.map(([group, supplierId, n, who, keys, line, why]) => ({ supplierId, n, genset: who.slice(2), line, khoa: "Khoa 01/12/2026 (cot-chep-lech)", group,
    ...(keys === "alt" ? { act: "dropalt", why: `[${group}] ${COT_CHEP_WHY[why]}: bỏ riêng mã đầu phát của dòng (bản engine không còn \`other\`, bản alternator bỏ), giữ dòng` }
      : { act: "dropspec", keys: keys.split("+"), why: `[${group}] ${COT_CHEP_WHY[why] || why}: bỏ riêng ${keys.replace("+", " + ")}, giữ dòng, không ghi số thay` }) }));
  // Rows Khoa decided one by one (not a rule: no other row changes). A record is hit only when supplier, source n,
  // genset model AND the source line, word for word, all match, so an exception lapses by itself when the source is
  // re-crawled. `nopower`: the record stays, its power is left empty; `drop`: the row gives no record. Each hit is
  // written in `notes` (reason "ngoại lệ theo dòng"). Test: suppliers/bang-r1.test.mjs.
  const ROW_EXCEPTIONS = [
    // kaihua OC16 (gas): the page's Standby column holds 360/360/360/349 kVA under Prime 364/409/455/395 kVA, i.e. the
    // two ratings swapped or one of them wrong; read by size it would be a guess.
    ...["| KH-291GF | 360 | 288 | 364 | 291 | OC16 071A 02-81 | 5200*2100*2390 | 5300",
      "| KH-327GF | 360 | 288 | 409 | 327 | OC16 071A 02-82 | 5200*2100*2390 | 5300",
      "| KH-364GF | 360 | 288 | 455 | 364 | OC16 071A 02-83 | 5200*2100*2390 | 5300",
      "| KH-316GF | 349 | 279 | 395 | 316 | OC16 071A 02-91 | 5200*2100*2390 | 5300"].map((line) => (
      { supplierId: "kaihua-genset", n: 114, genset: line.split("|")[1].trim(), line, act: "nopower", khoa: "Khoa 19/11/2026", why: "nguồn ghi Standby nhỏ hơn Prime (hai mức tự mâu thuẫn): để trống công suất, không ghép theo độ lớn" })),
    // kaihua n122 HC-65GF-60 (quyet-13-12-ncc, Khoa duyệt 13/12/2026, trinh-khoa-sang-13-12 câu 1): the row repeats HC-34GF-60's figures
    // word for word (38 / 35 kVA, 1103A-33G, S1L2-J1, same dimensions) between the 57 and 82 kVA rows: the page's power is very likely
    // copied. Power left empty, the source's words kept (engine / alternator / dimensions stay as read). Not a guess at the real figure.
    { supplierId: "kaihua-genset", n: 122, genset: "HC-65GF-60", line: "| HC-65GF-60 | 38 | 35 | 1103A-33G | S1L2-J1 | 1760*760*1380 | 2290*1060*1680 | Download", act: "nopower", khoa: "Khoa 13/12/2026", why: "[kaihua n122] dòng HC-65GF-60 chép y số của HC-34GF-60 (38 / 35 kVA, 1103A-33G), nằm giữa máy 57 và 82 kVA: công suất web rất có thể sai, để trống" },
    // huatai-yangzhou n111 700/800/850GF ("140/165", the engine's bore / stroke under the output title, catalog-b nopower
    // 19/11/2026): the whole table now takes the set's power from its name (NAMED_POWER, Khoa 20/11/2026).
    // mpmc MS530-2: "Standby Power: 553kVA/530kW" under "Prime Power: 602kVA" and the label table's "663kVA / 530kW".
    { supplierId: "mpmc-powertech", n: 114, genset: "MS530-2", line: "Standby Power: 553kVA/530kW", act: "drop", khoa: "Khoa 19/11/2026", why: "nguồn tự mâu thuẫn (standby 553 kVA và 663 kVA, nhỏ hơn prime 602 kVA): bỏ dòng" },
    // elitech n174 (trang chủ, lượt cào 12/12/2026): ô động cơ "Baudouin 12M26" là TÊN HỌ động cơ, không phải mã; đọc thành khoá "12M26" thì
    // fact của tờ họ Baudouin (12 xi lanh, dung tích…) gắn vào khoá đó thay cho mã thật (12M26G2D0/S…), soát top 30 IB2400208175#0. Bỏ
    // bản ghi của dòng (chữ nguồn giữ nguyên trong cn/ và sources/); test du-lieu-4-ncc kiểm mã thật của họ 12M26 còn đủ.
    { supplierId: "elitech-power", n: 174, genset: "EPS1100WC-3S", line: "| EPS1100WC-3S | Baudouin 12M26 | 1000 | 800 | 1100 | 880 | Stage II | Stamford | DSE | 50/60 | 3 | Link", act: "drop", khoa: "Khoa 12/12/2026 (PR dữ liệu 4 NCC, qua điều phối)", why: "\"Baudouin 12M26\" là tên họ động cơ, không phải mã động cơ: bỏ khoá động cơ của dòng, giữ chữ nguồn" },
    // `dropspec` (catalog-b2): the row stays, only the listed spec keys of the row are left out (the source gets ONE figure
    // wrong; the rest of the row is read as before). Not a rule: no other row changes.
    // Weight: 1,440 kg on a 1,600 kW set and 5,500 kg on a 20 kW set (the same page's 4B3.9-G2 row of the 20 kW set says 600 kg).
    // pengpai n131 repeats the LZ1750 row word for word: `mergeRepeats` would put the figure back, so it is listed too.
    ...[["bdadl-shanghai", 104, "BDA-LZ1750", "| BDA-LZ1750 | 1600/1750 | 上海菱重 | S16R-PTAA2-C | 16 | 65.4 | 213 | ≤432 | 5875×2392×3453 | 1440"],
      ["fukangsi-yangzhou", 2009, "FKS-LZ1750", "| FKS-LZ1750 | 1600/1750 | 上海菱重 | S16R-PTAA2-C | 16 | 65.4 | 213 | ≤432 | 5875×2392×3453 | 1440"],
      ["pengpai-yangzhou", 103, "PPDL-LZ1750", "| PPDL-LZ1750 | 1600/1750 | 上海菱重 | S16R-PTAA2-C | 16 | 65.4 | 213 | ≤432 | 5875×2392×3453 | 1440"],
      ["pengpai-yangzhou", 131, "PPDL-LZ1750", "| PPDL-LZ1750 | 1600/1750 | 上海菱重 | S16R-PTAA2-C | 16 | 65.4 | 213 | ≤432 | 5875×2392×3453 | 1440"],
      ["fukangsi-yangzhou", 2001, "FKS-C20", "| FKS-C20 | 20/25 | 东风康明斯 | 4B3.9-G1 | 4 | 3.92 | 9 | ≤210 | 1600*800*1300 | 5500"],
      ["pengpai-yangzhou", 125, "PPDL-C20", "| PPDL-C20 | 20/25 | 东风康明斯 | 4B3.9-G1 | 4 | 3.92 | 9 | ≤210 | 1600*800*1300 | 5500"]].map(([supplierId, n, genset, line]) => (
      { supplierId, n, genset, line, act: "dropspec", keys: ["weight"], khoa: "Khoa 19/11/2026", why: "nguồn ghi khối lượng không hợp công suất của dòng (1.440 kg cho 1.600 kW, 5.500 kg cho 20 kW): bỏ riêng khối lượng, giữ phần còn lại của dòng" })),
    // `fixspec` (dung-tich-sua-1, Khoa 20/11/2026 "nếu đã biết lý do sao sai thì sửa cho đúng"): the source lost a decimal point in ONE
    // figure. The figure is replaced only when BOTH hold: (a) bore x stroke x cylinders of the SAME row gives the corrected figure
    // within 2 %, and (b) the engine maker's document or at least two other suppliers write the same figure. `from` is the source's
    // text (it must match the spec's value word for word), `to` the corrected figure, `why` the grounds, `src` where to check them.
    // The spec keeps `fixed` and the record `fixed[]`, so the catalog shows it as corrected, never as the source's own figure.
    // A row that lacks (a) or (b) gets `dropspec` instead.
    ...[["JL-320GF", "| JL-320GF | 320 | 400 | 576 | SC15G500D2 | 6 | 135*165 | 142 | 41 | 205 | 3100*1250*1650 | 2700", "142", "14.2", "6 | 135*165 → 14.17 L (lệch 0,2 %); bdadl n127, hanyang n125, sanq n121 ghi 14.2, 12 NCC ghi 14.16", "hình học dòng: 135×165×6 xi lanh = 14.17 L"],
      ["JL-350GF", "| JL-350GF | 350 | 437.5 | 630 | sC15G500D2 | 6 | 135*165 | 142 | 41 | 205 | 3150*1250*1650 | 2800", "142", "14.2", "6 | 135*165 → 14.17 L (lệch 0,2 %); bdadl n127, hanyang n125, sanq n121 ghi 14.2, 12 NCC ghi 14.16", "hình học dòng: 135×165×6 xi lanh = 14.17 L"]]
      .map(([genset, line, from, to, why, src]) => ({ supplierId: "jlmech-wuhan", n: 102, genset, line, act: "fixspec", fixes: [{ key: "disp", from, to, why, src }], khoa: "Khoa 20/11/2026", why })),
    { supplierId: "jlmech-wuhan", n: 104, genset: "JL-30GF", line: "| JL-30GF | 30.0 | 37.5 | 54 | YC2115ZD | 2 | 115*120 | 249 | 6.5 | 225 | 1500*800*1050 | 700", act: "fixspec", khoa: "Khoa 20/11/2026",
      fixes: [{ key: "disp", from: "249", to: "2.49", why: "2 | 115*120 → 2.49 L (lệch 0,1 %); fukangsi n2002 và pengpai n129 ghi 2.49", src: "hình học dòng: 115×120×2 xi lanh = 2.49 L" }], why: "mất dấu chấm: 249 → 2.49" },
    { supplierId: "jlmech-wuhan", n: 103, genset: "JL-10GF", line: "| JL-10GF | 10 | 2.5 | 18 | 403D-15G | 3 | 84*90 | 149 | 6 | 248 | 1250*700*1100 | 350", act: "fixspec", khoa: "Khoa 20/11/2026",
      fixes: [{ key: "disp", from: "149", to: "1.496", why: "3 | 84*90 → 1.496 L (lệch 0 %); 1.496 ở depco, genlitec ×3, gb-power, weiman, wintpower (1.5 ở jianghao, mingbang, aoke, rise, waeta)", src: "hình học dòng: 84×90×3 xi lanh = 1.496 L" }], why: "mất dấu chấm: 149 → 1.496" },
    // YCD4J12D-55: 105*125, 4 cylinders gives 4.33 L, but no other supplier lists the engine and no maker document was found: (b) fails.
    { supplierId: "jlmech-wuhan", n: 104, genset: "JL-40GF", line: "| JL-40GF | 40 | 50 | 72 | YCD4J12D-55 | 4 | 105*125 | 433 | 11 | 225 | 1800*800*1100 | 800", act: "dropspec", keys: ["disp"], khoa: "Khoa 20/11/2026", why: "mất dấu chấm (433, hình học dòng 4.33 L) nhưng chưa có tài liệu hãng / NCC khác cho YCD4J12D-55: bỏ riêng dung tích" },
    // mingbang n125: every row says 4 cylinders and a 3.3-6.0 L displacement for Volvo Penta TAD13xx / TAD16xx / TWD1643GE (the table looks
    // copied from small engines). Volvo: TAD1341GE-B / TAD1345GE in-line 6, 12.8 L (131x158), TAD1642GE in-line 6, 16.12 L (144x165). The row's
    // own bore x stroke (105*127, 100*127) is wrong too, so (a) fails for both keys: `dropspec` cyl + disp (Khoa 20/11/2026 "ok bỏ").
    ...["| 8 | MB-V252 | 315 | 252 | 347 | 277 | TAD1341GE | 4 | 3.3 | 105*127 | 61.7 | 4000×1800×2300",
      "| 9 | MB-V280 | 350 | 280 | 385 | 308 | TAD1342GE | 4 | 3.3 | 105*127 | 76.9 | 4000×1800×2300",
      "| 10 | MB-V300 | 375 | 300 | 413 | 330 | TAD1343GE | 4 | 4.4 | 105*127 | 69.9 | 4000×1800×2300",
      "| 11 | MB-V320 | 400 | 320 | 440 | 352 | TAD1344GE | 4 | 4.4 | 105*127 | 76.9 | 4300×2100×2500",
      "| 12 | MB-V360 | 450 | 360 | 495 | 396 | TAD1345GE | 4 | 4.4 | 105*127 | 93.2 | 4300×2100×2500",
      "| 13 | MB-V400 | 500 | 400 | 550 | 440 | TAD1641GE | 4 | 4.4 | 105*127 | 91.9 | 4500×2100×2600",
      "| 15 | MB-V500 | 625 | 500 | 688 | 550 | TWD1643GE | 4 | 6.0 | 100*127 | 69.9 | 4700×2100×2600"].map((line) => (
      { supplierId: "mingbang-mbkl", n: 125, genset: line.split("|")[2].trim(), line, act: "dropspec", keys: ["cyl", "disp"], khoa: "Khoa 20/11/2026", why: "nguồn ghi 4 xi lanh và dung tích 3,3–6,0 L cho động cơ Volvo Penta 6 xi lanh 12,8–16,1 L (bore / stroke của dòng cũng sai nên không đủ căn cứ sửa): bỏ xi lanh và dung tích" })),
    // yingtai's Cummins engine table (ENGINE_TABLES, no genset in the row: matched by `model`), n101 and n2003 (the same rows,
    // `mergeRepeats` would put a figure back): figures Cummins' own sheets give otherwise (catalog-hy-2.md, 20/11/2026).
    // KTA19-G4: Bore / Stroke 159 / 159 mm (cummins.com KTA19-G4 Coolpac sheet); QSL9-G5: compression ratio 16.8:1 (cummins.com
    // C300D2R data sheet, engine QSL9-G5); QSL9 G7: displacement 8.9 L (cummins.com "QSL9 G7 & G2").
    ...[101, 2003].flatMap((n) => [
      ["KTA19G4", "| KTA19G4 | 448 | 504 | 6 | 159X160 | 18.9 | 13.9:1 | 72 | 213 | 107 | 电调 | 95 | N/A", ["bore"], "nguồn ghi 159X160, Cummins ghi 159 × 159 mm"],
      ["QSL9G5", "| QSL9G5 | 268 | 310 | 6 | 114X145 | 8.8 | 17.8:1 | 24 | 199 | 63 | 电喷 | 28.5 | N/A", ["compr"], "nguồn ghi 17.8:1, Cummins ghi 16.8:1"],
      ["QSL9G7", "| QSL9G7 | 271 | 300 | 6 | 114X145 | 8.8 | 16.1:1 | 24 | 214 | 70 | 电喷 | 28.5 | 国三", ["disp"], "nguồn ghi 8.8 L, Cummins ghi 8.9 L cho QSL9 G7"],
      // Khoa 20/11/2026 (catalog-hy-2.md câu 1, 2): compression ratios the Cummins sheets found do not confirm. QSL9 G2–G4:
      // 17.8:1 is the QSL9-G5 figure the source repeats down the family (G5 itself is 16.8:1); QSK60G7: 16.2:1 no Cummins sheet gives.
      ["QSL9G2", "| QSL9G2 | 206 | 239 | 6 | 114X145 | 8.8 | 17.8:1 | 24 | 220 | 62 | 电喷 | 28.5 | 国三", ["compr"], "nguồn ghi 17.8:1, sheet Cummins không xác nhận", "Khoa 20/11/2026"],
      ["QSL9G3", "| QSL9G3 | 227 | 257 | 6 | 114X145 | 8.8 | 17.8:1 | 24 | 221 | 59 | 电喷 | 28.5 | 国三", ["compr"], "nguồn ghi 17.8:1, sheet Cummins không xác nhận", "Khoa 20/11/2026"],
      ["QSL9G4", "| QSL9G4 | 245 | 279 | 6 | 114X145 | 8.8 | 17.8:1 | 24 | 214 | 61 | 电喷 | 28.5 | 国三", ["compr"], "nguồn ghi 17.8:1, sheet Cummins không xác nhận", "Khoa 20/11/2026"],
      ["QSK60G7", "| QSK60G7 | 1615 | 1790 | 16 | 159X190 | 60.2 | 16.2:1 | 280 | 197 | 380 | 电喷 | 541 | N/A", ["compr"], "nguồn ghi 16.2:1, sheet Cummins không xác nhận", "Khoa 20/11/2026"],
    ].map(([model, line, keys, why, khoa]) => ({ supplierId: "yingtai-jiangsu", n, model, line, act: "dropspec", keys, khoa: khoa || "điều phối 20/11/2026 (cách #952 / #957)", why: `${why}: bỏ riêng số đó, giữ dòng` }))),
    // tecnogen n2002 cột "cm3" (S8-2, điều phối 22/11/2026, cùng tiền lệ yingtai QSL9G7 ở trên): QSL9 G3 / G7 ghi "8800" cm³ = 8.8 L.
    // QSL9G7: Cummins ghi 8.9 L (cummins.com "QSL9 G7 & G2"). QSL9G3: 114 × 145 × 6 = 8.88 L, 8.8 là cắt cụt; phiếu này tạo số đông MỚI 8.8
    // (fdk-energy + tecnogen + yingtai ↔ aosif 8.9) làm gói đòi ≥ 8,9 L loại mọi dòng QSL9G3 của 10 NCC. QSL9G5 (8900) không đụng.
    ...[["CU275TSX**", "| CU275TSX** | 275 | 250 | 317 | 288 | QSL9G3 | E | 6 | 8800 | 217 | 248 | 44,4 | 51,5 | T | AUS7310 | ACP 7320 | 68 | 600 | 390 | 120 | 223 | 3380",
      "nguồn ghi 8800 cm³ (8.8 L) cho QSL9 G3, hình học 114 × 145 × 6 = 8.88 L (8.8 là cắt cụt) và phiếu này tạo số đông mới 8.8 loại mọi dòng QSL9G3 ở gói đòi ≥ 8,9 L"],
      ["CU331TSX**", "| CU331TSX** | 330 | 300 | 385 | 350 | QSL9G7 | E | 6 | 8800 | 260 | 300 | 50,3 | 59,7 | T | AUS7310 | ACP 7320 | 68 | 600 | 390 | 120 | 223 | 3680",
      "nguồn ghi 8800 cm³ (8.8 L), Cummins ghi 8.9 L cho QSL9 G7"]].map(([genset, line, why]) => (
      { supplierId: "tecnogen", n: 2002, genset, line, act: "dropspec", keys: ["disp"], khoa: "điều phối 22/11/2026 (S8-2)", why: `${why}: bỏ riêng dung tích, giữ dòng` })),
    // dropspec, Khoa 20/11/2026 ("9 dòng loại": the source itself writes a wrong figure; the live page was re-read the same day and
    // equals the saved page word for word, so it is the source, not the reader). No replacement figure is written: the source gives none.
    // aoke-yangzhou n129: 排量(L) "108" / "105" on 250 kW sets (the same table writes "14" and "12.88" for its other engines).
    ...[["AOKE-C280", "| AOKE-C280 | 250KW | 280KW | 重庆康明斯 | MTAA11-G3 | 6 | 108 | 39 | 200 | 3100*1300*1760 | 3200 | | 详细参数"],
      ["AOKE-M275", "| AOKE-M275 | 250KW | 275KW | 奔驰 | 6R1600G20F | 6 | 105 | 43 | 200 | 2900*1150*1650 | 2620 | | 详细参数"]].map(([genset, line]) => (
      { supplierId: "aoke-yangzhou", n: 129, genset, line, act: "dropspec", keys: ["disp"], khoa: "Khoa 20/11/2026", why: "nguồn ghi dung tích 108 / 105 L cho tổ máy 250 kW (bảng cùng trang ghi 14 và 12.88 L cho động cơ khác): bỏ riêng dung tích" })),
    // jlmech-wuhan n103 JL-1000GF: "458" L (160×190 mm × 12 xi lanh); the next row of the table, JL-1200GF, writes 45.8 for the same engine size.
    // (doosan-hau-to PR, điều phối 20/11/2026: now `fixspec` 458 → 45.8; (a) 160×190×12 = 45.84 L, (b) 4012-46TWG2A: 21 NCC khác ghi 45.8 / 45.84 / 45.842.)
    { supplierId: "jlmech-wuhan", n: 103, genset: "JL-1000GF", line: "| JL-1000GF | 1000 | 1250 | 1800 | 4012-46TWG2A | 12 | 160*190 | 458 | 177 | 212 | 4950*2200*2550 | 8500", act: "fixspec", khoa: "Khoa 20/11/2026",
      fixes: [{ key: "disp", from: "458", to: "45.8", why: "12 | 160*190 → 45.84 L (lệch 0,1 %); 4012-46TWG2A ở 21 NCC khác ghi 45.8 / 45.84 / 45.842", src: "hình học dòng: 160×190×12 xi lanh = 45.84 L" }], why: "mất dấu chấm: 458 → 45.8" },
    // jlmech-wuhan n104 JL-180GF / JL-220GF: the Size cell has lost its "*" ("30001030*1550", "31001100*1750").
    ...[["JL-180GF", "| JL-180GF | 180 | 225 | 324 | YC6MK285L-D20 | 6 | 123*145 | 10.33 | 28 | 195 | 30001030*1550 | 2600"],
      ["JL-220GF", "| JL-220GF | 220 | 275 | 396 | Y06MK350L-D20 | 6 | 123*145 | 10.33 | 28 | 195 | 31001100*1750 | 2800"]].map(([genset, line]) => (
      { supplierId: "jlmech-wuhan", n: 104, genset, line, act: "dropspec", keys: ["dims"], khoa: "Khoa 20/11/2026", why: "ô kích thước mất dấu * (30001030*1550): bỏ riêng kích thước, không tự tách số" })),
    // aosif n123 AW1000 (8M33D979E201): "12V | 31.8"; the same table writes 8V / 26.1 for 8M33D845E201 (AW875). Same figures as AW1125 (PR catalog-b2-aosif).
    // aosif n123 AW1125 (8M33D1012E311^): the same "12V | 31.8" (12M26's cylinders / displacement); 8M33D1012E311 is 8 cylinders,
    // 150×185 mm ≈ 26.1 L (waeta, wiseke: 8 / 26.14). Khoa 20/11/2026: "bỏ 2 số sai" (PR #953 was merged into branch catalog-b2
    // after that branch had gone to main, so the entry never reached main; brought back 25/11/2026).
    { supplierId: "aosif", n: 123, genset: "AW1125", line: "| AW1125 | 1000/800 | 1125/900 | 8M33D1012E311^ | 218.9 | 12V | 31.8 |", act: "dropspec", keys: ["cyl", "disp"], khoa: "Khoa 20/11/2026", why: "nguồn ghi 12V / 31,8 L cho động cơ 8 xi lanh (nguồn khác ghi 8 / 26,14 L): bỏ riêng số xi lanh và dung tích" },
    // 12V1600G80F (23/11/2026): 23.88 L is the 12V2000's figure (bdadl writes it for 12V2000G65 in the same family of rows); wintpower
    // writes 21 for G80F, and G10F / G20F / G70F / G80S are 21. The row has no bore x stroke, so `dropspec`, not `fixspec`. All five copies.
    ...[["bdadl-shanghai", 112, "BDA-M580"], ["bdadl-shanghai", 135, "BDA-M580"], ["fukangsi-yangzhou", 2007, "FKS-M580"], ["pengpai-yangzhou", 111, "PPDL-M580"], ["pengpai-yangzhou", 127, "PPDL-M580"]].map(([supplierId, n, genset]) =>
      ({ supplierId, n, genset, line: `| ${genset} | 528/580 | 奔驰MTU | 12V1600G80F | 12 | 23.88 | 50 | ≤198 | 3500*1350*1850 | 4350`, act: "dropspec", keys: ["disp"], khoa: "điều phối 23/11/2026", why: "nguồn ghi 23,88 L (số của 12V2000) cho 12V1600G80F; wintpower ghi 21: bỏ riêng dung tích, giữ dòng" })),
    { supplierId: "aosif", n: 123, genset: "AW1000", line: "| AW1000 | 900/720 | 1000/800 | 8M33D979E201 | 205.4 | 12V | 31.8 |", act: "dropspec", keys: ["cyl", "disp"], khoa: "Khoa 20/11/2026", why: "nguồn ghi 12V / 31,8 L cho động cơ 8M33 (cùng bảng ghi 8V / 26,1 L cho 8M33D845E201): bỏ riêng số xi lanh và dung tích" },
    // aosif n102: "12V" for QSK19 / KTA19 (6 in line; the same 18.9 L). Too few other sources for the layout rule to overrule the cell.
    ...[["AC700-I", "| AC700-I | 625/500 | 700/560 | QSK19-G31 | 136.5 | 12V | 18.9 |"], ["AC700-II", "| AC700-II | 625/500 | 700/560 | QSK19-G35 | 138 | 12V | 18.9 |"], ["AC750-III", "| AC750-III | 681/545 | 750/600 | KTA19-G9A | 147 | 12V | 18.9 |"]].map(([genset, line]) => (
      { supplierId: "aosif", n: 102, genset, line, act: "dropspec", keys: ["cyl"], khoa: "Khoa 22/11/2026", why: "nguồn ghi 12V cho động cơ QSK19 / KTA19 dung tích 18,9 L: bỏ riêng số xi lanh, không ghi số thay" })),
    // cameo-power n107 SC-70YC (column of a table written across): Engine Power 35/41 kW under a 64/70 kW set (the two other columns repeat the set's power).
    { supplierId: "cameo-power", n: 107, genset: "SC-70YC", line: "| Engine Power(kw) (prime/standby) | 50/55 | 55/60 | 35/41", act: "dropspec", keys: ["engPower"], khoa: "Khoa 20/11/2026", why: "nguồn ghi công suất động cơ 35/41 kW nhỏ hơn tổ máy 64/70 kW: bỏ riêng công suất động cơ" },
    // jiangchai-xuzhou n107 J20B400M (6M33D506E310): current "7200" A for a 450 kVA set (neighbours: 846 A for 520 kVA).
    { supplierId: "jiangchai-xuzhou", n: 107, genset: "J20B400M", line: "| J20B400M | 400 | 450 | 潍柴博杜安 | 6M33D506E310 | 7200 | 88 | 3.673*1.5*1.95 | 4500 | 详细", act: "dropspec", keys: ["current"], khoa: "Khoa 20/11/2026", why: "nguồn ghi dòng điện 7200 A cho tổ máy 450 kVA (dòng kế 846 A cho 520 kVA): bỏ riêng dòng điện" },
    // mingbang-mbkl n125 MB-V480 (TAD1642GE): "4 | 4.4" for a 480 kW set; the table gives 4 cylinders even for its 6.0 L row (TWD1643GE, 100×127), and
    // aoke-yangzhou writes TAD1642GE as 6 cylinders / 16.12 L. Bore × stroke stays (Khoa 20/11/2026: cyl + disp only).
    { supplierId: "mingbang-mbkl", n: 125, genset: "MB-V480", line: "| 14 | MB-V480 | 600 | 480 | 660 | 528 | TAD1642GE | 4 | 4.4 | 105*127 | 118.4 | 4700×2100×2600", act: "dropspec", keys: ["cyl", "disp"], khoa: "Khoa 20/11/2026", why: "nguồn ghi 4 xi lanh / 4,4 L cho tổ máy 480 kW (nguồn khác ghi 6 / 16,12 L): bỏ riêng số xi lanh và dung tích" },
    // [NHÁNH ĐO tad1341-9-36, chưa merge] TAD1341GE / TAD1342GE / TAD1351GE "9.36 L": 9.36 L = 6 x 120 x 138 is Volvo's TAD940GE / TAD941GE (zhengdian n109 gives
    // it for those, huatai n103's own bore 120/138 too); Volvo D13 (TAD1341GE-B) is 12.8 L (TAD1345GE 12.78 L, volvopenta.com / Welland). One table copied
    // by 6 suppliers (19 rows, repeated verbatim in other tables of liangzi, so both listed). The row has no bore x stroke of the D13, so only `dropspec` disp.
    ...[["bdadl-shanghai", 118, "BDA-V250", "| BDA-V250 | 250/312.5 | 沃尔沃遍达 | TAD1341GE | 6 | 9.36 | 34 | ≤202 | 2900*1100*1600 | 2450"],
      ["bdadl-shanghai", 118, "BDA-V250", "| BDA-V250 | 250/312.5 | 沃尔沃遍达 | TAD1342GE | 6 | 9.36 | 34 | ≤202 | 2900*1100*1600 | 2450"],
      ["bdadl-shanghai", 118, "BDA-V270", "| BDA-V270 | 270/337.5 | 沃尔沃遍达 | TAD1351GE(欧三) | 6 | 9.36 | 34 | ≤192 | 2900*1100*1600 | 2400"],
      ["fukangsi-yangzhou", 2005, "FKS-V250", "| FKS-V250 | 250/312.5 | 沃尔沃遍达 | TAD1341GE | 6 | 9.36 | 34 | ≤210 | 2900*1100*1600 | 2450"],
      ["fukangsi-yangzhou", 2005, "FKS-V280", "| FKS-V280 | 280/350 | 沃尔沃遍达 | TAD1342GE | 6 | 9.36 | 34 | ≤210 | 2900*1100*1600 | 2450"],
      ["huatai-yangzhou", 103, "260GF", "| 260GF | 260 | TAD1341GE | 6L | 120/138 | 9.36 | 34 | 2450 | 2900*1100*1600"],
      ["liangzi-yangzhou", 115, "LZ- V260", "| LZ- V260 | 260/325 | 瑞典沃尔沃 | TAD1342GE | 6 L | 9.36 | 34 | ≤202 | 2900*1100*1600 | 2450 | 详细参数"],
      ["liangzi-yangzhou", 116, "LZ- V250", "| LZ- V250 | 250/312.5 | 沃尔沃遍达 | TAD1341GE | 6 L | 9.36 | 34 | ≤202 | 2900*1100*1600 | 2450 | 详细参数"],
      ["liangzi-yangzhou", 116, "LZ- V260", "| LZ- V260 | 260/325 | 沃尔沃遍达 | TAD1342GE | 6 L | 9.36 | 34 | ≤202 | 2900*1100*1600 | 2450 | 详细参数"],
      ["liangzi-yangzhou", 116, "LZ- V250", "| LZ- V250 | 250/312.5 | 沃尔沃遍达 | TAD1351GE | 6 | 9.36 | 34 | ≤192 | 2900*1100*1600 | 2450 | 详细参数"],
      ["liangzi-yangzhou", 142, "LZ- V260", "| LZ- V260 | 260/325 | 瑞典沃尔沃 | TAD1342GE | 6 L | 9.36 | 34 | ≤202 | 2900*1100*1600 | 2450 | 详细参数"],
      ["liangzi-yangzhou", 143, "LZ- V250", "| LZ- V250 | 250/312.5 | 沃尔沃遍达 | TAD1341GE | 6 L | 9.36 | 34 | ≤202 | 2900*1100*1600 | 2450 | 详细参数"],
      ["liangzi-yangzhou", 143, "LZ- V260", "| LZ- V260 | 260/325 | 沃尔沃遍达 | TAD1342GE | 6 L | 9.36 | 34 | ≤202 | 2900*1100*1600 | 2450 | 详细参数"],
      ["liangzi-yangzhou", 143, "LZ- V250", "| LZ- V250 | 250/312.5 | 沃尔沃遍达 | TAD1351GE | 6 | 9.36 | 34 | ≤192 | 2900*1100*1600 | 2450 | 详细参数"],
      ["pengpai-yangzhou", 117, "PPDL-V250", "| PPDL-V250 | 250/312.5 | 沃尔沃遍达 | TAD1341GE | 6 | 9.36 | 34 | ≤202 | 2900*1100*1600 | 2450"],
      ["pengpai-yangzhou", 117, "PPDL-V250", "| PPDL-V250 | 250/312.5 | 沃尔沃遍达 | TAD1342GE | 6 | 9.36 | 34 | ≤202 | 2900*1100*1600 | 2450"],
      ["pengpai-yangzhou", 117, "PPDL-V270", "| PPDL-V270 | 270/337.5 | 沃尔沃遍达 | TAD1351GE(欧三) | 6 | 9.36 | 34 | ≤192 | 2900*1100*1600 | 2400"],
      ["pengpai-yangzhou", 126, "PPDL-V250", "| PPDL-V250 | 250/312.5 | 沃尔沃遍达 | TAD1341GE | 6 | 9.36 | 34 | ≤210 | 2900*1100*1600 | 2450"],
      ["pengpai-yangzhou", 126, "PPDL-V280", "| PPDL-V280 | 280/350 | 沃尔沃遍达 | TAD1342GE | 6 | 9.36 | 34 | ≤210 | 2900*1100*1600 | 2450"]].map(([supplierId, n, genset, line]) => (
      { supplierId, n, genset, line, act: "dropspec", keys: ["disp"], khoa: "Khoa 20/11/2026", why: "nguồn ghi 9.36 L (dung tích TAD940GE / TAD941GE) cho động cơ Volvo Penta D13 (12,8 L): bỏ riêng dung tích" })),
    // longkai n1158 / n1159 / n1016 (bo-doc-tieu-hao): decided by the coordinator 21/11/2026, Khoa informed. Unread before "N in line"
    // was read; left unread, no figure written in its place. Still open: n1158's 19 L + 159*159 (another engine's set; the bore is still read, as zhengchi n162's).
    ...[[1158, "LG1600WP", "| No. cylinders | 6 in line", "20M33D2020E310: tờ ghi 6 xi lanh, 159*159, 19 L (6 × π/4 × 159² × 159 = 18,94 L: bộ số của động cơ khác); aosif, hanyang-weifang, yunding-jiangsu ghi 20 xi lanh, 65.4 L (20 × π/4 × 150² × 185 = 65,38 L)"],
      [1159, "LG1800WP", "| No. cylinders | 6 in line", "20M33D2210E310: tờ ghi 150*185, 65.4 L; 6 xi lanh = 19,62 L, 20 xi lanh = 65,38 L; aosif, hanyang-weifang, yunding-jiangsu ghi 20 xi lanh"],
      [1016, "LG350SC", "| No. cylinders | 12 in line", "SC25G610D2: số 12 đúng (12 × π/4 × 135² × 150 = 25,76 L) và đã đủ phiếu 12 từ NCC khác; bỏ vì KIỂU \"in line\" trái 8 NCC ghi V"]].map(([n, genset, line, why]) => (
      { supplierId: "longkai-power", n, genset, line, act: "dropspec", keys: ["cyl"], khoa: "điều phối 21/11/2026", why: `${why}: bỏ riêng xi lanh, giữ dòng` })),
    // longkai n1053 / n1069 / n1144 (bo-doc-tieu-hao-3): the sheet's title names one engine, its body is another engine's set, so its
    // fuel figures left the row out of tenders on another engine's numbers. `line` is the sheet's title: an n holds several sheets.
    ...[[1053, "LG48C", "QSB3.9-G2", ["cyl", "disp", "bore", "fuel", "fuel75", "fuel50"], "tờ QSB3.9-G2 ghi 6 in line, 5.9 L, net 96 kW, 26 L/h cho Prime 48 kW (0,54 L/kWh): bộ số của động cơ 5.9 L"],
      [1069, "LG120C", "QSB6.7-G3", ["disp", "bore", "fuel", "fuel75", "fuel50"], "tờ QSB6.7-G3 ghi 5.9 L, 102*120: bộ số của động cơ 5.9 L"],
      [1144, "LG520WP", "6M33D633E200", ["cyl", "disp", "bore", "fuel", "fuel75", "fuel50"], "tờ 6M33D633E200 (Prime 520 kW) ghi V 12, 18.9 L, 159*159, Prime 536 kW: bộ số của động cơ khác"]].map(([n, genset, model, keys, why]) => (
      { supplierId: "longkai-power", n, genset, line: `| POWER YOUR FUTURE | ${model}`, act: "dropspec", keys, khoa: "điều phối 21/11/2026", why: `${why}: bỏ các số đó, giữ dòng` })),
    // westinpower n1064 TP880L (a PDF table written down the page): "Rated rotation speed 1191 r/min"; the same PDF writes "Engine speed Rated 1500 RPM" on page 2.
    { supplierId: "westinpower", n: 1064, genset: "TP880L", line: "| Rated rotation speed | r/min | 1191", act: "dropspec", keys: ["speed"], khoa: "Khoa 20/11/2026", why: "nguồn ghi tốc độ 1191 v/p (trang 2 cùng PDF ghi 1500 RPM): bỏ riêng tốc độ, không lấy số trang 2 thay" },
    // huipu-power n105 HP-P1330 / n106 HP-V280, HP-V400 (Khoa duyệt 20/11/2026, cùng kiểu "458" của jlmech):
    // "Swept volume(L)" 458 (160×190 mm × 12 xi lanh; dòng HP-P1113 cùng bảng ghi 45.8 cho 4012-46TWG2A) và 1278 (131×158 mm × 6 xi lanh).
    // doosan-hau-to PR (điều phối 20/11/2026): `fixspec` (a) 160×190×12 = 45.84 L, 131×158×6 = 12.78 L của chính dòng; (b) 4012-46TAG2A: 20 NCC khác
    // ghi 45.8 / 45.84 / 45.842; TAD1341GE-B và TAD1345GE: Volvo Penta ghi 12.78 L (suppliers/sources/volvo-penta/1010.md, 1011.md), TAD1345GE thêm 5 NCC.
    ...[[105, "HP-P1330", "| HP-P1330 | 1200 | 1330 | 4012-46TAG2A | 12 | 160*190 | 458 | 301 | 501 | 177.1 | 4980*2200*2520 | 10200", "458", "45.8", "12 | 160*190 → 45.84 L (lệch 0,1 %); 4012-46TAG2A ở 21 NCC khác ghi 45.8 / 45.84 / 45.842", "hình học dòng: 160×190×12 xi lanh = 45.84 L"],
      [106, "HP-V280", "| HP-V280 | 280 | 280 | TAD1341GE | 6 | 131*158 | 1278 | 65.4 | 148 | 36 | 3050*1114*1391 | 2420", "1278", "12.78", "6 | 131*158 → 12.78 L (lệch 0 %); Volvo Penta bulletin TAD1341GE-B: Displacement 12.78 l", "hình học dòng: 131×158×6 xi lanh = 12.78 L; volvo-penta/1010.md"],
      [106, "HP-V400", "| HP-V400 | 360 | 400 | TAD1345GE | 6 | 131*158 | 1278 | 96.8 | 210 | 36 | 3210*1114*1600 | 2750", "1278", "12.78", "6 | 131*158 → 12.78 L (lệch 0 %); Volvo Penta bulletin TAD1344GE / TAD1345GE: 12.78 l; aoke, bdadl, fukangsi, lees, pengpai ghi 12.78", "hình học dòng: 131×158×6 xi lanh = 12.78 L; volvo-penta/1011.md"]]
      .map(([n, genset, line, from, to, why, src]) => ({ supplierId: "huipu-power", n, genset, line, act: "fixspec", fixes: [{ key: "disp", from, to, why, src }], khoa: "Khoa 20/11/2026", why: `mất dấu chấm: ${from} → ${to}` })),
    // green-power n115 (bảng bỏ sót, ENGINE_CELL_TABLES) GP1000 A/M: "12V 1600 G31F | E | 16" — "12V" is 12 cylinders (MTU 12V 1600
    // spec: "Cylinder configuration 12 V"); as the only cylinder source of 12V1600G31F, the 16 ruled out mecca / lees rows for
    // HSMTs asking 12 (top 30 cloud #967). Now `fixspec` cyl 16 → 12 (sua-so-le-1, Khoa duyệt 21/11/2026 "fix"): the MTU sheet
    // "Series 1600 Gx0 and Gx1" lists 12V 1600 G31F (806 kW, the same 806 kW the supplier's list gives) and says "Cylinder
    // configuration 12 cyl" (opened 21/11/2026). The row has no bore x stroke, so (a) is replaced by the maker's own sheet.
    { supplierId: "green-power-generators", n: 115, genset: "GP1000 A/M", line: "| GP1000 A/M | O | 910 | 1005 | 12V 1600 G31F | E | 16 | 139 | 450 | 4450 | 1910 | 2250 | 6250 | | | |", act: "fixspec", khoa: "Khoa 21/11/2026",
      fixes: [{ key: "cyl", from: "16", to: "12", why: "mã 12V 1600 G31F; tài liệu MTU Series 1600 Gx0 / Gx1 ghi 12V 1600 G31F 806 kW, Cylinder configuration 12 cyl", src: "https://www.mtu-solutions.com/content/dam/mtu/products/power-generation/powergeneration-product-list-latest/3239091_MTU_Gendrive_spec_12V1600Gx0_Gx1_3B_A2A.pdf (mở 21/11/2026)" }], why: "nguồn ghi 16 xi lanh cho MTU 12V 1600 G31F: sửa thành 12 theo tài liệu hãng" },
    // aosif n1079 (PDF datasheet "255705512637.pdf", engine QSL9-G5): the "Engine specification" block is the QSL9-G7 sheet's
    // ("Model | QSL9-G7 | No. of cylinder | 4", bore 107x124, 6.69 L), so the 4 is not the QSL9-G5's; aosif n1078 (same sheet, 6 cylinders)
    // and its AC330 / AC395 rows (6L) say 6. The whole block's figures are dropped (cyl; điều phối 21/11/2026 added bore, disp, compr
    // of the same block: 107x124 / 6.69 L / 17.3:1 are not the QSL9's 114x145 / 8.9 L); `dropspec`, no figure written.
    { supplierId: "aosif", n: 1079, model: "QSL9-G5", line: "| No. of cylinder | 4", act: "dropspec", keys: ["cyl", "bore", "disp", "compr"], khoa: "Khoa 21/11/2026", why: "datasheet QSL9-G5 chép khối \"Engine specification\" của QSL9-G7 (4 xi lanh, 107x124, 6.69 L, 17.3:1; cùng NCC ghi 6 cho QSL9-G5): bỏ xi lanh, đường kính × hành trình, dung tích, tỉ số nén của khối đó" },
    // depco n2102 P158LE-1 (DPK-DD-441): "Cylinder 6 | Displacement 11.051" are the P126TI's figures; the same row's bore x stroke 128 X 142
    // x 8 = 14.62 L, depco's own P158LE rows (n2101, n2182) say 8 / 14.618 / 14.62, and bdadl, fukangsi, jianghao, haifeng, taihai, huatai,
    // wintpower, zhengdian, legapower ... write 8 cylinders and 14.618 L for P158LE-1: both (a) and (b) hold → `fixspec`.
    { supplierId: "depco-power", n: 2102, genset: "DPK-DD-441", line: "| Governor | Electrical | Displacement(L) | 11.051", act: "fixspec", khoa: "Khoa 21/11/2026",
      fixes: [{ key: "cyl", from: "6", to: "8", why: "P158LE-1 ở bdadl n133, fukangsi n2008, jianghao n106, haifeng n2006, taihai n105, huatai n108, wintpower n146 ghi 8 xi lanh; depco n2101 / n2182 (P158LE, cùng 128 X 142) ghi 8", src: "dòng khác của chính trang depco (n2101 / n2182) và NCC khác" },
        { key: "disp", from: "11.051", to: "14.618", why: "8 | 128 X 142 → 14.62 L (lệch 0 %); P158LE-1 ghi 14.618 ở bdadl, fukangsi, jianghao, haifeng, taihai, huatai, wintpower; 11.051 là dung tích của P126TI", src: "hình học dòng: 128×142×8 xi lanh = 14.62 L" }],
      why: "nguồn ghi 6 xi lanh / 11,051 L (số của P126TI) cho P158LE-1: sửa thành 8 / 14,618" },
    // TAD1345GE "16.12" L (huatai n103 360GF also "144/165"): 16.12 L = 6 x 144 x 165 is Volvo's TAD1642GE (aoke, bdadl, fukangsi, huipu, lees, pengpai give it for that
    // engine); TAD1345GE is 131 x 158 x 6 = 12.78 L (Volvo Penta bulletin sources/volvo-penta/1011.md "12.78 liter, in-line 6 cylinder", haifeng / taihai / jianghao / huipu bore 131/158,
    // aoke / bdadl / fukangsi / pengpai / lees 12.78). Only the keys that are wrong go (the 6 cylinders are right); no figure is written.
    // liangzi repeats the row word for word in n141: `mergeRepeats` would put the figure back, so it is listed too (điều phối 21/11/2026).
    { supplierId: "huatai-yangzhou", n: 103, genset: "360GF", line: "| 360GF | 360 | TAD1345GE | 6L | 144/165 | 16.12 | 48 | 3100 | 3200*1100*1800", act: "dropspec", keys: ["bore", "disp"], khoa: "điều phối 21/11/2026", why: "nguồn ghi 144/165 và 16,12 L (số của TAD1642GE) cho Volvo Penta TAD1345GE (131×158, 12,78 L): bỏ riêng đường kính × hành trình và dung tích, giữ 6 xi lanh" },
    // bdadl n134 BDA-V360 (TAD1345GE-B): "16.1" L is the TAD1642GE's again (16.12 L); the only row of that engine in this supplier (điều phối 21/11/2026).
    { supplierId: "bdadl-shanghai", n: 134, genset: "BDA-V360", line: "| BDA-V360 | 360/400 | 沃尔沃奔达 | TAD1345GE-B | 6 | 16.1 | 35 | ≤210 | 3200*1100*1800 | 3300", act: "dropspec", keys: ["disp"], khoa: "điều phối 21/11/2026", why: "nguồn ghi 16,1 L (số của TAD1642GE) cho Volvo Penta TAD1345GE-B (12,78 L): bỏ riêng dung tích, giữ 6 xi lanh" },
    ...[[113, "瑞典沃尔沃"], [140, "沃尔沃遍达"], [141, "瑞典沃尔沃"]].map(([n, mk]) => (
      { supplierId: "liangzi-yangzhou", n, genset: "LZ- V360", line: `| LZ- V360 | 360/450 | ${mk} | TAD1345GE | 6 L | 16.12 | 48 | ≤200 | 3200*1100*1200 | 3100 | 详细参数`, act: "dropspec", keys: ["disp"], khoa: "điều phối 21/11/2026", why: "nguồn ghi 16,12 L (số của TAD1642GE) cho Volvo Penta TAD1345GE (12,78 L): bỏ riêng dung tích, giữ 6 xi lanh" })),
    // `unitspec` (kw-hp-sua, Khoa 24/11/2026 "làm như em đề xuất"): the label says "(kW/Hp)" but the cell holds ONE figure (or "507/580",
    // not an HP / kW pair), so the unit is not written by the source: the spec stays, flagged `unitMissing`; spec-norm reads it with
    // no unit (`missing: unit`), never as kW. Explicit rows, NOT a rule "kW/Hp one figure = kW" (the other 44 one-figure cells stay kW).
    ...[["20V4000G63", "ET-3750", 143, "| ET-3750 | 2200 | 2750 | 2400 | 3000 | 20V4000G63 | 3311 | 20.V | TBA | 8300*2950*2550 | 21000 |", "3311"],
      ["20V4000G63L", "ET-3250", 143, "| ET-3250 | 2400 | 3000 | 2600 | 3250 | 20V4000G63L | 2590 | 20.V | TBA | 8300*2950*2550 | 21000 |", "2590"],
      ["20V4000G63L", "ET-3438", 143, "| ET-3438 | 2400 | 3000 | 2600 | 3250 | 20V4000G63L | 2590 | 20.V | TBA | 8300*2950*2550 | 21000 |", "2590"],
      ["20V4000G63L", "ET-4000", 143, "| ET-4000 | 2400 | 3000 | 2600 | 3250 | 20V4000G63L | 3311 | 20.V | TBA | 8300*2950*2550 | 21000 |", "3311"],
      ["K19-DM", "EC-450M6", 145, "| EC-450M6 | 450 | 563 | K19-DM | 507/580 | 6.L | 19 | 3360x1100x2480 | 3520 |", "507/580"]].map(([, genset, n, line, from]) => (
      { supplierId: "ettes-power", n, genset, line, act: "unitspec", keys: ["engPower"], from, khoa: "Khoa 24/11/2026", why: "ô \"(kW/Hp)\" không ghi đơn vị của số này (không phải cặp kW / HP): đánh dấu thiếu đơn vị, cần xác nhận, không đọc là kW" })),
    // gia-tri-sai (Khoa 24/11/2026): "Đưa từng ca vào danh sách để bỏ hoặc sửa" — vi phạm "sai" của spec-value-check mà NGUỒN ghi sai
    // (biết ô nào): `dropspec` bỏ riêng thông số đó, `nopower` để trống công suất; googol "Weight (kg)" (không nói của động cơ
    // hay tổ máy) từng là `unsurespec` (cần xác nhận); Khoa chốt 30/11/2026 là khối lượng ĐỘNG CƠ → `dropspec` khỏi khối lượng tổ
    // máy (đúng 11 dòng, không thành luật cho cột "Weight" của NCC khác; `unsurespec` còn để dùng sau). Danh sách sinh từ soát từng ca,
    // báo cáo genbid-work\dieu-phoi\nghiem-thu\gia-tri-sai.md; test suppliers/gia-tri-sai.test.mjs.
    // Khoa chốt 30/11/2026 ("làm cả 3 như đề xuất", D; dieu-phoi nghiem-thu/1104c44tag2-ti-so-nen.md): genlitec n1016 (tờ "Engine Model:
    // 1104C-44TAG2") ghi tỉ số nén 18.3:1, 6 NCC khác ghi 18,2 / 18,23 và tờ họ 1104C-44TAG của Perkins [perkins-wuxi 2008] ghi 18.2:1.
    // Bỏ riêng ô đó, KHÔNG sửa thành 18.2, không đụng sameCompr / roundCompat / COMPR_SAME.
    { supplierId: "genlitec", n: 1016, model: "1104C-44TAG2", line: "| Compression Ratio | 18.3:1", act: "dropspec", keys: ["compr"], khoa: "Khoa chốt 30/11/2026", why: "[genlitec n1016] tỉ số nén 18.3:1 lệch 6 NCC khác (18,2 / 18,23) và tờ họ 1104C-44TAG của Perkins [perkins-wuxi 2008] ghi 18.2:1: bỏ riêng tỉ số nén" },
    // genlitec (cào lại 12/12/2026): tên trang ghi một tần số, dòng "Frequency:" + "Speed:" của chính bảng ghi tần số kia; tần số theo
    // dòng của bảng (điều phối 12/12/2026, soát cao-lai-15-ncc). `from` = tần số bộ đọc lấy từ tên trang.
    ...[[433, "BF8M1015C-LA G1B", 60, 50], [465, "BF8M1015CP-LA G1B", 50, 60], [481, "BF8M1015CP-LA G2B", 50, 60], [493, "BF8M1015CP-LA G3B", 50, 60], [504, "HC12V132ZL-LAG2B", 50, 60]].map(([n, model, from, freq]) => ({
      supplierId: "genlitec", n, model, line: `Frequency: ${freq}Hz`, act: "setfreq", from, freq, khoa: "điều phối 12/12/2026 (soát cao-lai-15-ncc)",
      why: `[genlitec n${n}] tên trang ghi ${from}Hz nhưng bảng ghi "Frequency: ${freq}Hz" và "Speed: ${freq === 50 ? 1500 : 1800} RPM": tần số theo dòng của bảng` })),
    { supplierId: "gfe-power", n: 1023, model: "2206C-E13TAG2 L", line: "| Compression ratio | 16 3:1", act: "dropspec", keys: ["compr"], khoa: "Khoa 24/11/2026", why: "[gfe-power n1023] nguồn ghi tỉ số nén \"16 3:1\" (mất dấu chấm, không biết 16,3 hay 16): bỏ riêng tỉ số nén" },
    { supplierId: "huipu-power", n: 102, model: "PTAA1340G3", line: "| HP-K620 | 560 | 620 | PTAA1340G3 | 12 | 128*14 | 21.9 | 52.14 | 23 | 36 | 3700*1400*2080 | 4110", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[huipu-power n102] nguồn ghi đường kính × hành trình \"128*14\" (gõ sai, ngoài 50–400 mm): bỏ riêng bore" },
    { supplierId: "huipu-power", n: 102, model: "QTA4320G7", line: "| HP-K2200 | 2000 | 2200 | QTA4320G7 | 16 | 170*19 | 70.8 | 503.02 | 40 | 240 | 7000*2620*3390 | 17402", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[huipu-power n102] nguồn ghi đường kính × hành trình \"170*19\" (gõ sai, ngoài 50–400 mm): bỏ riêng bore" },
    { supplierId: "jlmech-wuhan", n: 104, model: "YC6C1320-D31", line: "| JL-880GF | 880 | 1100 | 1584 | YC6C1320-D31 | 6 | 200210 | 39.58 | 180 | 220 | 5200*2150*2600 | 8500", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[jlmech-wuhan n104] nguồn ghi đường kính × hành trình \"200210\" (gõ sai, ngoài 50–400 mm): bỏ riêng bore" },
    { supplierId: "acepow-fuan", n: 149, genset: "APX-50", line: "| PACKING SIZE(mm/Open type) | 1650x700x1100 | 190x800x1170 | 1950x860x1330 | 1950x860x1330", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[acepow-fuan n149] nguồn ghi kích thước \"190x800x1170\" (một chiều mất chữ số / gõ sai): bỏ riêng kích thước" },
    { supplierId: "acepow-fuan", n: 149, genset: "APX-85", line: "| Fuel consumption(L/h) | 4 | 11 | 7 | ≤7", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[acepow-fuan n149] nguồn ghi tiêu hao \"≤7\" L/h không hợp công suất của dòng: bỏ riêng tiêu hao" },
    // acepow n181 / n231 (cào lại 12/12/2026): cột động cơ 6 xi lanh CA6… chép nguyên số của cột 4DX23-65D (4 xi lanh) đứng đầu bảng:
    // 3.86 L, 17.0:1, 102*118 (4 × π/4 × 102² × 118 = 3,86 L = đúng máy 4 xi lanh). Khoa 13/12/2026: bỏ trống các số đó từng dòng.
    // Chỉ bỏ số TRÙNG cột 4DX23-65D; tiêu hao 7 / ≤7 L/h và kích thước "2480x9300x1400" không phải số của cột 4 xi lanh (4DX ghi 11 L/h,
    // 1950x860x1330) nên giữ, liệt kê trong nghiem-thu/cao-lai-15-ncc-lech.md. n231 APX-125 cùng cột với n181 APX-125 nên có mục riêng.
    ...[[181, "APX-125", "CA6DF2-17D"], [181, "APX-150", "CA6DF2-19D"], [231, "APX-125", "CA6DF2-17D"], [231, "APX-150", "CA6DF2-19D"], [231, "APX-250", "CA6DL2-30"], [231, "APX-313", "CA6DM2J-39D"]].map(([n, genset, model]) => ({
      supplierId: "acepow-fuan", n, genset, line: n === 181 ? "| Total displacement(L) | 3.86 | 3.86 | 3.86" : "| Total displacement(L) | 3.86 | 3.86 | 3.86 | 3.86 | 3.86",
      act: "dropspec", keys: ["disp", "compr", "bore"], khoa: "Khoa 13/12/2026",
      why: `[acepow-fuan n${n}] ${model} (6 xi lanh) mang dung tích 3.86 L, tỉ số nén 17.0:1, 102*118 của cột 4DX23-65D (4 xi lanh): bỏ riêng ba số đó, giữ dòng, không ghi số thay` })),
    { supplierId: "acepow-fuan", n: 250, genset: "API-60", line: "| Frequency / Phase | 50Hz/ Three phase", act: "setfreq", from: 60, freq: 50, khoa: "điều phối 12/12/2026 (soát cao-lai-15-ncc)", why: "[acepow-fuan n250] tên trang \"1800RPM 60KVA\" nhưng bảng ghi \"Frequency / Phase | 50Hz\" và \"Engine Speed | 1500Rpm\": tần số theo dòng của bảng" },
    // shunfeng n101 SV500 (vo-giam-thanh, Khoa quyết 12/12/2026): ô khối lượng MÁY TRẦN "41149" (máy có vỏ 6480, SV450 cùng bảng 3555) gần như chắc gõ
    // thừa số: bỏ trống riêng ô đó (`builds`: chỉ giá trị của bản trần; ô máy có vỏ 6480 giữ), không sửa số.
    { supplierId: "shunfeng-changzhou", n: 101, genset: "SV500", line: "| SV500 | TWD1643GE | 500/625 | 550/688 | 400/230 | ≤±1% | ≤5% | 3415×1330×1940 | 41149 | 5000×1600×2455 | 6480", act: "dropspec", keys: ["weight"], builds: ["open"], khoa: "Khoa 12/12/2026", why: "[shunfeng-changzhou n101] nguồn ghi khối lượng máy trần \"41149\" kg (máy có vỏ 6480): bỏ trống riêng ô khối lượng máy trần, giữ số máy có vỏ" },
    { supplierId: "aoke-yangzhou", n: 127, genset: "AOKE-V330", line: "| AOKE-V330 | 300KW | 330KW | 沃尔沃 | TAD1343GE | 6 | 12.78 | 36 | 198 | 3130*115*1850 | 3000 | | 详细参数", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[aoke-yangzhou n127] nguồn ghi kích thước \"3130*115*1850\" (một chiều mất chữ số / gõ sai): bỏ riêng kích thước" },
    // n162 và n203 cùng một dòng (mergeRepeats gộp hai bản ghi: thiếu một ca thì dung tích quay lại).
    ...[162, 203].map((n) => ({ supplierId: "aoke-yangzhou", n, model: "WP4D66E200", line: "| AOKE-H55 | 50 | 55 | 90 | WP4D66E200 | 4 | 105×130 | 6.23 | 198 | 1900×800×1400 | 1000 | | 详细参数", act: "dropspec", keys: ["disp"], khoa: "Khoa 12/12/2026", why: `[aoke-yangzhou n${n}] nguồn tự mâu thuẫn hình học: 4 xi lanh × 105 × 130 = 4.503 L, ghi 6.23 L (trang n146 ghi WP4D66E200 4.5 L): bỏ riêng dung tích, giữ dòng, không ghi số thay` })),
    { supplierId: "aosif", n: 115, genset: "AD697", line: "| AD697 | 632/506 | 697/558 | DP158CCS | 734 | 8V | 15.1 |", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[aosif n115] nguồn ghi tiêu hao \"734\" L/h không hợp công suất của dòng: bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 117, genset: "BDA-C300", line: "| BDA-C300 | 300/375 | 东风康明斯 | 6ZTAA13-G3 | 6 | 13 | 40 | ≤205 | 3000*1150*170 | 3200", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n117] nguồn ghi kích thước \"3000*1150*170\" (một chiều mất chữ số / gõ sai): bỏ riêng kích thước" },
    { supplierId: "bdadl-shanghai", n: 117, genset: "BDA-C310", line: "| BDA-C310 | 310/387.5 | 重庆康明斯 | NTA855-G4 | 6 | 14 | 39 | ≤206 | 3100*1050*185 | 2900", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n117] nguồn ghi kích thước \"3100*1050*185\" (một chiều mất chữ số / gõ sai): bỏ riêng kích thước" },
    { supplierId: "bdadl-shanghai", n: 105, genset: "BDA-LZ1300", line: "| BDA-LZ1300 | 1200/1300 | 上海菱重 | S16R-PTA-C | 16 | 65.4 | 204 | ≤310 | 5382×2486×2931 | 11000", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n105] cột \"燃油消耗 (g/kw.h)\" ghi \"≤310\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 129, genset: "BDA-LZ1300", line: "| BDA-LZ1300 | 1200/1300 | 上海菱重 | S16R-PTA-C | 16 | 65.4 | 204 | ≤310 | 5382×2486×2931 | 11000", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n129, chép nguyên văn dòng của n105] cột \"燃油消耗 (g/kw.h)\" ghi \"≤310\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 104, genset: "BDA-LZ1600", line: "| BDA-LZ1600 | 1500/1600 | 上海菱重 | S16R-PTA2-C | 16 | 65.4 | 204 | ≤418 | 5382×2486×2931 | 12000", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n104] cột \"燃油消耗 (g/kw.h)\" ghi \"≤418\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 129, genset: "BDA-LZ1600", line: "| BDA-LZ1600 | 1500/1600 | 上海菱重 | S16R-PTA2-C | 16 | 65.4 | 204 | ≤418 | 5382×2486×2931 | 12000", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n129, chép nguyên văn dòng của n104] cột \"燃油消耗 (g/kw.h)\" ghi \"≤418\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 104, genset: "BDA-LZ1750", line: "| BDA-LZ1750 | 1600/1750 | 上海菱重 | S16R-PTAA2-C | 16 | 65.4 | 213 | ≤432 | 5875×2392×3453 | 1440", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n104] cột \"燃油消耗 (g/kw.h)\" ghi \"≤432\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 129, genset: "BDA-LZ1750", line: "| BDA-LZ1750 | 1600/1750 | 上海菱重 | S16R-PTAA2-C | 16 | 65.4 | 213 | ≤432 | 5875×2392×3453 | 14400", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n129, dòng khác cùng model, cùng ô sai như n104] cột \"燃油消耗 (g/kw.h)\" ghi \"≤432\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 112, genset: "BDA-LZ550", line: "| BDA-LZ550 | 500/550 | 上海菱重 | S6R2-PTA-C | 6 | 30 | 50 | ≤139 | 3576×1614×2226 | 5100", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n112] cột \"燃油消耗 (g/kw.h)\" ghi \"≤139\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 129, genset: "BDA-LZ550", line: "| BDA-LZ550 | 500/550 | 上海菱重 | S6R2-PTA-C | 6 | 30 | 50 | ≤139 | 3576×1614×2226 | 5100", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n129, chép nguyên văn dòng của n112] cột \"燃油消耗 (g/kw.h)\" ghi \"≤139\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 119, genset: "BDA-M240", line: "| BDA-M240 | 220/240 | 奔驰MTU | 6R1600G70F | 6 | 8.2 | 28 | ≤120 | 2500*890*1350 | 2400", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n119] cột \"燃油消耗 (g/kw.h)\" ghi \"≤120\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 135, genset: "BDA-M240", line: "| BDA-M240 | 220/240 | 奔驰MTU | 6R1600G70F | 6 | 8.2 | 28 | ≤120 | 2500*890*1350 | 2400", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n135, chép nguyên văn dòng của n119] cột \"燃油消耗 (g/kw.h)\" ghi \"≤120\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 118, genset: "BDA-M275", line: "| BDA-M275 | 250/275 | 奔驰MTU | 6R1600G80F | 6 | 8.2 | 39 | ≤125 | 2500*890*1350 | 2450", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n118] cột \"燃油消耗 (g/kw.h)\" ghi \"≤125\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 135, genset: "BDA-M275", line: "| BDA-M275 | 250/275 | 奔驰MTU | 6R1600G80F | 6 | 8.2 | 39 | ≤125 | 2500*890*1350 | 2450", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n135, chép nguyên văn dòng của n118] cột \"燃油消耗 (g/kw.h)\" ghi \"≤125\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 117, genset: "BDA-M320", line: "| BDA-M320 | 300/330 | 奔驰MTU | 8V1600G70F | 8 | 11.6 | 39 | ≤130 | 2600*900*1500 | 2500", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n117] cột \"燃油消耗 (g/kw.h)\" ghi \"≤130\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 135, genset: "BDA-M320", line: "| BDA-M320 | 300/330 | 奔驰MTU | 8V1600G70F | 8 | 11.6 | 39 | ≤130 | 2600*900*1500 | 2500", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n135, chép nguyên văn dòng của n117] cột \"燃油消耗 (g/kw.h)\" ghi \"≤130\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 116, genset: "BDA-M360", line: "| BDA-M360 | 320/360 | 奔驰MTU | 8V1600G80F | 8 | 11.6 | 39 | ≤130 | 2600*900*1500 | 2550", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n116] cột \"燃油消耗 (g/kw.h)\" ghi \"≤130\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 135, genset: "BDA-M360", line: "| BDA-M360 | 320/360 | 奔驰MTU | 8V1600G80F | 8 | 11.6 | 39 | ≤130 | 2600*900*1500 | 2550", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n135, chép nguyên văn dòng của n116] cột \"燃油消耗 (g/kw.h)\" ghi \"≤130\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "bdadl-shanghai", n: 128, genset: "BDA-W180", line: "| BDA-W180 | 180/200 | 潍柴动力 | WP7D240E310 | 6 | 7.47 | 20 | ≤195 | 2500*100*1500 | 1800", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[bdadl-shanghai n128] nguồn ghi kích thước \"2500*100*1500\" (một chiều mất chữ số / gõ sai): bỏ riêng kích thước" },
    { supplierId: "changchai", n: 2001, genset: "CC15GS", line: "| 尺寸、重量 | 机组(长X宽X高mm带万向轮) | 1400X660X8401450X660X840 | 1450X660X840 | 1450X660X900 | 1450X660X900", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[changchai n2001] nguồn ghi ô kích thước không đủ / thừa số (\"1400X660X8401450X660X840\"): bỏ riêng kích thước" },
    { supplierId: "depco-power", n: 2050, genset: "DPK-DTY-70", line: "DPK-DTY-70", act: "nopower", khoa: "Khoa 24/11/2026", why: "[depco-power n2050] nguồn ghi Standby 55kW/69kVA dưới Prime 50kW/70kVA: để trống công suất" },
    { supplierId: "mwm", n: 1028, model: "TCG 2032", line: "| Electrical power3) | kW | 3,333 | 4,300 | 4,500 | Electrical power3)", act: "nopower", khoa: "soát #1456 09/12/2026", why: "[mwm n1028] tên 'TCG 2032' đứng cho cả V12 (3,333 kW khí thiên nhiên) lẫn V16 (3,770 kW biogas): không biết kW của dòng nào, để trống công suất" },
    { supplierId: "depco-power", n: 2013, genset: "DPK-DYM-44", line: "DPK-DYM-44", act: "nopower", khoa: "Khoa 24/11/2026", why: "[depco-power n2013] nguồn ghi Standby \"35kW/344kVA\" (kVA gõ sai): để trống công suất" },
    { supplierId: "fukangsi-yangzhou", n: 2011, genset: "FKS-KP650M", line: "| FKS-KP650M | 580 | 650 | 凯普 | KPV660 | 1044 | 650 | 4.4*1.69*2.15 | 4500", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[fukangsi-yangzhou n2011] cột \"油耗（L/H）\" của nguồn ghi \"650\" (chép số kW dự phòng / gõ sai): bỏ riêng tiêu hao" },
    { supplierId: "fukangsi-yangzhou", n: 2011, genset: "FKS-KP720M", line: "| FKS-KP720M | 648 | 720 | 凯普 | KPV780 | 1166 | 720 | 4.4*1.69*2.15 | 4500", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[fukangsi-yangzhou n2011] cột \"油耗（L/H）\" của nguồn ghi \"720\" (chép số kW dự phòng / gõ sai): bỏ riêng tiêu hao" },
    { supplierId: "fukangsi-yangzhou", n: 2011, genset: "FKS-KP850M", line: "| FKS-KP850M | 750 | 850 | 凯普 | KPV970 | 1350 | 850 | 4.7*1.7*2.2 | 5200", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[fukangsi-yangzhou n2011] cột \"油耗（L/H）\" của nguồn ghi \"850\" (chép số kW dự phòng / gõ sai): bỏ riêng tiêu hao" },
    { supplierId: "fukangsi-yangzhou", n: 2009, genset: "FKS-LZ1300", line: "| FKS-LZ1300 | 1200/1300 | 上海菱重 | S16R-PTA-C | 16 | 65.4 | 204 | ≤310 | 5382×2486×2931 | 11000", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[fukangsi-yangzhou n2009] cột \"燃油消耗 (g/kw.h)\" ghi \"≤310\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "fukangsi-yangzhou", n: 2009, genset: "FKS-LZ1600", line: "| FKS-LZ1600 | 1500/1600 | 上海菱重 | S16R-PTA2-C | 16 | 65.4 | 204 | ≤418 | 5382×2486×2931 | 12000", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[fukangsi-yangzhou n2009] cột \"燃油消耗 (g/kw.h)\" ghi \"≤418\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "fukangsi-yangzhou", n: 2009, genset: "FKS-LZ1750", line: "| FKS-LZ1750 | 1600/1750 | 上海菱重 | S16R-PTAA2-C | 16 | 65.4 | 213 | ≤432 | 5875×2392×3453 | 1440", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[fukangsi-yangzhou n2009] cột \"燃油消耗 (g/kw.h)\" ghi \"≤432\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "fukangsi-yangzhou", n: 2009, genset: "FKS-LZ550", line: "| FKS-LZ550 | 500/550 | 上海菱重 | S6R2-PTA-C | 6 | 30 | 50 | ≤139 | 3576×1614×2226 | 5100", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[fukangsi-yangzhou n2009] cột \"燃油消耗 (g/kw.h)\" ghi \"≤139\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "fukangsi-yangzhou", n: 2007, genset: "FKS-M240", line: "| FKS-M240 | 220/240 | 奔驰MTU | 6R1600G70F | 6 | 8.2 | 28 | ≤120 | 2500*890*1350 | 2400", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[fukangsi-yangzhou n2007] cột \"燃油消耗 (g/kw.h)\" ghi \"≤120\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "fukangsi-yangzhou", n: 2007, genset: "FKS-M275", line: "| FKS-M275 | 250/275 | 奔驰MTU | 6R1600G80F | 6 | 8.2 | 39 | ≤125 | 2500*890*1350 | 2450", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[fukangsi-yangzhou n2007] cột \"燃油消耗 (g/kw.h)\" ghi \"≤125\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "fukangsi-yangzhou", n: 2007, genset: "FKS-M320", line: "| FKS-M320 | 300/330 | 奔驰MTU | 8V1600G70F | 8 | 11.6 | 39 | ≤130 | 2600*900*1500 | 2500", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[fukangsi-yangzhou n2007] cột \"燃油消耗 (g/kw.h)\" ghi \"≤130\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "fukangsi-yangzhou", n: 2007, genset: "FKS-M360", line: "| FKS-M360 | 320/360 | 奔驰MTU | 8V1600G80F | 8 | 11.6 | 39 | ≤130 | 2600*900*1500 | 2550", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[fukangsi-yangzhou n2007] cột \"燃油消耗 (g/kw.h)\" ghi \"≤130\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "huipu-power", n: 102, genset: "HP-K1000", line: "| HP-K1000 | 900 | 1000 | QTA2160G5 | 8 | 170*195 | 35.4 | 22337 | 70 | 160 | 4900*1920*2350 | 8257", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[huipu-power n102] nguồn ghi tiêu hao \"22337\" ở cột tiêu hao (gõ sai): bỏ riêng tiêu hao" },
    { supplierId: "jiangchai-xuzhou", n: 110, genset: "J20C100M", line: "| J20C100M | 90 | 100 | 东风康明斯 | 6BT5.9-G2 | 162 | 100 | 202*0.86*1.46 | 1260 | 详细", act: "dropspec", keys: ["dims","fuel"], khoa: "Khoa 24/11/2026", why: "[jiangchai-xuzhou n110] nguồn ghi kích thước \"202*0.86*1.46\" (một chiều mất chữ số / gõ sai): bỏ riêng kích thước; cột \"油耗（L/H）\" của nguồn ghi \"100\" (chép số kW dự phòng / gõ sai): bỏ riêng tiêu hao" },
    { supplierId: "jiangchai-xuzhou", n: 121, genset: "J20C100M", line: "| J20C100M | 90 | 100 | 东风康明斯 | 6BT5.9-G2 | 162 | 100 | 202*0.86*1.46 | 1260 | 详细", act: "dropspec", keys: ["dims","fuel"], khoa: "Khoa 24/11/2026", why: "[jiangchai-xuzhou n121, chép nguyên văn dòng của n110] nguồn ghi kích thước \"202*0.86*1.46\" (một chiều mất chữ số / gõ sai): bỏ riêng kích thước; cột \"油耗（L/H）\" của nguồn ghi \"100\" (chép số kW dự phòng / gõ sai): bỏ riêng tiêu hao" },
    { supplierId: "jiangchai-xuzhou", n: 110, genset: "J20C420M", line: "| J20C420M | 380 | 420 | 东风康明斯 | QSZ13-G5 | 684 | 420 | 3.4*1.25*1.97 | 3850 | 详细", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[jiangchai-xuzhou n110] cột \"油耗（L/H）\" của nguồn ghi \"420\" (chép số kW dự phòng / gõ sai): bỏ riêng tiêu hao" },
    { supplierId: "jiangchai-xuzhou", n: 110, genset: "J20C88M", line: "| J20C88M | 80 | 88 | 东风康明斯 | QSB5.9-G2 | 144 | 88 | 2.2*0.86*1.46 | 1260 | 详细", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[jiangchai-xuzhou n110] cột \"油耗（L/H）\" của nguồn ghi \"88\" (chép số kW dự phòng / gõ sai): bỏ riêng tiêu hao" },
    { supplierId: "jiangchai-xuzhou", n: 121, genset: "J20C88M", line: "| J20C88M | 80 | 88 | 东风康明斯 | QSB5.9-G2 | 144 | 88 | 2.2*0.86*1.46 | 1260 | 详细", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[jiangchai-xuzhou n121, chép nguyên văn dòng của n110] cột \"油耗（L/H）\" của nguồn ghi \"88\" (chép số kW dự phòng / gõ sai): bỏ riêng tiêu hao" },
    { supplierId: "jiangchai-xuzhou", n: 102, genset: "J20H455M", line: "| J20H455M | 415 | 455 | 华柴道依茨 | BF8M1015CP-LAG3 | 747 | 455 | 3.5*1.5*2.25 | 3600 | 详细", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[jiangchai-xuzhou n102] cột \"油耗（L/H）\" của nguồn ghi \"455\" (chép số kW dự phòng / gõ sai): bỏ riêng tiêu hao" },
    { supplierId: "jiangchai-xuzhou", n: 103, genset: "J20KP650M", line: "| J20KP650M | 580 | 650 | 凯普 | KPV660 | 1044 | 650 | 4.4*1.69*2.15 | 4500 | 详细", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[jiangchai-xuzhou n103] cột \"油耗（L/H）\" của nguồn ghi \"650\" (chép số kW dự phòng / gõ sai): bỏ riêng tiêu hao" },
    { supplierId: "jiangchai-xuzhou", n: 103, genset: "J20KP720M", line: "| J20KP720M | 648 | 720 | 凯普 | KPV780 | 1166 | 720 | 4.4*1.69*2.15 | 4500 | 详细", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[jiangchai-xuzhou n103] cột \"油耗（L/H）\" của nguồn ghi \"720\" (chép số kW dự phòng / gõ sai): bỏ riêng tiêu hao" },
    { supplierId: "jiangchai-xuzhou", n: 103, genset: "J20KP850M", line: "| J20KP850M | 750 | 850 | 凯普 | KPV970 | 1350 | 850 | 4.7*1.7*2.2 | 5200 | 详细", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[jiangchai-xuzhou n103] cột \"油耗（L/H）\" của nguồn ghi \"850\" (chép số kW dự phòng / gõ sai): bỏ riêng tiêu hao" },
    { supplierId: "jiangchai-xuzhou", n: 105, genset: "J20P160M", line: "| J20P160M | 145 | 160 | 帕金斯 | 1106A-70TAG3 | 261 | 31 | 2.5*1*12*1.47 | 1602 | 详细", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[jiangchai-xuzhou n105] nguồn ghi ô kích thước không đủ / thừa số (\"2.5*1*12*1.47\"): bỏ riêng kích thước" },
    { supplierId: "jiangchai-xuzhou", n: 106, genset: "J20V175M", line: "| J20V175M | 160 | 175 | 沃尔沃 | TAD753GE | 288 | 175 | 2.6*1.046*1.5 | 1789 | 详细", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[jiangchai-xuzhou n106] cột \"油耗（L/H）\" của nguồn ghi \"175\" (chép số kW dự phòng / gõ sai): bỏ riêng tiêu hao" },
    { supplierId: "jiangchai-xuzhou", n: 106, genset: "J20V440M", line: "| J20V440M | 400 | 440 | 沃尔沃 | TAD1651GE | 720 | 8 | 3.3*1.16*2 | 3330 | 详细", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[jiangchai-xuzhou n106] cột \"油耗（L/H）\" của nguồn ghi \"8\" (chép số kW dự phòng / gõ sai): bỏ riêng tiêu hao" },
    { supplierId: "jiangchai-xuzhou", n: 109, genset: "J20Y90M", line: "| J20Y90M | 85 | 90 | 广西玉柴 | YCD4Y33H6-135 | 153 | 90 | 2.2*0.84*1.38 | 1150 | 详细", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[jiangchai-xuzhou n109] cột \"油耗（L/H）\" của nguồn ghi \"90\" (chép số kW dự phòng / gõ sai): bỏ riêng tiêu hao" },
    { supplierId: "jlmech-wuhan", n: 104, genset: "JL-320GF", line: "| JL-320GF | 320 | 400 | 576 | YC6MJ48DL-D20 | 6 | 131*145 | 11.73 | 28 | 215 | 200*1200*1750 | 3100", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[jlmech-wuhan n104] nguồn ghi kích thước \"200*1200*1750\" (một chiều mất chữ số / gõ sai): bỏ riêng kích thước" },
    { supplierId: "longkai-power", n: 1085, genset: "LG288C", line: "| 100% load(Prime power) | L/h | 18.3", act: "dropspec", keys: ["fuel","fuel75","fuel50"], khoa: "Khoa 24/11/2026", why: "[longkai-power n1085] nguồn ghi tiêu hao \"18.3\" L/h cho tổ máy LG288C (≈ 0,06 L/kWh, không hợp công suất): bỏ riêng tiêu hao" },
    { supplierId: "longkai-power", n: 1085, genset: "LG288C", line: "| 50% load(Prime power) | L/h | 9.1", act: "dropspec", keys: ["fuel","fuel75","fuel50"], khoa: "Khoa 24/11/2026", why: "[longkai-power n1085] nguồn ghi tiêu hao \"9.1\" L/h cho tổ máy LG288C (≈ 0,06 L/kWh, không hợp công suất): bỏ riêng tiêu hao" },
    { supplierId: "longkai-power", n: 1055, genset: "LG288C", line: "| 50% load(Prime power) | L/h | 9.1", act: "dropspec", keys: ["fuel","fuel75","fuel50"], khoa: "Khoa 24/11/2026", why: "[longkai-power n1055, chép nguyên văn dòng của n1085] nguồn ghi tiêu hao \"9.1\" L/h cho tổ máy LG288C (≈ 0,06 L/kWh, không hợp công suất): bỏ riêng tiêu hao" },
    { supplierId: "longkai-power", n: 1056, genset: "LG288C", line: "| 50% load(Prime power) | L/h | 9.1", act: "dropspec", keys: ["fuel","fuel75","fuel50"], khoa: "Khoa 24/11/2026", why: "[longkai-power n1056, chép nguyên văn dòng của n1085] nguồn ghi tiêu hao \"9.1\" L/h cho tổ máy LG288C (≈ 0,06 L/kWh, không hợp công suất): bỏ riêng tiêu hao" },
    { supplierId: "longkai-power", n: 1085, genset: "LG288C", line: "| 75% load(Prime power) | L/h | 13.8", act: "dropspec", keys: ["fuel","fuel75","fuel50"], khoa: "Khoa 24/11/2026", why: "[longkai-power n1085] nguồn ghi tiêu hao \"13.8\" L/h cho tổ máy LG288C (≈ 0,06 L/kWh, không hợp công suất): bỏ riêng tiêu hao" },
    { supplierId: "longkai-power", n: 1104, genset: "LG520C", line: "| 100% load(Prime power) | L/h | 38.4", act: "dropspec", keys: ["fuel","fuel75","fuel50"], khoa: "Khoa 24/11/2026", why: "[longkai-power n1104] nguồn ghi tiêu hao \"38.4\" L/h cho tổ máy LG520C (≈ 0,06 L/kWh, không hợp công suất): bỏ riêng tiêu hao" },
    { supplierId: "longkai-power", n: 1104, genset: "LG520C", line: "| 50% load(Prime power) | L/h | 20.8", act: "dropspec", keys: ["fuel","fuel75","fuel50"], khoa: "Khoa 24/11/2026", why: "[longkai-power n1104] nguồn ghi tiêu hao \"20.8\" L/h cho tổ máy LG520C (≈ 0,06 L/kWh, không hợp công suất): bỏ riêng tiêu hao" },
    { supplierId: "longkai-power", n: 1104, genset: "LG520C", line: "| 75% load(Prime power) | L/h | 29.2", act: "dropspec", keys: ["fuel","fuel75","fuel50"], khoa: "Khoa 24/11/2026", why: "[longkai-power n1104] nguồn ghi tiêu hao \"29.2\" L/h cho tổ máy LG520C (≈ 0,06 L/kWh, không hợp công suất): bỏ riêng tiêu hao" },
    { supplierId: "longkai-power", n: 1107, genset: "LG600C", line: "| Displacement | Liquid | 37.8", act: "dropspec", keys: ["fuel","fuel75","fuel50"], khoa: "Khoa 24/11/2026", why: "[longkai-power n1107] nguồn ghi tiêu hao \"37\" L/h cho tổ máy LG600C (≈ 0,06 L/kWh, không hợp công suất): bỏ riêng tiêu hao" },
    { supplierId: "longkai-power", n: 1107, genset: "LG600C", line: "| 50% load(Prime power) | L/h | 19.3", act: "dropspec", keys: ["fuel","fuel75","fuel50"], khoa: "Khoa 24/11/2026", why: "[longkai-power n1107] nguồn ghi tiêu hao \"19.3\" L/h cho tổ máy LG600C (≈ 0,06 L/kWh, không hợp công suất): bỏ riêng tiêu hao" },
    { supplierId: "longkai-power", n: 1107, genset: "LG600C", line: "| 75% load(Prime power) | L/h | 27.5", act: "dropspec", keys: ["fuel","fuel75","fuel50"], khoa: "Khoa 24/11/2026", why: "[longkai-power n1107] nguồn ghi tiêu hao \"27.5\" L/h cho tổ máy LG600C (≈ 0,06 L/kWh, không hợp công suất): bỏ riêng tiêu hao" },
    { supplierId: "pengpai-yangzhou", n: 116, genset: "PPDL-C300", line: "| PPDL-C300 | 300/375 | 东风康明斯 | 6ZTAA13-G3 | 6 | 13 | 40 | ≤205 | 3000*1150*170 | 3200", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n116] nguồn ghi kích thước \"3000*1150*170\" (một chiều mất chữ số / gõ sai): bỏ riêng kích thước" },
    { supplierId: "pengpai-yangzhou", n: 116, genset: "PPDL-C310", line: "| PPDL-C310 | 310/387.5 | 重庆康明斯 | NTA855-G4 | 6 | 14 | 39 | ≤206 | 3100*1050*185 | 2900", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n116] nguồn ghi kích thước \"3100*1050*185\" (một chiều mất chữ số / gõ sai): bỏ riêng kích thước" },
    { supplierId: "pengpai-yangzhou", n: 104, genset: "PPDL-LZ1300", line: "| PPDL-LZ1300 | 1200/1300 | 上海菱重 | S16R-PTA-C | 16 | 65.4 | 204 | ≤310 | 5382×2486×2931 | 11000", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n104] cột \"燃油消耗 (g/kw.h)\" ghi \"≤310\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "pengpai-yangzhou", n: 131, genset: "PPDL-LZ1300", line: "| PPDL-LZ1300 | 1200/1300 | 上海菱重 | S16R-PTA-C | 16 | 65.4 | 204 | ≤310 | 5382×2486×2931 | 11000", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n131, chép nguyên văn dòng của n104] cột \"燃油消耗 (g/kw.h)\" ghi \"≤310\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "pengpai-yangzhou", n: 103, genset: "PPDL-LZ1600", line: "| PPDL-LZ1600 | 1500/1600 | 上海菱重 | S16R-PTA2-C | 16 | 65.4 | 204 | ≤418 | 5382×2486×2931 | 12000", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n103] cột \"燃油消耗 (g/kw.h)\" ghi \"≤418\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "pengpai-yangzhou", n: 131, genset: "PPDL-LZ1600", line: "| PPDL-LZ1600 | 1500/1600 | 上海菱重 | S16R-PTA2-C | 16 | 65.4 | 204 | ≤418 | 5382×2486×2931 | 12000", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n131, chép nguyên văn dòng của n103] cột \"燃油消耗 (g/kw.h)\" ghi \"≤418\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "pengpai-yangzhou", n: 103, genset: "PPDL-LZ1750", line: "| PPDL-LZ1750 | 1600/1750 | 上海菱重 | S16R-PTAA2-C | 16 | 65.4 | 213 | ≤432 | 5875×2392×3453 | 1440", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n103] cột \"燃油消耗 (g/kw.h)\" ghi \"≤432\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "pengpai-yangzhou", n: 131, genset: "PPDL-LZ1750", line: "| PPDL-LZ1750 | 1600/1750 | 上海菱重 | S16R-PTAA2-C | 16 | 65.4 | 213 | ≤432 | 5875×2392×3453 | 1440", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n131, chép nguyên văn dòng của n103] cột \"燃油消耗 (g/kw.h)\" ghi \"≤432\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "pengpai-yangzhou", n: 111, genset: "PPDL-LZ550", line: "| PPDL-LZ550 | 500/550 | 上海菱重 | S6R2-PTA-C | 6 | 30 | 50 | ≤139 | 3576×1614×2226 | 5100", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n111] cột \"燃油消耗 (g/kw.h)\" ghi \"≤139\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "pengpai-yangzhou", n: 131, genset: "PPDL-LZ550", line: "| PPDL-LZ550 | 500/550 | 上海菱重 | S6R2-PTA-C | 6 | 30 | 50 | ≤139 | 3576×1614×2226 | 5100", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n131, chép nguyên văn dòng của n111] cột \"燃油消耗 (g/kw.h)\" ghi \"≤139\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "pengpai-yangzhou", n: 118, genset: "PPDL-M240", line: "| PPDL-M240 | 220/240 | 奔驰MTU | 6R1600G70F | 6 | 8.2 | 28 | ≤120 | 2500*890*1350 | 2400", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n118] cột \"燃油消耗 (g/kw.h)\" ghi \"≤120\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "pengpai-yangzhou", n: 127, genset: "PPDL-M240", line: "| PPDL-M240 | 220/240 | 奔驰MTU | 6R1600G70F | 6 | 8.2 | 28 | ≤120 | 2500*890*1350 | 2400", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n127, chép nguyên văn dòng của n118] cột \"燃油消耗 (g/kw.h)\" ghi \"≤120\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "pengpai-yangzhou", n: 117, genset: "PPDL-M275", line: "| PPDL-M275 | 250/275 | 奔驰MTU | 6R1600G80F | 6 | 8.2 | 39 | ≤125 | 2500*890*1350 | 2450", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n117] cột \"燃油消耗 (g/kw.h)\" ghi \"≤125\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "pengpai-yangzhou", n: 127, genset: "PPDL-M275", line: "| PPDL-M275 | 250/275 | 奔驰MTU | 6R1600G80F | 6 | 8.2 | 39 | ≤125 | 2500*890*1350 | 2450", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n127, chép nguyên văn dòng của n117] cột \"燃油消耗 (g/kw.h)\" ghi \"≤125\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "pengpai-yangzhou", n: 116, genset: "PPDL-M320", line: "| PPDL-M320 | 300/330 | 奔驰MTU | 8V1600G70F | 8 | 11.6 | 39 | ≤130 | 2600*900*1500 | 2500", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n116] cột \"燃油消耗 (g/kw.h)\" ghi \"≤130\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "pengpai-yangzhou", n: 127, genset: "PPDL-M320", line: "| PPDL-M320 | 300/330 | 奔驰MTU | 8V1600G70F | 8 | 11.6 | 39 | ≤130 | 2600*900*1500 | 2500", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n127, chép nguyên văn dòng của n116] cột \"燃油消耗 (g/kw.h)\" ghi \"≤130\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "pengpai-yangzhou", n: 115, genset: "PPDL-M360", line: "| PPDL-M360 | 320/360 | 奔驰MTU | 8V1600G80F | 8 | 11.6 | 39 | ≤130 | 2600*900*1500 | 2550", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n115] cột \"燃油消耗 (g/kw.h)\" ghi \"≤130\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "pengpai-yangzhou", n: 127, genset: "PPDL-M360", line: "| PPDL-M360 | 320/360 | 奔驰MTU | 8V1600G80F | 8 | 11.6 | 39 | ≤130 | 2600*900*1500 | 2550", act: "dropspec", keys: ["fuel"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n127, chép nguyên văn dòng của n115] cột \"燃油消耗 (g/kw.h)\" ghi \"≤130\" (ngoài 150–300 g/kWh, bảng mẫu chép chung của bdadl / fukangsi / pengpai): bỏ riêng tiêu hao" },
    { supplierId: "penlucky", n: 102, genset: "PLC700V-60", line: "| PLC700V-60 | 750 | 682 | VTA28-G5 | HCI544E1 | 4000*1750*250 | ISO 20′ ft GP | view", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[penlucky n102] nguồn ghi kích thước \"4000*1750*250\" (một chiều mất chữ số / gõ sai): bỏ riêng kích thước" },
    { supplierId: "xinzhengfa", n: 109, genset: "CCFJ50-S", line: "| CCFJ50-S | X6110CF | 50 | 1989 × 650 × 100 | 1110", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[xinzhengfa n109] nguồn ghi kích thước \"1989 × 650 × 100\" (một chiều mất chữ số / gõ sai): bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "104GF", line: "| 104GF | 104 | 130 | 113 | 141 | 187 | 203 | 1700 | 2580×1100×1666", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"2580×1100×1666\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "121GF", line: "| 121GF | 121 | 151 | 132 | 165 | 218 | 238 | 1800 | 2580×1100×1666", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"2580×1100×1666\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "123GF", line: "| 123GF | 123 | 154 | 134 | 168 | 221 | 241 | 1700 | 2580×1100×1666", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"2580×1100×1666\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "145GF", line: "| 145GF | 145 | 181 | 158 | 198 | 261 | 284 | 1860 | 2580×1100×1666", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"2580×1100×1666\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "146GF", line: "| 146GF | 146 | 183 | 159 | 199 | 263 | 286 | 1800 | 2580×1100×1666", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"2580×1100×1666\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "163GF", line: "| 163GF | 163 | 204 | 175 | 219 | 293 | 315 | 1900 | 2580×1100×1664", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"2580×1100×1664\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "164GF", line: "| 164GF | 164 | 205 | 176 | 220 | 295 | 317 | 1860 | 2580×1100×1666", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"2580×1100×1666\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "204GF", line: "| 204GF | 204 | 255 | 219 | 274 | 367 | 394 | 1950 | 2580×1100×1664", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"2580×1100×1664\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "255GF", line: "| 255GF | 255 | 319 | 272 | 340 | 459 | 490 | 2300 | 3000×1200×1675", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3000×1200×1675\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "259GF", line: "| 259GF | 259 | 324 | 279 | 349 | 466 | 502 | 3200 | 3000×1200×1675", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3000×1200×1675\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "282GF", line: "| 282GF | 282 | 353 | 303 | 379 | 508 | 545 | 3200 | 3000×1200×1675", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3000×1200×1675\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "292GF", line: "| 292GF | 292 | 365 | 314 | 393 | 526 | 565 | 3400 | 3000×1200×1675", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3000×1200×1675\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "302GF", line: "| 302GF | 302 | 378 | 325 | 406 | 544 | 585 | 3400 | 3000×1200×1675", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3000×1200×1675\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "305GF", line: "| 305GF | 305 | 381 | 328 | 410 | 549 | 590 | 3500 | 3000×1200×1675", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3000×1200×1675\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "328GF", line: "| 328GF | 328 | 410 | 334 | 418 | 590 | 601 | 3730 | 3000×1200×1675", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3000×1200×1675\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "329GF", line: "| 329GF | 329 | 411 | 354 | 443 | 592 | 637 | 3500 | 3000×1200×1675", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3000×1200×1675\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 108, genset: "350GF", line: "| 350GF | 350 | 437.5 | 380 | 475 | 630 | 684 | 3300 | 3.3*1.44*2*2.16 | BF8M1015C-LAG1A", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n108] nguồn ghi ô kích thước không đủ / thừa số (\"3.3*1.44*2*2.16\"): bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 108, genset: "360GF", line: "| 360GF | 360 | 450 | 420 | 525 | 648 | 756 | 3300 | 3.3*1.44*2*2.16 | BF8M1015C-LAG2", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n108] nguồn ghi ô kích thước không đủ / thừa số (\"3.3*1.44*2*2.16\"): bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "365GF", line: "| 365GF | 365 | 456 | 388 | 485 | 657 | 698 | 3730 | 3000×1200×1675", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3000×1200×1675\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "370GF", line: "| 370GF | 370 | 463 | 393 | 491 | 666 | 707 | 3850 | 3325×1400×1940", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3325×1400×1940\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 108, genset: "380GF", line: "| 380GF | 380 | 475 | 420 | 525 | 684 | 756 | 3300 | 3.3*1.44*2*2.16 | BF8M1015CP-LAG1A", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n108] nguồn ghi ô kích thước không đủ / thừa số (\"3.3*1.44*2*2.16\"): bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 108, genset: "400GF", line: "| 400GF | 400 | 500 | 440 | 550 | 720 | 792 | 3300 | 3.3*1.44*2*2.16 | BF8M1015CP-LAG2", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n108] nguồn ghi ô kích thước không đủ / thừa số (\"3.3*1.44*2*2.16\"): bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "404GF", line: "| 404GF | 404 | 505 | 430 | 538 | 727 | 774 | 3850 | 3325×1400×1940", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3325×1400×1940\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "404GF", line: "| 404GF | 404 | 505 | 430 | 538 | 727 | 774 | 4180 | 3325×1400×1940", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107, dòng khác cùng model, cùng ô sai như n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3325×1400×1940\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 108, genset: "410GF", line: "| 410GF | 410 | 512.5 | 450 | 562.5 | 738 | 810 | 3300 | 3.3*1.44*2*2.16 | BF8M1015CP-LAG3", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n108] nguồn ghi ô kích thước không đủ / thừa số (\"3.3*1.44*2*2.16\"): bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 108, genset: "430GF", line: "| 430GF | 430 | 537.5 | 470 | 587.5 | 774 | 846 | 3630 | 3.3*1.44*2*2.16 | BF8M1015CP-LAG4", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n108] nguồn ghi ô kích thước không đủ / thừa số (\"3.3*1.44*2*2.16\"): bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 108, genset: "450GF", line: "| 450GF | 450 | 562.5 | 480 | 600 | 810 | 864 | 3630 | 3.3*1.44*2*2.16 | BF8M1015CP-LAG5", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n108] nguồn ghi ô kích thước không đủ / thừa số (\"3.3*1.44*2*2.16\"): bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "473GF", line: "| 473GF | 473 | 591 | 503 | 538 | 851 | 774 | 4180 | 3325×1400×1940", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3325×1400×1940\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "480GF", line: "| 480GF | 480 | 600 | 505 | 631 | 864 | 909 | 4280 | 3325×1400×1940", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3325×1400×1940\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "504GF", line: "| 504GF | 504 | 630 | 536 | 629 | 907 | 905 | 4280 | 3325×1400×1940", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3325×1400×1940\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "520GF", line: "| 520GF | 520 | 650 | 547 | 684 | 936 | 985 | 4300 | 3325×1400×1940", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3325×1400×1940\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "yingtai-jiangsu", n: 107, genset: "560GF", line: "| 560GF | 560 | 700 | 595 | 744 | 1008 | 1071 | 4380 | 3425×1400×1940", act: "dropspec", keys: ["dims"], khoa: "Khoa 24/11/2026", why: "[yingtai-jiangsu n107] nguồn ghi đơn vị \"L*W*H(m)\" cho số mm (\"3425×1400×1940\"): đơn vị ở tiêu đề sai, số không có đơn vị đúng trong nguồn; bỏ riêng kích thước" },
    { supplierId: "googol", n: 117, genset: "PTAA10V-EG620C", line: "| PTAA10V-EG620C | 625 | 568 | 550/688 | 500/625 | V10 | 20.3 | 1480 | 132", act: "dropspec", keys: ["weight"], from: "1480", khoa: "Khoa chốt 30/11/2026", why: "[googol n117] cột \"Weight (kg)\" của bảng không nói là khối lượng động cơ hay tổ máy (bảng có cả công suất động cơ lẫn tổ máy): Khoa chốt 30/11/2026 là khối lượng ĐỘNG CƠ (nguồn không ghi); bộ trường chưa có khối lượng động cơ nên bỏ khỏi khối lượng tổ máy" },
    { supplierId: "googol", n: 117, genset: "PTAA10V-EG690C", line: "| PTAA10V-EG690C | 690 | 625 | 620/775 | 560/700 | V10 | 20.3 | 1480 | 150", act: "dropspec", keys: ["weight"], from: "1480", khoa: "Khoa chốt 30/11/2026", why: "[googol n117] cột \"Weight (kg)\" của bảng không nói là khối lượng động cơ hay tổ máy (bảng có cả công suất động cơ lẫn tổ máy): Khoa chốt 30/11/2026 là khối lượng ĐỘNG CƠ (nguồn không ghi); bộ trường chưa có khối lượng động cơ nên bỏ khỏi khối lượng tổ máy" },
    { supplierId: "googol", n: 116, genset: "PTAA12V-EG750C", line: "| PTAA12V-EG750C | 750 | 680 | 660/825 | 600/750 | V12 | 24.4 | 1650 | 164", act: "dropspec", keys: ["weight"], from: "1650", khoa: "Khoa chốt 30/11/2026", why: "[googol n116] cột \"Weight (kg)\" của bảng không nói là khối lượng động cơ hay tổ máy (bảng có cả công suất động cơ lẫn tổ máy): Khoa chốt 30/11/2026 là khối lượng ĐỘNG CƠ (nguồn không ghi); bộ trường chưa có khối lượng động cơ nên bỏ khỏi khối lượng tổ máy" },
    { supplierId: "googol", n: 116, genset: "PTAA12V-EG815C", line: "| PTAA12V-EG815C | 815 | 720 | 704/880 | 640/800 | V12 | 24.4 | 1650 | 175", act: "dropspec", keys: ["weight"], from: "1650", khoa: "Khoa chốt 30/11/2026", why: "[googol n116] cột \"Weight (kg)\" của bảng không nói là khối lượng động cơ hay tổ máy (bảng có cả công suất động cơ lẫn tổ máy): Khoa chốt 30/11/2026 là khối lượng ĐỘNG CƠ (nguồn không ghi); bộ trường chưa có khối lượng động cơ nên bỏ khỏi khối lượng tổ máy" },
    { supplierId: "googol", n: 107, genset: "PTAA20V-EG1120C", line: "| PTAA20V-EG1120C | 1120 | 1020 | 1000/1250 | 900/1125 | V20 | 40.7 | 2450 | 238", act: "dropspec", keys: ["weight"], from: "2450", khoa: "Khoa chốt 30/11/2026", why: "[googol n107] cột \"Weight (kg)\" của bảng không nói là khối lượng động cơ hay tổ máy (bảng có cả công suất động cơ lẫn tổ máy): Khoa chốt 30/11/2026 là khối lượng ĐỘNG CƠ (nguồn không ghi); bộ trường chưa có khối lượng động cơ nên bỏ khỏi khối lượng tổ máy" },
    { supplierId: "googol", n: 107, genset: "PTAA20V-EG1225C", line: "| PTAA20V-EG1225C | 1225 | 1115 | 1100/1375 | 1000/1250 | V20 | 40.7 | 2450 | 264", act: "dropspec", keys: ["weight"], from: "2450", khoa: "Khoa chốt 30/11/2026", why: "[googol n107] cột \"Weight (kg)\" của bảng không nói là khối lượng động cơ hay tổ máy (bảng có cả công suất động cơ lẫn tổ máy): Khoa chốt 30/11/2026 là khối lượng ĐỘNG CƠ (nguồn không ghi); bộ trường chưa có khối lượng động cơ nên bỏ khỏi khối lượng tổ máy" },
    { supplierId: "googol", n: 111, genset: "QTA16V-EG2660C", line: "| QTA16V-EG2660C | 2660 | 2440 | 2420/3025 | 2200/2750 | V16 | 86.00 | 6400 | 540", act: "dropspec", keys: ["weight"], from: "6400", khoa: "Khoa chốt 30/11/2026", why: "[googol n111] cột \"Weight (kg)\" của bảng không nói là khối lượng động cơ hay tổ máy (bảng có cả công suất động cơ lẫn tổ máy): Khoa chốt 30/11/2026 là khối lượng ĐỘNG CƠ (nguồn không ghi); bộ trường chưa có khối lượng động cơ nên bỏ khỏi khối lượng tổ máy" },
    { supplierId: "googol", n: 109, genset: "QTA20V-EG3100D", line: "| QTA20V-EG3100D | 3100 | 2810 | 2750/3438 | 2500/3125 | V20 | 107.5 | 7800 | 630", act: "dropspec", keys: ["weight"], from: "7800", khoa: "Khoa chốt 30/11/2026", why: "[googol n109] cột \"Weight (kg)\" của bảng không nói là khối lượng động cơ hay tổ máy (bảng có cả công suất động cơ lẫn tổ máy): Khoa chốt 30/11/2026 là khối lượng ĐỘNG CƠ (nguồn không ghi); bộ trường chưa có khối lượng động cơ nên bỏ khỏi khối lượng tổ máy" },
    { supplierId: "googol", n: 109, genset: "QTA20V-EG3200D", line: "| QTA20V-EG3200D | 3200 | 2900 | 2860/3575 | 2600/3250 | V20 | 107.5 | 7800 | 655", act: "dropspec", keys: ["weight"], from: "7800", khoa: "Khoa chốt 30/11/2026", why: "[googol n109] cột \"Weight (kg)\" của bảng không nói là khối lượng động cơ hay tổ máy (bảng có cả công suất động cơ lẫn tổ máy): Khoa chốt 30/11/2026 là khối lượng ĐỘNG CƠ (nguồn không ghi); bộ trường chưa có khối lượng động cơ nên bỏ khỏi khối lượng tổ máy" },
    { supplierId: "googol", n: 109, genset: "QTA20V-EG3330D", line: "| QTA20V-EG3330D | 3330 | 3010 | 3000/3750 | 2700/3375 | V20 | 107.5 | 7800 | 678", act: "dropspec", keys: ["weight"], from: "7800", khoa: "Khoa chốt 30/11/2026", why: "[googol n109] cột \"Weight (kg)\" của bảng không nói là khối lượng động cơ hay tổ máy (bảng có cả công suất động cơ lẫn tổ máy): Khoa chốt 30/11/2026 là khối lượng ĐỘNG CƠ (nguồn không ghi); bộ trường chưa có khối lượng động cơ nên bỏ khỏi khối lượng tổ máy" },
    { supplierId: "googol", n: 109, genset: "QTA20V-EG3600C", line: "| QTA20V-EG3600C | 3600 | 3300 | 3300/4125 | 3000/3750 | V20 | 107.5 | 7800 | 758", act: "dropspec", keys: ["weight"], from: "7800", khoa: "Khoa chốt 30/11/2026", why: "[googol n109] cột \"Weight (kg)\" của bảng không nói là khối lượng động cơ hay tổ máy (bảng có cả công suất động cơ lẫn tổ máy): Khoa chốt 30/11/2026 là khối lượng ĐỘNG CƠ (nguồn không ghi); bộ trường chưa có khối lượng động cơ nên bỏ khỏi khối lượng tổ máy" },
    // bo-o-lech-126 (Khoa 24/11/2026 duyệt "bỏ ô lệch, không sửa thành số khác"): 105 ca LOẠI 2 (đã có giá trị đúng từ tờ hãng hoặc ≥ 3 NCC)
    // + 21 ca nhóm L3-1 của loại 3 (nhận căn cứ 2 NCC), tổng 126 dòng, trừ 4 ca động cơ 6LTAA9.5-G1 (để nguyên, chờ tab "Giá trị nghi sai").
    // Mỗi mục: dòng hình học tự mâu thuẫn của nguồn (spec-value-check "hinh-hoc"), `dropspec` bỏ riêng ô lệch (xi lanh / đường kính × hành trình /
    // dung tích) của bản ghi động cơ, giữ dòng; báo cáo `dieu-phoi\nghiem-thu\gia-tri-nghi-sai-gom-nhom.md`; test `suppliers/bo-o-lech-126.test.mjs`.
    { supplierId: "depco-power", n: 2616, model: "1103A-33G", line: "| Governor | Mechanical | Displacement(L) | 2.216", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[depco-power n2616] nguồn tự mâu thuẫn hình học: 3 xi lanh × 105 × 127 = 3.299 L, ghi 2.216 L; ô lệch disp 2.216→3.3; giá trị đúng theo disp=3.3 [24 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2636, model: "4006-23TAG3A", line: "| Cylinder | 8L | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2636] nguồn tự mâu thuẫn hình học: 8 xi lanh × 160 × 190 = 30.561 L, ghi 22.92 L; ô lệch cyl 8→6; giá trị đúng theo cyl=6 [28 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2635, model: "4008-TAG1A", line: "| Governor | Electrical | Displacement(L) | 22.92", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[depco-power n2635] nguồn tự mâu thuẫn hình học: 8 xi lanh × 160 × 190 = 30.561 L, ghi 22.92 L; ô lệch disp 22.92→30.561; giá trị đúng theo disp=30.561 [17 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2443, model: "4016TAG1A", line: "| Governor | Electrical | Displacement(L) | 45.842", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[depco-power n2443] nguồn tự mâu thuẫn hình học: 16 xi lanh × 160 × 190 = 61.123 L, ghi 45.842 L; ô lệch disp 45.842→61.123; giá trị đúng theo disp=61.123 [21 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2644, model: "403A-15G1", line: "| Cylinder | 4 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2644] nguồn tự mâu thuẫn hình học: 4 xi lanh × 84 × 90 = 1.995 L, ghi 1.496 L; ô lệch cyl 4→3; giá trị đúng theo cyl=3 [16 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2643, model: "403A-15G2", line: "| Cylinder | 4 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2643] nguồn tự mâu thuẫn hình học: 4 xi lanh × 84 × 90 = 1.995 L, ghi 1.496 L; ô lệch cyl 4→3; giá trị đúng theo cyl=3 [15 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2441, model: "403D-11G", line: "| Cylinder | 4 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2441] nguồn tự mâu thuẫn hình học: 4 xi lanh × 77 × 81 = 1.509 L, ghi 1.131 L; ô lệch cyl 4→3; giá trị đúng theo cyl=3 [tờ hãng perkins n2009]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2440, model: "403D-15G", line: "| Cylinder | 4 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2440] nguồn tự mâu thuẫn hình học: 4 xi lanh × 84 × 90 = 1.995 L, ghi 1.496 L; ô lệch cyl 4→3; giá trị đúng theo cyl=3 [tờ hãng perkins-wuxi n2002]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2641, model: "403D-15G", line: "| Cylinder | 4 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2641] nguồn tự mâu thuẫn hình học: 4 xi lanh × 84 × 90 = 1.995 L, ghi 1.496 L; ô lệch cyl 4→3; giá trị đúng theo cyl=3 [tờ hãng perkins-wuxi n2002]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2077, model: "6M33D572E200", line: "| Cylider arrangemant | IN-LINE | Bore and Stroke(mm) | 127 X 165", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[depco-power n2077] nguồn tự mâu thuẫn hình học: 6 xi lanh × 127 × 165 = 12.541 L, ghi 19.6 L; ô lệch bore 127→150, stroke 165→185; giá trị đúng theo bore=150 [9 NCC]; stroke=185 [9 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2385, model: "6M33G660/6", line: "| Cylinder | 12 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2385] nguồn tự mâu thuẫn hình học: 12 xi lanh × 150 × 185 = 39.231 L, ghi 19.6 L; ô lệch cyl 12→6; giá trị đúng theo cyl=6 [tờ hãng weichai-power n133]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2347, model: "BF4M2012", line: "| Cylider arrangemant | IN-LINE | Bore and Stroke(mm) | 98 X 105", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[depco-power n2347] nguồn tự mâu thuẫn hình học: 4 xi lanh × 98 × 105 = 3.168 L, ghi 4.04 L; ô lệch bore 98→101, stroke 105→126; giá trị đúng theo bore=101 [3 NCC]; stroke=126 [3 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2367, model: "BF6M1015C-LA G1A", line: "| Cylider arrangemant | IN-LINE | Bore and Stroke(mm) | 110 X 136", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[depco-power n2367] nguồn tự mâu thuẫn hình học: 6 xi lanh × 110 × 136 = 7.755 L, ghi 11.906 L; ô lệch bore 110→132, stroke 136→145; giá trị đúng theo bore=132 [3 NCC]; stroke=145 [3 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2359, model: "BF8M1015C-LA G2", line: "| Cylinder | 6 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2359] nguồn tự mâu thuẫn hình học: 6 xi lanh × 132 × 145 = 11.906 L, ghi 15.874 L; ô lệch cyl 6→8; giá trị đúng theo cyl=8 [9 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2356, model: "BF8M1015CP-LA G3", line: "| Cylinder | 6 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2356] nguồn tự mâu thuẫn hình học: 6 xi lanh × 132 × 145 = 11.906 L, ghi 15.874 L; ô lệch cyl 6→8; giá trị đúng theo cyl=8 [tờ hãng huachai-deutz n105]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2190, model: "DP086TA", line: "| Governor | Electrical | Displacement(L) | 9.1", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[depco-power n2190] nguồn tự mâu thuẫn hình học: 6 xi lanh × 111 × 139 = 8.071 L, ghi 9.1 L; ô lệch disp 9.1→8.071; giá trị đúng theo disp=8.071 [6 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2217, model: "SC10E380D2", line: "| Governor | Electrical | Displacement(L) | 11.8", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[depco-power n2217] nguồn tự mâu thuẫn hình học: 6 xi lanh × 128 × 135 = 10.423 L, ghi 11.8 L; ô lệch disp 11.8→10.4; giá trị đúng theo disp=10.4 [3 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2023, model: "WP10D238E201", line: "| Cylinder | 4 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2023] nguồn tự mâu thuẫn hình học: 4 xi lanh × 126 × 130 = 6.484 L, ghi 9.726 L; ô lệch cyl 4→6; giá trị đúng theo cyl=6 [tờ hãng weichai-power n113]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2022, model: "WP10D264E201", line: "| Cylinder | 4 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2022] nguồn tự mâu thuẫn hình học: 4 xi lanh × 126 × 130 = 6.484 L, ghi 9.726 L; ô lệch cyl 4→6; giá trị đúng theo cyl=6 [tờ hãng weichai-power n113]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2021, model: "WP10D288E201", line: "| Cylinder | 4 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2021] nguồn tự mâu thuẫn hình học: 4 xi lanh × 126 × 130 = 6.484 L, ghi 9.726 L; ô lệch cyl 4→6; giá trị đúng theo cyl=6 [tờ hãng weichai-power n113]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2019, model: "WP13D385E201", line: "| Cylinder | 4 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2019] nguồn tự mâu thuẫn hình học: 4 xi lanh × 127 × 165 = 8.361 L, ghi 12.54 L; ô lệch cyl 4→6; giá trị đúng theo cyl=6 [tờ hãng weichai-power n112]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2017, model: "WP13D510E311", line: "| Cylinder | 4 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2017] nguồn tự mâu thuẫn hình học: 4 xi lanh × 127 × 165 = 8.361 L, ghi 12.54 L; ô lệch cyl 4→6; giá trị đúng theo cyl=6 [tờ hãng weichai-power n112]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2018, model: "WP13D510E311", line: "| Cylinder | 4 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2018] nguồn tự mâu thuẫn hình học: 4 xi lanh × 127 × 165 = 8.361 L, ghi 12.54 L; ô lệch cyl 4→6; giá trị đúng theo cyl=6 [tờ hãng weichai-power n112]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2027, model: "WP6D132E201", line: "| Cylinder | 4 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2027] nguồn tự mâu thuẫn hình học: 4 xi lanh × 105 × 130 = 4.503 L, ghi 6.75 L; ô lệch cyl 4→6; giá trị đúng theo cyl=6 [tờ hãng weichai-power n114]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2026, model: "WP6D158E201", line: "| Cylinder | 4 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2026] nguồn tự mâu thuẫn hình học: 4 xi lanh × 105 × 130 = 4.503 L, ghi 6.75 L; ô lệch cyl 4→6; giá trị đúng theo cyl=6 [tờ hãng weichai-power n114]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2025, model: "WP6D180E201", line: "| Cylinder | 4 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[depco-power n2025] nguồn tự mâu thuẫn hình học: 4 xi lanh × 105 × 130 = 4.503 L, ghi 6.75 L; ô lệch cyl 4→6; giá trị đúng theo cyl=6 [tờ hãng weichai-power n114]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "haifeng-taizhou", n: 2010, model: "16M33D1580E310", line: "| HF-1400GF | 1750 | 1400 | 16M33D1580E310 | 16V | 180/215 | 65.65 | 185 | 7210*2250*2450 | 11000", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[haifeng-taizhou n2010] nguồn tự mâu thuẫn hình học: 16 xi lanh × 180 × 215 = 87.537 L, ghi 65.65 L; ô lệch bore 180→150, stroke 215→185, disp 65.65→52.3; giá trị đúng theo bore=150 [4 NCC]; stroke=185 [4 NCC]; disp=52.3 [8 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "haifeng-taizhou", n: 2010, model: "16M33D1680E310", line: "| HF-1500GF | 1875 | 1500 | 16M33D1680E310 | 16V | 180/215 | 65.65 | 185 | 7210*2250*2450 | 11000", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[haifeng-taizhou n2010] nguồn tự mâu thuẫn hình học: 16 xi lanh × 180 × 215 = 87.537 L, ghi 65.65 L; ô lệch bore 180→150, stroke 215→185, disp 65.65→52.3; giá trị đúng theo bore=150 [5 NCC]; stroke=185 [5 NCC]; disp=52.3 [10 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "haifeng-taizhou", n: 2010, model: "WP2.3D25E200", line: "| HF-20GF | 25 | 20 | WP2.3D25E200 | 4L | 90/100 | 2.3 | 235 | 1550*630*1100 | 660", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[haifeng-taizhou n2010] nguồn tự mâu thuẫn hình học: 4 xi lanh × 90 × 100 = 2.545 L, ghi 2.3 L; ô lệch bore 90→89, stroke 100→92; giá trị đúng theo bore=89 [8 NCC]; stroke=92 [8 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "hanyang-weifang", n: 125, model: "4HTAA4.3-G36", line: "| HY-120 | 4HTAA4.3-G36 | 125 | 140 | 6 | 105*124 | 4.3 | 192 | 1800*600*1200 | 1100 | T3", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[hanyang-weifang n125] nguồn tự mâu thuẫn hình học: 6 xi lanh × 105 × 124 = 6.442 L, ghi 4.3 L; ô lệch cyl 6→4; giá trị đúng theo cyl=4 [6 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "hanyang-weifang", n: 102, model: "6ZTAA13-G4", line: "| HY-400 | 6ZTAA13-G4 | 400 | 415 | 6 | 114*145 | 13 | 202 | 2900*1200*1750 | 3000 | T2", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[hanyang-weifang n102] nguồn tự mâu thuẫn hình học: 6 xi lanh × 114 × 145 = 8.88 L, ghi 13 L; ô lệch bore 114→130, stroke 145→163; giá trị đúng theo bore=130 [9 NCC]; stroke=163 [9 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "hanyang-weifang", n: 125, model: "SC15G500D2", line: "| HY-300 | SC15G500D2 | 339 | 373 | 6 | 135*150 | 14.2 | 202 | 3100*1250*1750 | 2900 | T2", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[hanyang-weifang n125] nguồn tự mâu thuẫn hình học: 6 xi lanh × 135 × 150 = 12.882 L, ghi 14.2 L; ô lệch stroke 150→165; giá trị đúng theo stroke=165 [16 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "hanyang-weifang", n: 107, model: "YC4A180L-D20", line: "| HY-100 | YC4A180L-D20 | 120 | 132 | 4 | 108*115 | 4.84 | 208 | 2300*900*1500 | 1500 | T2", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[hanyang-weifang n107] nguồn tự mâu thuẫn hình học: 4 xi lanh × 108 × 115 = 4.214 L, ghi 4.84 L; ô lệch stroke 115→132; giá trị đúng theo stroke=132 [4 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "hanyang-weifang", n: 107, model: "YC6A245L-D21", line: "| HY-150 | YC6A245L-D21 | 165 | 181 | 6 | 108*115 | 7.25 | 211 | 2300*900*1500 | 2200 | T2", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[hanyang-weifang n107] nguồn tự mâu thuẫn hình học: 6 xi lanh × 108 × 115 = 6.321 L, ghi 7.25 L; ô lệch stroke 115→132; giá trị đúng theo stroke=132 [9 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "hanyang-weifang", n: 107, model: "YC6B180L-D20", line: "| HY-120 | YC6B180L-D20 | 120 | 132 | 6 | 108*115 | 6.87 | 203 | 2300*900*1500 | 1600 | T2", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[hanyang-weifang n107] nguồn tự mâu thuẫn hình học: 6 xi lanh × 108 × 115 = 6.321 L, ghi 6.87 L; ô lệch stroke 115→125; giá trị đúng theo stroke=125 [9 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "hanyang-weifang", n: 107, model: "YC6B205L-D20", line: "| HY-120 | YC6B205L-D20 | 138 | 152 | 6 | 108*115 | 6.87 | 198 | 2300*900*1500 | 1850 | T2", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[hanyang-weifang n107] nguồn tự mâu thuẫn hình học: 6 xi lanh × 108 × 115 = 6.321 L, ghi 6.87 L; ô lệch stroke 115→125; giá trị đúng theo stroke=125 [9 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "jet-power", n: 135, model: "WP2.3D33E200", line: "| WP-28 | 27.5 | 22 | 25 | 20 | WP2.3D33E200 | 4L | Mechanical | 102×118 | 2.5 | 5 | JET184FS", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[jet-power n135] nguồn tự mâu thuẫn hình học: 4 xi lanh × 102 × 118 = 3.857 L, ghi 2.5 L; ô lệch bore 102→89, stroke 118→92, disp 2.5→2.3; giá trị đúng theo bore=89 [11 NCC]; stroke=92 [11 NCC]; disp=2.3 [9 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "jet-power", n: 135, model: "WP2.3D33E200", line: "| WP-33 | 33 | 26.4 | 30 | 24 | WP2.3D33E200 | 4L | Mechanical | 102×118 | 2.5 | 6 | JET184G", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[jet-power n135] nguồn tự mâu thuẫn hình học: 4 xi lanh × 102 × 118 = 3.857 L, ghi 2.5 L; ô lệch bore 102→89, stroke 118→92, disp 2.5→2.3; giá trị đúng theo bore=89 [11 NCC]; stroke=92 [11 NCC]; disp=2.3 [9 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "jet-power", n: 135, model: "WP2.3D40E200", line: "| WP-41 | 41 | 33 | 37.5 | 30 | WP2.3D40E200 | 4L | Mechanical | 105×125 | 2.5 | 7.5 | JET184H", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[jet-power n135] nguồn tự mâu thuẫn hình học: 4 xi lanh × 105 × 125 = 4.33 L, ghi 2.5 L; ô lệch bore 105→89, stroke 125→92, disp 2.5→2.3; giá trị đúng theo bore=89 [8 NCC]; stroke=92 [8 NCC]; disp=2.3 [8 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "jet-power", n: 135, model: "WP2.3D48E200", line: "| WP-50 | 50 | 40 | 45 | 36 | WP2.3D48E200 | 4L | Mechanical | 105×125 | 2.5 | 8.5 | JET224C", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[jet-power n135] nguồn tự mâu thuẫn hình học: 4 xi lanh × 105 × 125 = 4.33 L, ghi 2.5 L; ô lệch bore 105→89, stroke 125→92, disp 2.5→2.3; giá trị đúng theo bore=89 [10 NCC]; stroke=92 [10 NCC]; disp=2.3 [7 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "kangwo-guangdong", n: 102, model: "SC13G420D2", line: "| GKW-250GF | 250 | 375 | 450 | SC13G420D2 | 6 | 128*153 | 12.88 | 200 | 3000*1300*1800 | 2800 | 获取", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[kangwo-guangdong n102] nguồn tự mâu thuẫn hình học: 6 xi lanh × 128 × 153 = 11.813 L, ghi 12.88 L; ô lệch bore 128→135, stroke 153→150; giá trị đúng theo bore=135 [16 NCC]; stroke=150 [16 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "kangwo-guangdong", n: 102, model: "SC13G420D2", line: "| GKW-300GF | 300 | 375 | 540 | SC13G420D2 | 6 | 135*165 | 12.88 | 200 | 3000*1300*1800 | 2800 | 获取", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[kangwo-guangdong n102] nguồn tự mâu thuẫn hình học: 6 xi lanh × 128 × 153 = 11.813 L, ghi 12.88 L; ô lệch bore 128→135, stroke 153→150; giá trị đúng theo bore=135 [16 NCC]; stroke=150 [16 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "kangwo-guangdong", n: 102, model: "SC15G500D2", line: "| GKW-320GF | 320 | 400 | 576 | SC15G500D2 | 6 | 135*150 | 14.16 | 200 | 3200*1350*1950 | 3500 | 获取", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[kangwo-guangdong n102] nguồn tự mâu thuẫn hình học: 6 xi lanh × 135 × 150 = 12.882 L, ghi 14.16 L; ô lệch stroke 150→165; giá trị đúng theo stroke=165 [16 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "kangwo-guangdong", n: 102, model: "SC15G500D2", line: "| GKW-350GF | 350 | 437.5 | 630 | SC15G500D2 | 6 | 135*150 | 14.16 | 200 | 3200*1350*1950 | 3500 | 获取", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[kangwo-guangdong n102] nguồn tự mâu thuẫn hình học: 6 xi lanh × 135 × 150 = 12.882 L, ghi 14.16 L; ô lệch stroke 150→165; giá trị đúng theo stroke=165 [16 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "kangwo-guangdong", n: 102, model: "SC25G690D2", line: "| GKW-450GF | 450 | 562.5 | 810 | SC25G690D2 | 12 | 135*155 | 16.8 | 202 | 3500*1500*1950 | 4500 | 获取", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[kangwo-guangdong n102] nguồn tự mâu thuẫn hình học: 12 xi lanh × 135 × 155 = 26.624 L, ghi 16.8 L; ô lệch stroke 155→150, disp 16.8→25.8; giá trị đúng theo stroke=150 [15 NCC]; disp=25.8 [22 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "kangwo-guangdong", n: 102, model: "SC8D280D2", line: "| GKW-180GF | 180 | 225 | 324 | SC8D280D2 | 6 | 114*144 | 8.27 | 200 | 2600*1050*1600 | 2400 | 获取", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[kangwo-guangdong n102] nguồn tự mâu thuẫn hình học: 6 xi lanh × 114 × 144 = 8.819 L, ghi 8.27 L; ô lệch stroke 144→135; giá trị đúng theo stroke=135 [14 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "kangwo-guangdong", n: 102, model: "SC9D340D2", line: "| GKW-220GF | 220 | 275 | 396 | SC9D340D2 | 6 | 135*150 | 8.82 | 195 | 3000*1200*1800 | 2600 | 获取", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[kangwo-guangdong n102] nguồn tự mâu thuẫn hình học: 6 xi lanh × 135 × 150 = 12.882 L, ghi 8.82 L; ô lệch bore 135→114, stroke 150→144; giá trị đúng theo bore=114 [15 NCC]; stroke=144 [15 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "kangwo-guangdong", n: 103, model: "WP4D100E200", line: "| GKW-90GF | 90 | 112.5 | 162 | WP4D100E200 | 4 | 105*118 | 4.5 | 201 | 2200*800*1340 | 1250 | 获取", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[kangwo-guangdong n103] nguồn tự mâu thuẫn hình học: 4 xi lanh × 105 × 118 = 4.087 L, ghi 4.5 L; ô lệch stroke 118→130; giá trị đúng theo stroke=130 [6 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "aosif", n: 1114, model: "P086TI", line: "| No. of cylinder | 4", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[aosif n1114] nguồn tự mâu thuẫn hình học: 4 xi lanh × 111 × 139 = 5.38 L, ghi 8.071 L; ô lệch cyl 4→6; giá trị đúng theo cyl=6 [tờ hãng hd-hyundai-infracore n2002]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "aosif", n: 1112, model: "P086TI-1", line: "| No. of cylinder | 4", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[aosif n1112] nguồn tự mâu thuẫn hình học: 4 xi lanh × 111 × 139 = 5.38 L, ghi 8.071 L; ô lệch cyl 4→6; giá trị đúng theo cyl=6 [10 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "cldj-fujian", n: 101, model: "SC33W990D2", line: "| CLS-825 | 660/825 | 1188 | CLG-634B | SC33W990D2 | 180*315 | 6 | 75 | 205 | 32.8 | 4100 | 3800*2000*2200", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[cldj-fujian n101] nguồn tự mâu thuẫn hình học: 6 xi lanh × 180 × 315 = 48.095 L, ghi 32.8 L; ô lệch stroke 315→215; giá trị đúng theo stroke=215 [16 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "fukangsi-yangzhou", n: 2002, model: "YC6C1070L-D20", line: "| FKS-Y700 | 700/875 | 广西玉柴股份 | YC6C1070L-D20 | 12 | 39.58 | 180 | 200*210 | 4700*1800*2100 | 7200", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[fukangsi-yangzhou n2002] nguồn tự mâu thuẫn hình học: 12 xi lanh × 200 × 210 = 79.168 L, ghi 39.58 L; ô lệch cyl 12→6; giá trị đúng theo cyl=6 [11 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "fukangsi-yangzhou", n: 2002, model: "YC6K600-D30", line: "| FKS-Y350 | 350/437.5 | 广西玉柴股份 | YC6K600-D30 | 6 | 12.94 | 36 | 129*155 | 3100*1300*1900 | 3300", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[fukangsi-yangzhou n2002] nguồn tự mâu thuẫn hình học: 6 xi lanh × 129 × 155 = 12.155 L, ghi 12.94 L; ô lệch stroke 155→165; giá trị đúng theo stroke=165 [3 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "huatai-yangzhou", n: 105, model: "YC6MJ480L-D20", line: "| 300GF | 300 | YC6MJ480L-D20 | 6L | 123/145 | 11.72 | 28 | 2900 | 3050*1200*1850", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[huatai-yangzhou n105] nguồn tự mâu thuẫn hình học: 6 xi lanh × 123 × 145 = 10.338 L, ghi 11.72 L; ô lệch bore 123→131; giá trị đúng theo bore=131 [8 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "huipu-power", n: 103, model: "KTA50-G3", line: "| HP-C1100 | 1000 | 1100 | KTA50-G3 | 12 | 159*159 | 50 | 261 | 424 | 177 | 5105*2120*2260 | 9099", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[huipu-power n103] nguồn tự mâu thuẫn hình học: 12 xi lanh × 159 × 159 = 37.885 L, ghi 50 L; ô lệch cyl 12→16; giá trị đúng theo cyl=16 [32 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "huipu-power", n: 104, model: "WP4D108E200", line: "| HP-W90 | 80 | 90 | WP4D108E200 | 6 | 105*130 | 4.5 | 18.75 | 120 | 12 | 2100*920*1500 | 1195", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[huipu-power n104] nguồn tự mâu thuẫn hình học: 6 xi lanh × 105 × 130 = 6.754 L, ghi 4.5 L; ô lệch cyl 6→4; giá trị đúng theo cyl=4 [9 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "jianghao-genset", n: 101, model: "404D-22TG", line: "| JHP-25GF | 31.25 | 25 | 404D-22TG | 4 | 84*100 | 22 | 10.6 | 233 | 1550*710*1100 | 550", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[jianghao-genset n101] nguồn tự mâu thuẫn hình học: 4 xi lanh × 84 × 100 = 2.217 L, ghi 22 L; ô lệch disp 22→2.216; giá trị đúng theo disp=2.216 [11 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "jianghao-genset", n: 106, model: "DP126LB", line: "| JHD-350GF | 437.5 | 350 | DP126LB | 6L | 128*142 | 14.6 | 33 | 232 | 3100*1050*1650mm | 2700", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[jianghao-genset n106] nguồn tự mâu thuẫn hình học: 6 xi lanh × 128 × 142 = 10.964 L, ghi 14.6 L; ô lệch bore 128→123, stroke 142→155, disp 14.6→11; giá trị đúng theo bore=123 [tờ hãng hd-hyundai-infracore n2005]; stroke=155 [tờ hãng hd-hyundai-infracore n2005]; disp=11 [4 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "jlmech-wuhan", n: 101, model: "WP4D100E200", line: "| JL-90GF | 90 | 112.5 | 162 | WP4D100E200 | 4 | 105*118 | 4.5 | 13 | 201", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[jlmech-wuhan n101] nguồn tự mâu thuẫn hình học: 4 xi lanh × 105 × 118 = 4.087 L, ghi 4.5 L; ô lệch stroke 118→130; giá trị đúng theo stroke=130 [6 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "kanpor-fuan", n: 102, model: "6LTAA8.9-G3", line: "| 缸径*行程 | mm*mm | 114×135 | 114×135 | 140×152 | 140×152 | 125×147", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[kanpor-fuan n102] nguồn tự mâu thuẫn hình học: 6 xi lanh × 114 × 135 = 8.268 L, ghi 8.9 L; ô lệch stroke 135→145; giá trị đúng theo stroke=145 [10 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "pengpai-yangzhou", n: 129, model: "YC6C1070L-D20", line: "| PPDL-Y700 | 700/875 | 广西玉柴股份 | YC6C1070L-D20 | 12 | 39.58 | 180 | 200*210 | 4700*1800*2100 | 7200", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n129] nguồn tự mâu thuẫn hình học: 12 xi lanh × 200 × 210 = 79.168 L, ghi 39.58 L; ô lệch cyl 12→6; giá trị đúng theo cyl=6 [10 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "pengpai-yangzhou", n: 129, model: "YC6K600-D30", line: "| PPDL-Y350 | 350/437.5 | 广西玉柴股份 | YC6K600-D30 | 6 | 12.94 | 36 | 129*155 | 3100*1300*1900 | 3300", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[pengpai-yangzhou n129] nguồn tự mâu thuẫn hình học: 6 xi lanh × 129 × 155 = 12.155 L, ghi 12.94 L; ô lệch stroke 155→165; giá trị đúng theo stroke=165 [3 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "powerpack", n: 217, model: "Y4105D", line: "| Displacement | lt | 4,33", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[powerpack n217] nguồn tự mâu thuẫn hình học: 4 xi lanh × 105 × 118 = 4.087 L, ghi 4.33 L; ô lệch disp 4.33→4.1; giá trị đúng theo disp=4.1 [7 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "sunkings", n: 115, model: "QSK60-G3", line: "| SCF-1675 | 1350 | 1688 | 1500 | 1875 | QSK60-G3 | ≤215 | 16 | 60 | 159*159", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[sunkings n115] nguồn tự mâu thuẫn hình học: 16 xi lanh × 159 × 159 = 50.513 L, ghi 60 L; ô lệch stroke 159→190; giá trị đúng theo stroke=190 [5 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "victory-generator", n: 101, model: "4DW81-23D", line: "| V12XC | 50 | 10 | 12.5 | 12 | 15 | 4DW81-23D | 4 | Natural | Direct injection | 1.532 | 85*90 | ≤5 | ≤262 | 1700*900*1130", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[victory-generator n101] nguồn tự mâu thuẫn hình học: 4 xi lanh × 85 × 90 = 2.043 L, ghi 1.532 L; ô lệch stroke 90→100, disp 1.532→2.27; giá trị đúng theo stroke=100 [4 NCC]; disp=2.27 [5 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "victory-generator", n: 103, model: "YD480D", line: "| V15YD | 60 | 13 | 16.25 | 15 | 18.75 | YD480D | 3 | Natural | Direct injection | 1.809 | 80*90 | ≤5 | ≤249 | 2100*730*1130", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[victory-generator n103] nguồn tự mâu thuẫn hình học: 3 xi lanh × 80 × 90 = 1.357 L, ghi 1.809 L; ô lệch cyl 3→4; giá trị đúng theo cyl=4 [12 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "yongcai-elecmama", n: 126, model: "Y4105D", line: "| Bore x Stroke | 80 x 90 mm", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[yongcai-elecmama n126] nguồn tự mâu thuẫn hình học: 4 xi lanh × 80 × 90 = 1.81 L, ghi 1.357 L; ô lệch bore 80→105, stroke 90→118, disp 1.357→4.1; giá trị đúng theo bore=105 [5 NCC]; stroke=118 [5 NCC]; disp=4.1 [7 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 122, model: "6LTAA8.9-G2", line: "| 21 | MB-C180 | 225 | 180 | 248 | 198 | 6LTAA8.9-G2 | 6 | 8.9 | 114*135 | 197", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n122] nguồn tự mâu thuẫn hình học: 6 xi lanh × 114 × 135 = 8.268 L, ghi 8.9 L; ô lệch stroke 135→145; giá trị đúng theo stroke=145 [12 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 122, model: "6LTAA8.9-G2", line: "| 22 | MB-C200 | 250 | 200 | 275 | 220 | 6LTAA8.9-G2 | 6 | 8.9 | 114*135 | 197", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n122] nguồn tự mâu thuẫn hình học: 6 xi lanh × 114 × 135 = 8.268 L, ghi 8.9 L; ô lệch stroke 135→145; giá trị đúng theo stroke=145 [12 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 122, model: "NTAA855-G7A", line: "| 33 | MB-C320 | 400 | 320 | 440 | 352 | NTAA855-G7A | 6 | 14.0 | 159*159 | 205.4", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n122] nguồn tự mâu thuẫn hình học: 6 xi lanh × 159 × 159 = 18.942 L, ghi 14 L; ô lệch bore 159→140, stroke 159→152; giá trị đúng theo bore=140 [9 NCC]; stroke=152 [9 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 125, model: "TAD530GE", line: "| 1 | MB-V68 | 85 | 68 | 94 | 75 | TAD530GE | 4 | 1.1 | 77*81 | 16 | 3000×1200×1740", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n125] nguồn tự mâu thuẫn hình học: 4 xi lanh × 77 × 81 = 1.509 L, ghi 1.1 L; ô lệch bore 77→108, stroke 81→130, disp 1.1→4.76; giá trị đúng theo bore=108 [6 NCC]; stroke=130 [6 NCC]; disp=4.76 [7 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 125, model: "TAD531GE", line: "| 2 | MB-V80 | 100 | 80 | 110 | 88 | TAD531GE | 4 | 1.5 | 84*90 | 20.7 | 3000×1200×1740", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n125] nguồn tự mâu thuẫn hình học: 4 xi lanh × 84 × 90 = 1.995 L, ghi 1.5 L; ô lệch bore 84→108, stroke 90→130, disp 1.5→4.76; giá trị đúng theo bore=108 [7 NCC]; stroke=130 [7 NCC]; disp=4.76 [7 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 125, model: "TAD733GE", line: "| 6 | MB-V160 | 200 | 160 | 220 | 176 | TAD733GE | 4 | 3.3 | 105*127 | 48.5 | 3300×1400×1940", act: "dropspec", keys: ["cyl","bore","disp"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n125] nguồn tự mâu thuẫn hình học: 4 xi lanh × 105 × 127 = 4.399 L, ghi 3.3 L; ô lệch cyl 4→6, bore 105→108, stroke 127→130, disp 3.3→7.15; giá trị đúng theo cyl=6 [16 NCC]; bore=108 [8 NCC]; stroke=130 [8 NCC]; disp=7.15 [9 NCC]: bỏ riêng số xi lanh và đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 125, model: "TAD734GE", line: "| 7 | MB-V200 | 250 | 200 | 275 | 220 | TAD734GE | 4 | 3.3 | 105*127 | 48.5 | 3300×1400×1940", act: "dropspec", keys: ["cyl","bore","disp"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n125] nguồn tự mâu thuẫn hình học: 4 xi lanh × 105 × 127 = 4.399 L, ghi 3.3 L; ô lệch cyl 4→6, bore 105→108, stroke 127→130, disp 3.3→7.15; giá trị đúng theo cyl=6 [16 NCC]; bore=108 [8 NCC]; stroke=130 [8 NCC]; disp=7.15 [9 NCC]: bỏ riêng số xi lanh và đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 123, model: "YC6A245L-D21", line: "| 14 | MB-Y160 | 200 | 160 | 220 | 176 | YC6A245L-D21 | 6 | 8.4 | 108*132 | 195 | 3300×1400×1940", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n123] nguồn tự mâu thuẫn hình học: 6 xi lanh × 108 × 132 = 7.255 L, ghi 8.4 L; ô lệch disp 8.4→7.255; giá trị đúng theo disp=7.255 [9 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 123, model: "YC6B180L-D20", line: "| 11 | MB-Y120 | 150 | 120 | 165 | 132 | YC6B180L-D20 | 6 | 6.9 | 108*132 | 215 | 3000×1200×1740", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n123] nguồn tự mâu thuẫn hình học: 6 xi lanh × 108 × 132 = 7.255 L, ghi 6.9 L; ô lệch stroke 132→125; giá trị đúng theo stroke=125 [9 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 123, model: "YC6B205L-D20", line: "| 12 | MB-Y140 | 175 | 140 | 192.5 | 154 | YC6B205L-D20 | 6 | 7.3 | 108*125 | 215 | 3000×1200×1740", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n123] nguồn tự mâu thuẫn hình học: 6 xi lanh × 108 × 125 = 6.871 L, ghi 7.3 L; ô lệch disp 7.3→6.87; giá trị đúng theo disp=6.87 [9 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 123, model: "YC6C1220L-D20", line: "| 25 | MB-Y800 | 1000 | 800 | 1100 | 880 | YC6C1220L-D20 | 6 | 79.2 | 200*210 | 195 | 6000×2300×2930", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n123] nguồn tự mâu thuẫn hình học: 6 xi lanh × 200 × 210 = 39.584 L, ghi 79.2 L; ô lệch disp 79.2→39.584; giá trị đúng theo disp=39.584 [7 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 123, model: "YC6C1320L-D20", line: "| 26 | MB-Y880 | 1100 | 880 | 1210 | 968 | YC6C1320L-D20 | 6 | 79.2 | 200*210 | 195 | /", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n123] nguồn tự mâu thuẫn hình học: 6 xi lanh × 200 × 210 = 39.584 L, ghi 79.2 L; ô lệch disp 79.2→39.584; giá trị đúng theo disp=39.584 [7 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 123, model: "YC6MJ480L-D20", line: "| 17 | MB-Y300 | 375 | 300 | 412.5 | 330 | YC6MJ480L-D20 | 6 | 10.3 | 131*145 | 195 | 4300×2100×2500", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n123] nguồn tự mâu thuẫn hình học: 6 xi lanh × 131 × 145 = 11.726 L, ghi 10.3 L; ô lệch disp 10.3→11.76; giá trị đúng theo disp=11.76 [12 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 123, model: "YC6MK350L-D20", line: "| 15 | MB-Y220 | 275 | 220 | 302.5 | 242 | YC6MK350L-D20 | 6 | 8.4 | 120*145 | 195 | 3300×1400×1940", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n123] nguồn tự mâu thuẫn hình học: 6 xi lanh × 120 × 145 = 9.839 L, ghi 8.4 L; ô lệch bore 120→123, disp 8.4→10.33; giá trị đúng theo bore=123 [11 NCC]; disp=10.33 [13 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 123, model: "YC6MK420L-D20", line: "| 16 | MB-Y250 | 312.5 | 250 | 343.75 | 275 | YC6MK420L-D20 | 6 | 9.8 | 123*145 | 195 | 4000×1800×2300", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n123] nguồn tự mâu thuẫn hình học: 6 xi lanh × 123 × 145 = 10.338 L, ghi 9.8 L; ô lệch disp 9.8→10.38; giá trị đúng theo disp=10.38 [17 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 123, model: "YC6T550L-D21", line: "| 18 | MB-Y350 | 437.5 | 350 | 481.25 | 385 | YC6T550L-D21 | 12 | 16.3 | 145*165 | 195 | 4300×2100×2500", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n123] nguồn tự mâu thuẫn hình học: 12 xi lanh × 145 × 165 = 32.696 L, ghi 16.3 L; ô lệch cyl 12→6; giá trị đúng theo cyl=6 [13 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 123, model: "YC6T600L-D22", line: "| 19 | MB-Y400 | 500 | 400 | 550 | 440 | YC6T600L-D22 | 12 | 16.3 | 145*165 | 195 | 4500×2100×2600", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[mingbang-mbkl n123] nguồn tự mâu thuẫn hình học: 12 xi lanh × 145 × 165 = 32.696 L, ghi 16.3 L; ô lệch cyl 12→6; giá trị đúng theo cyl=6 [20 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "taihai-taizhou", n: 101, model: "QSK78-G9", line: "| TH-2000GF | 2500 | 2000 | QSK78-G9 | 16V | 170/190 | 77.6 | 201 | 7158×2800×2900 | 24880 |", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[taihai-taizhou n101] nguồn tự mâu thuẫn hình học: 16 xi lanh × 170 × 190 = 69.002 L, ghi 77.6 L; ô lệch cyl 16→18; giá trị đúng theo cyl=18 [4 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "taihai-taizhou", n: 108, model: "SC33W990D2", line: "| TH-600GF | 600 | 750 | 1080 | SC33W990D2 | 12 | 180*215 | 32.8 | 57 | 215 | 3700*1700*1950 | 5300", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[taihai-taizhou n108] nguồn tự mâu thuẫn hình học: 12 xi lanh × 180 × 215 = 65.653 L, ghi 32.8 L; ô lệch cyl 12→6; giá trị đúng theo cyl=6 [tờ hãng sdec n2010]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "taihai-taizhou", n: 109, model: "YC2115ZD", line: "| TH-30GF | 30 | 37.5 | 54 | YC2115ZD | 2 | 108×115 | 4.214 | 12 | ≤205 | 1700*750*1000 | 900", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[taihai-taizhou n109] nguồn tự mâu thuẫn hình học: 2 xi lanh × 108 × 115 = 2.107 L, ghi 4.214 L; ô lệch bore 108→115, stroke 115→120, disp 4.214→2.49; giá trị đúng theo bore=115 [5 NCC]; stroke=120 [5 NCC]; disp=2.49 [6 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "yunding-jiangsu", n: 2002, model: "1104C-44TAG2", line: "| YDP-80GF | 80 | 100 | 144 | 1104C-44TAG2 | 4 | 100*127 | 4.41 | 8 | 208 | 1950*800*1200 | 1000", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[yunding-jiangsu n2002] nguồn tự mâu thuẫn hình học: 4 xi lanh × 100 × 127 = 3.99 L, ghi 4.41 L; ô lệch bore 100→105; giá trị đúng theo bore=105 [13 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "yunding-jiangsu", n: 2007, model: "SC4H180D2", line: "| YDS-120GF | 120 | 150 | 216 | SC4H180D2 | 4 | 135*150 | 4.3 | 15 | 198 | 2100*900*1200 | 1350", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[yunding-jiangsu n2007] nguồn tự mâu thuẫn hình học: 4 xi lanh × 135 × 150 = 8.588 L, ghi 4.3 L; ô lệch bore 135→105, stroke 150→124; giá trị đúng theo bore=105 [17 NCC]; stroke=124 [17 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "yunding-jiangsu", n: 2008, model: "WP13D440E310", line: "| YDW-400GF | 400 | 500 | 720 | WP13D440E310 | 9 | 127*165 | 12.54 | 30 | 205 | 3100*1150*1600 | 3050", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[yunding-jiangsu n2008] nguồn tự mâu thuẫn hình học: 9 xi lanh × 127 × 165 = 18.812 L, ghi 12.54 L; ô lệch cyl 9→6; giá trị đúng theo cyl=6 [8 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "yunding-jiangsu", n: 2008, model: "WP13D490E310", line: "| YDW-450GF | 450 | 562.5 | 810 | WP13D490E310 | 9 | 127*165 | 12.54 | 30 | 205 | 3260*1390*1850 | 3200", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026", why: "[yunding-jiangsu n2008] nguồn tự mâu thuẫn hình học: 9 xi lanh × 127 × 165 = 18.812 L, ghi 12.54 L; ô lệch cyl 9→6; giá trị đúng theo cyl=6 [tờ hãng weichai-power n112]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 162, model: "12M33D1320E200", line: "| ZCDL-W1200 | 1100 | 1200 | 2160A | 12M33D1320E200 | 12 | 159*159 | 50L | 191g/kw.h | 5900*2270*2500 | 12000kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[zhengchi-power n162] nguồn tự mâu thuẫn hình học: 12 xi lanh × 159 × 159 = 37.885 L, ghi 50 L; ô lệch bore 159→150, stroke 159→185, disp 50→39.2; giá trị đúng theo bore=150 [5 NCC]; stroke=185 [5 NCC]; disp=39.2 [9 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 162, model: "12M55D2210E310", line: "| ZCDL-W2000 | 1800 | 2000 | 3600A | 12M55D2210E310 | 12 | 159*159 | 68L | 193g/kw.h | 6400×2800×3700 | 16200kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[zhengchi-power n162] nguồn tự mâu thuẫn hình học: 12 xi lanh × 159 × 159 = 37.885 L, ghi 68 L; ô lệch bore 159→180, stroke 159→215, disp 68→65.7; giá trị đúng theo bore=180 [5 NCC]; stroke=215 [5 NCC]; disp=65.7 [9 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 162, model: "12M55D2450E310", line: "| ZCDL-W2200 | 2000 | 2200 | 3960A | 12M55D2450E310 | 12 | 159*159 | 68L | 193g/kw.h | 6400×2800×3700 | 16200kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[zhengchi-power n162] nguồn tự mâu thuẫn hình học: 12 xi lanh × 159 × 159 = 37.885 L, ghi 68 L; ô lệch bore 159→180, stroke 159→215, disp 68→65.7; giá trị đúng theo bore=180 [5 NCC]; stroke=215 [5 NCC]; disp=65.7 [9 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 162, model: "12M55D2700E310", line: "| ZCDL-W2400 | 2200 | 2400 | 4320A | 12M55D2700E310 | 12 | 159*159 | 68L | 193g/kw.h | 6400×2800×3700 | 16200kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[zhengchi-power n162] nguồn tự mâu thuẫn hình học: 12 xi lanh × 159 × 159 = 37.885 L, ghi 68 L; ô lệch bore 159→180, stroke 159→215, disp 68→65.7; giá trị đúng theo bore=180 [3 NCC]; stroke=215 [3 NCC]; disp=65.7 [4 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 162, model: "16M33D1530E310", line: "| ZCDL-W1400 | 1250 | 1400 | 2520A | 16M33D1530E310 | 16 | 159*159 | 60L | 191g/kw.h | 6200*2300*2550 | 15800kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[zhengchi-power n162] nguồn tự mâu thuẫn hình học: 16 xi lanh × 159 × 159 = 50.513 L, ghi 60 L; ô lệch bore 159→150, stroke 159→185, disp 60→52.3; giá trị đúng theo bore=150 [3 NCC]; stroke=185 [3 NCC]; disp=52.3 [8 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 162, model: "16M33D1580E310", line: "| ZCDL-W1440 | 1300 | 1440 | 2592A | 16M33D1580E310 | 16 | 159*159 | 60L | 191g/kw.h | 6200*2300*2550 | 15800kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[zhengchi-power n162] nguồn tự mâu thuẫn hình học: 16 xi lanh × 159 × 159 = 50.513 L, ghi 60 L; ô lệch bore 159→150, stroke 159→185, disp 60→52.3; giá trị đúng theo bore=150 [4 NCC]; stroke=185 [4 NCC]; disp=52.3 [8 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 162, model: "16M33D1680E310", line: "| ZCDL-W1520 | 1400 | 1520 | 2736A | 16M33D1680E310 | 16 | 159*159 | 60L | 191g/kw.h | 6200*2300*2550 | 15800kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[zhengchi-power n162] nguồn tự mâu thuẫn hình học: 16 xi lanh × 159 × 159 = 50.513 L, ghi 60 L; ô lệch bore 159→150, stroke 159→185, disp 60→52.3; giá trị đúng theo bore=150 [5 NCC]; stroke=185 [5 NCC]; disp=52.3 [10 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 162, model: "16M33D1800E310", line: "| ZCDL-W1650 | 1500 | 1650 | 2970A | 16M33D1800E310 | 16 | 159*159 | 60L | 191g/kw.h | 6200*2300*2550 | 15800kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[zhengchi-power n162] nguồn tự mâu thuẫn hình học: 16 xi lanh × 159 × 159 = 50.513 L, ghi 60 L; ô lệch bore 159→150, stroke 159→185, disp 60→52.3; giá trị đúng theo bore=150 [4 NCC]; stroke=185 [4 NCC]; disp=52.3 [7 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 162, model: "16M55D2900E310", line: "| ZCDL-W2650 | 2400 | 2650 | 4770A | 16M55D2900E310 | 16 | 159*159 | 72L | 200g/kw.h | 6900×2900×3800 | 18900kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026", why: "[zhengchi-power n162] nguồn tự mâu thuẫn hình học: 16 xi lanh × 159 × 159 = 50.513 L, ghi 72 L; ô lệch bore 159→180, stroke 159→215, disp 72→87.5; giá trị đúng theo bore=180 [3 NCC]; stroke=215 [3 NCC]; disp=87.5 [5 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 161, model: "SC13G280D2", line: "| ZCDL-S190 | 170 | 190 | 306A | SC13G280D2 | 6 | 135 * 150 | 8.8L | 200g/kw.h | 2700 * 1000 *1500 | 2400kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[zhengchi-power n161] nguồn tự mâu thuẫn hình học: 6 xi lanh × 135 × 150 = 12.882 L, ghi 8.8 L; ô lệch disp 8.8→12.88; giá trị đúng theo disp=12.88 [4 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 161, model: "SC13G355D2", line: "| ZCDL-S235 | 215 | 235 | 387A | SC13G355D2 | 6 | 135 *150 | 8.82L | 200g/kw.h | 3150*1240 * 1750 | 2500kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[zhengchi-power n161] nguồn tự mâu thuẫn hình học: 6 xi lanh × 135 × 150 = 12.882 L, ghi 8.82 L; ô lệch disp 8.82→12.88; giá trị đúng theo disp=12.88 [11 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 161, model: "SC4H160D2", line: "| ZCDL-S105 | 95 | 105 | 171A | SC4H160D2 | 4 | 105* 124 | 4L | 193g/kw.h | 2500*870 * 1340 | 970kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[zhengchi-power n161] nguồn tự mâu thuẫn hình học: 4 xi lanh × 105 × 124 = 4.295 L, ghi 4 L; ô lệch disp 4→4.3; giá trị đúng theo disp=4.3 [22 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 161, model: "SC9D340D2", line: "| ZCDL-S230 | 210 | 230 | 378A | SC9D340D2 | 6 | 114*144 | 8.27L | 195g/kw.h | 3000 *1080* 1700 | 2500kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[zhengchi-power n161] nguồn tự mâu thuẫn hình học: 6 xi lanh × 114 × 144 = 8.819 L, ghi 8.27 L; ô lệch disp 8.27→8.82; giá trị đúng theo disp=8.82 [21 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 101, model: "TAD753GE", line: "| ZCDL-V175 | 160 | 175 | 288A | TAD753GE | 6 | 180*130 | 7.15L | 191g/kw.h | 2600*1046*1500 | 1789kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026", why: "[zhengchi-power n101] nguồn tự mâu thuẫn hình học: 6 xi lanh × 180 × 130 = 19.849 L, ghi 7.15 L; ô lệch bore 180→108; giá trị đúng theo bore=108 [4 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 171, model: "WP4D66E200", line: "| ZCDL-H55 | 50 | 55 | 90A | WP4D66E200 | 4 | 105*130 | 6.23L | 198g/kw.h | 1900*800*1400 | 1000kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["disp"], khoa: "Khoa 12/12/2026", why: "[zhengchi-power n171] nguồn tự mâu thuẫn hình học: 4 xi lanh × 105 × 130 = 4.503 L, ghi 6.23 L (trang n151 ghi WP4D66E200 4.5 L): bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "aosif", n: 1024, model: "QSB5.9-G31", line: "| Displacement | 3.9 L", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[aosif n1024] nguồn tự mâu thuẫn hình học: 6 xi lanh × 102 × 120 = 5.883 L, ghi 3.9 L; nếu nhận 2 NCC: ô lệch disp 3.9→5.9; giá trị đúng theo disp=5.9 [2 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2360, model: "BF8M1015C-LA G1A", line: "| Cylinder | 6 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[depco-power n2360] nguồn tự mâu thuẫn hình học: 6 xi lanh × 132 × 145 = 11.906 L, ghi 15.874 L; nếu nhận 2 NCC: ô lệch cyl 6→8; giá trị đúng theo cyl=8 [10 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2357, model: "BF8M1015CP-LA G2", line: "| Cylinder | 6 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[depco-power n2357] nguồn tự mâu thuẫn hình học: 6 xi lanh × 132 × 145 = 11.906 L, ghi 15.874 L; nếu nhận 2 NCC: ô lệch cyl 6→8; giá trị đúng theo cyl=8 [10 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2355, model: "BF8M1015CP-LA G4", line: "| Cylinder | 6 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[depco-power n2355] nguồn tự mâu thuẫn hình học: 6 xi lanh × 132 × 145 = 11.906 L, ghi 15.874 L; nếu nhận 2 NCC: ô lệch cyl 6→8; giá trị đúng theo cyl=8 [10 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2354, model: "BF8M1015CP-LA G5", line: "| Cylinder | 6 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[depco-power n2354] nguồn tự mâu thuẫn hình học: 6 xi lanh × 132 × 145 = 11.906 L, ghi 15.874 L; nếu nhận 2 NCC: ô lệch cyl 6→8; giá trị đúng theo cyl=8 [11 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2327, model: "CA6DF2D-14D", line: "| Cylider arrangemant | IN-LINE | Bore and Stroke(mm) | 110 X 125", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[depco-power n2327] nguồn tự mâu thuẫn hình học: 6 xi lanh × 110 × 125 = 7.127 L, ghi 6.5 L; nếu nhận 2 NCC: ô lệch stroke 125→115; giá trị đúng theo stroke=115 [2 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2319, model: "CA6DN1J-45D", line: "| Cylider arrangemant | IN-LINE | Bore and Stroke(mm) | 123 X 155", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[depco-power n2319] nguồn tự mâu thuẫn hình học: 6 xi lanh × 123 × 155 = 11.051 L, ghi 12.53 L; nếu nhận 2 NCC: ô lệch bore 123→131; giá trị đúng theo bore=131 [2 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "depco-power", n: 2024, model: "WP10D200E201", line: "| Cylinder | 4 | Cooling system | Water", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[depco-power n2024] nguồn tự mâu thuẫn hình học: 4 xi lanh × 126 × 130 = 6.484 L, ghi 9.726 L; nếu nhận 2 NCC: ô lệch cyl 4→6; giá trị đúng theo cyl=6 [4 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "genlitec", n: 117, model: "4Z2.3-G21", line: "| Bore x Stroke | 85 x 110 mm", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[genlitec n117] nguồn tự mâu thuẫn hình học: 4 xi lanh × 85 × 110 = 2.497 L, ghi 2.3 L; nếu nhận 2 NCC: ô lệch stroke 110→100; giá trị đúng theo stroke=100 [2 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "genlitec", n: 1010, model: "4Z2.3-G21", line: "| Bore x Stroke (mm) | 85 x110", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[genlitec n1010] nguồn tự mâu thuẫn hình học: 4 xi lanh × 85 × 110 = 2.497 L, ghi 2.3 L; nếu nhận 2 NCC: ô lệch stroke 110→100; giá trị đúng theo stroke=100 [2 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "hanyang-weifang", n: 125, model: "SC12E420D2", line: "| HY-250 | SC12E420D2 | 280 | 308 | 6 | 128*135 | 11.8 | 195 | 3100*1150*1750 | 2600 | T2", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[hanyang-weifang n125] nguồn tự mâu thuẫn hình học: 6 xi lanh × 128 × 135 = 10.423 L, ghi 11.8 L; nếu nhận 2 NCC: ô lệch stroke 135→153; giá trị đúng theo stroke=153 [2 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "hanyang-weifang", n: 107, model: "YC4A100Z-D25", line: "| HY-64 | YC4A100Z-D25 | 70 | 77 | 4 | 108*115 | 4.84 | 213 | 2300*900*1500 | 1200 | T2", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[hanyang-weifang n107] nguồn tự mâu thuẫn hình học: 4 xi lanh × 108 × 115 = 4.214 L, ghi 4.84 L; nếu nhận 2 NCC: ô lệch stroke 115→132; giá trị đúng theo stroke=132 [2 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "hanyang-weifang", n: 107, model: "YC4D155-D31", line: "| HY-100 | YC4D155-D31 | 103 | 113 | 4 | 108*115 | 4.84 | 210 | 2300*850*1500 | 1150 | T3", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[hanyang-weifang n107] nguồn tự mâu thuẫn hình học: 4 xi lanh × 108 × 115 = 4.214 L, ghi 4.84 L; nếu nhận 2 NCC: ô lệch disp 4.84→4.21; giá trị đúng theo disp=4.21 [5 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "huatai-yangzhou", n: 102, model: "TD226B-3D", line: "| 40GF | 40 | TD226B-3D | 3L | 105/120 | 4.16 | 11 | 650 | 1650*700*1290", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[huatai-yangzhou n102] nguồn tự mâu thuẫn hình học: 3 xi lanh × 105 × 120 = 3.117 L, ghi 4.16 L; nếu nhận 2 NCC: ô lệch disp 4.16→3.114; giá trị đúng theo disp=3.114 [6 NCC]: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "jet-power", n: 127, model: "S6R2-PTA-C", line: "| M-715 | 715 | 572 | 650 | 520 | S6R2-PTA-C/575KW | 6L | 170×120 | 29.96 | 124L/h | Electronic | 14.1 | HCI544F/570KVA | 3650*1600*1900 | 5620 | 4600*2000*2250 | 6620", act: "dropspec", keys: ["bore"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[jet-power n127] nguồn tự mâu thuẫn hình học: 6 xi lanh × 170 × 120 = 16.343 L, ghi 29.96 L; nếu nhận 2 NCC: ô lệch stroke 120→220; giá trị đúng theo stroke=220 [2 NCC]: bỏ riêng đường kính × hành trình, giữ dòng, không ghi số thay" },
    { supplierId: "mingbang-mbkl", n: 126, model: "1006TAG", line: "| 15 | MB-P108 | 135 | 108 | 150 | 120 | 1006TAG | 4 | 6.0 | 100*127 | 208 | 3000×1200×1740", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[mingbang-mbkl n126] nguồn tự mâu thuẫn hình học: 4 xi lanh × 100 × 127 = 3.99 L, ghi 6 L; nếu nhận 2 NCC: ô lệch cyl 4→6; giá trị đúng theo cyl=6 [3 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "yunding-jiangsu", n: 2006, model: "YC6B180L-D20", line: "| YDY-120GF | 120 | 150 | 216 | YC6B180L-D20 | 4 | 108*125 | 6.87 | 21 | 198 | 2350*950*1420 | 1450", act: "dropspec", keys: ["cyl"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[yunding-jiangsu n2006] nguồn tự mâu thuẫn hình học: 4 xi lanh × 108 × 125 = 4.58 L, ghi 6.87 L; nếu nhận 2 NCC: ô lệch cyl 4→6; giá trị đúng theo cyl=6 [21 NCC]: bỏ riêng số xi lanh, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 162, model: "16M55D2750E310", line: "| ZCDL-W2500 | / | 2500 | 4500A | 16M55D2750E310 | 16 | 159*159 | 72L | 200g/kw.h | 6900×2900×3800 | 18900kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[zhengchi-power n162] nguồn tự mâu thuẫn hình học: 16 xi lanh × 159 × 159 = 50.513 L, ghi 72 L; nếu nhận 2 NCC: ô lệch bore 159→180, stroke 159→215, disp 72→87.5; giá trị đúng theo bore=180 [2 NCC]; stroke=215 [2 NCC]; disp=87.5 [3 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 162, model: "16M55D3300E310", line: "| ZCDL-W3000 | 2600 | 3000 | 5400A | 16M55D3300E310 | 16 | 159*159 | 72L | 200g/kw.h | 6900×2900×3800 | 18900kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[zhengchi-power n162] nguồn tự mâu thuẫn hình học: 16 xi lanh × 159 × 159 = 50.513 L, ghi 72 L; nếu nhận 2 NCC: ô lệch bore 159→180, stroke 159→215, disp 72→87.5; giá trị đúng theo bore=180 [2 NCC]; stroke=215 [2 NCC]; disp=87.5 [3 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 162, model: "16M55D3600E310", line: "| ZCDL-W3300 | 3000 | 3300 | 5940A | 16M55D3600E310 | 16 | 159*159 | 72L | 200g/kw.h | 6900×2900×3800 | 18900kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[zhengchi-power n162] nguồn tự mâu thuẫn hình học: 16 xi lanh × 159 × 159 = 50.513 L, ghi 72 L; nếu nhận 2 NCC: ô lệch bore 159→180, stroke 159→215, disp 72→87.5; giá trị đúng theo bore=180 [2 NCC]; stroke=215 [2 NCC]; disp=87.5 [3 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 162, model: "20M33D2020E310", line: "| ZCDL-W1800 | 1600 | 1800 | 3240A | 20M33D2020E310 | 20 | 159*159 | 68L | 193g/kw.h | 6400×2800×3700 | 16200kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["bore","disp"], khoa: "Khoa 24/11/2026 (nhận căn cứ 2 NCC)", why: "[zhengchi-power n162] nguồn tự mâu thuẫn hình học: 20 xi lanh × 159 × 159 = 63.141 L, ghi 68 L; nếu nhận 2 NCC: ô lệch bore 159→150, stroke 159→185, disp 68→65.4; giá trị đúng theo bore=150 [2 NCC]; stroke=185 [2 NCC]; disp=65.4 [3 NCC]: bỏ riêng đường kính × hành trình và dung tích, giữ dòng, không ghi số thay" },
    // bo-o-lech-4 (Khoa 24/11/2026 duyệt thêm): 4 ca LOẠI 4 dung tích sai hình học, không có tờ hãng hay ≥3 NCC khác để lấy số đúng: bỏ riêng ô dung tích (disp), không ghi số thay; test `suppliers/bo-o-lech-4.test.mjs`.
    { supplierId: "kangwo-guangdong", n: 110, model: "S175M", line: "| GKW-3GF | 3 | 3.75 | 5.4 | S175M | 1 | 75/80 | 1.2 | 210 | 1000*480*800 | 300", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[kangwo-guangdong n110] nguồn tự mâu thuẫn hình học: 1 xi lanh × 75 × 80 = 0.353 L, ghi 1.2 L; không có tờ hãng hay ≥3 NCC khác cùng giá trị: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "kangwo-guangdong", n: 110, model: "S180M", line: "| GKW-5GF | 5 | 6.25 | 9 | S180M | 1 | 80/80 | 1.2 | 210 | 1100*600*800 | 300", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[kangwo-guangdong n110] nguồn tự mâu thuẫn hình học: 1 xi lanh × 80 × 80 = 0.402 L, ghi 1.2 L; không có tờ hãng hay ≥3 NCC khác cùng giá trị: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "zhengchi-power", n: 162, model: "12M33D1450E310", line: "| ZCDL-W1320 | 1200 | 1320 | 2376A | 12M33D1450E310 | 12 | 159*159 | 50L | g/kw.h | 5900*2270*2500 | 12000kg | 220/380 | 50Hz | 三相四线 | 详细参数", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[zhengchi-power n162] nguồn tự mâu thuẫn hình học: 12 xi lanh × 159 × 159 = 37.885 L, ghi 50 L; không có tờ hãng hay ≥3 NCC khác cùng giá trị: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    { supplierId: "taihai-taizhou", n: 108, model: "6135AD-3", line: "| TH-100GF | 100 | 125 | 180 | 6135AD-3 | 6 | 135*150 | 8.6 | 28 | 226 | 2600*900*1600 | 2200", act: "dropspec", keys: ["disp"], khoa: "Khoa 24/11/2026", why: "[taihai-taizhou n108] nguồn tự mâu thuẫn hình học: 6 xi lanh × 135 × 150 = 12.882 L, ghi 8.6 L; không có tờ hãng hay ≥3 NCC khác cùng giá trị: bỏ riêng dung tích, giữ dòng, không ghi số thay" },
    // ngoai-le-1006-182 (Khoa 25/11/2026: "không sửa rule, ngoại lệ việc này để là 18,2"): weiman-fujian n111 ghi tỉ số nén "18·2 :1"
    // (dấu chấm thập phân gõ thành dấu giữa "·"; các dòng 1104C-44TAG1 / TAG2 khác của chính trang ghi "18.2:1" / "18.2 :1"). Chỉ đổi dấu
    // "·" thành "." của hai ô này; `comprFig` KHÔNG đổi, không có luật chung nhận "·". Test: `suppliers/ngoai-le-1006-182.test.mjs`.
    ...[["| 64 | 80 | 70 | 88 | 1104C-44TAG1 | 72 | 79 | 211 | 18.6 | 4×105×127 | 4.41 | 18·2 :1 | TC | More data", "1104C-44TAG1"],
      ["| WT-P110 | 80 | 100 | 88 | 110 | 1104C-44TAG2 | 90 | 100 | 205 | 22.6 | 4×105×127 | 4.41 | 18·2 :1 | TC | More data", "1104C-44TAG2"]].map(([line, model]) => (
      { supplierId: "weiman-fujian", n: 111, model, line, act: "fixspec", khoa: "Khoa 25/11/2026", why: "nguồn ghi tỉ số nén \"18·2 :1\": đọc là 18,2 (chỉ đổi dấu \"·\" thành dấu thập phân; dòng khác của cùng trang ghi 18.2:1), ngoại lệ riêng hai ô này, không đổi luật đọc tỉ số nén",
        fixes: [{ key: "compr", from: "18·2 :1", to: "18.2 :1", why: "ô nguồn \"18·2 :1\" đọc là 18,2 (Khoa 25/11/2026, ngoại lệ riêng hai ô weiman-fujian n111)", src: "ô nguồn weiman-fujian n111; dòng 1104C-44TAG1 / TAG2 khác của cùng trang ghi 18.2:1" }] })),
    // googol-7-o (K4, Khoa chốt 30/11/2026): 7 tổ máy googol còn lại (`gensetsOf`) lấy `weight` từ cột "Weight (kg)" của bảng ĐỘNG CƠ
    // (khối lượng động cơ, không phải tổ máy), cùng kiểu 11 dòng googol ở khối gia-tri-sai trên: `dropspec` khỏi khối lượng tổ máy,
    // danh sách tường minh khớp dòng nguyên văn, không là luật cho cột "Weight" của NCC khác. Test `suppliers/googol-7-o.test.mjs`.
    ...[[109, "QTA20V-EG2950D", "| QTA20V-EG2950D | 2950 | 2680 | 2640/3300 | 2400/3000 | V20 | 107.5 | 7800 | 603", "7800"],
      [111, "QTA16V-EG2220C", "| QTA16V-EG2220C | 2220 | 2000 | 2000/2500 | 1800/2250 | V16 | 86.00 | 6400 | 446", "6400"],
      [111, "QTA16V-EG2440C", "| QTA16V-EG2440C | 2440 | 2220 | 2200/2750 | 2000/2500 | V16 | 86.00 | 6400 | 496", "6400"],
      [113, "QTA12V-EG1850C", "| QTA12V-EG1850C | 1850 | 1680 | 1650/2063 | 1500/1875 | V12 | 64.5 | 5200 | 376", "5200"],
      [113, "QTA12V-EG1990C", "| QTA12V-EG1990C | 1990 | 1810 | 1800/2250 | 1640/2050 | V12 | 64.5 | 5200 | 410", "5200"],
      [115, "QTA10V-EG1490C", "| QTA10V-EG1490C | 1490 | 1345 | 1320/1650 | 1200/1500 | V10 | 53.8 | 4732 | 302", "4732"],
      [115, "QTA10V-EG1670C", "| QTA10V-EG1670C | 1670 | 1520 | 1500/1875 | 1350/1688 | V10 | 53.8 | 4732 | 344", "4732"]].map(([n, genset, line, from]) => (
      { supplierId: "googol", n, genset, line, act: "dropspec", keys: ["weight"], from, khoa: "Khoa chốt 30/11/2026", why: `[googol n${n}] cột "Weight (kg)" là khối lượng ĐỘNG CƠ (Khoa chốt 30/11/2026, K4), không phải tổ máy; bộ trường chưa có khối lượng động cơ nên bỏ khỏi khối lượng tổ máy` })),
    // dropspec-cyl (lượt riêng sau #1293, chủ dự án duyệt 01/12/2026): DÒNG NGUỒN ghi SAI số xi lanh. Chỉ bỏ ô xi lanh của đúng dòng, giữ mọi số khác.
    // Luật căn cứ: bỏ khi (A) NCC khác ghi số khác cho ĐÚNG mã model (không gộp mã gần giống) hoặc (B) dòng tự mâu thuẫn mà số đúng làm khớp.
    // Khớp theo dòng nguồn nguyên văn (nguồn đổi chữ thì hết hiệu lực). Báo cáo: dieu-phoi nghiem-thu/dropspec-cyl.md.
    ...[["A", "depco-power", 2358, "g:DPK-DDE-510", "| Cylinder | 6 | Cooling system | Water-cooling",
        "dòng ghi 6 xi lanh nhưng cùng bảng ghi Arrangement V8 và 132 × 145 × 8 = 15.87 L = dung tích ghi; BF8M1015CP-LA G1A ở huatai n104, liangzi n113, world-power n103 ghi 8"],
      ["A", "depco-power", 2302, "g:DPK-DFAW-130", "| Cylinder | 4 | Cooling system | Water-cooling",
        "dòng ghi 4 xi lanh nhưng cùng bảng ghi Arrangement 6L; CA6DF2D-16D ở waeta-fujian n112 ghi 6 xi lanh / 6.55 L (110 × 115 × 6)"],
      ["A", "yunding-jiangsu", 2008, "g:YDW-132GF", "| YDW-132GF | 132 | 165 | 237.6 | WP6D152E310 | 9 | 105*130 | 6.75 | 16 | 195 | 2420*930*1550 | 1500",
        "dòng ghi 9 xi lanh; 105 × 130 × 6 = 6.75 L = dung tích ghi; WP6D152E310 ở hanyang-weifang n113 và fukangsi-yangzhou n2004 ghi 6"],
      ["A", "victory-generator", 114, "g:V64F", "| V64F | 50 | 58 | 73 | 64 | 80 | WP4D100E200 | 227 | 6 | 105 | 120 | 6.25 | 10.25 | 16.8 | 24 V | 1950 x 1000 x 1450 | 1200",
        "khối ô \"6 | 105 | 120\" chép từ dòng khác (web/catalog.js DISP_285_TABLES victory); WP4D100E200 ở 14 NCC khác (huipu, jianghao, yunding, kangwo, ...) ghi 4"],
      ["A", "victory-generator", 114, "g:V75F", "| V75F | 50 | 68 | 85 | 75 | 93 | WP4D100E200 | 227 | 6 | 105 | 120 | 6.25 | 10.25 | 16.8 | 24 V | 1950 x 1000 x 1450 | 1200",
        "khối ô \"6 | 105 | 120\" chép từ dòng khác; WP4D100E200 ở 14 NCC khác ghi 4"],
      ["A", "victory-generator", 114, "g:V88F", "| V88F | 50 | 80 | 100 | 88 | 110 | WP4D100E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1200",
        "khối ô \"6 | 105 | 120\" chép từ dòng khác; WP4D100E200 ở 14 NCC khác ghi 4"],
      ["A", "victory-generator", 114, "g:V88F", "| V88F | 60 | 80 | 100 | 88 | 110 | WP4D100E201 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1450",
        "khối ô \"6 | 105 | 120\" chép từ dòng khác; WP4D100E201 ở jianghao-genset n109 ghi 4"],
      ["A", "victory-generator", 114, "g:V100F", "| V100F | 50 | 90 | 113 | 100 | 125 | WP4D118E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1450",
        "khối ô \"6 | 105 | 120\" chép từ dòng khác; WP4D118E200 ở haifeng-taizhou n2010 ghi 4"],
      ["A", "victory-generator", 114, "g:V110F", "| V110F | 60 | 100 | 125 | 110 | 138 | WP4D118E201 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2300 x 1000 x 1600 | 1450",
        "khối ô \"6 | 105 | 120\" chép từ dòng khác; WP4D118E201 ở jianghao-genset n109 ghi 4"],
      ["B", "genlitec", 145, "m:V1505-E2BG-CHN", "| Cylinder Number | 3",
        "dòng tự mâu thuẫn: 78 × 78.4 × 3 = 1.12 L nhưng ghi 1.498 L = 78 × 78.4 × 4 (khớp đến chữ số thứ 4), không dòng nào khác của dòng nói 3 xi lanh; cùng bảng ghi \"Rated Power 11.1KW\" và dung tích 1.498 L; chủ dự án quyết GIỮ mục này 01/12/2026"]
    ].map(([group, supplierId, n, who, line, why]) => ({ supplierId, n, [who[0] === "g" ? "genset" : "model"]: who.slice(2), line, act: "dropspec", keys: ["cyl"],
      khoa: "chủ dự án duyệt 01/12/2026 (dropspec-cyl)", group, why: `[${group}] ${why}: bỏ riêng số xi lanh, giữ dòng, không ghi số thay` })),
    // soát #1361 N2 (điều phối 08/12/2026, luật Khoa 07/12/2026 "tờ hãng đủ để dropspec bỏ ô sai, không fixspec"): trang tổ máy GFE55BSC
    // ghi đầu phát S1L2-R1 "| Phase / Poles | 3-Phase / 4-Pole", còn tờ Stamford S1L2-R1 (stamford-avk-china n1085, bản đăng lại nguyên vẹn
    // gfe-power n1040) ghi "| 50 | Series (V) | 230 …" và "Single Phase Efficiency Curves": bỏ RIÊNG số pha của đầu phát (`altPhase`);
    // số pha của TỔ MÁY (`phase`) giữ (trường của phần khác, tờ đầu phát không nói về tổ máy). Test `to-hang-n1-n3.test.mjs`.
    { supplierId: "gfe-power", n: 1038, genset: "GFE55BSC", line: "| Phase / Poles | 3-Phase / 4-Pole", act: "dropspec", keys: ["altPhase"], khoa: "Khoa 07/12/2026 (luật tờ hãng; điều phối 08/12/2026, soát #1361 N2)",
      why: "[gfe-power n1038 S1L2-R1] tờ hãng S1L2-R1 (stamford-avk-china n1085; gfe-power n1040 \"Single Phase Efficiency Curves\") là đầu phát MỘT pha, trang tổ máy ghi 3-Phase: bỏ riêng số pha của đầu phát, không ghi số thay" },
  ];
  // dong-nghi-sai (chủ dự án quyết 01/12/2026, báo cáo `dieu-phoi\nghiem-thu\dong-nghi-sai.md` + `.tsv`, Q2 / Q4 / Q6 / Q7 / Q8;
  // test `suppliers/dong-nghi-sai.test.mjs`, báo cáo `sua-dong-nghi-sai.md`): block of its own, applied after ROW_EXCEPTIONS and
  // DISP_EXCEPTIONS with the same matching (NCC + n + genset / model + a line of the source word for word). Not a rule.
  // Left as the source has it, on purpose (a row that contradicts itself with no cell known to be the wrong one): depco n2165 /
  // n2166 4D35ZD (Q1), depco n2595 S8000AM1.S550 (Q3), huipu n101 HP425D / HP441D (Q5).
  const DONG_NGHI_SAI = (() => {
    const K = "chủ dự án 01/12/2026";
    const dep = (n, genset, model, bore, stroke, keys, why) => ({ supplierId: "depco-power", n, genset, line: `| Cylider arrangemant | IN-LINE | Bore and Stroke(mm) | ${bore} X ${stroke}`, act: "dropspec", keys, khoa: K, why: `[depco-power n${n} ${model}] ${why}: bỏ riêng ${[keys.includes("cyl") && "số xi lanh", keys.includes("bore") && "đường kính × hành trình"].filter(Boolean).join(" và ")}, giữ dòng` });
    const drop = (supplierId, n, who, line, keys, why) => ({ supplierId, n, [who[0] === "g" ? "genset" : "model"]: who.slice(2), line, act: "dropspec", keys, khoa: K, why: `[${supplierId} n${n}] ${why}` });
    const mb = (line, keys, why) => ({ supplierId: "mingbang-mbkl", n: 125, genset: line.split("|")[2].trim(), line, act: "dropspec", keys, khoa: `${K} (Q4)`, why: `[mingbang-mbkl n125] ${why}` });
    const mbBore = "nguồn ghi 105*127 / 100*127 (4 xi lanh, 3,3–6,0 L) cho Volvo Penta 6 xi lanh 12,8–16,1 L; cyl và disp của dòng đã bỏ (quyết định 20/11/2026), đường kính × hành trình cùng khối số sai: bỏ riêng đường kính × hành trình";
    const dn = "nguồn ghi 110 X 115 × 6 = 6,56 L nhưng dung tích 7,13 L (uleengen n135 / n138 ghi 110*125, 6 xi lanh, 7.13 L cho CA6DF2-21D): hành trình 115 là số chép xuống cột của cả khối depco n2299–n2303";
    const honto = (supplierId, n, genset, line, from, to) => ({ supplierId, n, genset, line, act: "fixspec", khoa: `${K} (Q7)`,
      why: `nguồn ghi ${from} cho Perkins 1104C-44TAG1 (4 xi lanh, 4,4 L): 105×127×4 = 4,40 L và 4 NCC khác ghi 105×127 cho đúng mã: sửa thành ${to}`,
      fixes: [{ key: "bore", from, to, why: "1104C-44TAG1: 105×127×4 = 4,40 L khớp 4.4 của dòng; hanyang-weifang n101, mingbang-mbkl n126, weiman-fujian n111, yingtai-jiangsu n104 ghi 105*127 / 105×127 / 105x127 cho đúng mã, không NCC nào ngoài ba bảng chép nhau (honto n101, jianghao n101, kangwo n104) ghi 100×127", src: "suppliers/cn: hanyang-weifang n101 '| HY-64 | 1104C-44TAG1 | 72 | 79 | 4 | 105*127 | 4.4', mingbang-mbkl n126 '| 13 | MB-P64 | 80 | 64 | 88 | 70 | 1104C-44TAG1 | 4 | 4.4 | 105*127', weiman-fujian n111, yingtai-jiangsu n104 '| 1104C-44TAG1 | 4 | 105x127 | 4.4'" }] });
    const vp = ["| TPD86V6 | 86 | 69 | 95 | 75 | TAD530GE | 2080×940×1550 | 1290", "| TPD105V6 | 105 | 84 | 115 | 92 | TAD531GE | 2080×940×1550 | 1350",
      "| TPD131V6-1 | 131 | 105 | 144 | 116 | TAD532GE | 2080×940×1550 | 1350", "| TPD131V6-2 | 131 | 105 | 144 | 116 | TAD730GE | 2410×930×1550 | 1720",
      "| TPD160V6 | 160 | 128 | 176 | 140 | TAD731GE | 2410×930×1550 | 1760", "| TPD198V6 | 198 | 159 | 218 | 175 | TAG732GE | 2410×930×1550 | 1760",
      "| TPD224V6 | 224 | 179 | 246 | 197 | TAD733GE | 2600×1050×1670 | 1800", "| TPD258V6 | 258 | 207 | 285 | 228 | TAD734GE | 2650×1120×1670 | 2000",
      "| TPD340V6 | 340 | 273 | 375 | 300 | TAD1341GE | 2950×1120×1788 | 2500", "| TPD400V6 | 400 | 321 | 440 | 353 | TAD1342GE | 3130×1120×1850 | 2900",
      "| TPD410V6 | 410 | 328 | 451 | 360 | TAD1343GE | 3130×1120×1788 | 3050", "| TPD455V6 | 455 | 364 | 500 | 400 | TAD1344GE | 3130×1120×1788 | 3100",
      "| TPD460V6 | 460 | 368 | 506 | 404 | TAD1345GE | 3205×1120×1850 | 3300", "| TPD505V6 | 505 | 404 | 555 | 444 | TAD1640GE | 3300×1275×2050 | 3700",
      "| TPD570V6 | 570 | 456 | 627 | 501 | TAD1641GE | 3300×1275×2050 | 3700", "| TPD625V6 | 625 | 500 | 688 | 550 | TAD1642GE | 3300×1275×2050 | 3880",
      "| TPD688V6 | 688 | 550 | 756 | 605 | TWD1643GE | 3410×1400×2100 | 4400"];
    return [
      // Q4 / depco / haifeng / huipu / yunding / kangwo: `dropspec` of the figure that contradicts the row itself (A, B groups of the report).
      dep(2574, "DPK-DX-28", "A495BD", "90", "105", ["bore"], "90 X 105 × 4 = 2,67 L nhưng dung tích 2,98 L; depco n2169 (cùng NCC, cùng mã) ghi 95 X 105, 4 xi lanh, 2,98 L"),
      dep(2300, "DPK-DFAW-180", "CA6DF2-21D", "110", "115", ["bore"], dn),
      dep(2303, "DPK-DFAW-120", "CA4DF2-14D", "110", "115", ["bore"], "nguồn ghi 110 X 115 × 4 = 4,38 L nhưng dung tích 4,75 L (uleengen n135 / n138 ghi 110*125, 4 xi lanh, 4.75 L cho CA4DF2-14D): hành trình 115 là số chép xuống cột của cả khối depco n2299–n2303"),
      dep(2301, "DPK-DFAW-150", "CA6DF2-18D", "110", "115", ["cyl", "bore"], `${dn}; ô Cylinder ghi 4 cho động cơ 6 xi lanh (dung tích 7,13 L)`),
      // n2302 giữ bore: 110 × 115 × 6 = 6,557 L khớp hai NCC khác cho đúng mã, chỉ uleengen ghi 110*125 / 7.13 → không biết ô nào sai.
      dep(2302, "DPK-DFAW-130", "CA6DF2D-16D", "110", "115", ["cyl"], "ô Cylinder ghi 4 cho CA6DF2D-16D (6 xi lanh: waeta-fujian n112 ghi 6 L, 6.55; uleengen n135 / n138 ghi 6). Đường kính × hành trình 110 X 115 để lại: × 6 = 6,56 L khớp waeta-fujian 6.55 và mecca-power n112 6.560, chỉ uleengen ghi 110*125 / 7.13 L cho đúng mã nên không biết ô nào sai"),
      dep(2299, "DPK-DFAW-227", "CA6DL1-27D", "110", "115", ["bore"], "nguồn ghi 110 X 115 × 6 = 6,56 L nhưng dung tích 7,13 L (uleengen n135 / n138 ghi 110*135, 6 xi lanh, 7.7 L cho đúng mã): hành trình 115 là số chép xuống cột của cả khối depco n2299–n2303"),
      dep(2312, "DPK-DFAW-44", "4DW92-45D-HMS20W", "102", "118", ["bore"], "nguồn ghi 102 X 118 × 4 = 3,86 L nhưng dung tích 2,54 L (đường kính × hành trình chép từ nhóm 4DX2x)"),
      dep(2383, "DPK-DB-1000", "8M33G800/6", "150", "150", ["bore"], "nguồn ghi 150 X 150 × 8 = 21,2 L nhưng dung tích 31,8 L (weichai-power n132 / weichai-heavy-machinery n118 ghi 150×185, 8 xi lanh)"),
      dep(2407, "DPK-DB-1000", "8M33G1000/5", "150", "150", ["bore"], "nguồn ghi 150 X 150 × 8 = 21,2 L nhưng dung tích 31,8 L (weichai-power n132 / weichai-heavy-machinery n118 ghi 150×185, 8 xi lanh cho đúng mã)"),
      drop("haifeng-taizhou", 2010, "g:HF-30GF", "| HF-30GF | 37.5 | 30 | WP2.3D36E200 | 4L | 102/118 | 2.3 | 235 | 1600*650*1180 | 800", ["bore"], "nguồn ghi 102/118 × 4 = 3,86 L nhưng dung tích 2,3 L: bỏ riêng đường kính × hành trình"),
      drop("haifeng-taizhou", 2010, "g:HF-50GF", "| HF-50GF | 62.5 | 50 | WP2.3D58E200 | 4L | 105/118 | 2.3 | 210 | 2000*800*1600 | 1050", ["bore"], "nguồn ghi 105/118 × 4 = 4,09 L nhưng dung tích 2,3 L: bỏ riêng đường kính × hành trình"),
      // Q6: 4L, 105/130 = 4,50 L, dung tích ghi 6,75 L (số của hàng HF-125GF 6L kề trên); không bỏ xi lanh.
      drop("haifeng-taizhou", 2010, "g:HF-100GF", "| HF-100GF | 125 | 100 | WP4D118E200 | 4L | 105/130 | 6.75 | 200 | 2350*900*1800 | 1640", ["disp"], "(Q6) nguồn ghi 4L, 105/130 (= 4,50 L) và 6,75 L (= số của 6 xi lanh): chỉ bỏ dung tích, giữ xi lanh và đường kính × hành trình"),
      drop("yunding-jiangsu", 2007, "g:YDS-64GF", "| YDS-64GF | 64 | 80 | 115.2 | 4ZTAA3.5-G31 | 4 | 98*105 | 3.5 | 7 | 217 | 1700*600*1200 | 800", ["bore"], "nguồn ghi 98*105 × 4 = 3,17 L nhưng dung tích 3,5 L: bỏ riêng đường kính × hành trình"),
      // Q2: huipu OSK60G21 159*159 × 16 = 50,5 L, ghi 60,2 L (cùng bảng G3 / G4 ghi 159*190); không fixspec thành 159*190.
      drop("huipu-power", 103, "g:HP-C2000", "| HP-C2000 | 1700 | 2000 | OSK60G21 | 16 | 159*159 | 60.2 | 412 | 420 | 378.5 | 6175*2286*2537 | 16210", ["bore"], "(Q2) nguồn ghi 159*159 × 16 = 50,5 L nhưng dung tích 60,2 L; không NCC nào khác ghi đúng mã OSK60G21: bỏ riêng đường kính × hành trình, không sửa thành 159*190"),
      // kangwo n110: cột dung tích lặp 1.63 (S195M 0,82 L, S1100M 0,90 L, S1110M 1,09 L theo hình học).
      drop("kangwo-guangdong", 110, "g:GKW-8GF", "| GKW-8GF | 8 | 10 | 14.4 | S195M | 1 | 95/115 | 1.63 | 265.2 | 1150*650*900 | 330", ["disp"], "cột dung tích ghi 1.63 lặp cho ba động cơ: 95/115 × 1 = 0,82 L: bỏ riêng dung tích"),
      drop("kangwo-guangdong", 110, "g:GKW-10GF", "| GKW-10GF | 10 | 12.5 | 18 | S1100M | 1 | 100/115 | 1.63 | 265.2 | 1200*650*900 | 340", ["disp"], "cột dung tích ghi 1.63 lặp cho ba động cơ: 100/115 × 1 = 0,90 L: bỏ riêng dung tích"),
      drop("kangwo-guangdong", 110, "g:GKW-12GF", "| GKW-12GF | 12 | 15 | 21.6 | S1110M | 1 | 110/115 | 1.63 | 265.2 | 1200*650*900 | 350", ["disp"], "cột dung tích ghi 1.63 lặp cho ba động cơ: 110/115 × 1 = 1,09 L: bỏ riêng dung tích"),
      // Q4 mingbang n125: MB-V150 (TAG732GE, 3 xi lanh theo 3,3 L nhưng 4 ô) bỏ cyl + disp + bore; hàng 8–15 bỏ bore (cyl / disp đã bỏ 20/11/2026).
      mb("| 5 | MB-V150 | 188 | 150 | 206 | 165 | TAG732GE | 4 | 3.3 | 105*127 | 37.7 | 3300×1400×1940", ["cyl", "disp", "bore"], "nguồn ghi 4 xi lanh, 3,3 L (= 3 xi lanh × 105*127) cho Volvo Penta TAG732GE: bỏ xi lanh, dung tích, đường kính × hành trình"),
      mb("| 8 | MB-V252 | 315 | 252 | 347 | 277 | TAD1341GE | 4 | 3.3 | 105*127 | 61.7 | 4000×1800×2300", ["bore"], mbBore),
      mb("| 9 | MB-V280 | 350 | 280 | 385 | 308 | TAD1342GE | 4 | 3.3 | 105*127 | 76.9 | 4000×1800×2300", ["bore"], mbBore),
      mb("| 10 | MB-V300 | 375 | 300 | 413 | 330 | TAD1343GE | 4 | 4.4 | 105*127 | 69.9 | 4000×1800×2300", ["bore"], mbBore),
      mb("| 11 | MB-V320 | 400 | 320 | 440 | 352 | TAD1344GE | 4 | 4.4 | 105*127 | 76.9 | 4300×2100×2500", ["bore"], mbBore),
      mb("| 12 | MB-V360 | 450 | 360 | 495 | 396 | TAD1345GE | 4 | 4.4 | 105*127 | 93.2 | 4300×2100×2500", ["bore"], mbBore),
      mb("| 13 | MB-V400 | 500 | 400 | 550 | 440 | TAD1641GE | 4 | 4.4 | 105*127 | 91.9 | 4500×2100×2600", ["bore"], mbBore),
      mb("| 14 | MB-V480 | 600 | 480 | 660 | 528 | TAD1642GE | 4 | 4.4 | 105*127 | 118.4 | 4700×2100×2600", ["bore"], mbBore),
      mb("| 15 | MB-V500 | 625 | 500 | 688 | 550 | TWD1643GE | 4 | 6.0 | 100*127 | 69.9 | 4700×2100×2600", ["bore"], mbBore),
      // Q7 aosif QSK38-G29 / G31: 159x159 × 12 = 37,88 L khớp 37,7 / 38 L; ô xi lanh ghi 16. Chỉ tide-power và voltgent (2 NCC khác) ghi 12 cho
      // đúng mã G31, không đủ ≥ 3 để `fixspec` → `dropspec` xi lanh cả ba dòng.
      drop("aosif", 1058, "m:QSK38-G29", "| No. of cylinder | 16", ["cyl"], "(Q7) nguồn ghi 16 xi lanh, 159x159 (= 12 xi lanh 37,88 L khớp 37.7 L): bỏ riêng số xi lanh"),
      drop("aosif", 102, "g:AC1400", "| AC1400 | 1273/1018 | 1400/1120 | QSK38-G29 | 273 | 16V | 38 |", ["cyl"], "(Q7) nguồn ghi 16V cho QSK38-G29 dung tích 38 L (= 12 xi lanh × 159 × 159): bỏ riêng số xi lanh"),
      drop("aosif", 1060, "m:QSK38-G31", "| No. of cylinder | 16", ["cyl"], "(Q7) nguồn ghi 16 xi lanh, 159x159, 37.7L (= 12 xi lanh): chỉ 2 NCC khác (tide-power n2001 '12V/TCW', voltgent n1029 '12-V') ghi 12 cho đúng mã, không đủ 3 để sửa: bỏ riêng số xi lanh"),
      // Q7 fixspec: honto BC-64GF / jianghao JHP-64GF 1104C-44TAG1, 100×127 → 105×127 (4 NCC khác ghi đúng mã). kangwo n104 đã có dropspec bore (N1b).
      honto("honto-power", 101, "BC-64GF", "| BC-64GF | 64 | 80 | 115.2 | 1104C-44TAG1 | 4 | 100×127 | 4.4 | 205 | 2480×760×1600 | 1250", "100×127", "105×127"),
      honto("jianghao-genset", 101, "JHP-64GF", "| JHP-64GF | 64 | 80 | 115.2 | 1104C-44TAG1 | 4 | 100*127 | 4.4 | 205 | 2480*760*1600 | 1250 | Click", "100*127", "105*127"),
      // Q8 vantek-jiangsu n105: 17 hàng mã Volvo Penta trong bảng có tên trang "玉柴发电机组-…": hãng "Yuchai" lấy từ tên trang, không từ dòng.
      ...vp.map((line) => ({ supplierId: "vantek-jiangsu", n: 105, genset: line.split("|")[1].trim(), line, act: "dropmake", via: "tên trang", khoa: `${K} (Q8)`,
        why: `[vantek-jiangsu n105] hãng Yuchai lấy từ tên trang "玉柴发电机组-…", dòng ghi mã Volvo Penta ${line.split("|")[6].trim()} (≥ 8 NCC khác ghi Volvo Penta): bỏ hãng "tên trang" của dòng, không đoán hãng` })),
    ];
  })();
  // sua-gia-tri-sai-67 (Khoa duyệt 02/12/2026 "1,2,3,4: có"; test `suppliers/sua-gia-tri-sai-67.test.mjs`, báo cáo `dieu-phoi\nghiem-thu\gia-tri-sai-67.md` +
  // `sua-gia-tri-sai-67.md`): 15 `fixspec` TƯỜNG MINH của depco (cùng cách khớp như `DONG_NGHI_SAI`: NCC + n + model tổ máy + dòng nguyên văn). Mỗi ô đã đối
  // chiếu: hình học bore × stroke × xi lanh = dung tích CỦA CHÍNH dòng (0 – 0,2 %), và (a) 3 ca tờ hãng / ≥ 2 NCC khác (Q1), hoặc (b) 12 ca "trang chị em":
  // Khoa CHO dùng trang khác của CHÍNH depco làm căn cứ thứ hai khi có thêm 1 NCC khác ghi cùng số (10 ca), riêng 4D35ZD ×2 chỉ có trang chị em depco
  // (không NCC khác ghi mã, báo cáo Q2 đã nêu rõ). Luật chung "≥ 2 NCC khác" KHÔNG đổi: đây là danh sách từng ca, không là luật.
  const SUA_GIA_TRI_SAI_67 = (() => {
    const K = "Khoa 02/12/2026 (sua-gia-tri-sai-67)";
    const bore = (n, genset, model, from, to, basis, src) => ({ supplierId: "depco-power", n, genset, line: `| Cylider arrangemant | IN-LINE | Bore and Stroke(mm) | ${from}`, act: "fixspec", khoa: K,
      why: `[depco-power n${n} ${model}] ô đường kính × hành trình ghi ${from} nhưng dung tích của chính dòng khớp ${to}: sửa thành ${to}`,
      fixes: [{ key: "bore", from, to, why: basis, src }] });
    const cyl = (n, genset, model, from, to, basis, src) => ({ supplierId: "depco-power", n, genset, line: `| Cylinder | ${from} | Cooling system | Water-cooling`, act: "fixspec", khoa: K,
      why: `[depco-power n${n} ${model}] ô xi lanh ghi ${from} nhưng dung tích của chính dòng khớp ${to} xi lanh: sửa thành ${to}`,
      fixes: [{ key: "cyl", from, to, why: basis, src }] });
    return [
      // Q1: tờ hãng / ≥ 2 NCC khác.
      bore(2622, "DPK-DKBT-30", "V3300", "98 X 100", "98 X 110", "V3300: tờ hãng kubota-japan n105 / n111 ghi 98.0 x 110.0 (3.318 L), jet-power n111 ghi 98×110, 3.318; 4 × 98² × 110 × π/4 = 3,318 L (0 %); depco n2264 cùng mã ghi 98 X 110", "kubota-japan n105 / n111 '98.0 x 110.0 (3.86 x 4.33)'; jet-power n111 '98×110'; depco-power n2264 '98 X 110'"),
      bore(2051, "DPK-DTY-55", "LR4B5-D", "105 X 120", "108 X 135", "LR4B5-D: yto n102 (hãng) ghi 108×135, 4,95 L; acepow-fuan n128 ghi 108x135; 4 × 108² × 135 × π/4 = 4,95 L (0 %); depco n2543 cùng mã ghi 108 X 135", "yto n102 '108×135', 4.95; acepow-fuan n128 '108x135'; depco-power n2543 '108 X 135'"),
      cyl(2020, "DPK-DW-350", "WP12D317E201", "4", "6", "WP12D317E201: jianghao-genset n109 ghi 6 xi lanh, 125*155, 11.596 L; shanhua n1028 ghi 6 xi lanh, 126 × 155; 6 × 126² × 155 × π/4 = 11,596 L (0 %)", "jianghao-genset n109 '6 | 125*155 | 11.596'; shanhua n1028 '6 | 126 × 155'"),
      // Q2: trang chị em của chính depco + 1 NCC khác, hình học 0 %.
      cyl(2341, "DPK-DDE-200", "BF6M1013EC G1", "4", "6", "BF6M1013EC G1: mã BF6M là 6 xi lanh; trang chị em depco n2373 ghi 6 xi lanh, 108 X 130, 7.15; waeta-fujian n105 ghi 6L, 7.14; 6 × 108² × 130 × π/4 = 7,15 L (0 %)", "depco-power n2373 (trang chị em) '6 | 108 X 130 | 7.15'; waeta-fujian n105 '6L | 7.14'"),
      bore(2064, "DPK-DTY-150S", "LR6A3L-D", "110 X 125", "105 X 125", "LR6A3L-D: trang chị em depco n2045 ghi 105 X 125 (6 xi lanh, 6.49); acepow-fuan n128 ghi 105x125, 6.49; 6 × 105² × 125 × π/4 = 6,49 L (0 %)", "depco-power n2045 (trang chị em) '105 X 125'; acepow-fuan n128 '105x125 | 6.49'"),
      bore(2544, "DPK-DTY-45S", "YT3A2Z-D", "108 X 120", "105 X 120", "YT3A2Z-D: trang chị em depco n2052 ghi 105 X 120 (3 xi lanh, 3.12); acepow-fuan n128 ghi 105x120, 3.12; 3 × 105² × 120 × π/4 = 3,12 L (0 %)", "depco-power n2052 (trang chị em) '105 X 120'; acepow-fuan n128 '105x120 | 3.12'"),
      bore(2621, "DPK-DKBT-33", "V3300-T", "98 X 100", "98 X 110", "V3300-T: trang chị em depco n2262 / n2263 ghi 98 X 110; jet-power n111 ghi 98×110, 3.318; 4 × 98² × 110 × π/4 = 3,318 L (0 %)", "depco-power n2262 / n2263 (trang chị em) '98 X 110'; jet-power n111 '98×110'"),
      bore(2265, "DPK-DKBT-28", "V2003-T", "87 X 92.4", "83 X 92.4", "V2003-T: trang chị em depco n2623 ghi 83 X 92.4; jet-power n111 ghi 83×92.4, 1.999; 4 × 83² × 92,4 × π/4 = 1,999 L (0 %)", "depco-power n2623 (trang chị em) '83 X 92.4'; jet-power n111 '83×92.4'"),
      bore(2271, "DPK-DFPT-560", "CR13TE7W. S550", "130 X 150", "135 X 150", "CR13TE7W: trang chị em depco n2284 ghi 135 X 150; powerpack n148 ghi 135 × 150, 12,88 L; 6 × 135² × 150 × π/4 = 12,88 L (0 %)", "depco-power n2284 (trang chị em) '135 X 150'; powerpack n148 '135 × 150'"),
      bore(2273, "DPK-DFPT-465", "CURSOR13TE3A.S551", "130 X 150", "135 X 150", "CURSOR13TE3A: trang chị em depco n2286 ghi 135 X 150; powerpack n145 ghi 135 × 150, 12,88 L; 6 × 135² × 150 × π/4 = 12,88 L (0 %)", "depco-power n2286 (trang chị em) '135 X 150'; powerpack n145 '135 × 150'"),
      bore(2274, "DPK-DFPT-420", "CURSOR13TE2A.S551", "130 X 150", "135 X 150", "CURSOR13TE2A: trang chị em depco n2287 ghi 135 X 150; powerpack n143 ghi 135 × 150, 12,88 L; 6 × 135² × 150 × π/4 = 12,88 L (0 %)", "depco-power n2287 (trang chị em) '135 X 150'; powerpack n143 '135 × 150'"),
      bore(2272, "DPK-DFPT-530", "CR13TE6W. S550", "130 X 150", "135 X 150", "CR13TE6W: trang chị em depco n2285 ghi 135 X 150; powerpack n146 ghi 135 × 150, 12,88 L; 6 × 135² × 150 × π/4 = 12,88 L (dòng ghi 12.9, lệch 0,2 %)", "depco-power n2285 (trang chị em) '135 X 150'; powerpack n146 '135 × 150'"),
      bore(2270, "DPK-DFPT-688", "CR16TE1W.S550", "130 X 150", "141 X 170", "CR16TE1W: trang chị em depco n2283 ghi 141 X 170; powerpack n150 ghi 141 × 170, 15,9 L; 6 × 141² × 170 × π/4 = 15,92 L (dòng ghi 15.9, lệch 0,1 %)", "depco-power n2283 (trang chị em) '141 X 170'; powerpack n150 '141 × 170'"),
      // Q2, loại 4: 4D35ZD chỉ có trang chị em của chính depco (không NCC khác ghi mã); báo cáo Q2 đã nêu, Khoa duyệt.
      bore(2165, "DPK-DX-60", "4D35ZD", "98 X 105", "98 X 115", "4D35ZD: trang chị em depco n2570 / n2571 ghi 98 X 115, 4 xi lanh, 3.47; 4 × 98² × 115 × π/4 = 3,47 L (0 %); KHÔNG NCC khác ghi mã này (chỉ trang chị em cùng NCC, Khoa duyệt riêng)", "depco-power n2570 / n2571 (trang chị em) '98 X 115 | 3.47'"),
      bore(2166, "DPK-DX-55", "4D35ZD", "98 X 105", "98 X 115", "4D35ZD: trang chị em depco n2570 / n2571 ghi 98 X 115, 4 xi lanh, 3.47; 4 × 98² × 115 × π/4 = 3,47 L (0 %); KHÔNG NCC khác ghi mã này (chỉ trang chị em cùng NCC, Khoa duyệt riêng)", "depco-power n2570 / n2571 (trang chị em) '98 X 115 | 3.47'"),
      // Lỗi bộ đọc 3 (wintpower n105 bảng 10, WT-YTO261): tiêu đề phụ "Prime Power | Standby Power | Cons 100% (L/H)" nhưng mọi dòng chỉ có HAI cặp kW/kVA,
      // không ô Cons. Cặp thứ hai "190/248" của dòng này (nguồn gõ sai: 248 × 0,8 = 198) không qua kiểm kW/kVA nên rơi xuống nhãn Cons 100% → `fuel` = 190/248.
      // Chỉ sửa được bằng ngoại lệ tường minh (luật chung "cặp kW/kVA không qua kiểm thì rơi sang ô kế" là cách đọc của MỌI bảng): bỏ riêng `fuel` của dòng này.
      { supplierId: "wintpower", n: 105, genset: "WT-YTO261", line: "| WT-YTO261 | 209/261 | 190/248 | YM6H4LF-18 | YM6H4LF-D119EF-U2 | WT274G160", act: "dropspec", keys: ["fuel"], khoa: K,
        why: "[wintpower n105 WT-YTO261] tiêu đề 'Cons 100% (L/H)' không có ô giá trị trong bảng (mọi dòng chỉ có hai cặp kW/kVA); cặp 190/248 là công suất (248 × 0,8 = 198, nguồn gõ 190), không phải tiêu hao: bỏ riêng tiêu hao" },
    ];
  })();
  // chua-chuan-43 (Khoa duyệt 03/12/2026 ~02:35Z): tecgen n127 cột TG41YD / TG41YDS ghi standby "33kW / 34kVA" (34 kVA < prime 38 kVA; trang n130 của
  // cùng NCC ghi "| Standby Power | 33kW / 41kVA" cho TG41YD / TG41YDS): nguồn gõ sai kVA. Act `droppowerunit`: bỏ RIÊNG một đơn vị của một mức khi số
  // đúng bằng `from` (standby kVA 34), giữ standby 33 kW và prime 30 kW / 38 kVA; không ghi số thay. TG34YD / TG34YDS (28 kW / 34 kVA, đúng) không khớp.
  // kachai-hangzhou n2005 SPI/U24M (kachai-gio-ket việc 1, Khoa quyết 12/12/2026): dòng ghi khối lượng bản VỎ "10000" kg cạnh bản trần 750 kg
  // (cùng dòng: 1730x900x1190 | 750 | 2280*950*1250 | 10000). Khoa: nguồn gõ THỪA SỐ 0, số đúng là 1000. NGOẠI LỆ TƯỜNG MINH cho đúng dòng này,
  // KHÔNG theo luật chung của `fixspec` (không có căn cứ hình học hay NCC khác; why ghi đúng là quyết định của Khoa). Số 10000 chỉ có ở
  // lượt đọc hai (`encSpecs`, bản vỏ); `specs` chỉ giữ bản trần 750 (không đổi). Áp cho cả bản ghi động cơ lẫn đầu phát của dòng.
  const KACHAI_SPI_U24M = [{ supplierId: "kachai-hangzhou", n: 2005, genset: "SPI/U24M",
    line: "| SPI/U24M | 30 | 33 | 24 | 26 | 1103A-33G | M | K184E | S0L2-P1 | 1730x900x1190 | 750 | 2280*950*1250 | 10000", act: "fixspec", khoa: "Khoa 12/12/2026",
    why: "[kachai-hangzhou n2005 SPI/U24M] khối lượng bản vỏ 10000 kg: nguồn gõ thừa một số 0, Khoa quyết 12/12/2026 sửa thành 1000 kg (không có căn cứ NCC khác); bản trần 750 giữ",
    fixes: [{ key: "weight", from: "10000", to: "1000", why: "quyết định của Khoa 12/12/2026 (nguồn gõ thừa số 0), không khai là có căn cứ NCC khác", src: "suppliers/cn/kachai-hangzhou.json n2005, dòng SPI/U24M, ô cuối (Silent Type, Weight)" }] }];
  const CHUA_CHUAN_43 = ["TG41YD", "TG41YDS"].map((genset) => ({ supplierId: "tecgen-fujian", n: 127, genset, line: "| Standby Power | 28kW / 34kVA | 33kW / 34kVA",
    act: "droppowerunit", level: "standby", unit: "kVA", from: 34, khoa: "Khoa 03/12/2026 (chua-chuan-43)",
    why: `[tecgen-fujian n127 ${genset}] standby "33kW / 34kVA": 34 kVA < prime 38 kVA, n130 cùng NCC ghi 33kW / 41kVA → nguồn gõ sai, bỏ riêng standby kVA, giữ standby 33 kW và prime 30 kW / 38 kVA` }));
  // Bảng tổng ≠ tờ riêng của green-power / cgm (58 dòng của `gp-cgm-datasheet.tsv`) + ba mã Hyundai của green-power (Khoa 08/12/2026 qua điều phối,
  // test `suppliers/gp-cgm-tong.test.mjs`, báo cáo `nghiem-thu/gp-cgm-cells-1.md`): MÃ ĐỘNG CƠ theo tờ riêng (`setmodel` trên dòng bảng tổng);
  // xi lanh / dung tích theo tờ hãng nếu cn/ có tờ hãng của mã đó (soát lại 08/12 theo đúng mã trên mọi tờ hãng của `cn/` / `sources/`: chỉ 12M26G900/5 có, Baudouin `sources/baudouin/1015.md` ghi 12 xi lanh, 31,8 L, nên cgm 800B GIỮ 12 xi lanh của tờ; 6M33G660/5 chỉ có tờ họ 6M33 (ghi 6 xi lanh cho cả họ) và DC09 072A 0211 là mã cấu hình của DC09 072A của tờ Scania (5 xi lanh): Khoa 08/12/2026 chốt GIỮ 6 và 5, nên GP280 A/S và cgm 600B giữ số xi lanh của tờ), không có thì để TRỐNG ở cả hai bên khi lệch
  // (`dropspec`); công suất theo tờ riêng (`droppowerunit` ở dòng bảng tổng, tờ giữ số của nó). DP158CC / DP158CD / DP086CB: `dropspec` xi lanh +
  // dung tích của tờ (không `fixspec`: chưa có tờ gốc của hãng). Sinh từ dòng nguyên văn của `cn/`; nguồn đổi chữ thì tự hết hiệu lực.
  const GP_CGM_TONG = [
    {"supplierId": "green-power-generators", "n": 105, "genset": "GP33 A/K-T", "line": "| GP33 A/K-T | O | 30 | 33 | KDI 2504TM-30 | M | 4 | 5.9 | 70 | 1750 | 700 | 1020 | 640 | | | |", "act": "setmodel", "from": "KDI 2504TM-30", "to": "KDI 2504TM-40", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n105 GP33 A/K-T] mã động cơ theo tờ riêng n1008: KDI 2504TM-40 (bảng tổng ghi KDI 2504TM-30)"},
    {"supplierId": "green-power-generators", "n": 106, "genset": "GP33 A/Y-T", "line": "| GP33 A/Y-T | O | 30 | 33 | 4TNV98 | M | 4 | 5.2 | 70 | 1750 | 700 | 1100 | 570 | | | |", "act": "setmodel", "from": "4TNV98", "to": "4TNV98T", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n106 GP33 A/Y-T] mã động cơ theo tờ riêng n1014: 4TNV98T (bảng tổng ghi 4TNV98)"},
    {"supplierId": "green-power-generators", "n": 108, "genset": "GP220 A/H", "line": "| GP220 A/H | O | 200 | 210 | P086TI | E | 6 | 31.7 | 140 | 2850 | 1000 | 1400 | 1650 | | | |", "act": "setmodel", "from": "P086TI", "to": "DP054CC", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n108 GP220 A/H] mã động cơ theo tờ riêng n1032: DP054CC (bảng tổng ghi P086TI)"},
    {"supplierId": "green-power-generators", "n": 108, "genset": "GP220 A/H", "line": "| GP220 A/H | O | 200 | 210 | P086TI | E | 6 | 31.7 | 140 | 2850 | 1000 | 1400 | 1650 | | | |", "act": "dropspec", "keys": ["cyl"], "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n108 GP220 A/H] số cyl của bảng tổng lệch tờ riêng n1032 (mã động cơ khác) và cn/ không có tờ hãng của mã DP054CC: để trống"},
    {"supplierId": "green-power-generators", "n": 1032, "genset": "GP220 A/H", "line": "| GP220 A/H | GP220 S/H", "act": "dropspec", "keys": ["cyl"], "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n1032 GP220 A/H] số cyl của tờ riêng lệch bảng tổng n108 và cn/ không có tờ hãng của mã DP054CC: để trống"},
    {"supplierId": "green-power-generators", "n": 108, "genset": "GP250 A/H", "line": "| GP250 A/H | O | 225 | 248 | DP086LA | E | 6 | 36.8 | 210 | 3000 | 1100 | 1900 | 1700 | | | |", "act": "setmodel", "from": "DP086LA", "to": "DP086CB", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n108 GP250 A/H] mã động cơ theo tờ riêng n1033: DP086CB (bảng tổng ghi DP086LA)"},
    {"supplierId": "green-power-generators", "n": 108, "genset": "GP250 A/H", "line": "| GP250 A/H | O | 225 | 248 | DP086LA | E | 6 | 36.8 | 210 | 3000 | 1100 | 1900 | 1700 | | | |", "act": "dropspec", "keys": ["cyl"], "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n108 GP250 A/H] số cyl của bảng tổng lệch tờ riêng n1033 (mã động cơ khác) và cn/ không có tờ hãng của mã DP086CB: để trống"},
    {"supplierId": "green-power-generators", "n": 1033, "genset": "GP250 A/H", "line": "| GP250 A/H | GP250 S/H", "act": "dropspec", "keys": ["cyl"], "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n1033 GP250 A/H] số cyl của tờ riêng lệch bảng tổng n108 và cn/ không có tờ hãng của mã DP086CB: để trống"},
    {"supplierId": "green-power-generators", "n": 108, "genset": "GP330 A/H", "line": "| GP330 A/H | O | 300 | 330 | P126TI II | E | 6 | 45.7 | 210 | 3000 | 1100 | 1650 | 1750 | | | |", "act": "setmodel", "from": "P126TI II", "to": "DP086CE", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n108 GP330 A/H] mã động cơ theo tờ riêng n1036: DP086CE (bảng tổng ghi P126TI II)"},
    {"supplierId": "green-power-generators", "n": 108, "genset": "GP440 A/H", "line": "| GP440 A/H | O | 400 | 440 | P158LE | E | 8 | 65.1 | 290 | 3200 | 1300 | 1900 | 2340 | | | |", "act": "setmodel", "from": "P158LE", "to": "DP126CD", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n108 GP440 A/H] mã động cơ theo tờ riêng n1039: DP126CD (bảng tổng ghi P158LE)"},
    {"supplierId": "green-power-generators", "n": 108, "genset": "GP440 A/H", "line": "| GP440 A/H | O | 400 | 440 | P158LE | E | 8 | 65.1 | 290 | 3200 | 1300 | 1900 | 2340 | | | |", "act": "dropspec", "keys": ["cyl"], "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n108 GP440 A/H] số cyl của bảng tổng lệch tờ riêng n1039 (mã động cơ khác) và cn/ không có tờ hãng của mã DP126CD: để trống"},
    {"supplierId": "green-power-generators", "n": 1039, "genset": "GP440 A/H", "line": "| GP440 A/H | GP440 S/H", "act": "dropspec", "keys": ["cyl"], "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n1039 GP440 A/H] số cyl của tờ riêng lệch bảng tổng n108 và cn/ không có tờ hãng của mã DP126CD: để trống"},
    {"supplierId": "green-power-generators", "n": 108, "genset": "GP505 A/H", "line": "| GP505 A/H | O | 450 | 500 | DP158LC | E | 8 | 72.9 | 290 | 3200 | 1300 | 1900 | 2650 | | | |", "act": "setmodel", "from": "DP158LC", "to": "DP126CE", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n108 GP505 A/H] mã động cơ theo tờ riêng n1040: DP126CE (bảng tổng ghi DP158LC)"},
    {"supplierId": "green-power-generators", "n": 108, "genset": "GP505 A/H", "line": "| GP505 A/H | O | 450 | 500 | DP158LC | E | 8 | 72.9 | 290 | 3200 | 1300 | 1900 | 2650 | | | |", "act": "dropspec", "keys": ["cyl"], "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n108 GP505 A/H] số cyl của bảng tổng lệch tờ riêng n1040 (mã động cơ khác) và cn/ không có tờ hãng của mã DP126CE: để trống"},
    {"supplierId": "green-power-generators", "n": 1040, "genset": "GP505 A/H", "line": "| GP505 A/H | GP505 S/H", "act": "dropspec", "keys": ["cyl"], "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n1040 GP505 A/H] số cyl của tờ riêng lệch bảng tổng n108 và cn/ không có tờ hãng của mã DP126CE: để trống"},
    {"supplierId": "green-power-generators", "n": 108, "genset": "GP610 A/H", "line": "| GP610 A/H | O | 550 | 600 | DP180LA | E | 10 | 94.2 | 320 | 3400 | 1400 | 2100 | 3750 | | | |", "act": "setmodel", "from": "DP180LA", "to": "DP158CC", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n108 GP610 A/H] mã động cơ theo tờ riêng n1042: DP158CC (bảng tổng ghi DP180LA)"},
    {"supplierId": "green-power-generators", "n": 108, "genset": "GP630 A/H", "line": "| GP630 A/H | O | 567 | 627 | DP180LA | E | 10 | 94.2 | 320 | 3400 | 1400 | 2100 | 3970 | | | |", "act": "setmodel", "from": "DP180LA", "to": "DP158CC", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n108 GP630 A/H] mã động cơ theo tờ riêng n1043: DP158CC (bảng tổng ghi DP180LA)"},
    {"supplierId": "green-power-generators", "n": 108, "genset": "GP700 A/H", "line": "| GP700 A/H | O | 640 | 710 | DP180LB | E | 10 | 103.8 | 320 | 3400 | 1400 | 2100 | 4000 | | | |", "act": "setmodel", "from": "DP180LB", "to": "DP158CD", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n108 GP700 A/H] mã động cơ theo tờ riêng n1044: DP158CD (bảng tổng ghi DP180LB)"},
    {"supplierId": "green-power-generators", "n": 115, "genset": "GP2800 A/M", "line": "| GP2800 A/M | O | 2500 | 2750 | 20V 4000 G14F | E | 20 | 385 | 600 | 6100 | 3000 | 2500 | N.A. | | | |", "act": "setmodel", "from": "20V 4000 G14F", "to": "S16R2-PTAW2-E", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n115 GP2800 A/M] mã động cơ theo tờ riêng n1063: S16R2-PTAW2-E (bảng tổng ghi 20V 4000 G14F)"},
    {"supplierId": "green-power-generators", "n": 115, "genset": "GP2800 A/M", "line": "| GP2800 A/M | O | 2500 | 2750 | 20V 4000 G14F | E | 20 | 385 | 600 | 6100 | 3000 | 2500 | N.A. | | | |", "act": "dropspec", "keys": ["cyl"], "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n115 GP2800 A/M] số cyl của bảng tổng lệch tờ riêng n1063 (mã động cơ khác) và cn/ không có tờ hãng của mã S16R2-PTAW2-E: để trống"},
    {"supplierId": "green-power-generators", "n": 1063, "genset": "GP2800 A/M", "line": "GP2800 A/M", "act": "dropspec", "keys": ["cyl"], "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n1063 GP2800 A/M] số cyl của tờ riêng lệch bảng tổng n115 và cn/ không có tờ hãng của mã S16R2-PTAW2-E: để trống"},
    {"supplierId": "green-power-generators", "n": 1109, "genset": "GP560 A/S", "line": "| GP560 A/S | GP560 S/S", "act": "dropspec", "keys": ["cyl"], "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n1109 GP560 A/S] số xi lanh của tờ riêng lệch bảng tổng n111 (6 ↔ 8) và cn/ không có tờ hãng của mã DC13 072A 0214: để trống"},
    {"supplierId": "green-power-generators", "n": 113, "genset": "GP330 A/P", "line": "| GP330 A/P | O | 300 | 330 | 1506A-E88TAG5 | E | 6 | 48.2 | 150 | 3000 | 1100 | 1800 | 2630 | | | |", "act": "setmodel", "from": "1506A-E88TAG5", "to": "1706A-E93TAG1", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n113 GP330 A/P] mã động cơ theo tờ riêng n1152: 1706A-E93TAG1 (bảng tổng ghi 1506A-E88TAG5)"},
    {"supplierId": "green-power-generators", "n": 113, "genset": "GP385 A/P", "line": "| GP385 A/P | O | 350 | 385 | 2206A-E13TAG2 | E | 6 | 54 | 193 | 3300 | 1100 | 2100 | 2900 | | | |", "act": "setmodel", "from": "2206A-E13TAG2", "to": "1706A-E93TAG2", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n113 GP385 A/P] mã động cơ theo tờ riêng n1153: 1706A-E93TAG2 (bảng tổng ghi 2206A-E13TAG2)"},
    {"supplierId": "green-power-generators", "n": 115, "genset": "GP2310 A/M", "line": "| GP2310 A/M | O | 2100 | 2310 | 16V 4000 G14F | E | 16 | 308 | 800 | 6100 | 2300 | 2500 | 14500 | | | |", "act": "droppowerunit", "level": "prime", "unit": "kVA", "from": 2100, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n115 GP2310 A/M] prime kVA 2100 của bảng tổng ≠ 2080 của tờ riêng n1198: công suất theo tờ riêng"},
    {"supplierId": "green-power-generators", "n": 115, "genset": "GP2310 A/M", "line": "| GP2310 A/M | O | 2100 | 2310 | 16V 4000 G14F | E | 16 | 308 | 800 | 6100 | 2300 | 2500 | 14500 | | | |", "act": "droppowerunit", "level": "standby", "unit": "kVA", "from": 2310, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n115 GP2310 A/M] standby kVA 2310 của bảng tổng ≠ 2250 của tờ riêng n1198: công suất theo tờ riêng"},
    {"supplierId": "green-power-generators", "n": 115, "genset": "GP2530 A/M", "line": "| GP2530 A/M | O | 2300 | 2530 | 16V 4000 G24F | E | 16 | 337 | 800 | 6100 | 2300 | 2500 | 14800 | | | |", "act": "droppowerunit", "level": "prime", "unit": "kVA", "from": 2300, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n115 GP2530 A/M] prime kVA 2300 của bảng tổng ≠ 2250 của tờ riêng n1199: công suất theo tờ riêng"},
    {"supplierId": "green-power-generators", "n": 115, "genset": "GP2530 A/M", "line": "| GP2530 A/M | O | 2300 | 2530 | 16V 4000 G24F | E | 16 | 337 | 800 | 6100 | 2300 | 2500 | 14800 | | | |", "act": "droppowerunit", "level": "standby", "unit": "kVA", "from": 2530, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n115 GP2530 A/M] standby kVA 2530 của bảng tổng ≠ 2400 của tờ riêng n1199: công suất theo tờ riêng"},
    {"supplierId": "green-power-generators", "n": 115, "genset": "GP3100 A/M", "line": "| GP3100 A/M | O | 2800 | 3080 | 20V 4000 G24F | E | 20 | 419 | 600 | 6100 | 3000 | 3000 | N.A. | | | |", "act": "droppowerunit", "level": "standby", "unit": "kVA", "from": 3080, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n115 GP3100 A/M] standby kVA 3080 của bảng tổng ≠ 3000 của tờ riêng n1201: công suất theo tờ riêng"},
    {"supplierId": "green-power-generators", "n": 117, "genset": "GP50 A/K-SV", "line": "| GP50 A/K-SV | O | 45 | 50 | KDI 2504 TCR | E | 4 | 8,5 | STAGE V | 100 | / | 2100 | 870 | 1300 | 850 | | | |", "act": "droppowerunit", "level": "standby", "unit": "kVA", "from": 50, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n117 GP50 A/K-SV] standby kVA 50 của bảng tổng ≠ 49.5 của tờ riêng n1233: công suất theo tờ riêng"},
    {"supplierId": "green-power-generators", "n": 123, "genset": "GP280 A/V-SV", "line": "| GP280 A/V-SV | O | 250 | 275 | TAD882GE | E | 6 | 40 | STAGE V | 230 | 38,6 | 3200 | 1300 | 2400 | N.A. | | | |", "act": "setmodel", "from": "TAD882GE", "to": "DP086CCV", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n123 GP280 A/V-SV] mã động cơ theo tờ riêng n1243: DP086CCV (bảng tổng ghi TAD882GE)"},
    {"supplierId": "green-power-generators", "n": 112, "genset": "GP88 A/I", "line": "| GP88 A/I | O | 80 | 88 | N45SM3 | M | 4 | 15.4 | 100 | 2100 | 870 | 1300 | 945 | | | |", "act": "setmodel", "from": "N45SM3", "to": "F36ETVP03.A85", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[green-power-generators n112 GP88 A/I] mã động cơ theo tờ riêng n1253: F36ETVP03.A85 (bảng tổng ghi N45SM3)"},
    {"supplierId": "cgm-italia", "n": 101, "model": "1103A-33TG1", "line": "| 45P | | 45 | 36 | 49.5 | 39.6 | 1103A-33TG1 | M | 0 | 3 | 55/41 | 5.6 | 100 | B50 | 755 | 1650x850x1600 | C50 | 930 | 2000x885x1335 | 69 | QM45 | QA60", "act": "droppowerunit", "level": "standby", "unit": "kW", "from": 39.6, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 null] standby kW 39.6 của bảng tổng ≠ 39.3 của tờ riêng n1007: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 1001, "model": "1103A-33TG1", "line": "| 45P | 45 | 36 | 49,5 | 39,6 | 1103A-33TG1", "act": "droppowerunit", "level": "standby", "unit": "kW", "from": 39.6, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n1001 null] standby kW 39.6 của bảng tổng ≠ 39.3 của tờ riêng n1007: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "model": "1206A-E70TTAG2", "line": "| 230P | | 230 | 184 | 253 | 202.4 | 1206A-E70TTAG2 | E | 0 | 6 | 261.4/195 | 38 | 250 | B300 | 2115 | 2800x1310x1800 | C300 | 2780 | 3700x1435x2250 | 69 | QM250 | QA250", "act": "droppowerunit", "level": "standby", "unit": "kW", "from": 202.4, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 null] standby kW 202.4 của bảng tổng ≠ 202 của tờ riêng n1015: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "model": "1506A-E88TAG4", "line": "| 280P | | 280 | 224 | 308 | 246.4 | 1506A-E88TAG4 | E | 0 | 6 | 328.4/245 | 46 | 250 | B300 | 2500 | 2800x1310x1800 | C300 | 3160 | 3700x1435x2250 | 69 | QM500 | QA500", "act": "droppowerunit", "level": "standby", "unit": "kW", "from": 246.4, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 null] standby kW 246.4 của bảng tổng ≠ 246 của tờ riêng n1017: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "model": "1706A-E93TAG2", "line": "| 350P | | 350 | 280 | 385 | 308 | 1706A-E93TAG2 | E | 0 | 6 | 404.8/302 | 54 | 250 | B300 | 2580 | 2800x1310x1800 | C300 | 3245 | 3700x1435x2250 | 69 | QM500 | QA500", "act": "setmodel", "from": "1706A-E93TAG2", "to": "2206A-E13TAG2", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 null] mã động cơ theo tờ riêng n1019: 2206A-E13TAG2 (bảng tổng ghi 1706A-E93TAG2)"},
    {"supplierId": "cgm-italia", "n": 101, "model": "2806A-E18TTAG5", "line": "| 750P | | 750 | 600 | 825 | 660 | 2806A-E18TTAG5 | E | 0 | 6 | 866/646 | 118 | 400 | B750 | 5630 | 3450x1550x2300 | C800 | 7680 | 5450x2200x2650 | 70 | QM1000 | QA1000", "act": "setmodel", "from": "2806A-E18TTAG5", "to": "4006-23TA2A", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 null] mã động cơ theo tờ riêng n1026: 4006-23TA2A (bảng tổng ghi 2806A-E18TTAG5)"},
    {"supplierId": "cgm-italia", "n": 1001, "model": "2806A-E18TTAG5", "line": "| 750P | 750 | 600 | 825 | 660 2806A-E18TTAG5", "act": "setmodel", "from": "2806A-E18TTAG5", "to": "4006-23TA2A", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n1001 null] mã động cơ theo tờ riêng n1026: 4006-23TA2A (bảng tổng ghi 2806A-E18TTAG5)"},
    {"supplierId": "cgm-italia", "n": 101, "model": "4008-TAG2A", "line": "| 1022P | | 1022 | 817.6 | 1125 | 900 | 4008-TAG2A | E | 0 | 8 | 1154.2/861 | 162 | 400 | B1700 | 8125 | 5000x2100x2600 | C1400 | 9760 | 6680x2200x3300 | 70 | QM1000 | QA1000", "act": "droppowerunit", "level": "prime", "unit": "kW", "from": 817.6, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 null] prime kW 817.6 của bảng tổng ≠ 818 của tờ riêng n1029: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "140CU", "line": "| 140CU | | 140 | 112 | 154 | 123.2 | 6BTAA5.9-G6 | E | 0 | 6 | 175.6/131 | 27 | 250 | B200 | 1605 | 2400x1100x2000 | C200 | 1935 | 3200x1135x2100 | 69 | QM200 | QA200", "act": "droppowerunit", "level": "standby", "unit": "kW", "from": 123.2, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 140CU] standby kW 123.2 của bảng tổng ≠ 119 của tờ riêng n1042: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "275CU", "line": "| 275CU | | 275 | 220 | 303 | 242.4 | 6LTAA9.5-G3 | E | 0 | 6 | 335.1/250 | 42 | 250 | B300 | 2450 | 2800x1310x1800 | C300 | 3110 | 3700x1435x2250 | 69 | QM500 | QA500", "act": "droppowerunit", "level": "standby", "unit": "kVA", "from": 303, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 275CU] standby kVA 303 của bảng tổng ≠ 302 của tờ riêng n1045: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "275CU", "line": "| 275CU | | 275 | 220 | 303 | 242.4 | 6LTAA9.5-G3 | E | 0 | 6 | 335.1/250 | 42 | 250 | B300 | 2450 | 2800x1310x1800 | C300 | 3110 | 3700x1435x2250 | 69 | QM500 | QA500", "act": "droppowerunit", "level": "standby", "unit": "kW", "from": 242.4, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 275CU] standby kW 242.4 của bảng tổng ≠ 242 của tờ riêng n1045: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "315CU", "line": "| 315CU | | 315 | 252 | 347 | 277.6 | 6LTAA9.5-G1 | E | 0 | 6 | 388.7/290 | 50 | 250 | B300 | 2450 | 2800x1310x1800 | C300 | 3110 | 3700x1435x2250 | 69 | QM500 | QA500", "act": "droppowerunit", "level": "standby", "unit": "kVA", "from": 347, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 315CU] standby kVA 347 của bảng tổng ≠ 346.5 của tờ riêng n1047: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "315CU", "line": "| 315CU | | 315 | 252 | 347 | 277.6 | 6LTAA9.5-G1 | E | 0 | 6 | 388.7/290 | 50 | 250 | B300 | 2450 | 2800x1310x1800 | C300 | 3110 | 3700x1435x2250 | 69 | QM500 | QA500", "act": "droppowerunit", "level": "standby", "unit": "kW", "from": 277.6, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 315CU] standby kW 277.6 của bảng tổng ≠ 277.2 của tờ riêng n1047: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "410CU", "line": "| 410CU | | 410 | 328 | 451 | 360.8 | QSG12-G4 | E | 0 | 6 | 477.2/356 | 60 | 400 | B400 | 2915 | 2950x1550x2100 | C450 | 3905 | 4270x1735x2350 | 69 | QM500 | QA500", "act": "setmodel", "from": "QSG12-G4", "to": "QSG12-G2", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 410CU] mã động cơ theo tờ riêng n1048: QSG12-G2 (bảng tổng ghi QSG12-G4)"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "410CU", "line": "| 410CU | | 410 | 328 | 451 | 360.8 | QSG12-G4 | E | 0 | 6 | 477.2/356 | 60 | 400 | B400 | 2915 | 2950x1550x2100 | C450 | 3905 | 4270x1735x2350 | 69 | QM500 | QA500", "act": "droppowerunit", "level": "standby", "unit": "kW", "from": 360.8, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 410CU] standby kW 360.8 của bảng tổng ≠ 361 của tờ riêng n1048: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "500CU", "line": "| 500CU | | 500 | 400 | 550 | 440 | M15-G8 | E | 2 | 6 | 576.4/430 | 73 | 400 | B400 | 3515 | 2950x1550x2100 | C450 | 4505 | 4270x1735x2350 | 69 | QM500 | QA500", "act": "setmodel", "from": "M15-G8", "to": "QSX15-G8", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 500CU] mã động cơ theo tờ riêng n1049: QSX15-G8 (bảng tổng ghi M15-G8)"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "630CU", "line": "| 630CU | | 630 | 504 | 693 | 554.4 | VTA28-G5 | E | 0 | 12 | 721.2/538 | 104 | 400 | B750 | 6305 | 3450x1550x2300 | C750 | 7645 | 5050x2150x2550 | 69 | QM1000 | QA1000", "act": "droppowerunit", "level": "standby", "unit": "kW", "from": 554.4, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 630CU] standby kW 554.4 của bảng tổng ≠ 554 của tờ riêng n1050: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "810CU", "line": "| 810CU | | 810 | 648 | 891 | 712.8 | QSK23-G3 | E | 0 | 6 | 914.2/682 | 121 | 400 | B800 | 7160 | 4100x2010x2400 | C800 | 8830 | 5450x2200x2650 | 70 | QM1000 | QA1000", "act": "droppowerunit", "level": "standby", "unit": "kW", "from": 712.8, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 810CU] standby kW 712.8 của bảng tổng ≠ 713 của tờ riêng n1051: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "910CU", "line": "| 910CU | | 910 | 728 | 1001 | 800.8 | KTA38-G3 | E | 0 | 12 | 1049.6/783 | 151 | 400 | B1700 | 9205 | 5000x2100x2600 | C1400 | 10840 | 6680x2200x3300 | 70 | QM1000 | QA1000", "act": "droppowerunit", "level": "standby", "unit": "kW", "from": 800.8, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 910CU] standby kW 800.8 của bảng tổng ≠ 801 của tờ riêng n1052: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "1275CU", "line": "| 1275CU | | 1275 | 1020 | 1403 | 1122.4 | KTA50-G3 | E | 0 | 16 | 1439.7/1074 | 199 | 400 | B1700 | 10220 | 5000x2100x2600 | C1400 | 11720 | 6680x2200x3300 | 70 | QM3000 | QA3000", "act": "droppowerunit", "level": "standby", "unit": "kW", "from": 1122.4, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 1275CU] standby kW 1122.4 của bảng tổng ≠ 1122 của tờ riêng n1053: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "1500CU", "line": "| 1500CU | | 1500 | 1200 | 1650 | 1320 | KTA50-GS8 | E | 0 | 16 | 1682.3/1255 | 238 | 0 | B1700 | 12510 | 5000x2100x2600 | C1500 | 18720 | 7800x2500x4000 | 70 | QM3000 | QA3000", "act": "setmodel", "from": "KTA50-GS8", "to": "QSK50-G4", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 1500CU] mã động cơ theo tờ riêng n1054: QSK50-G4 (bảng tổng ghi KTA50-GS8)"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "2030CU", "line": "| 2030CU | | 2030 | 1624 | 2233 | 1786.4 | QSK60-G4 | E | 0 | 16 | 2272.1/1695 | 291 | 0 | B3000 | 20150 | 7100x2650x3200 | SH40 | | | 70 | QM3000 | QA3000", "act": "droppowerunit", "level": "standby", "unit": "kW", "from": 1786.4, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 2030CU] standby kW 1786.4 của bảng tổng ≠ 1786 của tờ riêng n1055: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "1280MH", "line": "| 1280MH | | 1280 | 1024 | 1408 | 1126.4 | S12R-PTA | E | 0 | 12 | 1447.7/1080 | 205 | 400 | B1700 | 11100 | 5000x2100x2600 | C1400 | 12600 | 6680x2200x3300 | 70 | QM3000 | QA3000", "act": "droppowerunit", "level": "standby", "unit": "kW", "from": 1126.4, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 1280MH] standby kW 1126.4 của bảng tổng ≠ 1126 của tờ riêng n1057: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "600B", "line": "| 600B | | 600 | 480 | 660 | 528 | 6M31G660/5 | E | 0 | 8 | 726.3/541.8 | 400 | B750 | 5960 | 3450x1550x2300 | C750 | 7300 | 5050x2150x2550 | 69 | QM1000 | QA1000", "act": "setmodel", "from": "6M31G660/5", "to": "6M33G660/5", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 600B] mã động cơ theo tờ riêng n1061: 6M33G660/5 (bảng tổng ghi 6M31G660/5)"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "680B", "line": "| 680B | | 680 | 544 | 748 | 598.4 | 6M31G750/5 | E | 0 | 6 | 835.1/623 | 400 | B750 | 5400 | 3450x1550x2300 | C750 | 6740 | 5050x2150x2550 | 69 | QM1000 | QA1000", "act": "setmodel", "from": "6M31G750/5", "to": "6M33G750/5", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 680B] mã động cơ theo tờ riêng n1062: 6M33G750/5 (bảng tổng ghi 6M31G750/5)"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "80B", "line": "| 80B | | 80 | 64 | 88 | 70.4 | 4M10G4D0/S | E | 0 | 4 | 92.5/69 | 120 | B100 | 1245 | 2100x1000x1800 | C100 | 1500 | 2300x1085x1670 | 69 | QM100 | QA100", "act": "setmodel", "from": "4M10G4D0/S", "to": "4M11G90/5", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 80B] mã động cơ theo tờ riêng n1063: 4M11G90/5 (bảng tổng ghi 4M10G4D0/S)"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "45B", "line": "| 45B | | 45 | 36 | 49.5 | 39.6 | 4M06G50/5 | E | 0 | 4 | 56.3/42 | 100 | B50 | 670 | 1650x850x1600 | C50 | 840 | 2000x885x1335 | 69 | QM45 | QA60", "act": "droppowerunit", "level": "standby", "unit": "kW", "from": 39.6, "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 45B] standby kW 39.6 của bảng tổng ≠ 39.3 của tờ riêng n1064: công suất theo tờ riêng"},
    {"supplierId": "cgm-italia", "n": 101, "genset": "800B", "line": "| 800B | | 800 | 640 | 880 | 704 | 6M31G900/5 | E | 0 | 8 | 937/699 | 400 | B800 | 6970 | 4100x2010x2400 | C800 | 8640 | 5450x2200x2650 | 70 | QM1000 | QA1000", "act": "setmodel", "from": "6M31G900/5", "to": "12M26G900/5", "khoa": "Khoa 08/12/2026 (điều phối: bảng tổng ≠ tờ riêng)", "why": "[cgm-italia n101 800B] mã động cơ theo tờ riêng n1066: 12M26G900/5 (bảng tổng ghi 6M31G900/5)"},
    {"supplierId": "green-power-generators", "n": 1033, "genset": "GP250 A/H", "line": "| GP250 A/H | GP250 S/H", "act": "dropspec", "keys": ["cyl", "disp"], "khoa": "Khoa 08/12/2026 (điều phối, đo top 30 #1343)", "why": "[green-power DP086CB] tờ ghi 4 xi lanh / 7527cc: 4 xi lanh, trái 6L của aosif / powerpack; chưa có tờ gốc của hãng: bỏ xi lanh và dung tích, không ghi số thay"},
    {"supplierId": "green-power-generators", "n": 1042, "genset": "GP610 A/H", "line": "| GP610 A/H | GP610 S/H", "act": "dropspec", "keys": ["cyl", "disp"], "khoa": "Khoa 08/12/2026 (điều phối, đo top 30 #1343)", "why": "[green-power DP158CC] tờ ghi 10 xi lanh / 18273 cc: 10 xi lanh, 18.273 cc là số của DP180LA / LB, aosif ghi 8V 15,1 L; chưa có tờ gốc của hãng: bỏ xi lanh và dung tích, không ghi số thay"},
    {"supplierId": "green-power-generators", "n": 1043, "genset": "GP630 A/H", "line": "| GP630 A/H | GP630 S/H", "act": "dropspec", "keys": ["cyl", "disp"], "khoa": "Khoa 08/12/2026 (điều phối, đo top 30 #1343)", "why": "[green-power DP158CC] tờ ghi 10 xi lanh / 18273 cc: 10 xi lanh, 18.273 cc là số của DP180LA / LB, aosif ghi 8V 15,1 L; chưa có tờ gốc của hãng: bỏ xi lanh và dung tích, không ghi số thay"},
    {"supplierId": "green-power-generators", "n": 1044, "genset": "GP700 A/H", "line": "| GP700 A/H | GP700 SM/H", "act": "dropspec", "keys": ["cyl", "disp"], "khoa": "Khoa 08/12/2026 (điều phối, đo top 30 #1343)", "why": "[green-power DP158CD] tờ ghi 10 xi lanh / 18273 cc: 10 xi lanh, 18.273 cc là số của DP180LA / LB, aosif ghi 8V 15,1 L; chưa có tờ gốc của hãng: bỏ xi lanh và dung tích, không ghi số thay"},
    {"supplierId": "green-power-generators", "n": 108, "genset": "GP610 A/H", "line": "| GP610 A/H | O | 550 | 600 | DP180LA | E | 10 | 94.2 | 320 | 3400 | 1400 | 2100 | 3750 | | | |", "act": "dropspec", "keys": ["cyl"], "khoa": "Khoa 08/12/2026 (điều phối, đo top 30 #1343)", "why": "[green-power n108 GP610 A/H] mã động cơ theo tờ riêng là DP158CC; xi lanh / dung tích của bảng tổng là của mã khác (DP180LA) và tờ DP158CC đã bị bỏ hai số này: để trống"},
    {"supplierId": "green-power-generators", "n": 108, "genset": "GP630 A/H", "line": "| GP630 A/H | O | 567 | 627 | DP180LA | E | 10 | 94.2 | 320 | 3400 | 1400 | 2100 | 3970 | | | |", "act": "dropspec", "keys": ["cyl"], "khoa": "Khoa 08/12/2026 (điều phối, đo top 30 #1343)", "why": "[green-power n108 GP630 A/H] mã động cơ theo tờ riêng là DP158CC; xi lanh / dung tích của bảng tổng là của mã khác (DP180LA) và tờ DP158CC đã bị bỏ hai số này: để trống"},
    {"supplierId": "green-power-generators", "n": 108, "genset": "GP700 A/H", "line": "| GP700 A/H | O | 640 | 710 | DP180LB | E | 10 | 103.8 | 320 | 3400 | 1400 | 2100 | 4000 | | | |", "act": "dropspec", "keys": ["cyl"], "khoa": "Khoa 08/12/2026 (điều phối, đo top 30 #1343)", "why": "[green-power n108 GP700 A/H] mã động cơ theo tờ riêng là DP158CD; xi lanh / dung tích của bảng tổng là của mã khác (DP180LB) và tờ DP158CD đã bị bỏ hai số này: để trống"}
  ];
  // longkai tờ hai cột (soát #1542 N4, điều phối 12/12/2026): since #1542 the engine's "| Prime power | KW | N" no longer gives the set's kW,
  // so these sheets keep only the set's "Rated prime power | kva". Each sheet's own heading line "| <make> Generator | Prime Power: xKW/yKVA"
  // gives the set's kW, word for word. An explicit list (n + set + the line), not a rule: only sheets whose line is written exactly so, its kVA
  // equals the table's prime kVA and its kW the figure in the set's name (LG55SC → 55). Not listed (soát #1542 N4, nghiem-thu/sot-1542):
  // sheets that contradict themselves (the line's kW ≠ the name: LG50C "52KW/65KVA"…; the line's kVA ≠ the table: LG136WP 170 vs 181.25),
  // lines in another form ("1000W/1250KVA", "250KW312.5KVA", "Prime Power: | 25KW/31.25KVA"), and the 9 sheets of row-flags `absurd`.
  // `headkw`: only a record whose prime is that kVA with no kW (the source changed → kept as read); never computed from kVA × 0,8.
  const LONGKAI_HEAD_KW = [
    [1001, "LG55SC", "| SDEC Generator | Prime Power: 55KW/68.75KVA", 55, 68.75],
    [1002, "LG68SC", "| SDEC Generator | Prime Power: 68KW/85KVA", 68, 85],
    [1003, "LG90SC", "| SDEC Generator | Prime Power: 90KW/113KVA", 90, 113],
    [1004, "LG100SC", "| SDEC Generator | Prime Power: 100KW/125KVA", 100, 125],
    [1005, "LG128SC", "| SDEC Generator | Prime Power: 128KW/160KVA", 128, 160],
    [1006, "LG136SC", "| SDEC Generator | Prime Power: 136KW/170KVA", 136, 170],
    [1007, "LG150SC", "| SDEC Generator | Prime Power: 150KW/187KVA", 150, 187],
    [1008, "LG160SC", "| SDEC Generator | Prime Power: 160KW/200KVA", 160, 200],
    [1009, "LG180SC", "| SDEC Generator | Prime Power: 180KW/225KVA", 180, 225],
    [1010, "LG200SC", "| SDEC Generator | Prime Power: 200KW/250KVA", 200, 250],
    [1011, "LG220SC", "| SDEC Generator | Prime Power: 220KW/275KVA", 220, 275],
    [1014, "LG280SC", "| SDEC Generator | Prime Power: 280KW/350KVA", 280, 350],
    [1015, "LG300SC", "| SDEC Generator | Prime Power: 300KW/375KVA", 300, 375],
    [1016, "LG350SC", "| SDEC Generator | Prime Power: 350KW/437.5KVA", 350, 437.5],
    [1017, "LG400SC", "| SDEC Generator | Prime Power: 400KW/500KVA", 400, 500],
    [1018, "LG450SC", "| SDEC Generator | Prime Power: 450KW/562KVA", 450, 562],
    [1019, "LG500SC", "| SDEC Generator | Prime Power: 500KW/625KVA", 500, 625],
    [1020, "LG540SC", "| SDEC Generator | Prime Power: 540KW/675KVA", 540, 675],
    [1021, "LG600SC", "| SDEC Generator | Prime Power: 600KW/750KVA", 600, 750],
    [1022, "LG700SC", "| SDEC Generator | Prime Power: 700KW/875KVA", 700, 875],
    [1023, "LG45SD", "| SDEC Generator | Prime Power: 45KW/56.25KVA", 45, 56.25],
    [1024, "LG55SD", "| SDEC Generator | Prime Power: 55KW/68.75KVA", 55, 68.75],
    [1025, "LG68SD", "| SDEC Generator | Prime Power: 68KW/85KVA", 68, 85],
    [1026, "LG80SD", "| SDEC Generator | Prime Power: 80KW/100KVA", 80, 100],
    [1027, "LG90SD", "| SDEC Generator | Prime Power: 90KW/113KVA", 90, 113],
    [1028, "LG100SD", "| SDEC Generator | Prime Power: 100KW/125KVA", 100, 125],
    [1029, "LG110C", "| SDEC Generator | Prime Power: 110KW/138KVA", 110, 138],
    [1030, "LG120SD", "| SDEC Generator | Prime Power: 120KW/150KVA", 120, 150],
    [1032, "LG160SD", "| SDEC Generator | Prime Power: 160KW/200KVA", 160, 200],
    [1033, "LG180SD", "| SDEC Generator | Prime Power: 180KW/225KVA", 180, 225],
    [1034, "LG200C", "| SDEC Generator | Prime Power: 200KW/250KVA", 200, 250],
    [1035, "LG280SD", "| SDEC Generator | Prime Power: 280KW/350KVA", 280, 350],
    [1036, "LG300SD", "| SDEC Generator | Prime Power: 300KW/375KVA", 300, 375],
    [1037, "LG320SD", "| SDEC Generator | Prime Power: 320KW/400KVA", 320, 400],
    [1038, "LG360SD", "| SDEC Generator | Prime Power: 360KW/450KVA", 360, 450],
    [1039, "LG400SD", "| SDEC Generator | Prime Power: 400KW/500KVA", 400, 500],
    [1040, "LG460SD", "| SDEC Generator | Prime Power: 460KW/575KVA", 460, 575],
    [1041, "LG510SD", "| SDEC Generator | Prime Power: 510KW/637.5KVA", 510, 637.5],
    [1042, "LG550SD", "| SDEC Generator | Prime Power: 550KW/687.5KVA", 550, 687.5],
    [1043, "LG600SD", "| SDEC Generator | Prime Power: 600KW/750KVA", 600, 750],
    [1044, "LG650SD", "| SDEC Generator | Prime Power: 650KW/812.5KVA", 650, 812.5],
    [1045, "LG728SD", "| SDEC Generator | Prime Power: 728KW/910KVA", 728, 910],
    [1046, "LG800SD", "| SDEC Generator | Prime Power: 800KW/1000KVA", 800, 1000],
    [1047, "LG17C", "| Cummins Generator | Prime Power: 17KW/21.25KVA", 17, 21.25],
    [1048, "LG22C", "| Cummins Generator | Prime Power: 22KW/27.5KVA", 22, 27.5],
    [1049, "LG22C", "| Cummins Generator | Prime Power: 22KW/27.5KVA", 22, 27.5],
    [1051, "LG32C", "| Cummins Generator | Prime Power: 32KW/40KVA", 32, 40],
    [1052, "LG32C", "| Cummins Generator | Prime Power: 32KW/40KVA", 32, 40],
    [1057, "LG64C", "| Cummins Generator | Prime Power: 64KW/80KVA", 64, 80],
    [1058, "LG68C", "| Cummins Generator | Prime Power: 68KW/85KVA", 68, 85],
    [1059, "LG75C", "| Cummins Generator | Prime Power: 75KW/93.75KVA", 75, 93.75],
    [1062, "LG84C", "| Cummins Generator | Prime Power: 84KW/105KVA", 84, 105],
    [1065, "LG100C", "| Cummins Generator | Prime Power: 100KW/125KVA", 100, 125],
    [1066, "LG100C", "| Cummins Generator | Prime Power: 100KW/125KVA", 100, 125],
    [1068, "LG120C", "| Cummins Generator | Prime Power: 120KW/150KVA", 120, 150],
    [1069, "LG120C", "| Cummins Generator | Prime Power: 120KW/150KVA", 120, 150],
    [1070, "LG144C", "| Cummins Generator | Prime Power: 144KW/180KVA", 144, 180],
    [1071, "LG145C", "| Cummins Generator | Prime Power: 145KW/181.25KVA", 145, 181.25],
    [1072, "LG145C", "| Cummins Generator | Prime Power: 145KW/181.25KVA", 145, 181.25],
    [1073, "LG160C", "| Cummins Generator | Prime Power: 160KW/200KVA", 160, 200],
    [1074, "LG160C", "| Cummins Generator | Prime Power: 160KW/200KVA", 160, 200],
    [1076, "LG200C", "| Cummins Generator | Prime Power: 200KW/250KVA", 200, 250],
    [1077, "LG200C", "| Cummins Generator | Prime Power: 200KW/250KVA", 200, 250],
    [1078, "LG200C", "| Cummins Generator | Prime Power: 200KW/250KVA", 200, 250],
    [1079, "LG200C", "| Cummins Generator | Prime Power: 200KW/250KVA", 200, 250],
    [1080, "LG250C", "| Cummins Generator | Prime Power: 250KW/313KVA", 250, 313],
    [1082, "LG250C", "| Cummins Generator | Prime Power: 250KW/313KVA", 250, 313],
    [1084, "LG280C", "| Cummins Generator | Prime Power: 280KW/350KVA", 280, 350],
    [1085, "LG288C", "| Cummins Generator | Prime Power: 288KW/360KVA", 288, 360],
    [1086, "LG288C", "| Cummins Generator | Prime Power: 288KW/360KVA", 288, 360],
    [1087, "LG310C", "| Cummins Generator | Prime Power: 310KW/387.5KVA", 310, 387.5],
    [1088, "LG320C", "| Cummins Generator | Prime Power: 320KW/400KVA", 320, 400],
    [1089, "LG320C", "| Cummins Generator | Prime Power: 320KW/400KVA", 320, 400],
    [1091, "LG360C", "| Cummins Generator | Prime Power: 360KW/450KVA", 360, 450],
    [1093, "LG360C", "| Cummins Generator | Prime Power: 360KW/450KVA", 360, 450],
    [1095, "LG380C", "| Cummins Generator | Prime Power: 380KW/475KVA", 380, 475],
    [1096, "LG400C", "| Cummins Generator | Prime Power: 400KW/500KVA", 400, 500],
    [1097, "LG400C", "| Cummins Generator | Prime Power: 400KW/500KVA", 400, 500],
    [1098, "LG440C", "| Cummins Generator | Prime Power: 440KW/550KVA", 440, 550],
    [1099, "LG460C", "| Cummins Generator | Prime Power: 460KW/575KVA", 460, 575],
    [1100, "LG460C", "| Cummins Generator | Prime Power: 460KW/575KVA", 460, 575],
    [1102, "LG470C", "| Cummins Generator | Prime Power: 470KW/587.5KVA", 470, 587.5],
    [1103, "LG500C", "| Cummins Generator | Prime Power: 500KW/625KVA", 500, 625],
    [1104, "LG520C", "| Cummins Generator | Prime Power: 520KW/650KVA", 520, 650],
    [1106, "LG570C", "| Cummins Generator | Prime Power: 570KW/713KVA", 570, 713],
    [1108, "LG600C", "| Cummins Generator | Prime Power: 600KW/750KVA", 600, 750],
    [1109, "LG600C", "| Cummins Generator | Prime Power: 600KW/750KVA", 600, 750],
    [1110, "LG640C", "| Cummins Generator | Prime Power: 640KW/800KVA", 640, 800],
    [1113, "LG800C", "| Cummins Generator | Prime Power: 800KW/1000KVA", 800, 1000],
    [1114, "LG800C", "| Cummins Generator | Prime Power: 800KW/1000KVA", 800, 1000],
    [1123, "LG18WP", "| Weichai Generator | Prime Power: 18KW/22.5KVA", 18, 22.5],
    [1125, "LG30WP", "| Weichai Generator | Prime Power: 30KW/37.5KVA", 30, 37.5],
    [1127, "LG50WP", "| Weichai Generator | Prime Power: 50KW/62.5KVA", 50, 62.5],
    [1130, "LG100WP", "| Weichai Generator | Prime Power: 100KW/125KVA", 100, 125],
    [1131, "LG120WP", "| Weichai Generator | Prime Power: 120KW/150KVA", 120, 150],
    [1133, "LG160WP", "| Weichai Generator | Prime Power: 160KW/200KVA", 160, 200],
    [1135, "LG200WP", "| Weichai Generator | Prime Power: 200KW/250KVA", 200, 250],
    [1136, "LG250WP", "| Weichai Generator | Prime Power: 250KW/313KVA", 250, 313],
    [1137, "LG250WP", "| Weichai Generator | Prime Power: 250KW/313KVA", 250, 313],
    [1138, "LG300WP", "| Weichai Generator | Prime Power: 300KW/375KVA", 300, 375],
    [1139, "LG320WP", "| Weichai Generator | Prime Power: 320KW/400KVA", 320, 400],
    [1140, "LG350WP", "| Weichai Generator | Prime Power: 350KW/438KVA", 350, 438],
    [1141, "LG400WP", "| Weichai Generator | Prime Power: 400KW/500KVA", 400, 500],
    [1142, "LG400WP", "| Weichai Generator | Prime Power: 400KW/500KVA", 400, 500],
    [1144, "LG520WP", "| Weichai Generator | Prime Power: 520KW/650KVA", 520, 650],
    [1146, "LG640WP", "| Weichai Generator | Prime Power: 640KW/800KVA", 640, 800],
    [1148, "LG800WP", "| Weichai Generator | Prime Power: 800KW/1000KVA", 800, 1000],
    [1154, "LG1300WP", "| Weichai Generator | Prime Power: 1300KW/1625KVA", 1300, 1625],
    [1155, "LG1400WP", "| Weichai Generator | Prime Power: 1400KW/1750KVA", 1400, 1750],
    [1156, "LG1500WP", "| Weichai Generator | Prime Power: 1500KW/1875KVA", 1500, 1875],
    [1157, "LG1600WP", "| Weichai Generator | Prime Power: 1600KW/2000KVA", 1600, 2000],
    [1159, "LG1800WP", "| Weichai Generator | Prime Power: 1800KW/2250KVA", 1800, 2250],
    [1160, "LG1800WP", "| Weichai Generator | Prime Power: 1800KW/2250KVA", 1800, 2250],
    [1161, "LG2000WP", "| Weichai Generator | Prime Power: 2000KW/2500KVA", 2000, 2500],
    [1162, "LG2200WP", "| Weichai Generator | Prime Power: 2200KW/2750KVA", 2200, 2750],
    [1163, "LG2400WP", "| Weichai Generator | Prime Power: 2400KW/3000KVA", 2400, 3000],
    [1164, "LG2600WP", "| Weichai Generator | Prime Power: 2600KW/3250KVA", 2600, 3250]
  ].map(([n, genset, line, kW, kVA]) => ({ supplierId: "longkai-power", n, genset, line, act: "headkw", level: "prime", kW, kVA, khoa: "điều phối 12/12/2026 (soát #1542 N4)",
    why: `[longkai-power n${n} ${genset}] dòng tiêu đề tờ "${line}": kW tổ máy ${kW} theo dòng đó (kVA ${kVA} trùng bảng, kW trùng số trong tên)` }));
  function rowExceptions(s, list, note) {
    const ex = [...ROW_EXCEPTIONS, ...DISP_EXCEPTIONS, ...COT_CHEP_LECH, ...DONG_NGHI_SAI, ...SUA_GIA_TRI_SAI_67, ...CHANGCHAI_COT, ...KACHAI_SPI_U24M, ...CHUA_CHUAN_43, ...GP_CGM_TONG, ...LONGKAI_HEAD_KW].filter((x) => x.supplierId === s.id);
    if (!ex.length) return list;
    const out = [];
    for (const o of list) {
      const lines = [o.line, ...(o.lines?.header || []), ...(o.lines?.rows || [])].filter((x) => x != null).map((x) => String(x).trim());
      // Every entry that matches is applied, in list order (gia-tri-sai 24/11/2026: a row may need a second figure dropped,
      // e.g. the LZ1750 rows' weight (19/11) and fuel (24/11)); `drop` ends the row.
      const gset = o.kind === "genset" ? o.model : o.genset;
      const xs = ex.filter((x) => x.n === o.n && (x.genset ? gset && keyOf(gset) === keyOf(x.genset) : o.kind === "engine" && keyOf(o.model) === keyOf(x.model)) && lines.includes(x.line.trim()));
      if (!xs.length) { out.push(o); continue; }
      // `setgenset` may give several records (one per genset name); each later entry applies to every one of them.
      let cur = [o];
      for (const x of xs) {
        note({ n: o.n, title: o.title }, o.table, o.row ?? null, "ngoại lệ theo dòng", `${x.act}: ${x.khoa}, ${x.why}`);
        cur = cur.flatMap((c) => { const r = applyRowException(c, x); return r == null ? [] : Array.isArray(r) ? r : [r]; });
        if (!cur.length) break;
      }
      out.push(...cur);
    }
    return out;
  }
  // One ROW_EXCEPTIONS entry on one record; null = the row gives no record.
  function applyRowException(o, x) {
    {
      if (x.act === "drop") return null;
      if (x.act === "nopower") return { ...o, power: null };
      // `setfreq` (cao-lai-15-ncc-2, điều phối 12/12/2026): trang tự mâu thuẫn tần số (tên trang ↔ dòng "Frequency" của chính bảng),
      // tần số theo DÒNG của bảng; chỉ khi bản ghi đọc ra tần số `from` (nguồn đổi → giữ như đọc).
      if (x.act === "setfreq") return o.freq === x.from ? { ...o, freq: x.freq } : o;
      // `setmodel` (GP_CGM_TONG, Khoa 08/12/2026): the engine code of a summary-table row is the one of the supplier's own datasheet: only an
      // ENGINE record read as `from` (the source changed → kept as read); the row's other figures stay.
      if (x.act === "setmodel") return o.kind === "engine" && keyOf(o.model) === keyOf(x.from) ? { ...o, model: x.to } : o;
      // `setgenset` (changchai-n2002, Khoa 07/12/2026): the genset model(s) `to` of the record, only when it was read as `from` (the source
      // changed → kept as read); several names give one record each (an array).
      if (x.act === "setgenset") return keyOf(o.genset || "") === keyOf(x.from) ? x.to.map((g) => ({ ...o, genset: g })) : o;
      // `droppowerunit` (chua-chuan-43): one unit of one rating, only when its figure is `from` (the source changed → kept as read).
      if (x.act === "droppowerunit") {
        const lv = o.power?.[x.level];
        if (!lv || lv[x.unit] !== x.from) return o;
        const { [x.unit]: _gone, ...rest } = lv, power = { ...o.power };
        if (Object.keys(rest).length) power[x.level] = rest; else delete power[x.level];
        return { ...o, power: Object.keys(power).length ? power : null };
      }
      // `headkw` (LONGKAI_HEAD_KW): the kW of one rating from the sheet's own heading line, only when the record has that rating's kVA as
      // listed and no kW (the source changed → kept as read).
      if (x.act === "headkw") {
        const lv = o.power?.[x.level];
        if (!lv || lv.kVA !== x.kVA || lv.kW != null) return o;
        return { ...o, power: { ...o.power, [x.level]: { kVA: lv.kVA, kW: x.kW } } };
      }
      // `builds` (vo-giam-thanh): only the values of those builds (a spec whose title names one); a value of another build stays.
      else if (x.act === "dropspec") return { ...o, specs: (o.specs || []).filter((sp) => !x.keys.includes(sp.key) || (x.builds && !x.builds.includes(buildOf(sp.label)))) };
      // `dropalt` (cot-chep-lech): the alternator code of the row is not trusted: the engine record keeps the row without `other`, the
      // alternator record of the row gives nothing (no alternator code, no alternator make from it).
      else if (x.act === "dropalt") return o.kind === "alternator" ? null : { ...o, other: null };
      // dong-nghi-sai (Q8): the make the row got from the PAGE TITLE only (`via` "tên trang") is left out; makes read from the row, a header or the maker itself stay.
      else if (x.act === "dropmake") return { ...o, makes: (o.makes || []).filter((m) => m.via !== x.via) };
      else if (x.act === "unitspec") {
        // Only a spec whose value is word for word `from` (the source changed → read as before).
        const specs = (o.specs || []).map((sp) => (x.keys.includes(sp.key) && String(sp.value).trim() === x.from ? { ...sp, unitMissing: { why: x.why, khoa: x.khoa } } : sp));
        return { ...o, specs };
      } else if (x.act === "unsurespec") {
        // gia-tri-sai (Khoa 24/11/2026, googol "Weight (kg)"): the source does not say whose figure this is (engine or set).
        // The spec stays and is shown, flagged `unconfirmed`; spec-norm marks it missing "confirm", so no rule scores or
        // filters with it (config-bot NORM_GAP, row-flags absurdOf). Only a value word for word `from`.
        const specs = (o.specs || []).map((sp) => (x.keys.includes(sp.key) && String(sp.value).trim() === x.from ? { ...sp, unconfirmed: { why: x.why, khoa: x.khoa } } : sp));
        return { ...o, specs };
      } else if (x.act === "fixspec") {
        // Replace only a spec whose value is word for word the source's `from`; any other value (the source changed) is left as read.
        const fixed = [];
        const specs = (o.specs || []).map((sp) => {
          const f = x.fixes.find((y) => y.key === sp.key && String(sp.value).trim() === y.from);
          if (!f) return sp;
          fixed.push({ key: f.key, from: f.from, to: f.to, why: f.why, src: f.src });
          return { ...sp, value: f.to, fixed: { from: f.from, why: f.why, src: f.src } };
        });
        return fixed.length ? { ...o, specs, fixed: [...(o.fixed || []), ...fixed] } : o;
      }
    }
    return o;
  }
  // One row written word for word in several tables of the same supplier (a dealer's page per series that repeats the
  // same genset row, a PDF table and the page's own table; 5,250 of 64,788 records on 2026-11-16) is one record, not
  // several (Khoa 2026-11-14: "gộp", not dropped: dropping the repeats took the only make of 59 models). The first
  // record stays; the makes, figures, power, frequency and alternator of the repeats are added to it, and their sources
  // go in `also` ({ n, table, row, title }). A fromLine record (a product line's power row) is never merged, nor two
// records of different frequencies.
  function mergeRepeats(list) {
    const first = new Map(), out = [];
    for (const o of list) {
      if (!o.line || o.fromLine) { out.push(o); continue; }
      // A row in both a 50 Hz and a 60 Hz table (wintpower WT-SC138) stays twice: one record per frequency.
      // Every record kept stays in the list of its row: a third record of the 60 Hz table must merge into the
      // 60 Hz record, not stay alone because the first record of the row is 50 Hz (R303: 33 repeats of nenjo-generator).
      // A record of a `parts` sheet (PDF đợt 1) stays its sheet's own (PDF câu 8, 13/12/2026): two sheets of one set name with
      // two engines (kaihua KH-250GF NTA855-G1 / QSM11-G1, "Model: 312.5kVA KH-250GF" on both) share the head line and often the
      // alternator; merged, the figures of two configurations met in one alternator record.
      const k = `${o.kind}\n${keyOf(o.model)}\n${String(o.line).trim()}${o.sheetParts ? `\n${o.n}` : ""}`, kept = first.get(k) || [];
      const f = kept.find((x) => !(x.freq && o.freq && x.freq !== o.freq));
      if (!f) { kept.push(o); first.set(k, kept); out.push(o); continue; }
      for (const m of o.makes || []) if (!f.makes.some((x) => x.name === m.name && x.via === m.via)) f.makes.push(m);
      // A new array: the engine and alternator records of one row share theirs.
      const add = (o.specs || []).filter((sp) => !f.specs.some((x) => x.key === sp.key && x.value === sp.value));
      if (add.length) f.specs = [...f.specs, ...add];
      if (!f.power && o.power) f.power = o.power;
      if (!f.freq && o.freq) f.freq = o.freq;
      if (!f.other && o.other) f.other = o.other;
      if (o.own) f.own = true;
      if (f.fuel !== o.fuel) { delete f.fuel; delete f.fuelFrom; delete f.fuelWhy; } // the same row, two tables saying different fuels: none
      (f.also = f.also || []).push({ n: o.n, table: o.table, row: o.row, title: o.title });
    }
    return out;
  }
  // Genset tables whose engine cell IS an engine model, written so that isCode does not take it (bảng bỏ sót, Khoa duyệt
  // 20/11/2026; catalog-c-de-xuat.md 1.1 lớp X): MTU "12V 1600 G10F" (spaces), Kohler "KDW 702 (M)" / "KSD 1403 TCA", Scania
  // "OC16 071A 02 81 (E)", "MTU 8V4000 GS/L32". A list checked by hand, not a rule: a rule taking spaced codes would reach
  // every table (the 4 tables were found among 82 by hand). A table is read only when supplier, n AND its first header line,
  // word for word, match (a re-crawled page with another header lapses, noted). Each layout names the cells (cellsOf of the
  // row): model (the genset), engine, power levels { kVA | kW: cell }, specs [key, cell, label as the header writes it];
  // `freq` from the header ("kVA - 50 Hz"); `cells`: the cell counts of a row with an engine. A row of another count (the
  // silent version "GP610 SM/M | S | 370 | 5000 | …", lees' unnamed "800 | 43.0 | …" rows) names no engine: left out, noted.
  // An engine cell's trailing "(M)" / "(E)" repeats the governor column "REG" (M / E) of the same row and is not part of the
  // code; a make written before the code ("MTU 8V4000 GS/L32") is the make, not the model. No power level in the title
  // ("Electrical Power KW", lees) is "rated", as titledPowers reads one. The records are the same as a table row's (kind
  // "engine", genset, power, freq, specs, makes, other: null).
  const ENGINE_CELL_TABLES = [
    { supplierId: "green-power-generators", n: [115], header: "| | MODELLO MODEL | TIPO TYPE | POTENZA POWER | MOTORE ENGINE | SERBATOIO TANK | DIMENSIONI DIMENSIONS | PESO WEIGHT | DOWNLOAD",
      cells: [13, 16], model: 0, engine: 4, freq: 50, prime: { kVA: 2 }, standby: { kVA: 3 },
      specs: [["cyl", 6, "CIL. N."], ["fuel75", 7, "CONSUMO AL 75% PRP CONSUMPTION AT 75% PRP L/h"], ["tank", 8, "SERBATOIO TANK L"], ["weight", 12, "PESO WEIGHT kg"]] },
    { supplierId: "green-power-generators", n: [117], header: "| | MODELLO MODEL | TIPO TYPE | POTENZA POWER | MOTORE ENGINE | | SERBATOIO TANK | DIMENSIONI DIMENSIONS | PESO WEIGHT | DOWNLOAD",
      cells: [15, 18], model: 0, engine: 4, freq: 50, prime: { kVA: 2 }, standby: { kVA: 3 },
      specs: [["cyl", 6, "CIL. N."], ["fuel75", 7, "CONSUMO AL 75% PRP CONSUMPTION AT 75% PRP L/h"], ["emission", 8, "EMISSIONI EMISSIONS"], ["tank", 9, "SERBATOIO TANK DIESEL L"], ["weight", 14, "PESO WEIGHT kg"]] },
    { supplierId: "green-power-generators", n: [126], header: "| | MODELLO MODEL | TIPO TYPE | POTENZA POWER | MOTORE ENGINE | DOWNLOAD",
      cells: [10, 13], model: 0, engine: 6, freq: 50, prime: { kVA: 2 }, standby: { kVA: 3 }, specs: [["cyl", 9, "CIL. N."]] },
    { supplierId: "lees-power", n: [133], header: "| Model | Electrical Power KW | Efficiency (%) | Nox mg/m3 | Dimensions L×W×H (mm) | Weight (kg) | Specifications",
      cells: [10], model: 0, engine: 1, rated: { kW: 2 }, specs: [["dims", 7, "Dimensions L×W×H (mm)"], ["weight", 8, "Weight (kg)"]] },
    // taylor-power (45-ncc-0-model, 13/12/2026): "| <tóm tắt> | TA55P | 55 | Perkins, 1104D-44TG1, 4.4L … | Download" (5 cells)
    // under "| | Model | Model | kW | Engine | Spec Sheet": cell 1 the set, cell 2 its kW (no level written: rated), cell 3 the engine
    // sentence (`comma`). The first cell repeats the row in words ("TA55P kW: 55 Engine: …"). n101's first machine row "TA45JD" is a
    // second HEADER line of the saved table: not read. Only n101 / n102, pages whose only fuel is "Fuel: Diesel": n103 / n104 hold three
    // tables under tabs "Diesel | NG/LP | NG" and no table writes its fuel (which table is which tab would be guessed from the order).
    { supplierId: "taylor-power", n: [101, 102], header: "| | Model | Model | kW | Engine | Spec Sheet",
      cells: [5], model: 1, engine: 3, comma: true, rated: { kW: 2 }, checked: "13/12/2026" },
  ].map((x) => ({ checked: "20/11/2026", ...x }));
  // Vertical one-genset sheets, stage 1 (bang-doc-1, "bảng dọc" V1; chủ dự án 19–21/11/2026: "làm sao để đọc được thông số
  // đúng là được, cần tìm cách ngăn chặn rủi ro"): a table of "label | value" lines about ONE genset whose own "Model" line
  // names it, and that gave no record at all the other ways. Read only when ALL of these hold, else nothing (noted):
  //   - the table gave no record (every table read before keeps what it gives: nothing of it changes);
  //   - one genset model, from the "Model" / "Genset Model" / "Model Number" lines outside the engine's and the alternator's
  //     parts (two models or more, or a "Model" line with two codes: a page of several products, left out);
  //   - the model is not shaped like an engine's or an alternator's code (ALT_CODE, DOOSAN_P, FRAME_ALT), nor the table's own
  //     engine / alternator code (suppliers/bang-doc-1.test.mjs also checks it against every engine / alternator of build());
  //   - one engine code, from the engine's own line ("Engine Model | Y495D", "Engine Brand / Model | Yuchai YC16VC3300-D31",
  //     "Model" under an "Engine" heading); brand words before it are the make. "or equivalent", "Series", "/" (choices):
  //     no engine. No engine code, no record (records are an engine's or an alternator's; the genset's own name is `genset`);
  //   - a prime or a standby output with its level written in its label, in the genset's part of the sheet (before the first
  //     engine / alternator line or heading: dingbo's "Prime Power 354kW" under the engine model is the engine's), each
  //     figure with its unit in the cell, a unit cell or the label; a level written twice with other figures (a page listing
  //     products), kW and kVA that do not fit one set, prime above standby: that level / both left out. "Rated", "Power",
  //     continuous, COP: no level, not read here. Neither level left: no record.
  // Figures (specs) by their label (specKey), the same label read twice with other values: left out; in the engine's part
  // only engine / genset figures, in the alternator's only alternator figures. Records carry `sheet: "bảng dọc"`.
  const V_MODEL = /^(genset\s*model|generator\s*set\s*model|model|models?\s*(no\.?|number|#)|model\s*型号|型号|机组型号|modelo)$/i;
  // "动力型号" (power unit model, kanpor-fuan; fromLabelTable reads it as the engine too) and "Gas Engine Model" (pulita-energy) name the engine.
  const V_ENGINE = /^(((diesel|gas)\s*)?engine(\s*(model|type|brand\s*(&|and|\/)\s*model))?|发动机型号|柴油机型号|动力型号|发动机|柴油机)$/i;
  const V_ALT = /^(alternator(\s*(model|type|brand\s*(&|and|\/)\s*model))?|generator\s*model|发电机型号)$/i;
  const V_BRAND = /^((engine|alternator)\s*)?(brand|make|manufacturer)$|^(发动机|柴油机|发电机)?(品牌|厂家)$/i;
  // Unit cells of a vertical sheet that UNIT_CELL (shared by every reader) does not know: "lt" / "lt/h" (Powerpack litres), "kWm", "VDC", "RPM / Hz.".
  const V_UNIT_MORE = /^\(?(lt|ltr|litres?|liters?|lt\/h|ltr\/h|vdc|vac|mm|bar|kpa)\)?$/i;
  const V_NOTPOW =/engine|motor|alternator|generator(?!\s*set)|gross|\bnet\b|kwm|continuous|\bcop\b|fuel|consum|current|factor|%|load|torque|speed|voltage|range|nodes/i;
  function verticalCells(l) {
    let c = cellsOf(l);
    // "| Genset Model：SP28GFS", "| Noise(LP1m): 100dB(A)": label and value in one cell.
    if (c.length === 1) { const m = c[0].match(/^([^:：]{2,60})[:：]\s*(.+)$/); if (m) c = [m[1].trim(), m[2].trim()]; }
    return [String(c[0] || "").replace(/[:：\s]+$/, "").trim(), ...c.slice(1).map((x) => String(x).trim())];
  }
  const V_CODE_BRANDS = [...ENGINE_BRANDS, ...ALT_CELL_BRANDS];
  const V_MAKE_TAIL = /^(penta|deere|somer|alte|petter|wilson|infracore)$/i;
  const V_GENERIC = /^(engine|model|brand|type|make|motor|heavy|industries|industry|power|co|ltd|corp|inc|group|company|manufacturer|by)\.?$/i;
  // CLOSED lists (điều phối 21/11/2026, PR #1058; not rules: add a word only when a real cell needs it). An ALL-CAPS word
  // after the make that names a factory / another maker (V_MAKER_ALIAS: "Cummins CCEC 6BT5.9-G2", "Mitsubishi MHI …") or a
  // country / legal form (V_PLACE: "Perkins UK 1106A-70TAG4", "Perkins EU 1104A-44TG1", "Yanmar JAPAN 3TNV88") is not part
  // of the code and goes, even before a code that starts with a digit.
  const V_MAKER_ALIAS = /^(ccec|dcec|xcec|mhi|sme)$/i;
  const V_PLACE = /^(uk|usa|us|eu|prc|japan|jp|china|germany|india|korea|italy|france|sweden|ltd|inc|co|ag|gmbh)\.?$/i;
  // A part's code in a value cell: brand words, then one code ("CCEC Cummins NTA855-G2A", "PERKINS , 1106A－70TAG4"). Full-width
  // characters are read by NFKC as keyOf does ("－" is "-"). Choices ("or equivalent", "Series", "a / b") are no code.
  const vIsCode = (x) => isCode(x) || (/^[A-Z]{2}\d{3}CC$/.test(x) && isCode(x.slice(0, -1) + "B"));
  function verticalCode(v) {
    const s = String(v || "").normalize("NFKC").trim();
    // "/" is a choice ("A / B", "6BT5.9/6CT8.3") except as a one-or-two-character suffix of one code (Baudouin "6M33G750/5", "4M06G2D0/S").
    const slash = /[/／]/.test(s) && !/^[A-Z0-9][A-Z0-9.-]*\d[A-Z0-9.-]*\/[A-Z0-9]{1,2}$/.test(s);
    if (!s || slash || /\bor\b|equiv|series|optional|select|custom|或|可选|cylinder|\bcyl\b|stroke|cool|diesel|gasoline|petrol|\bgas\b|turbo|in-?line|vertical/i.test(s)) return null;
    const words = s.split(/[\s,，]+/).filter(Boolean);
    // Letter-only words before the code. No make among them: all are passed over as before ("SGC 420" stays no code:
    // westinpower's controller). With a make (bang-doc-ma-hang, điều phối 21/11/2026), words after the last make are still
    // passed over when they cannot be part of a code: the second word of a two-word make ("Volvo Penta", "Leroy Somer"),
    // a common word ("Engine", "Model", "Heavy Industries", V_GENERIC), a word in lower / mixed case ("Shanghai") or with no
    // letter ("-", "&"). The first ALL-CAPS word left stays with the code only when the code after it starts with a digit
    // ("Kohler KDI 2504M" → "KDI 2504M", "Leroy Somer LSA 46.3", "Kubota V 2203"); before a code that starts with a letter it
    // is a series / company word and goes ("FPT NEF N67TM4" → "N67TM4", "Mitsubishi SME S6R2-PTAA-C" → "S6R2-PTAA-C").
    let run = 0, last = 0;
    while (run < words.length - 1 && /^[a-z&.-]+$/i.test(words[run])) {
      if (brandIn(words[run], V_CODE_BRANDS).length) last = run + 1;
      run++;
    }
    let i = last || run;
    if (last) while (i < run && (V_MAKE_TAIL.test(words[i]) || V_GENERIC.test(words[i]) || V_MAKER_ALIAS.test(words[i]) || V_PLACE.test(words[i]) || brandIn(words[i], V_CODE_BRANDS).length || /[a-z]/.test(words[i]) || !/[A-Z]/.test(words[i]) || !/^\d/.test(words[run]))) i++;
    const code = words.slice(i).join(" ");
    // `isCode` reads a trailing "<digit>CC" as a displacement in cc ("2500cc"), so Doosan's DP222CC / DP054CC / DP086CC were no code there (since catalog-3-loi `isCode`
    // has the narrow exception DOOSAN_DP, horizontal tables read them too). In a vertical
    // sheet the Model cell is a code: a cell of two letters, three digits and CC is read by its letters before the last C.
    return vIsCode(code) ? { code, brand: words.slice(0, i).join(" ") } : null;
  }
  // The figures of one output cell: [{ kW?, kVA? }] or null when not read.
  function verticalPower(label, vals, decComma) {
    const fnum = (x) => (/^\d{1,3}(,\d{3})+$/.test(x) ? (decComma ? NaN : +x.replace(/,/g, "")) : +String(x).replace(",", "."));
    const U = (u) => (/^kva$/i.test(u) ? "kVA" : "kW");
    const unitCells = vals.filter((x) => /^(kva|kw)$/i.test(x)), figs = vals.filter((x) => !/^(kva|kw|kva\s*[/(]\s*kw\)?|kw\s*[/(]\s*kva\)?)$/i.test(x));
    if (figs.length !== 1) return null;
    const v = figs[0].replace(/\s+/g, " ").trim(), got = {};
    const withUnit = [...v.matchAll(/(\d+(?:[.,]\d+)?)\s*(kva|kw)(?![a-z])/gi)];
    if (withUnit.length && v.replace(/(\d+(?:[.,]\d+)?)\s*(kva|kw)(?![a-z])/gi, "").replace(/[\s,/，、]+/g, "") === "") {
      for (const m of withUnit) { const u = U(m[2]), f = fnum(m[1]); if (got[u] != null || !(f > 0)) return null; got[u] = f; }
      return got;
    }
    // Units in the order of a unit cell or the label ("kVA/kw | 200/160", "(kW/kVA) | 16/20", "kVA (kW) | 11.2 (11.2)").
    const order = (unitCells.length === 1 ? unitCells[0] : "") || ((vals.find((x) => /^kva\s*[/(]\s*kw\)?$|^kw\s*[/(]\s*kva\)?$/i.test(x)) || "")) || ((label.match(/(kva|kw)\s*[/(]\s*(kva|kw)/i) || [])[0] || "");
    const two = v.match(/^(\d+(?:[.,]\d+)?)\s*(?:\/|\(\s*)(\d+(?:[.,]\d+)?)\s*\)?$/);
    const ord = order.match(/(kva|kw)\s*[/(]\s*(kva|kw)/i);
    if (two && ord && U(ord[1]) !== U(ord[2])) { const a = fnum(two[1]), b = fnum(two[2]); if (!(a > 0 && b > 0)) return null; return { [U(ord[1])]: a, [U(ord[2])]: b }; }
    const one = v.match(/^(\d+(?:[.,]\d+)?)$/);
    const units = new Set([...unitCells, ...(label.match(/\b(kva|kw)\b/gi) || [])].map(U));
    if (one && units.size === 1) { const f = fnum(one[1]); return f > 0 ? { [[...units][0]]: f } : null; }
    return null;
  }
  // The alternator line of a sheet that only its product line read (o-alternator-doc, Khoa 24/11/2026: "sửa bộ đọc cho dạng ô
  // này"). A one-model datasheet whose header is one title cell and whose lines are "LABEL:" then the value on the next line
  // ("ALTERNATOR:" / "Linz PRO18S C/4", energy-gruppi n2001–2012) or "Label: value" on one line ("Alternator Model: Stamford
  // S6L1D-H41", fudiankang-hunan n2001–2009) is no label table (isLabelTable / sectionSheet) and its rows give no record; the
  // engine came only from the product line (fromLine), with no alternator. Conditions, all of them:
  //   - the table's records so far are exactly one: the fromLine engine (any other reading of the table is left as it is);
  //   - lines with no "|" only; the label is an alternator's (V_ALT: "Alternator", "Alternator Model", "发电机型号"…);
  //   - the value STARTS with a make of ALT_CELL_BRANDS, then a space, then one code (isCode; its first word has a digit);
  //     no choice ("or", "equivalent", ","), no second make, no engine make. The make is the one the cell writes ("dòng
  //     bảng"), never guessed from the code;
  //   - exactly one such line in the table (two: nothing, noted). A make with no code ("Mecc Alte", n2013): nothing, noted.
  // The alternator record takes the engine record's genset, power and frequency (the sheet is one set), its own value line as
  // `line` / `row`; the engine record's `other` becomes the code (as a table row gives both).
  const LA_CHOICE = /\bor\b|equiv|oder|optional|[,，、;；]/i;
  function labelAltCell(v) {
    const s = String(v || "").trim(), hit = ALT_CELL_BRANDS.map(([re, name]) => [s.match(re), name]).find(([m]) => m && m.index === 0);
    if (!hit) return null;
    const after = s.slice(hit[0][0].length);
    if (!/^\s/.test(after)) return null; // "Stamford/SURIRELLA 274K" (plus-power): no make-then-code cell
    let rest = after.trim();
    const tail = rest.match(/^(\S+)\s+/);
    if (tail && V_MAKE_TAIL.test(tail[1])) rest = rest.slice(tail[0].length);
    if (!rest) return { make: hit[1], code: null };
    const ok = /^\S*\d/.test(rest) && isCode(rest) && !LA_CHOICE.test(rest) && !brandIn(rest, ALT_CELL_BRANDS).length && !brandIn(rest, ENGINE_BRANDS).length;
    return { make: hit[1], code: ok ? rest : null };
  }
  function labelAltLines(s, already, note) {
    const add = [];
    (s.specTables || []).forEach((t, ti) => {
      const mine = already.filter((o) => o.table === ti);
      if (mine.length !== 1 || mine[0].kind !== "engine" || !mine[0].fromLine) return;
      const rows = t.rows || [], found = [];
      rows.forEach((l, ri) => {
        const x = String(l);
        if (x.includes("|")) return;
        const m = x.match(/^\s*([^:：]{2,40})[:：]\s*(.*)$/);
        if (!m || !V_ALT.test(m[1].trim())) return;
        if (m[2].trim()) { found.push({ ri, value: m[2].trim() }); return; }
        const nx = rows[ri + 1];
        if (nx != null && !String(nx).includes("|") && !/[:：]\s*$/.test(String(nx))) found.push({ ri: ri + 1, value: String(nx).trim() });
      });
      const got = found.map((f) => ({ ...f, cell: labelAltCell(f.value) })).filter((f) => f.cell);
      if (!got.length) return;
      if (got.length > 1) { note(t, ti, null, "bảng dọc: hai dòng đầu phát", got.map((f) => f.value).join(" ¦ ")); return; }
      const [{ ri, cell }] = got, e = mine[0];
      if (!cell.code) { note(t, ti, ri, "ô đầu phát ghi hãng nhưng không ghi được một mã", rows[ri]); return; }
      const makes = [];
      addMake(makes, cell.make, "dòng bảng");
      if (!e.other) e.other = cell.code;
      add.push({ supplierId: s.id, n: t.n, table: ti, title: String(t.title || ""), row: ri, line: rows[ri], genset: e.genset, power: e.power, freq: e.freq, header: t.header || [], specs: [], kind: "alternator", model: cell.code, makes, other: e.model });
    });
    return add;
  }
  // A bare second "Model | <code>" line read as the ENGINE (buoc-3-to-doc, họ V3 of buoc-3-bo-cuc-chua-doc.md; Khoa: "Model" trơ thứ
  // hai chỉ là động cơ khi mã KIỂM ĐƯỢC là động cơ). A closed list per supplier, not a rule: each code is already an engine key of
  // ANOTHER supplier in cn/ (suppliers/buoc-3-to-doc.test.mjs checks it against build() without this supplier); a code of the
  // supplier's own only, or near another key, stays out. The line counts as the engine's only when it is the sheet's SECOND model
  // line, after the genset's, outside any part heading, and no engine line was read yet; from it on the sheet is the engine's part
  // (an output under it is the engine's: dingbo "Prime Power 354kW" under "Model: TAD1344GE-B", the set's 329 kW is "Rated").
  //   astra-fuan: "| Model | AS165W" / "| Standby Power (kW/kVA) | 132/165" / "| Model | WP6D152E200". Out: 4B3.9-G1(MECH.),
  //     4B3.9-G11(MECH.), 4BT3.9-G1(MECH.) ("(MECH.)" written into the cell: no supplier has that key), 8M33D880E200 (no supplier), "8M33D975E310^"
  //     (the "^" mark makes another key; keyOf does not drop it, and near keys are not merged).
  //   kubota-japan: "| MODEL | Unit | SQ-3200" / "| Model | - | V2203". Z482, D1005, V1305 (no other supplier has them; "Kubota"
  //     is only in the page title "J112 | J Series | 50Hz | Products | Kubota Generator", not in the table): Khoa 25/11/2026 took the
  //     page title's "Kubota" as their make, for these 12 tables of kubota-japan ONLY (`n` + `titleMake`, an explicit list: not a rule
  //     "page title = make"). The record's make is then Kubota "tên trang", and only when the title does name Kubota.
  //   dingbo: "Genset Model: DB-329GF" / "| Model: | TAD1344GE-B". The set's own output is "Rated Power" only (no level): no record,
  //     noted "không có công suất prime / standby" (listed so the note says why, not "hai model").
  // Not listed: slong SL390 / SL420 / SL460 / SL550 / GB750 / GB1000 (slong's own keys only), sunkings WP10D238E301NG (no other
  // supplier; the page title names WP13D317E300NG), koten n211–n231 (bảng cột, họ L1: not this PR), supermaly n107 / n108 (three
  // "Model" lines, outputs "Power" only), xinhengxin n1001 ("Model | 544D" is the alternator's, the engine line writes "CCEC").
  const V_SECOND_ENGINE = [
    { supplierId: "astra-fuan", codes: "4B3.9-G12 4B3.9-G2 4BT3.9-G2 6CTA8.3-G2 6M33D572E200 6M33D633E200 6M33D670E200 6M33D725E310 8M33D800E200 BFM3G1 WP10D200E200 WP10D238E200 WP10D264E200 WP10D320E200 WP12D353E200 WP13D385E200 WP13D405E200 WP13D440E310 WP13D490E310 WP2.3D25E200 WP2.3D33E200 WP2.3D40E200 WP2.3D48E200 WP4.1D113E200 WP4.1D66E200 WP4.1D80E200 WP6D132E200 WP6D152E200 WP6D167E200 YC4A100Z-D20 YC4A140L-D20 YC4A180L-D20 YC4D60-D21 YC4D90Z-D21 YC4V35-D20 YC4V45Z-D20 YC4V55Z-D20 YC6A245L-D21 YC6B205L-D20 YC6MJ500-D30 YC6MJ540-D30 YC6MJ600-D30 YC6MK350L-D20 YC6MK420L-D20" },
    { supplierId: "kubota-japan", codes: "D1703 D722 V2203 V3300" },
    { supplierId: "kubota-japan", n: [106, 112, 114, 115, 117, 118, 119, 121, 122, 124, 125, 131], codes: "Z482 D1005 V1305", titleMake: "Kubota", khoa: "Khoa 25/11/2026" },
    // teksan (gio-scfm-teksan, Khoa duyệt 12/12/2026): the page names the set ONLY in its title ("TJ12PE6"); the one "Model" line is the
    // engine's: sources/teksan/<n>.md writes "| Engine" / "| Manufacturer | PERKINS" right above it (the crawl kept neither line). So for
    // these 11 tables (`titleGenset`) the title is the genset model and the Model line opens the engine part; "Cooling Air Flow 60 Hz" is in
    // that engine block, just before "| Alternator" (`coolAir`: radiator air, not the alternator's). Every code is an engine key of other
    // suppliers already. Out: n151–n154 (gas sets, "x m3/min" / "TBA kg/h": no figure), the 58 tables with no Model line.
    { supplierId: "teksan", n: [115, 122, 123, 131, 132, 137, 142, 146, 160, 168, 172], titleGenset: true, coolAir: /^cooling\s*air\s*flow\s*(?:50|60)\s*hz$/i,
      codes: "403D-11G 403D-15G 4M06G2D0/S 404D-22G 4M06G4D0/S 1103A-33G 4M06G6D0/S 4M06G8D0/S 1103A-33TG1 4M06G10D0/S", khoa: "Khoa duyệt 12/12/2026" },
    { supplierId: "dingbo", codes: "1103A-33G 1104A-44TG1 1104C-44TAG2 1106A-70TAG2 1206A-E70TTAG3 403A-11G1 404A-22G1 404D-22TG 6M33D572E200 6M33D633E200 TAD1344GE-B WP13D440E310 WP13D490E310" },
  ];
  // The entry a second model line's code is on (by supplier, and by table when the entry lists `n`), or undefined.
  const vSecondEngine = (sid, code, n) => V_SECOND_ENGINE.find((x) => x.supplierId === sid && (!x.n || x.n.includes(+n)) && x.codes.split(" ").some((c) => keyOf(c) === keyOf(code)));
  function verticalRecords(s, already, note) {
    const out = [], tables = s.specTables || [];
    tables.forEach((t, ti) => {
      if (!(t.rows || []).length || (already.some((o) => o.table === ti) && !columnFirstEngine(s, t))) return;
      if (GENSET_TABLES.some((x) => x.supplierId === s.id && x.n.includes(t.n))) return;
      const lines = [...(t.header || []), ...t.rows];
      const cols = columnSheets(lines, { pct: COLUMN_FIRST.includes(s.id) });
      if (cols) {
        let src = { header: t.header || [], rows: t.rows };
        // The engine table right after it (koten), when the genset sheet has no engine line of its own.
        const nx = tables[ti + 1], nl = nx && +nx.n === +t.n ? [...(nx.header || []), ...nx.rows] : [];
        const nc = nl.length ? cellsOf(nl[0]) : [];
        if (nc.length === cols.length + 1 && V_ENGINE.test(nc[0]) && /model/i.test(nc[0]) && !cols.some((col) => col.some((l) => V_ENGINE.test(cellsOf(l)[0] || "")))) {
          const ec = columnSheets([`| Model | ${nc.slice(1).join(" | ")}`, ...nl.slice(1)]);
          const agree = ec && cols.every((col, j) => { const a = colHz(col), b = colHz(ec[j]); return a != null && a === b; });
          if (!agree) note(t, ti, null, "bảng cột: bảng động cơ liền sau không khớp tần số / tốc độ từng cột, không ghép", nl[0]);
          // Only the engine's code: the engine table's own figures are its own records' (that table is read the common way), and a
          // figure of the record must stand in the record's table (spec-standard points at `table`).
          else { cols.forEach((col, j) => col.push("| Engine", `| Model | ${nc[j + 1]}`)); src = { header: t.header || [], rows: [...t.rows, ...nl] }; }
        }
        cols.forEach((col, j) => out.push(...(verticalSheet(s, t, ti, col, (reason, detail) => note(t, ti, null, `bảng cột (cột ${j + 1}): ${reason}`, detail), { column: j, src }) || [])));
        return;
      }
      out.push(...(verticalSheet(s, t, ti, lines, (reason, detail) => note(t, ti, null, "bảng dọc: " + reason, detail)) || []));
    });
    return out;
  }
  // The frequency a vertical sheet's own lines write under a label (buoc-3-to-doc, điểm 2 của đo gộp lượt 8: kubota-japan "| Frequency |
  // Hz | 60" was not read, so 60 Hz sets went into 50 Hz bids). freqIn(…, true) reads a label only right before its figure; a unit
  // cell between ("| Frequency | Hz | 50") or a speed line was missed. Read here, line by line, only:
  //   - a frequency label alone ("Frequency", "Rated frequency", "频率", "(Hz)") with ONE value 50 / 60 (a "Hz" unit cell may stand between);
  //   - a speed label alone ("Speed", "Engine Speed", "Rated speed", "Rated rotation speed", "Engine speed Rated", "转速") with ONE value
  //     1500 / 1800 and its unit rpm / r/min written (unit cell, value or label): 1500 → 50, 1800 → 60, freqIn's own rule;
  //   - "Speed / Frequency | RPM / Hz. | 1500/50", "Frequency/Speed | 50Hz/1500rpm": each part read as above, all parts agreeing.
  // "50/60", "1500/1800", "50Hz | 60Hz" (two values), "Frequency regulation", "Max. stand by power at rated RPM": nothing. Returns the
  // set of frequencies so written (two of them: the caller leaves the frequency empty).
  const V_FREQ_LABEL = /^(?:rated\s+|output\s+)?(?:frequency|freq\.?)(?:\s*[(（]\s*hz\s*[)）])?$|^(?:额定)?频率(?:\s*[(（]\s*hz\s*[)）])?$/i;
  const V_SPEED_LABEL = /^(?:(?:rated|engine|rotation|rotating)\s+)*speed(?:\s+rated)?(?:\s*[(（]\s*(?:rpm|r\/min)\s*[)）])?$|^(?:额定)?转速(?:\s*[(（]\s*(?:rpm|r\/min)\s*[)）])?$/i;
  const V_BOTH_LABEL = /^(?:speed\s*[/／]\s*frequency|frequency\s*[/／]\s*speed)$/i;
  const RPM_U = /^(?:rpm|r\/min|r\.p\.m\.?)$/i;
  function vFreqLines(cs) {
    const got = new Set();
    const hz = (v, unit) => { const m = String(v).match(/^(50|60)\s*(hz)?$/i); return m && (m[2] || unit) ? +m[1] : null; };
    const rpm = (v, unit) => { const m = String(v).match(/^(1500|1800)\s*(rpm|r\/min)?$/i); return m && (m[2] || unit) ? (m[1] === "1500" ? 50 : 60) : null; };
    for (const c of cs) {
      const label = String(c[0] || ""), vals = c.slice(1).filter(Boolean);
      if (V_FREQ_LABEL.test(label)) {
        const u = vals.filter((x) => /^hz\.?$/i.test(x)), v = vals.filter((x) => !/^hz\.?$/i.test(x));
        const f = v.length === 1 ? hz(v[0], true) : null; // under its own label the figure is the frequency, as freqIn's "Frequency: 50"
        if (f) got.add(f);
      } else if (V_SPEED_LABEL.test(label)) {
        const u = vals.filter((x) => RPM_U.test(x)), v = vals.filter((x) => !RPM_U.test(x));
        const f = v.length === 1 ? rpm(v[0], u.length === 1 || /rpm|r\/min/i.test(label)) : null;
        if (f) got.add(f);
      } else if (V_BOTH_LABEL.test(label)) {
        const u = vals.filter((x) => /^(?:rpm|r\/min)\s*[/／]\s*hz\.?$|^hz\.?\s*[/／]\s*(?:rpm|r\/min)$/i.test(x)), v = vals.filter((x) => !u.includes(x));
        if (v.length !== 1 || u.length > 1) continue;
        const parts = v[0].split(/\s*[/／]\s*/), units = u.length ? u[0].split(/\s*[/／]\s*/) : [];
        if (parts.length !== 2 || (units.length && units.length !== 2)) continue;
        const fs = parts.map((p, i) => { const un = units[i] || ""; return /hz/i.test(un) || /hz$/i.test(p) ? hz(p, /hz/i.test(un)) : rpm(p, RPM_U.test(un)); });
        if (fs.every((f) => f) && fs[0] === fs[1]) got.add(fs[0]);
      }
    }
    return got;
  }
  function verticalSheet(s, t, ti, lines, say, col = null) {
    const out = [];
    {
      const cs = lines.map(verticalCells);
      // One genset down the page: most lines a label and at most two values; not the dotted "Manufacturer……CUMMINS" kind.
      if (cs.filter((c) => c.length <= 3).length < lines.length * 0.6 || lines.filter((l) => /[….]{5,}/.test(l)).length >= 3) return out;
      if (!cs.slice(0, 8).some((c) => V_MODEL.test(c[0]) && c.slice(1).some((x) => vIsCode(x)))) return out;
      const decComma = lines.some((l) => /\d,\d{1,2}(?![\d,])/.test(l));
      const models = new Map(), engines = new Map(), alts = new Map(), levels = { prime: [], standby: [] }, specs = [];
      let part = null, partSeen = false, engBrand = null, multi = null, ratingCols = null, pendBore = null, titleMake = null;
      // V_SECOND_ENGINE `titleGenset` (teksan): the title, when it is one code, is the genset's model line.
      const titled = !col && V_SECOND_ENGINE.find((x) => x.titleGenset && x.supplierId === s.id && x.n.includes(+t.n));
      const title0 = String(t.title || "").trim();
      if (titled && vIsCode(title0) && !/\s/.test(title0)) models.set(keyOf(title0), { code: title0, brand: "" });
      cs.forEach((c, li) => {
        if (c.length === 1) { const h = headingOf(c[0]); if (h !== undefined && h !== "keep") { part = h; if (h) partSeen = true; } return; }
        const label = c[0], vals = c.slice(1).filter(Boolean);
        if (!label || !vals.length) return;
        // A rating table across ("| Voltage, Frequency | Prime | Standby" then "| 400V, 50 Hz | 680 kVA / 544 kW | 750 kVA / 600 kW"): the
        // header names a level per column, the row under it gives that level's output (Powerpack). Only before any part heading.
        if (!partSeen && /^voltage/i.test(label) && vals.length >= 2 && vals.every((x) => PRIME_RATE.test(x) !== STANDBY.test(x))) { ratingCols = vals.map((x) => (PRIME_RATE.test(x) ? "prime" : "standby")); return; }
        if (ratingCols && !partSeen && /^\d{3}\s*V\b/i.test(label) && vals.length === ratingCols.length) {
          vals.forEach((x, i) => { const p = verticalPower(ratingCols[i], [x], decComma); if (!p) say("công suất có nhãn mức nhưng không đọc được số / đơn vị", lines[li]); else levels[ratingCols[i]].push({ p, line: lines[li] }); });
          return;
        }
        // "| Bore | mm | 150" then "| Stroke | mm | 185": one figure "150 × 185" (the catalog's `bore` is bore × stroke); a Stroke with no Bore line above it reads as before.
        if (part === "engine" && /^(bore|stroke)$/i.test(label)) {
          const sv = vals.filter((x) => !UNIT_CELL.test(x)), val = sv.length === 1 ? specVal(sv[0]) : null;
          if (/^bore$/i.test(label)) { pendBore = val && /^\d+(\.\d+)?$/.test(String(val)) ? val : null; if (pendBore) return; }
          else if (pendBore && val && /^\d+(\.\d+)?$/.test(String(val))) { const both = `${pendBore} × ${val}`; pendBore = null; if (specFits("bore", both)) { specs.push({ key: "bore", label: "Bore × Stroke", value: both }); return; } }
        }
        // "| Speed / Frequency | RPM / Hz. | 1500/50": two units, two figures, in order: the engine speed is the first ("1500 rpm").
        if (part === "engine" && /^speed\b/i.test(label) && vals.length === 2 && /^rpm\s*\/\s*hz\.?$/i.test(vals[0]) && /^\d{3,4}\s*\/\s*\d{2}$/.test(vals[1])) { specs.push({ key: "speed", label, value: vals[1].split("/")[0].trim() + " rpm" }); return; }
        const codes = vals.map(verticalCode).filter(Boolean);
        if (V_MODEL.test(label) && !V_ENGINE.test(label)) {
          if (codes.length > 1) { multi = lines[li]; return; }
          if (!codes.length) return;
          // V_SECOND_ENGINE: the second bare model line, a code checked as an engine's, is the engine line and opens its part.
          const second = !part && !col && models.size === 1 && !engines.size && !models.has(keyOf(codes[0].code)) && vSecondEngine(s.id, codes[0].code, t.n);
          if (second) {
            engines.set(keyOf(codes[0].code), codes[0]); part = "engine"; partSeen = true; if (second.titleMake) titleMake = second.titleMake; return;
          }
          const to = part === "engine" ? engines : part === "alternator" ? alts : models;
          to.set(keyOf(codes[0].code), codes[0]);
          return;
        }
        // "| Engine | Specifications", "| ALTERNATOR | Specification": a heading written in two cells.
        if (V_ENGINE.test(label)) { partSeen = true; if (codes.length === 1) engines.set(keyOf(codes[0].code), codes[0]); else if (!/\d/.test(vals.join(" "))) part = "engine"; return; }
        if (V_ALT.test(label)) { partSeen = true; if (codes.length === 1) alts.set(keyOf(codes[0].code), codes[0]); else if (!/\d/.test(vals.join(" "))) part = "alternator"; return; }
        if (part === "engine" && V_BRAND.test(label)) { engBrand = vals[0]; return; }
        if (/^engine\s*(brand|make|manufacturer)$/i.test(label)) { engBrand = vals[0]; return; }
        const lv = PRIME_RATE.test(label) ? "prime" : STANDBY.test(label) ? "standby" : null;
        // COLUMN_FIRST (koten): "| 100% Prime power | 5.6 | 6.58" is the consumption at that load (the page's heading "Fuel Comsuption
        // (L/Hr)" is not in the saved table), read by its label as fromLabelTable reads it, not as an output.
        const cfFuel = col && COLUMN_FIRST.includes(s.id) && /^fuel(75|50)?$/.test(specKey(label) || "");
        if (lv && !cfFuel && !(PRIME_RATE.test(label) && STANDBY.test(label)) && !V_NOTPOW.test(label)) {
          if (part || partSeen) return; // an output in the engine's or the alternator's part is theirs
          const p = verticalPower(label, vals, decComma);
          if (!p) { say("công suất có nhãn mức nhưng không đọc được số / đơn vị", lines[li]); return; }
          levels[lv].push({ p, line: lines[li] });
          return;
        }
        let sk = partKey(specKey(label), part, label);
        if (titled && part === "engine" && titled.coolAir.test(String(label).trim()) && vals.length === 1 && specFits("coolAir", vals[0])) sk = "coolAir";
        // Ngoại lệ đề mục (HEADING_KEYS, sua-3-nhan-thong-so câu 2): westinpower n1117 / 1119 / 1121 đi đường bảng dọc này.
        const hk = !sk && HEADING_KEYS.find((x) => x.supplierId === s.id && t.n >= x.from && t.n <= x.to && x.label.test(String(label || "").trim()));
        if (hk && vals.length === 1 && !/^\d+[.,]$/.test(String(specVal(vals[0]) || ""))) sk = hk.key;
        if (!sk) return;
        const scope = SPEC[sk].scope;
        if (part === "alternator" ? scope !== "alternator" : part === "engine" ? scope === "alternator" : false) return;
        // "| Bore x Stroke | mm (in.) | 87.0 x 92.4 (3.43 x 3.64)" (kubota; duong-kinh-hanh-trinh-2 câu 3): the unit cell of a bore line in two
        // units is the unit cell, kept on the spec (`unitCell`) for spec-norm to read the mm part as written.
        const twoUnit = sk === "bore" ? vals.find((x) => BORE_TWO_UNIT.test(x)) : null;
        const nUnit = vals.filter((x) => newUnitCell(sk, x) && !UNIT_CELL.test(x) && !V_UNIT_MORE.test(x));
        const sv = vals.filter((x) => !UNIT_CELL.test(x) && !V_UNIT_MORE.test(x) && x !== twoUnit && !newUnitCell(sk, x)), val = specVal(sv[0]);
        // A unit cell only V_UNIT_MORE knows ("| Displacement | lt | 19,6") goes back after the figure ("19,6 lt"), so the figure keeps its unit.
        const mu = vals.filter((x) => V_UNIT_MORE.test(x) && !UNIT_CELL.test(x));
        const withUnit = val && mu.length === 1 && /^\d+(?:[.,]\d+)?$/.test(val) ? `${val} ${mu[0].replace(/^ltr?(?=\/|$)/i, "L")}` : null; // "lt" is the Turkish litre mark: "lt/h" is written L/h (same unit, no conversion)
        const value = withUnit && specFits(sk, withUnit) ? withUnit : val; // a key whose pattern does not take a unit (disp) keeps the bare figure
        // A table across (buoc-3-l1): "| Fuel Tank Capacity | 8hrs | 8hrs" (koten) is a running time, not a capacity: left out.
        if (col && sk === "tank" && /^\d+(?:\.\d+)?\s*(h|hrs?|hours?)$/i.test(String(value || ""))) { say("dung tích bồn ghi bằng giờ chạy, không đọc", lines[li]); return; }
        if (sv.length === 1 && value && specFits(sk, value)) specs.push({ key: sk, label, value, ...(twoUnit ? { unitCell: twoUnit } : {}), ...(nUnit.length === 1 ? { unitCell: nUnit[0] } : {}) });
        else if (sk === "bore" && sv.length === 1 && value) { const cb = comboSpecs(label, sv[0]); if (cb) specs.push(cb); } // comboSpecs
      });
      const base = { supplierId: s.id, n: t.n, table: ti, title: String(t.title || "") };
      if (multi) { say("một dòng Model ghi hai mã: trang nhiều sản phẩm", multi); return; }
      // No genset model line but an engine part heading (Powerpack: the page names the genset only in its title, "Baudouin PG750-B 750 kVA
      // Diesel Generator | Powerpack Generator"): the one code of the title that is not the engine's or the alternator's is the genset.
      if (!models.size && partSeen && engines.size === 1) {
        const tcodes = [...new Set(String(t.title || "").split(/\s[|–-]\s|\|/)[0].split(/\s+/).filter((w) => /\d/.test(w) && /[a-z]/i.test(w) && isCode(w)).map(keyOf))].filter((k) => !engines.has(k) && !alts.has(k));
        if (tcodes.length === 1) { const w = String(t.title || "").split(/\s[|–-]\s|\|/)[0].split(/\s+/).find((x) => keyOf(x) === tcodes[0]); models.set(tcodes[0], { code: w, brand: "" }); }
      }
      if (models.size !== 1) { say(models.size ? "bảng ghi từ hai model tổ máy trở lên" : "không có model tổ máy", [...models.values()].map((x) => x.code).join(", ")); return; }
      const [gk, g] = [...models][0];
      if (engines.size !== 1) { say(engines.size ? "bảng ghi hai mã động cơ" : "không có mã động cơ", [...engines.values()].map((x) => x.code).join(", ")); return; }
      const [ek, e] = [...engines][0];
      const a = alts.size === 1 ? [...alts.values()][0] : null;
      if (ALT_CODE.test(g.code) || DOOSAN_P.test(g.code) || FRAME_ALT.test(g.code) || gk === ek || (a && gk === keyOf(a.code)) || V_PART_MODELS.includes(gk)) { say("model tổ máy trùng / giống mã động cơ hoặc đầu phát", g.code); return; }
      const power = {};
      for (const lv of ["prime", "standby"]) {
        const got = levels[lv];
        if (!got.length) continue;
        const same = got.every((x) => JSON.stringify(x.p) === JSON.stringify(got[0].p));
        if (!same) { say(`công suất ${lv} ghi hai lần khác số`, got.map((x) => x.line).join(" ¦ ")); continue; }
        const p = got[0].p;
        if (p.kW != null && p.kVA != null) { const f = fitPair(p.kVA, p.kW); if (!f || f.kVA !== p.kVA) { say(`kW / kVA ${lv} không khớp một tổ máy`, got[0].line); continue; } }
        power[lv] = p;
      }
      if (power.prime && power.standby && ["kW", "kVA"].some((u) => power.prime[u] != null && power.standby[u] != null && power.prime[u] > power.standby[u])) {
        say("prime lớn hơn standby", JSON.stringify(power)); delete power.prime; delete power.standby;
      }
      if (!power.prime && !power.standby) { say("không có công suất prime / standby ghi rõ ở phần tổ máy", g.code); return; }
      // A key written twice with two figures is ambiguous and dropped — except the keys of MULTI, whose field holds several facts of
      // its own (genset.ambient is "nhiệt độ môi trường, độ cao": "| Standard Ambient Temperature | 40°C" and "| Altitude Condition |
      // ≤1000m" of superwatt are both true, buoc-4-h). Each value is kept once; the rest is unchanged.
      const seen = new Map(), more = [];
      for (const x of specs) {
        const k = dupKey(x.key, x.label);
        if (MULTI.has(k)) { if (!more.some((y) => y.key === k && y.value === x.value)) more.push(x); continue; }
        if (!seen.has(k)) seen.set(k, x);
        else if (seen.get(k) && seen.get(k).value !== x.value) { say("thông số ghi hai lần khác số", `${k}: ${seen.get(k).value} / ${x.value}`); seen.set(k, null); }
      }
      const sp = saneSpecs([...[...seen.values()].filter(Boolean), ...more], power, (x) => say("số vô lý so với công suất", `${x.key}=${x.value}`));
      // The frequency the sheet writes: by a label right before the figure (freqIn) or a labelled line of its own (vFreqLines).
      // Both 50 and 60 written: none (noted).
      const fh = freqHits(lines.join(" "), true), fset = vFreqLines(cs);
      if (fh.f50) fset.add(50);
      if (fh.f60) fset.add(60);
      if (fset.size > 1) say("tần số / tốc độ ghi cả 50 lẫn 60 Hz: để trống tần số", g.code);
      // The page title naming the OTHER frequency ("J324 | J Series | 50Hz | … Kubota Generator" over "| Frequency | Hz | 60", kubota-japan
      // n125): the source contradicts itself, the frequency is left empty (noted). The title never gives a frequency here.
      const tf = freqIn(base.title), trust = fset.size === 1 && tf && tf !== [...fset][0] && SHEET_FREQ_TRUST.find((x) => x.supplierId === s.id && x.n === t.n && x.genset === g.code && x.freq === [...fset][0] && lines.some((l) => String(l).trim() === x.line));
      const clash = fset.size === 1 && tf && tf !== [...fset][0] && !trust;
      if (trust) say("ngoại lệ tần số theo tờ", `${trust.khoa}, ${trust.why}`);
      if (clash) say("tên trang ghi tần số khác dòng của tờ: để trống tần số", `${base.title} ¦ ${[...fset][0]} Hz`);
      const freq = fset.size === 1 && !clash ? [...fset][0] : null;
      const titleHead = base.title.split(/\s[|–-]\s|\|/)[0];
      const makesOf = (code, list, brandCell) => {
        const ms = [], cell = brandIn(code.brand, list), b = brandIn(brandCell || "", list), ttl = brandIn(titleHead, list);
        if (cell.length === 1) addMake(ms, cell[0], "dòng bảng");
        else if (b.length === 1) addMake(ms, b[0], "dòng bảng");
        else if (b.length === 2 && b.includes("Doosan") && b.includes("Hyundai")) addMake(ms, "Doosan", "dòng bảng"); // "HYUNDAI DOOSAN" is one maker (SAME_MAKER); the catalog names it Doosan
        else if (ttl.length === 1) addMake(ms, ttl[0], "tên trang");
        return ms;
      };
      // A column of a table across (columnSheets) keeps the table's own lines (word for word) and says which column it is.
      const common = { ...base, genset: g.code, power, freq, specs: sp, lines: col ? col.src : { header: t.header || [], rows: t.rows }, sheet: "bảng dọc", ...(col ? { column: col.column } : {}) };
      // V_SECOND_ENGINE `titleMake` (kubota-japan Z482 / D1005 / V1305, Khoa 25/11/2026): the page title's make, only when the table gave none
      // and the title does name that make (anywhere in it: "J112 | J Series | 50Hz | Products | Kubota Generator").
      const engMakes = makesOf(e, ENGINE_BRANDS, engBrand);
      if (titleMake && !engMakes.length) {
        if (brandIn(base.title, ENGINE_BRANDS).includes(titleMake)) addMake(engMakes, titleMake, "tên trang");
        else say("tên trang không ghi hãng của danh sách: để trống hãng", base.title);
      }
      out.push({ ...common, kind: "engine", model: e.code, makes: engMakes, other: a ? a.code : null, specs: sp.filter((x) => SPEC[x.key].scope !== "alternator") });
      if (a && !ALT_PREFIX.test(a.code)) out.push({ ...common, kind: "alternator", model: a.code, makes: makesOf(a, ALT_BRANDS, null), other: e.code, specs: sp.filter((x) => SPEC[x.key].scope !== "engine") });
    }
    return out;
  }
  // Models across, one per column (buoc-3-l1, họ L1 of buoc-3-bo-cuc-chua-doc.md: "| Model | KW38D5 | KW45D6", then "| Frequency |
  // 50Hz | 60Hz", "| Prime Power | 30kW/38kVA | 36kW/45kVA"): verticalRecords splits the table into one "label | value" sheet per
  // column, each read by the one-genset rules of verticalSheet (genset model, ONE engine code, prime / standby with the level in the
  // label, specs by label). Recognised only when ALL of these hold, else the table is left as before:
  //   - a "Model" line (V_MODEL label, a part heading like "Genset Specification" may stand before it) within the first 8 lines whose
  //     value cells are k >= 2 codes, all different, nothing after them;
  //   - each other line is read only when its value cells are exactly the last k cells (label cells before them: words, a unit
  //     cell, a part heading; never a figure) or, for an output, 2k cells that pair up as one "kW" cell and one "kVA" cell per
  //     column, each with its unit written in the cell ("| Prime Power | 32kW | 40kVA | 36kW | 45kVA"). A line with another count
  //     of cells (a value written once for all columns, "| Phase | single/three |", "| Engine Specification | Engine Brand | YTO")
  //     gives nothing but its part heading: which columns it is meant for is not written. A line whose value is in the first
  //     column only (a merged cell) gives nothing either;
  //   - a column whose cell is empty gets no line.
  // A genset sheet with no engine line, followed in the SAME source by a table that starts "| Engine Model | c1 | … | ck" (koten:
  // the page's engine table, cut off by the crawler) takes its engine code from that table, only when the engine table's speed line
  // agrees with the genset table's frequency line column by column (1500 / 3000 rpm ↔ 50 Hz, 1800 / 3600 rpm ↔ 60 Hz).
  // (Placed after verticalSheet, not before verticalRecords, so as not to touch the lines PR #1207 adds there.)
  const C_KW = /^\d+(?:[.,]\d+)?\s*kw$/i, C_KVA = /^\d+(?:[.,]\d+)?\s*kva$/i;
  const cLabelCell = (x) => !x || UNIT_CELL.test(x) || V_UNIT_MORE.test(x) || (/[a-z一-鿿]/i.test(x) && !/^[\d.,\s]/.test(x));
  // `pct` (COLUMN_FIRST only): a label opening with a load in % ("100% Prime power", koten's consumption lines) is a label too.
  function columnSheets(lines, { pct = false } = {}) {
    const cs = lines.map(cellsOf);
    let k = 0, mi = -1;
    for (let i = 0; i < Math.min(8, cs.length) && mi < 0; i++) {
      const c = cs[i];
      for (let p = 1; p <= Math.min(3, c.length - 2); p++) {
        const vals = c.slice(p), lab = c.slice(0, p).filter(Boolean);
        if (vals.length < 2 || !lab.length || !V_MODEL.test(lab[lab.length - 1].replace(/[:：\s]+$/, "")) || V_ENGINE.test(lab[lab.length - 1])) continue;
        if (lab.slice(0, -1).some((x) => headingOf(x) === undefined)) continue;
        const codes = vals.map(verticalCode);
        if (codes.some((x) => !x || x.brand) || new Set(codes.map((x) => keyOf(x.code))).size !== vals.length) continue;
        k = vals.length; mi = i; break;
      }
    }
    if (mi < 0) return null;
    const cols = Array.from({ length: k }, () => []);
    const head = (h) => { for (const col of cols) col.push(`| ${h}`); };
    cs.forEach((c0) => {
      let c = c0;
      if (c.length === 1) { if (headingOf(c[0]) !== undefined && headingOf(c[0]) !== "keep") head(c[0]); return; }
      // A part heading in the first cell ("| Engine Specification | Model | …", "| Alternator Specification | Alternator Brand | …").
      const h = headingOf(c[0]);
      // Only when the next cell is a label too ("| Engine Specification | Engine Brand | YTO": heading, label, ONE value) or the cells
      // after it are still a label and k values: "| Engine | KTA50-G16A | 4016TAG1A" is a label line.
      const labelish = (x) => !!x && !/^\d/.test(x) && !verticalCode(x) && (V_BRAND.test(x) || V_MODEL.test(x) || V_ENGINE.test(x) || V_ALT.test(x) || PRIME_RATE.test(x) || STANDBY.test(x) || !!specKey(x));
      // The next cell must be a label itself: "| 机组型号 | | KPFD40 | …" is a model line ("机组" reads as a heading word).
      const nextLabel = !!c[1] && /[a-z一-鿿]/i.test(c[1]) && !/^\d/.test(c[1]) && !verticalCode(c[1]);
      if (h !== undefined && h !== "keep" && nextLabel && (c.length > k + 1 || labelish(c[1]))) { head(c[0]); c = c.slice(1); if (c.length < k + 1) return; }
      let vals = null, lab = null;
      const n = c.length;
      if (n >= 2 * k + 1) {
        const tail = c.slice(n - 2 * k), pairs = [];
        for (let j = 0; j < k; j++) { const a = tail[2 * j], b = tail[2 * j + 1]; if ((C_KW.test(a) && C_KVA.test(b)) || (C_KVA.test(a) && C_KW.test(b))) pairs.push(`${a} / ${b}`); }
        if (pairs.length === k) { vals = pairs; lab = c.slice(0, n - 2 * k); }
      }
      if (!vals && n >= k + 1) { vals = c.slice(n - k); lab = c.slice(0, n - k); }
      if (!vals || !lab.some(Boolean) || !lab.every((x) => cLabelCell(x) || (pct && /^\d{2,3}\s*%\s*[a-z]/i.test(x)))) return;
      if (vals.slice(1).every((x) => !x) && vals[0]) return; // one value written for all columns (a merged cell)
      vals.forEach((v, j) => { if (v) cols[j].push(`| ${lab.filter(Boolean).join(" | ")} | ${v}`); });
    });
    return cols;
  }
  // Column j's frequency (50 / 60) from a "Frequency" line, or from a speed line in rpm; null when not written that way.
  const colHz = (col) => {
    for (const l of col) {
      const c = cellsOf(l);
      if (/frequen|频率/i.test(c[0] || "")) { const m = c.slice(1).join(" ").match(/^(50|60)\s*hz$/i); if (m) return +m[1]; }
      if (/speed|转速/i.test(c[0] || "")) { const m = c.slice(1).join(" ").match(/^(1500|1800|3000|3600)\s*(rpm|r\/min)$/i); if (m) return /^(1500|3000)$/.test(m[1]) ? 50 : 60; }
    }
    return null;
  };
  // Label tables read column by column, an explicit list by supplier (bo-doc-4-ncc, việc Khoa duyệt 12/12/2026; test
  // suppliers/bo-doc-4-ncc.test.mjs). koten-power's re-crawl of 12/12/2026 saves the genset, engine and consumption tables of a page
  // as ONE table ("| Model | KW20D5 | KW25D6" … "| Frequency | 50Hz | 60Hz" … "| Engine Model | WP2.3D25E200 | WP2.3D30E201" …);
  // the words of the page did not change. Read by fromLabelTable such a table gives no frequency (two values) and takes the engine's
  // "Rated power" as the set's; the crawl before split the page in three, and the genset table went through columnSheets (one
  // frequency per column). A listed supplier's label table goes to columnSheets only when it is one in the sense of columnSheets AND
  // every column reads ONE frequency (colHz) AND every column names an engine model: else it is read as before.
  const COLUMN_FIRST = ["koten-power"];
  // null: not such a table (read as before); false: such a table whose engine part is not where it should be; else the engine part.
  function columnFirstEngine(s, t) {
    if (!COLUMN_FIRST.includes(s.id)) return null;
    const lines = [...(t.header || []), ...(t.rows || [])], cols = columnSheets(lines);
    if (!cols || !cols.every((col) => colHz(col) != null && col.some((l) => V_ENGINE.test(cellsOf(l)[0] || "")))) return null;
    const i = lines.findIndex((l) => V_ENGINE.test(cellsOf(l)[0] || "") && /model/i.test(cellsOf(l)[0] || "") && cellsOf(l).length === cols.length + 1);
    if (i < 1) return false;
    const j = lines.findIndex((l, k) => k > i && /^\d+\s*%/.test(cellsOf(l)[0] || ""));
    return lines.slice(i, j < 0 ? lines.length : j);
  }
  // Engine lines of label sheets, an explicit list (S9 cc-129, Khoa 22/11/2026: read the 129 displacement cells written in cc that
  // gave no figure; not a rule). Each entry names the table by supplier + n and its lines WORD FOR WORD (a re-crawl that changes
  // one lapses the entry, noted): `engine` = [line, code]: the line names the ENGINE role ("Engine Type", "ENGINE MODEL") and the
  // code is the part of its value cell that is the model; `make` = the line whose value cell writes the make (true: the engine
  // line; none: no make); `specs` = [key, line, value]: the value is the part of the line's value cell taken, the label is the
  // line's first cell. The table's own engine record of that model gets the figures it lacks (victory n123, winco n1002 / n1003);
  // none → a new engine record, no genset, no power (as ENGINE_TABLES: not a candidate; endress writes "Continuous Power" only,
  // gillette / winco n1001 are read for the engine's figures, the set's line is not touched).
  //   endress n129 / n130 / n137: "Engine Type | Yanmar - 3TNV80-FPGE" (no "Model" line, so verticalRecords skips the sheet), "Displacement [ccm]".
  //   gillette n101–n105: "ENGINE MODEL (WARRANTY) | HONDA GX390 O.H.V. (3 YEARS)" is no code for isCode; the set's "GENERATOR MODEL"
  //     line was read as an alternator before this list (not changed here). "1 CYLINDER, 23.7 CU. IN. (390 CC)": the value taken is
  //     "23.7 CU. IN. (390 CC)", read by spec-norm only when the two figures are one displacement (see spec-norm `disp`).
  //   victory n123: "Displacement (cc) | 418" of a table read row by row (not a label sheet), so the figure was never its engine's.
  //     n124 is NOT listed: it writes 418 for LT420 where victory's own n131 writes 420 (418 is n123's LA186FAG figure).
  //   winco n1001–n1003: "DISPLACEMENT/TYPE | 160 CC / OHV" (OHV is the valve type, not a second figure); n1001's model cell
  //     "GC160 OHC" is no code for isCode (OHC: overhead cam), the code is "GC160", the make "ENGINE BRAND | HONDA".
  // A bare "Model | <code>" line (no engine role written) right over engine figures (Khoa 22/11/2026: "có cho ngoại lệ"), listed table
  // by table, only where the code is CHECKED as an engine's: the same code is already an engine key of ANOTHER supplier in cn/ (a make
  // written in the table would do too; none of these writes one, so `make` is left out):
  //   endress n123 / n135 "Model | 1103A-33TG2" (Perkins key of 83 suppliers on 2aa92830), n126 "F34TEVP01" (FPT, green-power n121), n145
  //   "4TNV98CT-IYE" (Yanmar, cgm / stephill / voltgent), n146 "4TNV98C-IYE" (Yanmar, cgm / voltgent); the lines under it are
  //   "Displacement [ccm]", "Engine output (PRP) [kW]", "RPM": the engine's. Only the displacement is read, as above.
  // Left out (cc-129-model-tro): endress n127 "3TNV88F-UGPGE", n128 "3TNV80F-NGPGE", n142 "4TNV98CT-IPGE", n143 "4TNV98C-IPGE" (no
  // supplier has the key, no make written: "TNV" is Yanmar only by a pattern, not by the table); bison n114 ("Model | 1E45F |
  // BS156F …": Bison's own codes, no other supplier has them, no engine make written), bison n1003 b34 (OCR "8S170"), slong n103 /
  // n108 / n116 / n144 (second "Model | SL460" / "GB1000": keys of slong itself only).
  const ENGINE_LINES = (() => {
    const EN = (n, code, disp) => ({ supplierId: "endress-stromerzeuger", n, engine: [`| Engine Type | Yanmar - ${code}`, code], make: true, specs: [["disp", `| Displacement [ccm] | ${disp}`, disp]] });
    const EM = (n, code, disp) => ({ supplierId: "endress-stromerzeuger", n, engine: [`| Model | ${code}`, code], specs: [["disp", `| Displacement [ccm] | ${disp}`, disp]], why: "Khoa 22/11/2026 (cc-129-model-tro)" });
    const GI = (n, line, code, disp) => ({ supplierId: "gillette-generators", n, engine: [line, code], make: true, specs: [["disp", `| ENGINE DISPLACEMENT | ${disp}`, disp.replace(/^\d CYLINDER, /, "")]] });
    const GX390 = "| ENGINE MODEL (WARRANTY) | HONDA GX390 O.H.V. (3 YEARS)", GX630 = "| ENGINE MODEL (WARRANTY) | HONDA GX630 V-TWIN O.H.V. (3 YEARS)";
    return [
      EN(129, "3TNV80-FPGE", "1267"), EN(130, "3TNM74F", "993"), EN(137, "2TNV70-APGE", "570"),
      EM(123, "1103A-33TG2", "3300"), EM(135, "1103A-33TG2", "3300"), EM(126, "F34TEVP01", "3400"), EM(145, "4TNV98CT-IYE", "3319"), EM(146, "4TNV98C-IYE", "3319"),
      GI(101, GX390, "GX390", "1 CYLINDER, 23.7 CU. IN. (390 CC)"), GI(102, GX390, "GX390", "1 CYLINDER, 23.7 CU. IN. (390 CC)"),
      GI(103, GX630, "GX630", "2 CYLINDER, 41.97 CU. IN. (688 CC)"), GI(104, GX630, "GX630", "2 CYLINDER, 41.97 CU. IN. (688 CC)"),
      GI(105, "| ENGINE MODEL | KOHLER KD440 EPA/CARB TIER IV CERT. & 3 YEAR LIMITED WARRANTY", "KD440", "1 CYLINDER, 26.9 CU. IN. (440 CC)"),
      { supplierId: "victory-generator", n: 123, engine: ["| Engine | Model | LA186FAG", "LA186FAG"], specs: [["disp", "| Displacement (cc) | 418", "418"]] },
      { supplierId: "winco", n: 1001, engine: ["| ENGINE MODEL | GC160 OHC", "GC160"], make: "| ENGINE BRAND | HONDA", specs: [["disp", "| DISPLACEMENT/TYPE | 160 CC / OHV", "160 CC"]] },
      { supplierId: "winco", n: 1002, engine: ["| ENGINE MODEL | GC160", "GC160"], specs: [["disp", "| DISPLACEMENT/TYPE | 160CC/ OHV", "160CC"]] },
      { supplierId: "winco", n: 1003, engine: ["| ENGINE MODEL | VANGUARD 3564", "VANGUARD 3564"], specs: [["disp", "| DISPLACEMENT/TYPE | 570CC/ OHV", "570CC"]] },
      // kingway n117 (Khoa 22/11/2026: "coi lại vụ kingway nếu data hợp lý thì lấy luôn", replaces the 21/11 refusal of S6-2): the
      // block "| Model | SC9D340D2" names no role, but the same page's other tables write "SDEC Engine Model : SC9D340D2" for the same
      // set KGD250B (n109 / n124 / n125 / n128), SC9D340D2 is the SDEC engine key of 60+ suppliers, and the block's figures fit:
      // 6 cylinders (25 suppliers), 114x144 (13 suppliers; 6 × π/4 × 114² × 144 = 8.82 L), 8.9 L (4 suppliers write 8.9, 12 write
      // 8.82: within 1 % of the geometry). `set`: the record takes the genset, power and frequency of the table's alternator record
      // of that model (the block's own set KGD250B, 250 kVA / 200 kW prime) and names it as `other`. No make (the table writes
      // none). NOT read: "Rated /Standby Power(KW) | 228/255" ("Rated" is no prime here; spec-norm reads the pair as ambiguous),
      // "Rated speed (RPM) | 1500/1800" (two speeds).
      { supplierId: "kingway-power", n: 117, engine: ["| Model | SC9D340D2", "SC9D340D2"], set: "Kingway KAI250", why: "Khoa 22/11/2026 (kingway-n117)",
        specs: [["cyl", "| Cylinder Number | 6", "6"], ["bore", "| Bore x Stroke (mm) | 114x144", "114x144"], ["disp", "| Displacement (L) | 8.9", "8.9"]] },
    ].map((x) => ({ why: "S9 cc-129, Khoa 22/11/2026", ...x }));
  })();
  // New records of ENGINE_LINES; the table's own engine record of the listed model gets its missing figures in place (`out`).
  function engineLines(s, out, note) {
    const add = [], tables = s.specTables || [];
    for (const x of ENGINE_LINES.filter((x) => x.supplierId === s.id)) {
      const [eLine, code] = x.engine, makeLine = typeof x.make === "string" ? x.make : x.make ? eLine : "";
      const lines = [eLine, ...(makeLine ? [makeLine] : []), ...x.specs.map((p) => p[1])];
      const ti = tables.findIndex((t) => t.n === x.n && lines.every((l) => (t.rows || []).includes(l)));
      if (ti < 0) {
        const tj = tables.findIndex((t) => t.n === x.n);
        note(tj >= 0 ? tables[tj] : { n: x.n, title: "" }, tj >= 0 ? tj : null, null, "dòng động cơ trong danh sách đổi chữ: không đọc", eLine);
        continue;
      }
      const t = tables[ti], value = (line) => cellsOf(line).slice(1).join(" | ");
      if (!value(eLine).includes(code)) { note(t, ti, null, "mã trong danh sách không có ở dòng động cơ: không đọc", eLine); continue; }
      const specs = [];
      for (const [key, line, v] of x.specs) {
        if (!value(line).includes(v)) { note(t, ti, null, "số trong danh sách không có ở dòng: không đọc", line); continue; }
        specs.push({ key, label: cellsOf(line)[0], value: v });
      }
      const i = out.findIndex((o) => o.table === ti && o.kind === "engine" && keyOf(o.model) === keyOf(code));
      if (i >= 0) {
        const o = out[i], more = specs.filter((p) => !(o.specs || []).some((q) => q.key === p.key));
        for (const p of specs) if (!more.includes(p)) note(t, ti, o.row ?? null, "bản ghi đã có thông số này: giữ số cũ", `${p.key}=${p.value}`);
        if (more.length) out[i] = { ...o, specs: [...(o.specs || []), ...more] };
        continue;
      }
      const mk = brandIn(makeLine, ENGINE_BRANDS), makes = [];
      if (mk.length === 1) addMake(makes, mk[0], "dòng bảng");
      // `set`: the genset of the table's alternator record of that model (none found → the entry lapses, noted).
      const g = x.set ? out.find((o) => o.table === ti && o.kind === "alternator" && o.model === x.set && o.genset) : null;
      if (x.set && !g) { note(t, ti, null, "tổ máy trong danh sách không còn bản ghi đầu phát: không đọc", x.set); continue; }
      add.push({ supplierId: s.id, n: t.n, table: ti, title: String(t.title || ""), row: t.rows.indexOf(eLine), line: eLine, header: t.header || [], kind: "engine", model: code,
        genset: g ? g.genset : null, power: g?.power ? JSON.parse(JSON.stringify(g.power)) : null, freq: g ? g.freq : null, specs, makes, other: g ? g.model : null, own: false });
    }
    return add;
  }
  // Genset models of vertical sheets that are an engine's or an alternator's code elsewhere in the catalog (bang-doc-1: the
  // test checks every vertical record against build(); a model found there goes on this list).
  // "J320": kubota-japan n118's genset (J Series) is the key of the Jenbacher J320 gas engine (innio-jenbacher); buoc-3-to-doc.
  const V_PART_MODELS = ["J320"];
  function listedEngineRows(s, already, note) {
    const lays = ENGINE_CELL_TABLES.filter((x) => x.supplierId === s.id), out = [];
    if (!lays.length) return out;
    const tables = s.specTables || [];
    for (const x of lays) for (const n of x.n) if (!tables.some((t) => t.n === n && String((t.header || [])[0] ?? "") === x.header)) {
      const ti = tables.findIndex((t) => t.n === n);
      note(ti >= 0 ? tables[ti] : { n, title: "" }, ti >= 0 ? ti : null, null, "bảng có mã động cơ trong danh sách đổi tiêu đề: không đọc", ti >= 0 ? (tables[ti].header || [])[0] : "không còn bảng nào của nguồn này");
    }
    const ownBrand = brandIn([s.names?.en, ...(s.names?.brands || [])].join(" "), ENGINE_BRANDS);
    tables.forEach((t, ti) => {
      const lay = lays.find((x) => x.n.includes(t.n) && String((t.header || [])[0] ?? "") === x.header);
      if (!lay) return;
      // The table read by the general way after all (a later change of isCode): it is not read twice.
      if (already.some((o) => o.n === t.n && o.table === ti)) { note(t, ti, null, "bảng có mã động cơ trong danh sách đã được đọc chung: bỏ danh sách", null); return; }
      const title = String(t.title || ""), headerText = (t.header || []).join(" ");
      const hEng = brandIn(headerText, ENGINE_BRANDS), tEng = brandIn(title.split(/\s[|–-]\s|\|/)[0], ENGINE_BRANDS);
      (t.rows || []).forEach((line, ri) => {
        const cells = cellsOf(line);
        if (!lay.cells.includes(cells.length)) { note(t, ti, ri, "dòng không ghi động cơ (bảng có mã động cơ trong danh sách): không đọc", line); return; }
        const genset = String(cells[lay.model] || "").trim(), cell = String(cells[lay.engine] || "").trim();
        const code = cell.replace(/\s*\([A-Z]\)$/, "");
        const lead = brandIn(code.split(/\s+/)[0], ENGINE_BRANDS);
        // `comma` (taylor-power): the cell is "<make>, <code>, <displacement> <words>" ("Perkins, 1104D-44TG1, 4.4L Turbocharged
        // Inline 4-Cylinder, Tier III"): the code is the second part, and only when it is a code (not "4.3L": "PSI, 4.3L, V-6").
        const parts = lay.comma ? code.split(/\s*,\s*/) : null;
        const model = parts ? (isCode(parts[1] || "") && !/^\d+(?:\.\d+)?\s*l\b/i.test(parts[1]) ? parts[1] : "") : lead.length === 1 && /\s/.test(code) ? code.replace(/^\S+\s+/, "") : code;
        if (!/\d/.test(model) || !/\d/.test(genset) || keyOf(model).length < 3) { note(t, ti, ri, "ô động cơ / model không đọc được (bảng có mã động cơ trong danh sách)", line); return; }
        const power = {};
        for (const lv of ["prime", "standby", "rated"]) for (const [u, i] of Object.entries(lay[lv] || {})) {
          const c = String(cells[i] ?? "").trim();
          if (/^(?:|[-–—/]+|n\.?a\.?)$/i.test(c)) continue;
          if (!/^\d+(?:\.\d+)?$/.test(c)) { note(t, ti, ri, `công suất ${lv} không đọc được: để trống`, c); continue; }
          (power[lv] ||= {})[u] = Number(c);
        }
        if (power.prime && power.standby && Object.keys(power.prime).some((u) => power.standby[u] != null && power.prime[u] > power.standby[u])) {
          note(t, ti, ri, "prime lớn hơn standby: để trống cả hai", line); delete power.prime; delete power.standby;
        }
        const specs = [];
        for (const [key, i, label] of lay.specs || []) {
          const v = specVal(cells[i]);
          if (!v || /^(?:[-–—/]+|n\.?a\.?)$/i.test(v)) continue;
          if (!specFits(key, v)) { note(t, ti, ri, "thông số không đúng dạng: để trống", `${key}=${v}`); continue; }
          specs.push({ key, label, value: v });
        }
        const makes = [], row = brandIn(line, ENGINE_BRANDS);
        if (row.length === 1) addMake(makes, row[0], "dòng bảng");
        else if (hEng.length === 1) addMake(makes, hEng[0], "tiêu đề cột");
        else if (tEng.length === 1) addMake(makes, tEng[0], "tên trang");
        else if (s.role === "engine_maker" && ownBrand.length === 1) addMake(makes, ownBrand[0], "hãng sản xuất");
        out.push({ supplierId: s.id, n: t.n, table: ti, title, row: ri, line, genset, power: Object.keys(power).length ? power : null, freq: lay.freq || null, header: t.header || [],
          specs: saneSpecs(specs, Object.keys(power).length ? power : null, (x) => note(t, ti, ri, "số vô lý so với công suất", `${x.key}=${x.value}`)), kind: "engine", model, makes, other: null, own: false });
      });
    });
    return out;
  }
  const numbersOf = (s) => (String(s).replace(/(\d),(\d)/g, "$1.$2").match(/\d+(?:\.\d+)?/g) || []).map(Number);
  // A table saved one cell per line (Tìm NCC from a page whose text puts each cell on its own line: AGG "Generator Model",
  // "ESP (kVA/kW)", "PRP (kVA/kW)", "Engine Model" over "AGG CU1250D5", "1250/1000", "1125/900", "KTA38G9"): one record,
  // as many lines as column titles, no cell bars, no runs of spaces (a pdftotext row), no "label: value".
  const cellPerLine = (t) => (t.header || []).length > 1 && t.rows.length === t.header.length
    && [...t.header, ...t.rows].every((l) => !/\||\s{2,}|[:：]/.test(String(l).trim()));
  // The ratings a table row gives for a product line of one power (min = max), read as powersIn reads a genset row:
  // two kVA / kW pairs are standby (larger) and prime (smaller), one pair takes the rating the header names. Kept only
  // when the line's own figure is among them in its unit, and under the rating the line gives (unspecified: any).
  // Returns { prime?, standby?, rated? } or null.
  function rowPowerOf(t, line, pw, models0) {
    if (!t || !pw || pw.min !== pw.max || !/^(kVA|kW)$/.test(pw.unit)) return null;
    // A row without cell bars (pdftotext "570   712   627    784 …") is read word by word.
    let cells = cellPerLine(t) ? t.rows : line != null ? cellsOf(line) : null;
    if (!cells) return null;
    if (cells.length === 1) cells = String(cells[0]).split(/\s{2,}|\s(?=\d)/).filter(Boolean);
    const head = `${(t.header || []).join(" ")} ${t.title || ""}`, p = powersIn(cells, head);
    if (!p) return null;
    // Two pairs are read as standby and prime only when the column titles name both ratings and the row (or the titles of a
    // one-model sheet) names this line's model: a row of several models ("(kVA) Standby 55 66 88 110", denyo) or of
    // engine kWm next to kWe ("11 12 10 11.1 8 10", lister-petter) would pair figures of different columns.
    if (p.standby && p.prime) {
      const models = (models0 || []).filter(isCode).map(keyOf);
      const named = cellPerLine(t) || models.some((k) => keyOf(`${line || ""}`).includes(k) || keyOf(head).includes(k));
      if (!(PRIME_RATE.test(head) && STANDBY.test(head) && named)) return null;
    }
    const hit = Object.entries(p).filter(([, v]) => v[pw.unit] === pw.min).map(([k]) => k);
    return hit.length && (pw.rating === "unspecified" || hit.includes(pw.rating)) ? p : null;
  }
  // The prime and standby figures of a one-model datasheet that gives each on its own labelled line ("Prime Power Rating |
  // 300 kVA / 240 kW", "Standby Power Rating | 330 kVA / 264 kW"; "Potenza PRP (kVA) | 500", "Potenza ESP (kVA) | 550";
  // "Prime output | 400kW/500kVA | Standby output | 440kW/550kVA"). A figure counts only with its unit written next to
  // it (or a "(kVA)" just before it) and after a rating word of its own cell or an earlier cell of the line. Only the
  // words prime/PRP/主用/常用/servicio principal and standby/ESP/LTP/备用/emergencia/secours: "continuous", "COP" and
  // "max power" are other ratings and stop the reading, as does a cell about the engine (gross kWm). Kept only when the
  // table names the line's model, each rating has one value per unit (a table of several models gives several),
  // standby is above prime by at most 30%, and the line's own figure is the one of its rating in its unit.
  const SHEET_PR = /prime|\bprp\b|常用|主用|servicio\s+principal/i;
  const SHEET_SB = /standby|stand[\s-]by|\besp\b|\bltp\b|备用|emergencia|secours/i;
  const SHEET_OTHER = /continuous|\bcop\b|\bmax(imum)?\s*power|持续|连续/i;
  const SHEET_ENG = /engine|gross|lorda|motor|发动机|柴油机|机械|mechanical|\bkwm\b/i;
  function sheetPowerOf(t, pw, models0) {
    if (!t || !pw || pw.min !== pw.max || !/^(kVA|kW)$/.test(pw.unit)) return null;
    const models = (models0 || []).filter(isCode).map(keyOf);
    const head = keyOf(`${t.title || ""} ${(t.header || []).join(" ")}`);
    if (!models.some((k) => head.includes(k))) return null;
    const got = { prime: { kVA: new Set(), kW: new Set() }, standby: { kVA: new Set(), kW: new Set() } };
    const TOK = /(prime|\bprp\b|常用|主用|servicio\s+principal)|(standby|stand[\s-]by|\besp\b|\bltp\b|备用|emergencia|secours)|(continuous|\bcop\b|\bmax(?:imum)?\s*power|持续|连续)|\(\s*(kva|kw)\s*\)|(\d+(?:[.,]\d+)?)\s*(kva|kwe|kw)(?![a-z])|(\d+(?:[.,]\d+)?)/gi;
    for (const line of [...(t.header || []), ...(t.rows || [])]) {
      // A line of one figure and one rating word after it, nothing else ("450 Kva Prime Power", cps AP450S): the word can
      // only name that figure.
      const lone = String(line).replace(/\|/g, " ").trim().match(/^(\d+(?:[.,]\d+)?)\s*(kva|kw)\s+(prime|standby)(?:\s+(?:power|output|rating))?$/i);
      if (lone) { got[lone[3].toLowerCase()][/kva/i.test(lone[2]) ? "kVA" : "kW"].add(Number(lone[1].replace(",", "."))); continue; }
      let rate = null, unit = null, postfix = false, fig = false;
      const figs = [];
      for (const c of cellsOf(line)) {
        if (SHEET_ENG.test(c)) { rate = null; unit = null; continue; }
        // A "(kVA)" title holds for the bare figures of the cells right after it: a row of several models ("Leistung ESP (kVA) |
        // 715 | 880 | …") then gives several figures and is left out; a cell of words ends it.
        if (!/^[\d.,\s]+$/.test(c)) unit = null;
        let end = -1;
        for (const m of String(c).matchAll(TOK)) {
          // A rating word right after a figure ("1100KW/1375KVA Prime, 1200KW/1500KVA Standby") names the figure before
          // it, which this reading would give to the next rating: the whole line is left out.
          if ((m[1] || m[2]) && end >= 0 && /^[\s,]*$/.test(String(c).slice(end, m.index))) postfix = true;
          // A second rating word with no figure since the first ("Prime/Standby Power") names neither.
          const word = m[1] ? "prime" : m[2] ? "standby" : null;
          if (word) { rate = rate && rate !== word && !fig ? "mixed" : word; unit = null; fig = false; }
          else if (m[3]) { rate = null; unit = null; }
          else if (m[4]) unit = /kva/i.test(m[4]) ? "kVA" : "kW";
          else {
            const v = Number((m[5] || m[7]).replace(",", ".")), u = m[6] ? (/kva/i.test(m[6]) ? "kVA" : "kW") : m[7] ? unit : null;
            if (u) { end = m.index + m[0].length; fig = true; }
            if (u && got[rate]) figs.push([rate, u, v]);
            // "Prime/Standby Power: 60/66": two rating words with no figure between them name no one figure.
            if (rate === "mixed") rate = null;
          }
        }
      }
      if (!postfix) for (const [k, u, v] of figs) got[k][u].add(v);
    }
    const out = {};
    for (const k of ["prime", "standby"]) {
      for (const u of ["kVA", "kW"]) {
        const vs = [...got[k][u]];
        if (vs.length > 1) return null;
        if (vs.length) (out[k] ||= {})[u] = vs[0];
      }
    }
    const pr = out.prime?.[pw.unit], sb = out.standby?.[pw.unit];
    if (!(pr > 0 && sb > 0) || !(sb > pr && sb <= pr * 1.3)) return null;
    if (pw.rating === "unspecified" ? pr !== pw.min && sb !== pw.min : out[pw.rating]?.[pw.unit] !== pw.min) return null;
    return out;
  }
  // The prime and standby figures of a row under column titles that name each rating ("kVA" over "Standby  Prime  Model
  // Engine", Cat "| 9.5 | 8.5 | DE9.5E3 | C1.1 |"): only when a title line has as many titles as the row has cells, so
  // each title sits over its cell, the row names the line's model, and the unit is the one the titles (or the cell)
  // give. Same checks on the figures as sheetPowerOf.
  function colPowerOf(t, line, pw, models0) {
    if (!t || line == null || !pw || pw.min !== pw.max || !/^(kVA|kW)$/.test(pw.unit)) return null;
    let cells = cellsOf(line);
    if (cells.length === 1) cells = String(cells[0]).trim().split(/\s{2,}/);
    const models = (models0 || []).filter(isCode).map(keyOf);
    if (!cells.some((c) => models.includes(keyOf(c)))) return null;
    const words = `${t.title || ""} ${(t.header || []).join(" ")}`;
    const tUnit = /kva/i.test(words) && !/\bkw/i.test(words) ? "kVA" : /\bkw/i.test(words) && !/kva/i.test(words) ? "kW" : null;
    for (const h of t.header || []) {
      const titles = String(h).trim().startsWith("|") ? cellsOf(h) : String(h).trim().split(/\s{2,}/);
      if (titles.length !== cells.length) continue;
      const at = (re, no) => titles.findIndex((x) => re.test(x) && !no.test(x) && !SHEET_OTHER.test(x) && !SHEET_ENG.test(x));
      const ip = at(SHEET_PR, SHEET_SB), is = at(SHEET_SB, SHEET_PR);
      if (ip < 0 || is < 0) continue;
      const val = (c) => { const u = /kva/i.test(c) ? "kVA" : /kw/i.test(c) ? "kW" : tUnit; return u === pw.unit ? num(c) : null; };
      const pr = val(cells[ip]), sb = val(cells[is]);
      if (!(pr > 0 && sb > 0) || !(sb > pr && sb <= pr * 1.3)) return null;
      const out = { prime: { [pw.unit]: pr }, standby: { [pw.unit]: sb } };
      if (pw.rating === "unspecified" ? pr !== pw.min && sb !== pw.min : out[pw.rating]?.[pw.unit] !== pw.min) return null;
      return out;
    }
    return null;
  }
  const splitCells = (l) => { const c = cellsOf(l); return c.length > 1 ? c : String(l).trim().split(/\s{2,}/); };
  const ratingOf = (x) => (SHEET_OTHER.test(x) || SHEET_ENG.test(x) ? null : SHEET_PR.test(x) && !SHEET_SB.test(x) ? "prime" : SHEET_SB.test(x) && !SHEET_PR.test(x) ? "standby" : null);
  const checked = (out, pw) => {
    const pr = out.prime?.[pw.unit], sb = out.standby?.[pw.unit];
    if (!(pr > 0 && sb > 0) || !(sb > pr && sb <= pr * 1.3)) return null;
    if (pw.rating === "unspecified" ? pr !== pw.min && sb !== pw.min : out[pw.rating]?.[pw.unit] !== pw.min) return null;
    return out;
  };
  // A table of several models side by side, one line per rating (airman "GENERATOR SPECIFICATIONS  SDG13LAX-8E1 …
  // SDG400S-8E1" over "PRIME POWER  12.5kVA / 10kW … 400kVA / 320kW"): the line's model is the j-th of the title line, and
  // its figures the j-th "kVA / kW" pair of a line whose label names one rating. Only when the title line is a label and
  // models only, and that line holds exactly one pair per model (a pair split off or missing would shift the columns).
  function acrossPowerOf(t, pw, models0) {
    if (!t || !pw || pw.min !== pw.max || !/^(kVA|kW)$/.test(pw.unit)) return null;
    const models = (models0 || []).filter(isCode).map(keyOf);
    for (const h of [...(t.header || []), ...(t.rows || [])]) {
      const cells = splitCells(h).slice(1);
      if (cells.length < 2 || !cells.every(isCode)) continue;
      // The model may head several columns (powerlink: one per voltage); they must all give the same pair, and a pair must
      // be a kVA / kW pair (powerlink VR200XS "220kVA / 9176kW" next to "220kVA / 176kW": a typo of the source, left out).
      const js = cells.map((c, i) => (models.includes(keyOf(c)) ? i : -1)).filter((i) => i >= 0);
      if (!js.length) continue;
      const got = {};
      for (const r of t.rows || []) {
        const lbl = String(r).replace(/^\s*\|?\s*/, "").split(/\d/)[0], k = ratingOf(lbl);
        if (!k) continue;
        const pairs = [...String(r).matchAll(/(\d+(?:\.\d+)?)\s*kva\s*\|?\s*\/\s*\|?\s*(\d+(?:\.\d+)?)\s*kw(?![a-z])/gi)];
        if (pairs.length !== cells.length) continue;
        for (const j of js) {
          const v = { kVA: Number(pairs[j][1]), kW: Number(pairs[j][2]) }, p = pairOf(v.kVA, v.kW);
          if (!p || p.kVA !== v.kVA || (got[k] && (got[k].kVA !== v.kVA || got[k].kW !== v.kW))) return null;
          got[k] = v;
        }
      }
      return checked(got, pw);
    }
    return null;
  }
  // One row per model and rating, the rating in the row's name, figures under "KVA | KW" titles of each frequency (powerco
  // "PCS65P (PRIME) | 1104A-44TG1 | 65 | 52 | 74 | 59.2" and "PCS65P (STANDBY) | … | 72 | 57.6 | 81 | 64.8" under "… | 50hz |
  // 480v | 60hz" and "Generating Set Model | Engine Model | KVA | KW | KVA | KW"). The pair is the column whose title line
  // has as many titles as the row has cells and whose frequency line names one frequency over it; the line's figure picks
  // the column, and the other rating is read in that same column.
  function namedRowsPowerOf(t, pw, models0) {
    if (!t || !pw || pw.min !== pw.max || !/^(kVA|kW)$/.test(pw.unit)) return null;
    const models = (models0 || []).filter(isCode).map(keyOf);
    const rows = {};
    for (const r of t.rows || []) {
      const cells = splitCells(r), k = ratingOf(cells[0] || "");
      if (!k || !models.includes(keyOf(String(cells[0]).replace(/\(?\s*(prime|standby|prp|esp)\s*\)?/i, "")))) continue;
      if (rows[k]) return null;
      rows[k] = cells;
    }
    if (!rows.prime || !rows.standby || rows.prime.length !== rows.standby.length) return null;
    const n = rows.prime.length, hs = (t.header || []).map(splitCells).filter((h) => h.length === n);
    const titles = hs.find((h) => h.some((x) => /^kva$/i.test(x))), freqs = hs.find((h) => h.some((x) => /^\d{2}\s*hz$/i.test(x)));
    if (!titles || !freqs) return null;
    const cols = [];
    for (let i = 0; i + 1 < n; i++) {
      if (!/^kva$/i.test(titles[i]) || !/^kw$/i.test(titles[i + 1])) continue;
      const hz = [freqs[i], freqs[i + 1]].filter((x) => /^\d{2}\s*hz$/i.test(x));
      if (hz.length === 1) cols.push(i);
    }
    const pick = (i) => ({ prime: { kVA: num(rows.prime[i]), kW: num(rows.prime[i + 1]) }, standby: { kVA: num(rows.standby[i]), kW: num(rows.standby[i + 1]) } });
    const hits = cols.map(pick).filter((o) => checked(o, pw));
    return hits.length === 1 ? hits[0] : null;
  }
  // The ratings shown for a supplier's product line of one power: the row of a table of its source holding that figure,
  // else the labelled prime and standby lines of a one-model datasheet of its source.
  function linePower(s, p) {
    const pw = p?.power;
    if (!pw || pw.min !== pw.max) return null;
    const ns = new Set([...(pw.src || []), ...(p.src || [])]), models = [p.series, ...(p.engineModels || [])];
    let one = null;
    for (const t of s?.specTables || []) {
      if (!ns.has(t.n)) continue;
      const rows = cellPerLine(t) ? [null] : t.rows.filter((r) => numbersOf(r).includes(pw.min));
      for (const r of rows) {
        const x = rowPowerOf(t, r, pw, models);
        if (x && Object.keys(x).length > 1) return x;
        one ||= x;
        const y = colPowerOf(t, r, pw, models);
        if (y) return y;
      }
    }
    for (const t of s?.specTables || []) {
      if (!ns.has(t.n)) continue;
      const x = sheetPowerOf(t, pw, models) || acrossPowerOf(t, pw, models) || namedRowsPowerOf(t, pw, models);
      if (x) return x;
    }
    return one;
  }

  // The make shown: the names given by the strongest kind of evidence (a cell of the row, a column title or the
  // maker itself before a page title, which on dealer sites often lists several brands).
  const RANK = { "dòng bảng": 3, "tiêu đề cột": 2, "hãng sản xuất": 2, "tên trang": 1, "tờ hãng": 1 };
  // Alternator codes with no make in any supplier row, whose make is the maker's OWN datasheet (Khoa duyệt 24/11/2026,
  // nghiem-thu/dau-phat-khong-hang-trung-ma.md). A closed list of one: not a rule over every maker sheet. The make is
  // given ONLY when the entry has none (never overrides a supplier's), as via "tờ hãng" (not "dòng bảng"), with the sheet as
  // source, so a page / the proposal never says the supplier wrote it.
  //   LVSI804W: meao-jiangsu lists the code with no make; the Stamford sheet stamford-avk-china n1068 titles it "LVSI804W"
  //   (its table: "LV 804 W | WDG 12 - Technical Data Sheet").
  const SHEET_MAKE = { LVSI804W: { name: "Stamford", supplierId: "stamford-avk-china", n: 1068 } };
  // Makes the sources give OUTSIDE what the table reader reads (Khoa duyệt 08/12/2026, câu 1 của nghiem-thu/gan-hang-2.md nhánh
  // dieu-phoi, đề xuất A): a source line names the make next to the code ("Yunnei YN48GBZ …"), a column "油机品牌 / 发动机品牌 /
  // Engine Brand" holds a make not in ENGINE_BRANDS / ALT_BRANDS ("康姆勒", "凯普", "RAYWIN"), a "制造商 | …" line beside the code
  // on a one-set sheet, or the code is on the page / sheet of its maker (role engine_maker / alternator_maker, "hãng tự SX").
  // Levels A (row / line / brand column) and B (maker itself / column title) only; level C (page title, productLines) and the 33
  // models the sources disagree on are left out. A CLOSED list, one entry per model, each checked on sources/<id>/<n>.md (test
  // suppliers/model-makes.test.mjs): [kind e|a, model, make, supplierId, n, line no., level, quote (verbatim part of that line, or
  // [line of the make, part of the line of the code]), own]. The make is given ONLY when the key keeps no make (none, or the sources
  // disagree at a lower level), never over one `keptMakes` keeps, as via "nguồn ngoài bảng"; every make a table gave stays in makesAll.
  // Spellings of one maker are NOT merged (Khoa câu 3: 无锡动力 ≠ Wudong, Kaipu ≠ Kaixun, Huafeng ≠ Weichai). own = 1: the make is the
  // supplier's OWN label for its sets (Khoa câu 2: comler-power 康姆勒, voltgent RAYWIN, kingway-power Kingway): kept, shown as
  // "<make> (nhãn riêng của NCC)", not a real maker. A make that is not a name of ENGINE_BRANDS / ALT_BRANDS (and every own label)
  // gives no country: origin, brandOf and madeOf stay as with no make (a new name is not guessed Chinese or foreign).
  // Left out on re-reading the lines (not in the list): "Honda or LT420" (victory n119: Honda OR LT420), "Stamford S1L2-R1/SURIRELLA
  // 184J" and "Stamford/SURIRELLA 274K" (plus-power: the code is SURIRELLA's or the cell names two makes), gb-power "STAFMORD …"
  // (Stamford only at another code's "Alternator Model | UCI224E"), green-power "KSD 1403 TC" (the key already has Kohler), and a
  // page <title> line (jenbacher.com "J316 | … | Jenbacher" is the page title, level C; the body line "Jenbacher J316" is used).
  const MODEL_MAKES_LIST = [
    ["e","8M21G5D3/5","Baudouin","baudouin",1005,160,"B","| 8M21G5D3/5 |"],
    ["e","VANGUARD 3564","Briggs & Stratton","winco",1003,45,"A",["| ENGINE BRAND | BRIGGS & STRATTON","| VANGUARD 3564"]],
    ["e","C7.1","Caterpillar","deif",1001,818,"A","| Caterpillar with C7.1 AT"],
    ["e","3M78","Changchai","yongcai-elecmama",102,490,"A","3M78 Changchai"],
    ["e","4L88","Changchai","yongcai-elecmama",102,486,"A","4L88 Changchai"],
    ["e","CZ380Q","Changchai","yongcai-elecmama",102,480,"A","CZ380Q Changchai"],
    ["e","CZ480Q","Changchai","yongcai-elecmama",102,482,"A","CZ480Q Changchai"],
    ["e","EV80","Changchai","yongcai-elecmama",102,489,"A","EV80 Changchai"],
    ["e","ZN385Q","Changchai","yongcai-elecmama",102,481,"A","ZN385Q Changchai"],
    ["e","ZN485Q","Changchai","yongcai-elecmama",102,483,"A","ZN485Q Changchai"],
    ["e","ZN490B","Changchai","yongcai-elecmama",102,484,"A","ZN490B Changchai"],
    ["e","CP186FE","Chongqing Camel Power Machinery Co., Ltd","cameo-power",112,130,"B","| CP186FE |"],
    ["e","6BT","Cummins","elitech-power",1,16,"A","Cummins 6BT"],
    ["e","6CT","Cummins","hosem-power",119,105,"A","6CT Cummins"],
    ["e","NT855","Cummins","owell-generators",101,159,"A","Cummins NTA855 y NT855"],
    ["e","QSZ10-G11","Cummins","plus-power",2002,170,"A","Cummins QSZ10-G11"],
    ["e","QSZ10-G12","Cummins","plus-power",2001,111,"A","Cummins QSZ10-G12"],
    ["e","BF6L914","Deutz","elcos",2001,470,"A","Deutz     BF6L 914"],
    ["e","BF6M1015-LA","Deutz","agg-fuzhou",103,210,"A","| BF6M1015-LA GA | Deutz"],
    ["e","BFM3","Deutz","genlitec",158,5,"A","Deutz BFM3"],
    ["e","DP158LCF","Doosan","elcos",2001,647,"A","Doosan    DP158 LCF"],
    ["e","DP158LDF","Doosan","elcos",2001,665,"A","Doosan    DP158 LDF"],
    ["e","DP180LAF","Doosan","elcos",2001,679,"A","Doosan    DP180LAF"],
    ["e","DP180LBF","Doosan","elcos",2001,691,"A","Doosan    DP180LBF"],
    ["e","DP222LBF","Doosan","elcos",2001,707,"A","Doosan    DP222LBF"],
    ["e","NEF45TM2A.A96","FPT","fpt-industrial",2001,63,"B","NEF45TM2A.A96"],
    ["e","NEF45TM3.A120","FPT","fpt-industrial",2001,65,"B","NEF45TM3.A120"],
    ["e","NEF67SM1.A125","FPT","fpt-industrial",2001,67,"B","NEF67SM1.A125"],
    ["e","NEF67TE8P.A263","FPT","fpt-industrial",2001,75,"B","NEF67TE8P.A263"],
    ["e","NEF67TM3A.A156","FPT","fpt-industrial",2001,69,"B","NEF67TM3A.A156"],
    ["e","NEF67TM4.A170","FPT","fpt-industrial",2001,71,"B","NEF67TM4.A170"],
    ["e","NEF67TM7.A200","FPT","fpt-industrial",2001,73,"B","NEF67TM7.A200"],
    ["e","1B20","Hatz","hatz",2001,83,"B","| 1B20 |"],
    ["e","1D81C","Hatz","hatz",1,88,"B","| 1D81C |"],
    ["e","3H50TIC","Hatz","aurora-generators",2012,101,"A","Hatz 3H50TIC"],
    ["e","4H50TIC","Hatz","aurora-generators",2007,101,"A","Hatz 4H50TIC"],
    ["e","D48-EH4","Huafeng","power-hf",110,106,"B","| D48-EH4 |"],
    ["e","DC48-EH10","Huafeng","power-hf",110,106,"B","| DC48-EH10 |"],
    ["e","DC48-EH2","Huafeng","power-hf",110,106,"B","| DC48-EH2"],
    ["e","DC48-EH5","Huafeng","power-hf",110,106,"B","| DC48-EH5 |"],
    ["e","DC48-EH7","Huafeng","power-hf",110,106,"B","| DC48-EH7 |"],
    ["e","Huafeng HF6105Q","Huafeng","jianghao-genset",104,86,"A","| Huafeng HF6105Q |"],
    ["e","Huafeng HF6105ZQ","Huafeng","jianghao-genset",104,87,"A","| Huafeng HF6105ZQ |"],
    ["e","PHF-10","Huafeng","power-hf",110,120,"B","| PHF-10"],
    ["e","PHF-18","Huafeng","power-hf",110,120,"B","| PHF-18 |"],
    ["e","PHF-20","Huafeng","power-hf",110,120,"B","| PHF-20 |"],
    ["e","PHF-26","Huafeng","power-hf",110,120,"B","| PHF-26 |"],
    ["e","PHF14L400","Huafeng","power-hf",109,120,"B","| PHF14L400 |"],
    ["e","PHF15L440","Huafeng","power-hf",109,121,"B","| PHF15L440 |"],
    ["e","PHF3020ZX1Q1","Huafeng","power-hf",111,105,"B","| PHF3020ZX1Q1 |"],
    ["e","PHF3030Z1Q1","Huafeng","power-hf",111,106,"B","| PHF3030Z1Q1 |"],
    ["e","PHF4035ZX1Q1","Huafeng","power-hf",111,107,"B","| PHF4035ZX1Q1 |"],
    ["e","PHF4050ZL1Q1","Huafeng","power-hf",111,108,"B","| PHF4050ZL1Q1 |"],
    ["e","PHF4075ZLD1","Huafeng","power-hf",109,114,"B","| PHF4075ZLD1(R4J01) |"],
    ["e","PHF6070ZL1Q1","Huafeng","power-hf",111,109,"B","| PHF6070ZL1Q1 |"],
    ["e","PHF6100ZL1Q1","Huafeng","power-hf",111,110,"B","| PHF6100ZL1Q1 |"],
    ["e","PHF6230ZL1Q1","Huafeng","power-hf",111,111,"B","| PHF6230ZL1Q1 |"],
    ["e","PHF6260ZL1Q1","Huafeng","power-hf",111,112,"B","| PHF6260ZL1Q1 |"],
    ["e","R3105D1-1","Huafeng","power-hf",109,108,"B","| R3105D1-1 |"],
    ["e","R4110D40-1","Huafeng","power-hf",109,112,"B","| R4110D40-1 |"],
    ["e","444 G-TCA-100","JCB","jcb-power",2002,71,"A","JCB 444 G-TCA- 100"],
    ["e","672 TA2G-170","JCB","jcb-power",2003,60,"A","JCB 672 TA2G- 170"],
    ["e","J208","Jenbacher","innio-jenbacher",2002,36,"A","Jenbacher J208"],
    ["e","J312","Jenbacher","innio-jenbacher",2001,30,"A","Jenbacher J312"],
    ["e","J316","Jenbacher","innio-jenbacher",2004,116,"A","Jenbacher J316"],
    ["e","J416","Jenbacher","innio-jenbacher",2006,116,"A","Jenbacher J416"],
    ["e","J420","Jenbacher","innio-jenbacher",2007,59,"A","Jenbacher J420"],
    ["e","12VAZD","Kaipu","fukangsi-yangzhou",2011,167,"A","| 凯普 | 12VAZD |"],
    ["e","KP206","Kaipu","fukangsi-yangzhou",2011,160,"A","| 凯普 | KP206 |"],
    ["e","KP227","Kaipu","fukangsi-yangzhou",2011,161,"A","| 凯普 | KP227 |"],
    ["e","KP250","Kaipu","fukangsi-yangzhou",2011,162,"A","| 凯普 | KP250 |"],
    ["e","KP310","Kaipu","fukangsi-yangzhou",2011,163,"A","| 凯普 | KP310 |"],
    ["e","KP350","Kaipu","fukangsi-yangzhou",2011,164,"A","| 凯普 | KP350 |"],
    ["e","KP425","Kaipu","fukangsi-yangzhou",2011,165,"A","| 凯普 | KP425 |"],
    ["e","KP441","Kaipu","fukangsi-yangzhou",2011,166,"A","| 凯普 | KP441 |"],
    ["e","KPV1100","Kaipu","fukangsi-yangzhou",2011,180,"A","| 凯普 | KPV1100 |"],
    ["e","KPV1200","Kaipu","fukangsi-yangzhou",2011,181,"A","| 凯普 | KPV1200 |"],
    ["e","KPV1300","Kaipu","fukangsi-yangzhou",2011,182,"A","| 凯普 | KPV1300 |"],
    ["e","KPV420","Kaipu","fukangsi-yangzhou",2011,168,"A","| 凯普 | KPV420 |"],
    ["e","KPV450","Kaipu","fukangsi-yangzhou",2011,169,"A","| 凯普 | KPV450 |"],
    ["e","KPV510","Kaipu","fukangsi-yangzhou",2011,170,"A","| 凯普 | KPV510 |"],
    ["e","KPV550","Kaipu","fukangsi-yangzhou",2011,171,"A","| 凯普 | KPV550 |"],
    ["e","KPV610","Kaipu","fukangsi-yangzhou",2011,172,"A","| 凯普 | KPV610 |"],
    ["e","KPV630","Kaipu","fukangsi-yangzhou",2011,173,"A","| 凯普 | KPV630 |"],
    ["e","KPV660","Kaipu","fukangsi-yangzhou",2011,174,"A","| 凯普 | KPV660 |"],
    ["e","KPV720","Kaipu","fukangsi-yangzhou",2011,175,"A","| 凯普 | KPV720 |"],
    ["e","KPV780","Kaipu","fukangsi-yangzhou",2011,176,"A","| 凯普 | KPV780 |"],
    ["e","KPV840","Kaipu","fukangsi-yangzhou",2011,177,"A","| 凯普 | KPV840 |"],
    ["e","KPV936","Kaipu","fukangsi-yangzhou",2011,178,"A","| 凯普 | KPV936 |"],
    ["e","KPV970","Kaipu","fukangsi-yangzhou",2011,179,"A","| 凯普 | KPV970 |"],
    ["e","V2203-K3A","Kubota","denyo",2034,210,"A","Kubota V2203-K3A"],
    ["e","S6R2-PTA-S","Mitsubishi","wintpower",101,332,"A","Mitsubishi S6r2-Ptas"],
    ["e","TCG 2020","MWM","mwm",1015,106,"A","TCG 2020 V12 – for the construction of a CHP. They once again selected an MWM"],
    ["e","TCG 2032","MWM","mwm",1027,13,"A","| Der TCG 2032. Spitzenleistung von MWM –"],
    ["e","TCG 3016","MWM","mwm",1002,13,"A","| The MWM TCG 3016 gas engines are more than merely the next iteration"],
    ["e","TCG3016V16S","MWM","mwm",101,266,"A","MWM Gas Engine TCG 3016 V16 S"],
    ["e","V16 K","MWM","mwm",105,135,"A","MWM TCG 2020 V16 K"],
    ["e","3D11G3/A","RAYWIN","voltgent",102,184,"A","| RAYWIN | 3D11G3/A |",1],
    ["e","3M18G0/5","RAYWIN","voltgent",102,185,"A","| RAYWIN | 3M18G0/5 |",1],
    ["e","3M18TG0/5","RAYWIN","voltgent",102,187,"A","| RAYWIN | 3M18TG0/5 |",1],
    ["e","3M18TG1/5","RAYWIN","voltgent",102,188,"A","| RAYWIN | 3M18TG1/5 |",1],
    ["e","3M18TG7/5","RAYWIN","voltgent",102,186,"A","| RAYWIN | 3M18TG7/5 |",1],
    ["e","4D30TIG01/5","RAYWIN","voltgent",102,192,"A","| RAYWIN | 4D30TIG01/5 |",1],
    ["e","4D36TIG00/5","RAYWIN","voltgent",102,195,"A","| RAYWIN | 4D36TIG00/5 |",1],
    ["e","4D36TIG01/5","RAYWIN","voltgent",102,194,"A","| RAYWIN | 4D36TIG01/5 |",1],
    ["e","4D36TIG03/5","RAYWIN","voltgent",102,193,"A","| RAYWIN | 4D36TIG03/5 |",1],
    ["e","4F24TIG11","RAYWIN","voltgent",102,190,"A","| RAYWIN | 4F24TIG11 |",1],
    ["e","4F24TIG12","RAYWIN","voltgent",102,191,"A","| RAYWIN | 4F24TIG12 |",1],
    ["e","4F24TIG15","RAYWIN","voltgent",102,189,"A","| RAYWIN | 4F24TIG15 |",1],
    ["e","4105ZLD","Ricardo","elitech-power",10614,90,"A","70kVA Ricardo Diesel Generator | Engine Model 4105ZLD"],
    ["e","N4105DS","Ricardo","hosem-power",1,247,"A","N4105DS Ricardo"],
    ["e","NW52D4","Ricardo","naipute-weifang",2012,67,"A","| NW52D4 ( Ricardo Technology )"],
    ["e","R6105IZD","Ricardo","huazhong-weifang",2007,24,"A","里卡多系列120kw,全自动静音柴油发电机组，选用R6105IZD"],
    ["e","R6105IZLCD","Ricardo","huazhong-weifang",2012,24,"A","R6105IZLCD作为动力，里卡多"],
    ["e","DC09","Scania","agg-fuzhou",102,261,"A","| DC09 072A 02-12 | Scania"],
    ["e","DC16","Scania","agg-fuzhou",102,275,"A","| DC16 093A 02-52 | Scania"],
    ["e","D703E0.GEN","VM Motori","vm-motori",2001,485,"B","D703E0.GEN"],
    ["e","D703TE0.GEN","VM Motori","vm-motori",2002,487,"B","D703TE0.GEN"],
    ["e","D754TPE2.GEN","VM Motori","vm-motori",2003,489,"B","D754TPE2.GEN"],
    ["e","D756IPE2.GEN","VM Motori","vm-motori",2004,491,"B","D756IPE2.GEN"],
    ["e","6L25","Wartsila","wartsila",101,181,"B","| 6L25 |"],
    ["e","6L25DF","Wartsila","wartsila",101,73,"B","| 6L25DF |"],
    ["e","7L25","Wartsila","wartsila",101,182,"B","| 7L25 |"],
    ["e","7L25DF","Wartsila","wartsila",101,74,"B","| 7L25DF |"],
    ["e","8L25","Wartsila","wartsila",101,183,"B","| 8L25 |"],
    ["e","8L25DF","Wartsila","wartsila",101,75,"B","| 8L25DF |"],
    ["e","9L25","Wartsila","wartsila",101,184,"B","| 9L25 |"],
    ["e","9L25DF","Wartsila","wartsila",101,76,"B","| 9L25DF |"],
    ["e","KM292FE","Wuxi Huayuan Kama Engine Co., Ltd.","hykama-wuxi",2009,43,"B","KM292FE"],
    ["e","KM295FE","Wuxi Huayuan Kama Engine Co., Ltd.","hykama-wuxi",2008,43,"B","KM295FE"],
    ["e","KM2V100FE","Wuxi Huayuan Kama Engine Co., Ltd.","hykama-wuxi",2003,43,"B","KM2V100FE"],
    ["e","KM2V105FE","Wuxi Huayuan Kama Engine Co., Ltd.","hykama-wuxi",2002,43,"B","KM2V105FE"],
    ["e","KM2V88FE","Wuxi Huayuan Kama Engine Co., Ltd.","hykama-wuxi",2010,43,"B","KM2V88FE"],
    ["e","KM2V92FE","Wuxi Huayuan Kama Engine Co., Ltd.","hykama-wuxi",2007,43,"B","KM2V92FE"],
    ["e","KM2V95FE","Wuxi Huayuan Kama Engine Co., Ltd.","hykama-wuxi",2004,43,"B","KM2V95FE"],
    ["e","KM375","Wuxi Huayuan Kama Engine Co., Ltd.","hykama-wuxi",2006,43,"B","KM375"],
    ["e","KM380","Wuxi Huayuan Kama Engine Co., Ltd.","hykama-wuxi",2005,43,"B","KM380"],
    ["e","KM480","Wuxi Huayuan Kama Engine Co., Ltd.","hykama-wuxi",2001,43,"B","KM480"],
    ["e","3N17D","Xinchai","rise-power",114,103,"A","XinChai Series Diesel Engine, 3N17D"],
    ["e","4D35ZD","Xinchai","depco-power",2165,53,"A","Xinchai 4D35ZD"],
    ["e","A495BD","Xinchai","depco-power",2169,53,"A","Xinchai A495BD"],
    ["e","A495BPG","Xinchai","yongcai-elecmama",102,506,"A","A495BPG Xinchai"],
    ["e","A498BD","Xinchai","depco-power",2167,53,"A","Xinchai A498BD"],
    ["e","A498BPG","Xinchai","yongcai-elecmama",102,510,"A","A498BPG Xinchai"],
    ["e","A498BZD","Xinchai","depco-power",2572,53,"A","Xinchai A498BZD"],
    ["e","A4K41LD","Xinchai","depco-power",2163,53,"A","Xinchai A4K41LD"],
    ["e","A4K41LD31","Xinchai","depco-power",2162,53,"A","Xinchai A4K41LD31"],
    ["e","A4K41ZD","Xinchai","depco-power",2164,53,"A","Xinchai A4K41ZD"],
    ["e","C490BD","Xinchai","depco-power",2170,53,"A","Xinchai C490BD"],
    ["e","C490BPG","Xinchai","yongcai-elecmama",102,508,"A","C490BPG Xinchai"],
    ["e","NC485BD","Xinchai","depco-power",2172,53,"A","Xinchai NC485BD"],
    ["e","NC485BPG","Xinchai","yongcai-elecmama",102,507,"A","NC485BPG Xinchai"],
    ["e","YD480G","Yangdong","yongcai-elecmama",102,324,"A","YD480G Yangdong"],
    ["e","YC6TD840L-D31","Yuchai","shanhua",1037,44,"A",["| 制造商 Manufacturer | 广西玉柴机器股份有限公司 GUANGXI YUCHAI MACHINERY","| YC6TD840L-D31"]],
    ["e","HY120","Yunnei","yunnei-power",101,114,"B","| HY120 |"],
    ["e","HY200","Yunnei","yunnei-power",101,114,"B","| HY200"],
    ["e","HY60","Yunnei","yunnei-power",101,114,"B","| HY60 |"],
    ["e","HY80","Yunnei","yunnei-power",101,114,"B","| HY80 |"],
    ["e","YN25GB","Yunnei","yongcai-elecmama",102,468,"A","YN25GB Yunnei"],
    ["e","YN27GB","Yunnei","yongcai-elecmama",102,469,"A","YN27GB Yunnei"],
    ["e","YN27GBZ","Yunnei","elitech-power",145,120,"A","20kVA Yunnei Diesel Generator | Engine Model YN27GBZ"],
    ["e","YN36GB","Yunnei","acepow-fuan",142,423,"A","Yunnei YN36GB"],
    ["e","YN38GB","Yunnei","yongcai-elecmama",102,470,"A","YN38GB Yunnei"],
    ["e","YN38GBZ","Yunnei","acepow-fuan",142,423,"A","Yunnei YN36GB YN38GBZ"],
    ["e","YN48GBZ","Yunnei","acepow-fuan",147,78,"A","Yunnei YN48GBZ"],
    ["e","8300D/M","Zichai","zichai",101,91,"A","Zichai 8300d/M"],
    ["e","8300D/M-2","Zichai","zichai",119,50,"B","| 8300D/M-2 |"],
    ["e","COMLER12G312","康姆勒","comler-power",101,99,"A","| 康姆勒 | COMLER12G312 |",1],
    ["e","COMLER12G313.5","康姆勒","comler-power",101,100,"A","| 康姆勒 | COMLER12G313.5 |",1],
    ["e","COMLER12G315","康姆勒","comler-power",101,101,"A","| 康姆勒 | COMLER12G315 |",1],
    ["e","COMLER12G316","康姆勒","comler-power",101,102,"A","| 康姆勒 | COMLER12G316 |",1],
    ["e","COMLER12G318","康姆勒","comler-power",101,103,"A","| 康姆勒 | COMLER12G318 |",1],
    ["e","COMLER16G320","康姆勒","comler-power",101,104,"A","| 康姆勒 | COMLER16G320 |",1],
    ["e","COMLER16G324","康姆勒","comler-power",101,106,"A","| 康姆勒 | COMLER16G324 |",1],
    ["e","COMLER16G325","康姆勒","comler-power",101,107,"A","| 康姆勒 | COMLER16G325 |",1],
    ["e","COMLER16G622","康姆勒","comler-power",101,105,"A","| 康姆勒 | COMLER16G622 |",1],
    ["e","COMLER4G304","康姆勒","comler-power",101,72,"A","| 康姆勒 | COMLER4G304 |",1],
    ["e","COMLER4G305","康姆勒","comler-power",101,73,"A","| 康姆勒 | COMLER4G305 |",1],
    ["e","COMLER4G307","康姆勒","comler-power",101,74,"A","| 康姆勒 | COMLER4G307 |",1],
    ["e","COMLER4G308","康姆勒","comler-power",101,75,"A","| 康姆勒 | COMLER4G308 |",1],
    ["e","COMLER4G31","康姆勒","comler-power",101,76,"A","| 康姆勒 | COMLER4G31 |",1],
    ["e","COMLER4G401","康姆勒","comler-power",101,68,"A","| 康姆勒 | COMLER4G401 |",1],
    ["e","COMLER4G401.5","康姆勒","comler-power",101,69,"A","| 康姆勒 | COMLER4G401.5 |",1],
    ["e","COMLER4G402","康姆勒","comler-power",101,70,"A","| 康姆勒 | COMLER4G402 |",1],
    ["e","COMLER4G403","康姆勒","comler-power",101,71,"A","| 康姆勒 | COMLER4G403 |",1],
    ["e","COMLER6G31.2","康姆勒","comler-power",101,77,"A","| 康姆勒 | COMLER6G31.2 |",1],
    ["e","COMLER6G31.5","康姆勒","comler-power",101,78,"A","| 康姆勒 | COMLER6G31.5 |",1],
    ["e","COMLER6G31.7","康姆勒","comler-power",101,79,"A","| 康姆勒 | COMLER6G31.7 |",1],
    ["e","COMLER6G31.8","康姆勒","comler-power",101,80,"A","| 康姆勒 | COMLER6G31.8 |",1],
    ["e","COMLER6G310D","康姆勒","comler-power",101,97,"A","| 康姆勒 | COMLER6G310D |",1],
    ["e","COMLER6G32","康姆勒","comler-power",101,81,"A","| 康姆勒 | COMLER6G32 |",1],
    ["e","COMLER6G32.3","康姆勒","comler-power",101,82,"A","| 康姆勒 | COMLER6G32.3 |",1],
    ["e","COMLER6G32.5","康姆勒","comler-power",101,83,"A","| 康姆勒 | COMLER6G32.5 |",1],
    ["e","COMLER6G32.8","康姆勒","comler-power",101,84,"A","| 康姆勒 | COMLER6G32.8 |",1],
    ["e","COMLER6G33","康姆勒","comler-power",101,85,"A","| 康姆勒 | COMLER6G33 |",1],
    ["e","COMLER6G33.3","康姆勒","comler-power",101,86,"A","| 康姆勒 | COMLER6G33.3 |",1],
    ["e","COMLER6G33.6","康姆勒","comler-power",101,87,"A","| 康姆勒 | COMLER6G33.6 |",1],
    ["e","COMLER6G34","康姆勒","comler-power",101,88,"A","| 康姆勒 | COMLER6G34 |",1],
    ["e","COMLER6G34.5","康姆勒","comler-power",101,89,"A","| 康姆勒 | COMLER6G34.5 |",1],
    ["e","COMLER6G35","康姆勒","comler-power",101,90,"A","| 康姆勒 | COMLER6G35 |",1],
    ["e","COMLER6G35.5","康姆勒","comler-power",101,91,"A","| 康姆勒 | COMLER6G35.5 |",1],
    ["e","COMLER6G36","康姆勒","comler-power",101,92,"A","| 康姆勒 | COMLER6G36 |",1],
    ["e","COMLER6G36.6","康姆勒","comler-power",101,93,"A","| 康姆勒 | COMLER6G36.6 |",1],
    ["e","COMLER6G37.3","康姆勒","comler-power",101,94,"A","| 康姆勒 | COMLER6G37.3 |",1],
    ["e","COMLER6G38","康姆勒","comler-power",101,95,"A","| 康姆勒 | COMLER6G38 |",1],
    ["e","COMLER6G39D","康姆勒","comler-power",101,96,"A","| 康姆勒 | COMLER6G39D |",1],
    ["e","COMLERG311D","康姆勒","comler-power",101,98,"A","| 康姆勒 | COMLERG311D |",1],
    ["e","WD129D11","无锡动力","aoke-yangzhou",139,206,"A","| 无锡动力 | WD129D11 |"],
    ["e","WD150D15","无锡动力","aoke-yangzhou",136,202,"A","| 无锡动力 | WD150D15 |"],
    ["e","WD269TWD38","无锡动力","liangzi-yangzhou",113,113,"A","| 无锡动力 | WD269TWD38 |"],
    ["e","TD234V6","河南柴油机重工有限责任公司","hnd-henan",101,73,"B","| TD234V6 |"],
    ["e","TD234V8","河南柴油机重工有限责任公司","hnd-henan",101,74,"B","| TD234V8 |"],
    ["e","1006TGA","潍坊市长松柴油机有限责任公司","changsong-weifang",101,51,"B","| 1006TGA |"],
    ["e","1306.9TAG","潍坊市长松柴油机有限责任公司","changsong-weifang",101,53,"B","| 1306.9TAG |"],
    ["e","1306.9TAG1","潍坊市长松柴油机有限责任公司","changsong-weifang",101,54,"B","| 1306.9TAG1 |"],
    ["e","1306.9TAG3","潍坊市长松柴油机有限责任公司","changsong-weifang",101,55,"B","| 1306.9TAG3 |"],
    ["e","1306.9TG2","潍坊市长松柴油机有限责任公司","changsong-weifang",101,52,"B","| 1306.9TG2 |"],
    ["e","2006TAG2","潍坊市长松柴油机有限责任公司","changsong-weifang",101,57,"B","| 2006TAG2 |"],
    ["e","2006TTAG","潍坊市长松柴油机有限责任公司","changsong-weifang",101,58,"B","| 2006TTAG |"],
    ["e","2006TWG2","潍坊市长松柴油机有限责任公司","changsong-weifang",101,56,"B","| 2006TWG2 |"],
    ["e","3008TAG3A","潍坊市长松柴油机有限责任公司","changsong-weifang",101,59,"B","| 3008TAG3A |"],
    ["e","3008TAG4","潍坊市长松柴油机有限责任公司","changsong-weifang",101,60,"B","| 3008TAG4 |"],
    ["e","3012TAG2A","潍坊市长松柴油机有限责任公司","changsong-weifang",101,64,"B","| 3012TAG2A |"],
    ["e","3012TAG2B","潍坊市长松柴油机有限责任公司","changsong-weifang",101,63,"B","| 3012TAG2B |"],
    ["e","3012TAG3A","潍坊市长松柴油机有限责任公司","changsong-weifang",101,65,"B","| 3012TAG3A |"],
    ["e","3012TG","潍坊市长松柴油机有限责任公司","changsong-weifang",101,61,"B","| 3012TG |"],
    ["e","3012TWG2","潍坊市长松柴油机有限责任公司","changsong-weifang",101,62,"B","| 3012TWG2 |"],
    ["e","4012TAG","潍坊市长松柴油机有限责任公司","changsong-weifang",101,70,"B","| 4012TAG |"],
    ["e","4012TAG1","潍坊市长松柴油机有限责任公司","changsong-weifang",101,71,"B","| 4012TAG1 |"],
    ["e","4012TWG2","潍坊市长松柴油机有限责任公司","changsong-weifang",101,69,"B","| 4012TWG2 |"],
    ["e","T4.236","潍坊市长松柴油机有限责任公司","changsong-weifang",101,47,"B","| T4.236 |"],
    ["a","ASG164A","Agestar","agestar",111,89,"B","| ASG164A |"],
    ["a","ASG164B","Agestar","agestar",110,78,"B","| ASG164B |"],
    ["a","ASG164C","Agestar","agestar",103,113,"B","| ASG164C |"],
    ["a","ASG164D","Agestar","agestar",101,88,"B","| ASG164D |"],
    ["a","ASG184E","Agestar","agestar",101,89,"B","| ASG184E |"],
    ["a","ASG184ES","Agestar","agestar",110,81,"B","| ASG184ES |"],
    ["a","ASG184F","Agestar","agestar",101,90,"B","| ASG184F |"],
    ["a","ASG184G","Agestar","agestar",101,91,"B","| ASG184G |"],
    ["a","ASG184J","Agestar","agestar",108,90,"B","| ASG184J |"],
    ["a","ASG224C","Agestar","agestar",103,118,"B","| ASG224C |"],
    ["a","ASG224D","Agestar","agestar",101,96,"B","| ASG224D |"],
    ["a","ASG224E","Agestar","agestar",103,119,"B","| ASG224E |"],
    ["a","ASG224F","Agestar","agestar",101,98,"B","| ASG224F |"],
    ["a","ASG224G","Agestar","agestar",101,100,"B","| ASG224G |"],
    ["a","ASG274C","Agestar","agestar",101,101,"B","| ASG274C |"],
    ["a","ASG274F","Agestar","agestar",101,103,"B","| ASG274F |"],
    ["a","ASG274G","Agestar","agestar",101,104,"B","| ASG274G |"],
    ["a","ASG274H","Agestar","agestar",104,106,"B","| ASG274H |"],
    ["a","ASG274J","Agestar","agestar",101,105,"B","| ASG274J |"],
    ["a","ASG274K","Agestar","agestar",103,99,"B","| ASG274K |"],
    ["a","ASG314C","Agestar","agestar",101,106,"B","| ASG314C |"],
    ["a","ASG314D","Agestar","agestar",101,107,"B","| ASG314D |"],
    ["a","ASG314E","Agestar","agestar",101,109,"B","| ASG314E |"],
    ["a","ASG314F","Agestar","agestar",101,111,"B","| ASG314F |"],
    ["a","ASG354C","Agestar","agestar",103,104,"B","| ASG354C |"],
    ["a","ASG354D","Agestar","agestar",108,113,"B","| ASG354D |"],
    ["a","ASG354E","Agestar","agestar",108,114,"B","| ASG354E |"],
    ["a","ASG354F","Agestar","agestar",108,115,"B","| ASG354F |"],
    ["a","ASG444D","Agestar","agestar",104,111,"B","| ASG444D |"],
    ["a","ASG444E","Agestar","agestar",104,114,"B","| ASG444E |"],
    ["a","ASG444F","Agestar","agestar",104,116,"B","| ASG444F |"],
    ["a","ASG444FS","Agestar","agestar",104,115,"B","| ASG444FS |"],
    ["a","ASG544D","Agestar","agestar",104,118,"B","| ASG544D |"],
    ["a","ASG544E","Agestar","agestar",103,106,"B","| ASG544E |"],
    ["a","ASG544F","Agestar","agestar",111,115,"B","| ASG544F |"],
    ["a","ASG544FS","Agestar","agestar",104,122,"B","| ASG544FS |"],
    ["a","ASG634B","Agestar","agestar",103,107,"B","| ASG634B |"],
    ["a","ASG634BS","Agestar","agestar",104,124,"B","| ASG634BS |"],
    ["a","ASG634C","Agestar","agestar",103,108,"B","| ASG634C |"],
    ["a","ASG634D","Agestar","agestar",103,109,"B","| ASG634D |"],
    ["a","ASG634E","Agestar","agestar",103,110,"B","| ASG634E |"],
    ["a","ASG634F","Agestar","agestar",104,129,"B","| ASG634F |"],
    ["a","ASG634G","Agestar","agestar",103,111,"B","| ASG634G |"],
    ["a","ASG634H","Agestar","agestar",109,109,"B","| ASG634H |"],
    ["a","ASG734A","Agestar","agestar",104,131,"B","| ASG734A |"],
    ["a","ASG734C","Agestar","agestar",111,120,"B","| ASG734C |"],
    ["a","ASG734E","Agestar","agestar",111,121,"B","| ASG734E |"],
    ["a","ASG734F","Agestar","agestar",111,122,"B","| ASG734F |"],
    ["a","ASG734G","Agestar","agestar",111,123,"B","| ASG734G |"],
    ["a","EL 164A","Easternlion","eastern-lion-fuan",156,108,"B","EL 164A"],
    ["a","EL 164B","Easternlion","eastern-lion-fuan",111,123,"B","| EL 164B |"],
    ["a","El 164C","Easternlion","eastern-lion-fuan",111,120,"B","| El 164C |"],
    ["a","EL 164D","Easternlion","eastern-lion-fuan",110,120,"B","| EL 164D |"],
    ["a","EL 184E","Easternlion","eastern-lion-fuan",110,101,"B","EL 184E"],
    ["a","EL 184F","Easternlion","eastern-lion-fuan",108,120,"B","| EL 184F |"],
    ["a","EL 184G","Easternlion","eastern-lion-fuan",110,123,"B","| EL 184G |"],
    ["a","EL 184H","Easternlion","eastern-lion-fuan",108,122,"B","| EL 184H |"],
    ["a","EL 184J","Easternlion","eastern-lion-fuan",108,123,"B","| EL 184J |"],
    ["a","EL 224C","Easternlion","eastern-lion-fuan",110,125,"B","| EL 224C |"],
    ["a","EL 224D","Easternlion","eastern-lion-fuan",108,125,"B","| EL 224D |"],
    ["a","EL 224E","Easternlion","eastern-lion-fuan",108,126,"B","| EL 224E |"],
    ["a","EL 224F","Easternlion","eastern-lion-fuan",108,128,"B","| EL 224F |"],
    ["a","EL 224G","Easternlion","eastern-lion-fuan",108,129,"B","| EL 224G |"],
    ["a","EL 224GS","Easternlion","eastern-lion-fuan",156,108,"B","EL 224GS"],
    ["a","EL 274C","Easternlion","eastern-lion-fuan",108,131,"B","| EL 274C |"],
    ["a","EL 274D","Easternlion","eastern-lion-fuan",108,133,"B","| EL 274D |"],
    ["a","EL 274E","Easternlion","eastern-lion-fuan",108,134,"B","| EL 274E |"],
    ["a","EL 274F","Easternlion","eastern-lion-fuan",108,135,"B","| EL 274F |"],
    ["a","EL 274G","Easternlion","eastern-lion-fuan",108,136,"B","| EL 274G |"],
    ["a","EL 274H","Easternlion","eastern-lion-fuan",108,138,"B","| EL 274H |"],
    ["a","EL 274J","Easternlion","eastern-lion-fuan",108,155,"B","| EL 274J |"],
    ["a","EL 274K","Easternlion","eastern-lion-fuan",108,101,"B","EL 274K"],
    ["a","EL 314C","Easternlion","eastern-lion-fuan",112,120,"B","| EL 314C |"],
    ["a","EL 314D","Easternlion","eastern-lion-fuan",108,141,"B","| EL 314D |"],
    ["a","EL 314DS","Easternlion","eastern-lion-fuan",127,123,"B","| EL 314DS |"],
    ["a","EL 314E","Easternlion","eastern-lion-fuan",108,142,"B","| EL 314E |"],
    ["a","EL 314F","Easternlion","eastern-lion-fuan",108,143,"B","| EL 314F |"],
    ["a","EL 314FS","Easternlion","eastern-lion-fuan",108,158,"B","| EL 314FS |"],
    ["a","EL 314G","Easternlion","eastern-lion-fuan",108,144,"B","| EL 314G |"],
    ["a","EL 354C","Easternlion","eastern-lion-fuan",108,145,"B","| EL 354C |"],
    ["a","EL 354D","Easternlion","eastern-lion-fuan",108,147,"B","| EL 354D |"],
    ["a","EL 354E","Easternlion","eastern-lion-fuan",109,133,"B","| EL 354E |"],
    ["a","EL 354ES","Easternlion","eastern-lion-fuan",109,132,"B","| EL 354ES |"],
    ["a","EL 354F","Easternlion","eastern-lion-fuan",109,135,"B","| EL 354F |"],
    ["a","EL 354FS","Easternlion","eastern-lion-fuan",109,134,"B","| EL 354FS |"],
    ["a","EL 354G","Easternlion","eastern-lion-fuan",109,169,"B","| EL 354G |"],
    ["a","EL 354GS","Easternlion","eastern-lion-fuan",127,128,"B","| EL 354GS |"],
    ["a","EL 354H","Easternlion","eastern-lion-fuan",109,140,"B","| EL 354H |"],
    ["a","EL 404B","Easternlion","eastern-lion-fuan",156,108,"B","EL 404B"],
    ["a","EL 404C","Easternlion","eastern-lion-fuan",109,141,"B","| EL 404C |"],
    ["a","EL 404D","Easternlion","eastern-lion-fuan",109,143,"B","| EL 404D |"],
    ["a","EL 404E","Easternlion","eastern-lion-fuan",109,144,"B","| EL 404E |"],
    ["a","EL 404F","Easternlion","eastern-lion-fuan",109,145,"B","| EL 404F |"],
    ["a","EL 404G","Easternlion","eastern-lion-fuan",109,146,"B","| EL 404G |"],
    ["a","EL 404H","Easternlion","eastern-lion-fuan",112,152,"B","| EL 404H |"],
    ["a","EL 404I","Easternlion","eastern-lion-fuan",110,179,"B","| EL 404I |"],
    ["a","EL 504D","Easternlion","eastern-lion-fuan",111,169,"B","| EL 504D |"],
    ["a","EL 504E","Easternlion","eastern-lion-fuan",111,170,"B","| EL 504E |"],
    ["a","EL 504F","Easternlion","eastern-lion-fuan",111,171,"B","| EL 504F |"],
    ["a","EL 504G","Easternlion","eastern-lion-fuan",111,173,"B","| EL 504G |"],
    ["a","ELS 164B","Easternlion","eastern-lion-fuan",122,120,"B","| ELS 164B |"],
    ["a","ELS 164C","Easternlion","eastern-lion-fuan",122,101,"B","ELS 164C"],
    ["a","ELS 164D","Easternlion","eastern-lion-fuan",122,123,"B","| ELS 164D |"],
    ["a","ELS 184E","Easternlion","eastern-lion-fuan",113,120,"B","| ELS 184E |"],
    ["a","ELS 184F","Easternlion","eastern-lion-fuan",117,120,"B","| ELS 184F |"],
    ["a","ELS 184G","Easternlion","eastern-lion-fuan",113,121,"B","| ELS 184G |"],
    ["a","ELS 184H","Easternlion","eastern-lion-fuan",117,123,"B","| ELS 184H |"],
    ["a","ELS 184J","Easternlion","eastern-lion-fuan",113,123,"B","| ELS 184J |"],
    ["a","ELS 224C","Easternlion","eastern-lion-fuan",117,124,"B","| ELS 224C |"],
    ["a","ELS 224D","Easternlion","eastern-lion-fuan",117,125,"B","| ELS 224D |"],
    ["a","ELS 224E","Easternlion","eastern-lion-fuan",113,124,"B","| ELS 224E |"],
    ["a","ELS 224F","Easternlion","eastern-lion-fuan",113,125,"B","| ELS 224F |"],
    ["a","ELS 224G","Easternlion","eastern-lion-fuan",113,126,"B","| ELS 224G |"],
    ["a","ELS 274C","Easternlion","eastern-lion-fuan",113,127,"B","| ELS 274C |"],
    ["a","ELS 274D","Easternlion","eastern-lion-fuan",113,128,"B","| ELS 274D |"],
    ["a","ELS 274E","Easternlion","eastern-lion-fuan",113,130,"B","| ELS 274E |"],
    ["a","ELS 274F","Easternlion","eastern-lion-fuan",113,131,"B","| ELS 274F |"],
    ["a","ELS 274G","Easternlion","eastern-lion-fuan",113,132,"B","| ELS 274G |"],
    ["a","ELS 274H","Easternlion","eastern-lion-fuan",113,133,"B","| ELS 274H |"],
    ["a","ELS 274J","Easternlion","eastern-lion-fuan",107,120,"B","| ELS 274J |"],
    ["a","ELS 274K","Easternlion","eastern-lion-fuan",113,134,"B","| ELS 274K |"],
    ["a","ELS 314D","Easternlion","eastern-lion-fuan",107,121,"B","| ELS 314D |"],
    ["a","ELS 314E","Easternlion","eastern-lion-fuan",107,101,"B","ELS 314E"],
    ["a","ELS 314F","Easternlion","eastern-lion-fuan",113,144,"B","| ELS 314F |"],
    ["a","ELS 314FS","Easternlion","eastern-lion-fuan",107,124,"B","| ELS 314FS |"],
    ["a","ELS 314G","Easternlion","eastern-lion-fuan",107,125,"B","| ELS 314G |"],
    ["a","ELS 354C","Easternlion","eastern-lion-fuan",107,126,"B","| ELS 354C |"],
    ["a","ELS 354D","Easternlion","eastern-lion-fuan",107,127,"B","| ELS 354D |"],
    ["a","ELS 354E","Easternlion","eastern-lion-fuan",107,131,"B","| ELS 354E |"],
    ["a","ELS 354ES","Easternlion","eastern-lion-fuan",107,129,"B","| ELS 354ES |"],
    ["a","ELS 354FS","Easternlion","eastern-lion-fuan",107,130,"B","| ELS 354FS |"],
    ["a","ELS 354G","Easternlion","eastern-lion-fuan",107,133,"B","| ELS 354G |"],
    ["a","ELS 404C","Easternlion","eastern-lion-fuan",107,134,"B","| ELS 404C |"],
    ["a","ELS 404D","Easternlion","eastern-lion-fuan",107,136,"B","| ELS 404D |"],
    ["a","ELS 404F","Easternlion","eastern-lion-fuan",107,138,"B","| ELS 404F |"],
    ["a","ELS 404G","Easternlion","eastern-lion-fuan",107,139,"B","| ELS 404G |"],
    ["a","WT-164D","Keliang","keliang-fuan",107,43,"B","| WT-164D |"],
    ["a","WT-184E","Keliang","keliang-fuan",107,44,"B","| WT-184E |"],
    ["a","WT-184F","Keliang","keliang-fuan",107,45,"B","| WT-184F |"],
    ["a","WT-184G","Keliang","keliang-fuan",107,46,"B","| WT-184G |"],
    ["a","WT-184H","Keliang","keliang-fuan",116,45,"B","| WT-184H |"],
    ["a","WT-184HS","Keliang","keliang-fuan",107,48,"B","| WT-184HS |"],
    ["a","WT-224B","Keliang","keliang-fuan",116,91,"B","| WT-224B |"],
    ["a","WT-224C","Keliang","keliang-fuan",107,49,"B","| WT-224C |"],
    ["a","WT-224D","Keliang","keliang-fuan",107,51,"B","| WT-224D |"],
    ["a","WT-224E","Keliang","keliang-fuan",107,53,"B","| WT-224E |"],
    ["a","WT-224F","Keliang","keliang-fuan",116,48,"B","| WT-224F |"],
    ["a","WT-224G","Keliang","keliang-fuan",116,94,"B","| WT-224G |"],
    ["a","WT-274C","Keliang","keliang-fuan",107,55,"B","| WT-274C |"],
    ["a","WT-274D","Keliang","keliang-fuan",107,57,"B","| WT-274D |"],
    ["a","WT-274DS","Keliang","keliang-fuan",116,96,"B","| WT-274DS |"],
    ["a","WT-274E","Keliang","keliang-fuan",116,52,"B","| WT-274E |"],
    ["a","WT-274F","Keliang","keliang-fuan",107,58,"B","| WT-274F |"],
    ["a","WT-274FS","Keliang","keliang-fuan",116,53,"B","| WT-274FS |"],
    ["a","WT-274G","Keliang","keliang-fuan",116,54,"B","| WT-274G |"],
    ["a","WT-274H","Keliang","keliang-fuan",107,59,"B","| WT-274H |"],
    ["a","WT-274J","Keliang","keliang-fuan",107,60,"B","| WT-274J |"],
    ["a","WT-274K","Keliang","keliang-fuan",107,61,"B","| WT-274K |"],
    ["a","WT-C4C","Keliang","keliang-fuan",116,103,"B","| WT-C4C |"],
    ["a","WT-C4D","Keliang","keliang-fuan",107,62,"B","| WT-C4D |"],
    ["a","WT-C4E","Keliang","keliang-fuan",116,64,"B","| WT-C4E |"],
    ["a","WT-C4ES","Keliang","keliang-fuan",107,63,"B","| WT-C4ES |"],
    ["a","WT-C4F","Keliang","keliang-fuan",116,68,"B","| WT-C4F |"],
    ["a","WT-C4FS","Keliang","keliang-fuan",107,64,"B","| WT-C4FS |"],
    ["a","WT-C5C","Keliang","keliang-fuan",116,69,"B","| WT-C5C |"],
    ["a","WT-C5D","Keliang","keliang-fuan",116,72,"B","| WT-C5D |"],
    ["a","WT-C5E","Keliang","keliang-fuan",116,74,"B","| WT-C5E |"],
    ["a","WT-C5ES","Keliang","keliang-fuan",116,75,"B","| WT-C5ES |"],
    ["a","WT-C5F","Keliang","keliang-fuan",116,77,"B","| WT-C5F |"],
    ["a","WT-C5FS","Keliang","keliang-fuan",116,76,"B","| WT-C5FS |"],
    ["a","WT-LV6B","Keliang","keliang-fuan",116,78,"B","| WT-LV6B |"],
    ["a","WT-LV6C","Keliang","keliang-fuan",116,80,"B","| WT-LV6C |"],
    ["a","WT-LV6D","Keliang","keliang-fuan",116,81,"B","| WT-LV6D |"],
    ["a","WT-LV6E","Keliang","keliang-fuan",116,82,"B","| WT-LV6E |"],
    ["a","WT-LV6F","Keliang","keliang-fuan",116,83,"B","| WT-LV6F |"],
    ["a","WT-LV6G","Keliang","keliang-fuan",116,84,"B","| WT-LV6G |"],
    ["a","WT-PI7A","Keliang","keliang-fuan",116,120,"B","| WT-PI7A |"],
    ["a","WT-PI7B","Keliang","keliang-fuan",116,85,"B","| WT-PI7B |"],
    ["a","WT-PI7C","Keliang","keliang-fuan",116,86,"B","| WT-PI7C |"],
    ["a","Kingway KAI250","Kingway","kingway-power",117,43,"A","Kingway KAI250",1],
    ["a","Kingway KAI2500","Kingway","kingway-power",119,50,"A","| Kingway KAI2500",1],
    ["a","Kingway KAI313","Kingway","kingway-power",102,42,"A","Kingway KAI313",1],
    ["a","Kingway KAI6250","Kingway","kingway-power",118,50,"A","| Kingway KAI6250",1],
    ["a","C184G20","Kwise","welland-power",101,190,"A","| KWise | C184G20 |"],
    ["a","C184G28","Kwise","welland-power",101,60,"A","| KWise | C184G28 |"],
    ["a","C224G40","Kwise","welland-power",101,66,"A","| KWise | C224G40 |"],
    ["a","C224G50","Kwise","welland-power",101,74,"A","| KWise | C224G50 |"],
    ["a","C224G64","Kwise","welland-power",101,77,"A","| KWise | C224G64 |"],
    ["a","C274G120","Kwise","welland-power",101,82,"A","| KWise | C274G120 |"],
    ["a","C274G160","Kwise","welland-power",101,88,"A","| KWise | C274G160 |"],
    ["a","C274G200","Kwise","welland-power",101,94,"A","| KWise | C274G200 |"],
    ["a","C274G80","Kwise","welland-power",101,79,"A","| KWise | C274G80 |"],
    ["a","C314G320","Kwise","welland-power",101,98,"A","| KWise | C314G320 |"],
    ["a","C354G400","Kwise","welland-power",101,106,"A","| KWise | C354G400 |"],
    ["a","LSA 54.2L14","Leroy-Somer","leroy-somer-fuzhou",6003,1022,"B","LSA   54.2 L14"],
    ["a","LSA46.2L9","Leroy-Somer","camda-generator",119,127,"A","| Leroy Somer LSA46.2L9"],
    ["a","LSA47.2VS1","Leroy-Somer","camda-generator",121,128,"A","| Leroy Somer LSA47.2VS1"],
    ["a","LSA49.1L10","Leroy-Somer","camda-generator",131,126,"A","| Leroy Somer LSA49.1L10"],
    ["a","LSA50.2S4","Leroy-Somer","leroy-somer-fuzhou",6003,872,"B","LSA   50.2  S4"],
    ["a","LSA51.2M60","Leroy-Somer","fdk-energy",3002,70,"A","| Leroy Somer LSA 51.2 M60 C 6/4 |"],
    ["a","862FDMC434","Marathon","shanhua",1004,72,"A",["| 制造商 | 上海马拉松","| 862FDMC434"]],
    ["a","HJI-10.8","Nenjo","nenjo-generator",101,203,"B","| HJI-10.8 |"],
    ["a","HJI-1000","Nenjo","nenjo-generator",101,86,"B","| HJI 1000 |"],
    ["a","HJI-112","Nenjo","nenjo-generator",101,216,"B","| HJI-112 |"],
    ["a","HJI-1120","Nenjo","nenjo-generator",101,239,"B","| HJI-1120 |"],
    ["a","HJI-1240","Nenjo","nenjo-generator",101,240,"B","| HJI-1240 |"],
    ["a","HJI-1320","Nenjo","nenjo-generator",101,241,"B","| HJI-1320 |"],
    ["a","HJI-144","Nenjo","nenjo-generator",101,218,"B","| HJI-144 |"],
    ["a","HJI-160","Nenjo","nenjo-generator",101,219,"B","| HJI-160 |"],
    ["a","HJI-1664","Nenjo","nenjo-generator",101,244,"B","| HJI-1664 |"],
    ["a","HJI-1760","Nenjo","nenjo-generator",101,245,"B","| HJI-1760 |"],
    ["a","HJI-18","Nenjo","nenjo-generator",101,205,"B","| HJI-18 |"],
    ["a","HJI-180","Nenjo","nenjo-generator",101,220,"B","| HJI-180 |"],
    ["a","HJI-2000","Nenjo","nenjo-generator",101,246,"B","| HJI-2000 |"],
    ["a","HJI-22","Nenjo","nenjo-generator",101,206,"B","| HJI-22 |"],
    ["a","HJI-240","Nenjo","nenjo-generator",101,223,"B","| HJI-240 |"],
    ["a","HJI-25","Nenjo","nenjo-generator",101,207,"B","| HJI-25 |"],
    ["a","HJI-260","Nenjo","nenjo-generator",101,224,"B","| HJI-260 |"],
    ["a","HJI-280","Nenjo","nenjo-generator",101,225,"B","| HJI-280 |"],
    ["a","HJI-30","Nenjo","nenjo-generator",101,208,"B","| HJI-30 |"],
    ["a","HJI-300","Nenjo","nenjo-generator",101,226,"B","| HJI-300 |"],
    ["a","HJI-320","Nenjo","nenjo-generator",101,227,"B","| HJI-320 |"],
    ["a","HJI-34","Nenjo","nenjo-generator",101,209,"B","| HJI-34 |"],
    ["a","HJI-360","Nenjo","nenjo-generator",101,228,"B","| HJI-360 |"],
    ["a","HJI-40","Nenjo","nenjo-generator",101,210,"B","| HJI-40 |"],
    ["a","HJI-400","Nenjo","nenjo-generator",101,229,"B","| HJI-400 |"],
    ["a","HJI-450","Nenjo","nenjo-generator",101,230,"B","| HJI-450 |"],
    ["a","HJI-48","Nenjo","nenjo-generator",101,211,"B","| HJI-48 |"],
    ["a","HJI-500","Nenjo","nenjo-generator",101,231,"B","| HJI-500 |"],
    ["a","HJI-550","Nenjo","nenjo-generator",101,232,"B","| HJI-550 |"],
    ["a","HJI-58","Nenjo","nenjo-generator",101,212,"B","| HJI-58 |"],
    ["a","HJI-6.5","Nenjo","nenjo-generator",101,201,"B","| HJI-6.5 |"],
    ["a","HJI-600","Nenjo","nenjo-generator",101,71,"B","| HJI 600 |"],
    ["a","HJI-640","Nenjo","nenjo-generator",101,74,"B","| HJI 640 |"],
    ["a","HJI-68","Nenjo","nenjo-generator",101,213,"B","| HJI-68 |"],
    ["a","HJI-728","Nenjo","nenjo-generator",101,77,"B","| HJI 728 |"],
    ["a","HJI-8.8","Nenjo","nenjo-generator",101,202,"B","| HJI-8.8 |"],
    ["a","HJI-80","Nenjo","nenjo-generator",101,214,"B","| HJI-80 |"],
    ["a","HJI-800","Nenjo","nenjo-generator",101,80,"B","| HJI 800 |"],
    ["a","HJI-904","Nenjo","nenjo-generator",101,83,"B","| HJI 904 |"],
    ["a","HJI-96","Nenjo","nenjo-generator",101,215,"B","| HJI-96 |"],
    ["a","NIANFENG FD7H-4","Nianfeng","fdk-energy",103,388,"A","| NIANFENG FD7H-4 |"],
    ["a","NIANFENG NF184D","Nianfeng","fdk-energy",108,231,"A","| NIANFENG NF184D |"],
    ["a","NIANFENG NF184E","Nianfeng","fdk-energy",108,356,"A","| NIANFENG NF184E |"],
    ["a","NIANFENG NF184F","Nianfeng","fdk-energy",108,233,"A","| NIANFENG NF184F |"],
    ["a","NIANFENG NF184G","Nianfeng","fdk-energy",108,234,"A","| NIANFENG NF184G |"],
    ["a","NIANFENG NF184H","Nianfeng","fdk-energy",108,236,"A","| NIANFENG NF184H |"],
    ["a","NIANFENG NF224D","Nianfeng","fdk-energy",108,238,"A","| NIANFENG NF224D |"],
    ["a","NIANFENG NF224F","Nianfeng","fdk-energy",103,326,"A","| NIANFENG NF224F |"],
    ["a","NIANFENG NF224G","Nianfeng","fdk-energy",103,328,"A","| NIANFENG NF224G |"],
    ["a","NIANFENG NF274C","Nianfeng","fdk-energy",108,244,"A","| NIANFENG NF274C |"],
    ["a","NIANFENG NF274DS","Nianfeng","fdk-energy",108,246,"A","| NIANFENG NF274DS |"],
    ["a","NIANFENG NF274E","Nianfeng","fdk-energy",108,247,"A","| NIANFENG NF274E |"],
    ["a","NIANFENG NF274FS","Nianfeng","fdk-energy",103,334,"A","| NIANFENG NF274FS |"],
    ["a","NIANFENG NF274H","Nianfeng","fdk-energy",103,338,"A","| NIANFENG NF274H |"],
    ["a","NIANFENG NF274J","Nianfeng","fdk-energy",103,340,"A","| NIANFENG NF274J |"],
    ["a","NIANFENG NF274K","Nianfeng","fdk-energy",103,342,"A","| NIANFENG NF274K |"],
    ["a","NIANFENG NF314E","Nianfeng","fdk-energy",108,257,"A","| NIANFENG NF314E |"],
    ["a","NIANFENG NF314F","Nianfeng","fdk-energy",108,259,"A","| NIANFENG NF314F |"],
    ["a","NIANFENG NF314G","Nianfeng","fdk-energy",108,260,"A","| NIANFENG NF314G |"],
    ["a","NIANFENG NF314H","Nianfeng","fdk-energy",108,263,"A","| NIANFENG NF314H |"],
    ["a","NIANFENG NF314J","Nianfeng","fdk-energy",108,265,"A","| NIANFENG NF314J |"],
    ["a","NIANFENG NF354D","Nianfeng","fdk-energy",108,267,"A","| NIANFENG NF354D |"],
    ["a","NIANFENG NF354E","Nianfeng","fdk-energy",108,269,"A","| NIANFENG NF354E |"],
    ["a","NIANFENG NF354F","Nianfeng","fdk-energy",108,270,"A","| NIANFENG NF354F |"],
    ["a","NIANFENG NF354H","Nianfeng","fdk-energy",108,272,"A","| NIANFENG NF354H |"],
    ["a","NIANFENG NF404C","Nianfeng","fdk-energy",108,275,"A","| NIANFENG NF404C |"],
    ["a","NIANFENG NF404D","Nianfeng","fdk-energy",108,277,"A","| NIANFENG NF404D |"],
    ["a","NIANFENG NF404E","Nianfeng","fdk-energy",108,278,"A","| NIANFENG NF404E |"],
    ["a","NIANFENG NF404F","Nianfeng","fdk-energy",108,280,"A","| NIANFENG NF404F |"],
    ["a","NIANFENG NF404G","Nianfeng","fdk-energy",108,282,"A","| NIANFENG NF404G |"],
    ["a","NIANFENG NF404H","Nianfeng","fdk-energy",103,312,"A","| NIANFENG NF404H |"],
    ["a","NIANFENG NF4541","Nianfeng","fdk-energy",103,323,"A","| NIANFENG NF4541 |"],
    ["a","NIANFENG NF454C","Nianfeng","fdk-energy",103,313,"A","| NIANFENG NF454C |"],
    ["a","NIANFENG NF454D","Nianfeng","fdk-energy",108,352,"A","| NIANFENG NF454D |"],
    ["a","NIANFENG NF454E","Nianfeng","fdk-energy",103,315,"A","| NIANFENG NF454E |"],
    ["a","NIANFENG NF454F","Nianfeng","fdk-energy",103,319,"A","| NIANFENG NF454F |"],
    ["a","NIANFENG NF454H","Nianfeng","fdk-energy",103,321,"A","| NIANFENG NF454H |"],
    ["a","NIANFENG NF564D","Nianfeng","fdk-energy",103,324,"A","| NIANFENG NF564D |"],
    ["a","NIANFENG NF564E","Nianfeng","fdk-energy",103,325,"A","| NIANFENG NF564E |"],
    ["a","NIANFENG NFL184-D","Nianfeng","fdk-energy",103,495,"A","| NIANFENG NFL184-D |"],
    ["a","NIANFENG NFL184-H","Nianfeng","fdk-energy",103,498,"A","| NIANFENG NFL184-H |"],
    ["a","NIANFENG NFL224-C","Nianfeng","fdk-energy",103,499,"A","| NIANFENG NFL224-C |"],
    ["a","NIANFENG NFL224-E","Nianfeng","fdk-energy",103,500,"A","| NIANFENG NFL224-E |"],
    ["a","NIANFENG NFL224-F","Nianfeng","fdk-energy",103,502,"A","| NIANFENG NFL224-F |"],
    ["a","NIANFENG NFL224-G","Nianfeng","fdk-energy",103,503,"A","| NIANFENG NFL224-G |"],
    ["a","NIANFENG NFL274-C","Nianfeng","fdk-energy",103,504,"A","| NIANFENG NFL274-C |"],
    ["a","NIANFENG NFL274-D","Nianfeng","fdk-energy",103,507,"A","| NIANFENG NFL274-D |"],
    ["a","NIANFENG NFL274-DS","Nianfeng","fdk-energy",103,506,"A","| NIANFENG NFL274-DS |"],
    ["a","NIANFENG NFL274-F","Nianfeng","fdk-energy",103,509,"A","| NIANFENG NFL274-F |"],
    ["a","NIANFENG NFL274-G","Nianfeng","fdk-energy",103,511,"A","| NIANFENG NFL274-G |"],
    ["a","NIANFENG NFL274-J","Nianfeng","fdk-energy",103,513,"A","| NIANFENG NFL274-J |"],
    ["a","NIANFENG NFL4-E","Nianfeng","fdk-energy",103,517,"A","| NIANFENG NFL4-E |"],
    ["a","NIANFENG NFL4-F","Nianfeng","fdk-energy",103,518,"A","| NIANFENG NFL4-F |"],
    ["a","NIANFENG NFL5-C","Nianfeng","fdk-energy",103,519,"A","| NIANFENG NFL5-C |"],
    ["a","NIANFENG NFL5-D","Nianfeng","fdk-energy",103,520,"A","| NIANFENG NFL5-D |"],
    ["a","NIANFENG NFL5-E","Nianfeng","fdk-energy",103,521,"A","| NIANFENG NFL5-E |"],
    ["a","NIANFENG NFL5-F","Nianfeng","fdk-energy",103,522,"A","| NIANFENG NFL5-F |"],
    ["a","NIANFENG NFL5-G","Nianfeng","fdk-energy",103,523,"A","| NIANFENG NFL5-G |"],
    ["a","NIANFENG NFL6-C","Nianfeng","fdk-energy",103,524,"A","| NIANFENG NFL6-C |"],
    ["a","NIANFENG NFL6-D","Nianfeng","fdk-energy",103,525,"A","| NIANFENG NFL6-D |"],
    ["a","NIANFENG NFL6-E","Nianfeng","fdk-energy",103,527,"A","| NIANFENG NFL6-E |"],
    ["a","NIANFENG NFL6-F","Nianfeng","fdk-energy",103,528,"A","| NIANFENG NFL6-F |"],
    ["a","NIANFENG NFL6-G","Nianfeng","fdk-energy",103,530,"A","| NIANFENG NFL6-G |"],
    ["a","NIANFENG NFL7-C","Nianfeng","fdk-energy",103,533,"A","| NIANFENG NFL7-C |"],
    ["a","NIANFENG NFL7-D","Nianfeng","fdk-energy",103,535,"A","| NIANFENG NFL7-D |"],
    ["a","NIANFENG NFL7-E","Nianfeng","fdk-energy",103,536,"A","| NIANFENG NFL7-E |"],
    ["a","NIANFENG NFL7-F","Nianfeng","fdk-energy",103,537,"A","| NIANFENG NFL7-F |"],
    ["a","NIANFENG NFL7-G","Nianfeng","fdk-energy",103,538,"A","| NIANFENG NFL7-G |"],
    ["a","NIANFENG NFS184-D","Nianfeng","fdk-energy",103,244,"A","| NIANFENG NFS184-D |"],
    ["a","NIANFENG NFS184-E","Nianfeng","fdk-energy",103,390,"A","| NIANFENG NFS184-E |"],
    ["a","NIANFENG NFS184-F","Nianfeng","fdk-energy",103,246,"A","| NIANFENG NFS184-F |"],
    ["a","NIANFENG NFS184-FS","Nianfeng","fdk-energy",103,496,"A","| NIANFENG NFS184-FS |"],
    ["a","NIANFENG NFS184-G","Nianfeng","fdk-energy",103,497,"A","| NIANFENG NFS184-G |"],
    ["a","NIANFENG NFS184-GS","Nianfeng","fdk-energy",103,247,"A","| NIANFENG NFS184-GS |"],
    ["a","NIANFENG NFS184-H","Nianfeng","fdk-energy",103,249,"A","| NIANFENG NFS184-H |"],
    ["a","NIANFENG NFS224-D","Nianfeng","fdk-energy",103,251,"A","| NIANFENG NFS224-D |"],
    ["a","NIANFENG NFS224-DS","Nianfeng","fdk-energy",103,393,"A","| NIANFENG NFS224-DS |"],
    ["a","NIANFENG NFS224-E","Nianfeng","fdk-energy",103,253,"A","| NIANFENG NFS224-E |"],
    ["a","NIANFENG NFS224-F","Nianfeng","fdk-energy",103,255,"A","| NIANFENG NFS224-F |"],
    ["a","NIANFENG NFS224-GS","Nianfeng","fdk-energy",103,395,"A","| NIANFENG NFS224-GS |"],
    ["a","NIANFENG NFS224-H","Nianfeng","fdk-energy",103,257,"A","| NIANFENG NFS224-H |"],
    ["a","NIANFENG NFS274-D","Nianfeng","fdk-energy",103,332,"A","| NIANFENG NFS274-D |"],
    ["a","NIANFENG NFS274-DS","Nianfeng","fdk-energy",103,260,"A","| NIANFENG NFS274-DS |"],
    ["a","NIANFENG NFS274-E","Nianfeng","fdk-energy",103,263,"A","| NIANFENG NFS274-E |"],
    ["a","NIANFENG NFS274-FS","Nianfeng","fdk-energy",103,264,"A","| NIANFENG NFS274-FS |"],
    ["a","NIANFENG NFS274-G","Nianfeng","fdk-energy",103,267,"A","| NIANFENG NFS274-G |"],
    ["a","NIANFENG NFS274-H","Nianfeng","fdk-energy",103,269,"A","| NIANFENG NFS274-H |"],
    ["a","NIANFENG NFS274-J","Nianfeng","fdk-energy",103,401,"A","| NIANFENG NFS274-J |"],
    ["a","NIANFENG NFS274-K","Nianfeng","fdk-energy",103,271,"A","| NIANFENG NFS274-K |"],
    ["a","NIANFENG NFS4-DS","Nianfeng","fdk-energy",103,515,"A","| NIANFENG NFS4-DS |"],
    ["a","NIANFENG NFS4-ES","Nianfeng","fdk-energy",103,274,"A","| NIANFENG NFS4-ES |"],
    ["a","NIANFENG NFS4-F","Nianfeng","fdk-energy",103,276,"A","| NIANFENG NFS4-F |"],
    ["a","NIANFENG NFS4-G","Nianfeng","fdk-energy",103,277,"A","| NIANFENG NFS4-G |"],
    ["a","NIANFENG NFS4-H","Nianfeng","fdk-energy",103,281,"A","| NIANFENG NFS4-H |"],
    ["a","NIANFENG NFS4-J","Nianfeng","fdk-energy",103,283,"A","| NIANFENG NFS4-J |"],
    ["a","NIANFENG NFS5-D","Nianfeng","fdk-energy",103,286,"A","| NIANFENG NFS5-D |"],
    ["a","NIANFENG NFS5-E","Nianfeng","fdk-energy",103,289,"A","| NIANFENG NFS5-E |"],
    ["a","NIANFENG NFS5-F","Nianfeng","fdk-energy",103,291,"A","| NIANFENG NFS5-F |"],
    ["a","NIANFENG NFS5-G","Nianfeng","fdk-energy",103,294,"A","| NIANFENG NFS5-G |"],
    ["a","NIANFENG NFS5-H","Nianfeng","fdk-energy",103,297,"A","| NIANFENG NFS5-H |"],
    ["a","NIANFENG NFS6-C","Nianfeng","fdk-energy",103,299,"A","| NIANFENG NFS6-C |"],
    ["a","NIANFENG NFS6-D","Nianfeng","fdk-energy",103,302,"A","| NIANFENG NFS6-D |"],
    ["a","NIANFENG NFS6-E","Nianfeng","fdk-energy",103,304,"A","| NIANFENG NFS6-E |"],
    ["a","NIANFENG NFS6-F","Nianfeng","fdk-energy",103,307,"A","| NIANFENG NFS6-F |"],
    ["a","NIANFENG NFS6-G","Nianfeng","fdk-energy",103,309,"A","| NIANFENG NFS6-G |"],
    ["a","NIANFENG NFS6-H","Nianfeng","fdk-energy",103,379,"A","| NIANFENG NFS6-H |"],
    ["a","NIANFENG NFS7-C","Nianfeng","fdk-energy",103,381,"A","| NIANFENG NFS7-C |"],
    ["a","NIANFENG NFS7-D","Nianfeng","fdk-energy",103,420,"A","| NIANFENG NFS7-D |"],
    ["a","NIANFENG NFS7-E","Nianfeng","fdk-energy",103,384,"A","| NIANFENG NFS7-E |"],
    ["a","NIANFENG NFS7-ES","Nianfeng","fdk-energy",103,383,"A","| NIANFENG NFS7-ES |"],
    ["a","NIANFENG NFS7-F","Nianfeng","fdk-energy",103,423,"A","| NIANFENG NFS7-F |"],
    ["a","NIANFENG NFS7-H","Nianfeng","fdk-energy",103,387,"A","| NIANFENG NFS7-H |"],
    ["a","GRM270-120","Shangyan","shangyan-jiangsu",103,65,"B","| GRM270-120"],
    ["a","GRM270-150","Shangyan","shangyan-jiangsu",103,66,"B","| GRM270-150"],
    ["a","GRM270-180","Shangyan","shangyan-jiangsu",103,67,"B","| GRM270-180"],
    ["a","GRM314-200","Shangyan","shangyan-jiangsu",103,68,"B","| GRM314-200"],
    ["a","GRM314-260","Shangyan","shangyan-jiangsu",103,69,"B","| GRM314-260"],
    ["a","GRM314-280","Shangyan","shangyan-jiangsu",103,70,"B","| GRM314-280"],
    ["a","GRM314-300","Shangyan","shangyan-jiangsu",103,71,"B","| GRM314-300"],
    ["a","GRM355-450","Shangyan","shangyan-jiangsu",101,66,"B","| GRM355-450"],
    ["a","GRM355-500","Shangyan","shangyan-jiangsu",101,67,"B","| GRM355-500"],
    ["a","GRM400-550","Shangyan","shangyan-jiangsu",101,68,"B","| GRM400-550"],
    ["a","GRM400-600","Shangyan","shangyan-jiangsu",101,69,"B","| GRM400-600"],
    ["a","GRM400-728","Shangyan","shangyan-jiangsu",101,70,"B","| GRM400-728"],
    ["a","734D","Stamford","younes-bros",108,123,"A","Stamford 734D"],
    ["a","HCI444D1","Stamford","fdk-energy",3002,93,"A","| Stamford HC.I444D1 |"],
    ["a","HCI444FS1","Stamford","shanhua",1032,75,"A",["| 制造商 | 无锡斯坦福","| HCI444FS1"]],
    ["a","LK224F","Stamford","longkai-power",1055,38,"A","| STAMFORD | LK224F"],
    ["a","LV634C","Stamford","stone-power",120,116,"A","| Stamford Alternator Model:: | LV634C"],
    ["a","LV634D","Stamford","stone-power",103,117,"A","| Stamford Alternator:: | LV634D"],
    ["a","P80 LVSI804T","Stamford","long-gen",107,77,"B",["| | KW | kVA | KW | kVA | MTU | Stamford | Leroy Somer | L*M*H(mm) (open) | KG (open) | L*M*H(mm) (silent) | KG (silent) | download","P80 LVSI804T"]],
    ["a","P80 LVSI804W","Stamford","stamford-avk-china",2001,3572,"B","P80 LVSI804W"],
    ["a","PM 144K","Stamford","stone-power",115,116,"A","| Stamford Alternator Model:: | PM 144K"],
    ["a","UCDI274K14","Stamford","shanhua",1024,88,"A",["| 制造商 | 无锡斯坦福","| UCDI274K14"]],
    ["a","UCI274C14","Stamford","shanhua",1018,88,"A",["| 制造商 | 无锡斯坦福","| UCI274C14"]],
    ["a","UCI274E14","Stamford","shanhua",1019,89,"A",["| 制造商 | 无锡斯坦福","| UCI274E14"]],
    ["a","UCI274F14","Stamford","shanhua",1023,83,"A",["| 制造商 | 无锡斯坦福","| UCI274F14"]],
    ["a","WR164D","Werna","werna-alternator",101,227,"B","WR164D"],
    ["a","WR184E","Werna","werna-alternator",101,239,"B","WR184E"],
    ["a","WR184G","Werna","werna-alternator",101,263,"B","WR184G"],
    ["a","WR184H","Werna","werna-alternator",101,275,"B","WR184H"],
    ["a","WR184J","Werna","werna-alternator",101,73,"B","WR184J"],
    ["a","WR224E","Werna","werna-alternator",101,339,"A","WERNA Model Number: WR224E"],
    ["a","WR444FS","Werna","werna-alternator",101,342,"A","WERNA Model Number: WR444FS"],
  ];
  let modelMakes = null;
  // Khoa 08/12/2026 (Q1 soát #1369): mục MODEL_MAKES của các NCC này khoá THEO NCC. changsong-weifang: 19 mã kiểu Perkins
  // (T4.236, 1006TGA, 1306.9TAG…, mức B "mã nằm trên trang của hãng") mà huatai-yangzhou / xinzhengfa ghi cùng mã, không ghi
  // hãng: dòng của changsong vào khoá "changsong-weifang|<mã>" (builder) và 长松 chỉ gán cho khoá đó; khoá chung của hai NCC
  // kia không hãng. Danh sách tường minh, không phải luật "mức B thì khoá theo NCC".
  const MAKE_KEYED_SUPPLIERS = new Set(["changsong-weifang"]);
  let makeKeyed = null;
  const makeKeyedOf = () => makeKeyed || (makeKeyed = new Set(MODEL_MAKES_LIST.filter((r) => MAKE_KEYED_SUPPLIERS.has(r[3])).map((r) => `${r[0] === "e" ? "engine" : "alternator"}|${r[3]}|${keyOf(r[1])}`)));
  const modelMakeOf = (e) => {
    if (!modelMakes) modelMakes = new Map(MODEL_MAKES_LIST.map((r) => [`${r[0] === "e" ? "engine" : "alternator"}|${keyOf(r[1])}`, r]));
    // A series name keyed per supplier ("nenjo-generator|HJI18", LOOSE_TABLES scope "supplier"): only that supplier's entry.
    const [sid, k] = e.key.includes("|") ? e.key.split("|") : [null, e.key];
    const r = modelMakes.get(`${e.kind}|${k}`);
    if (!r || (sid && r[3] !== sid) || (!sid && MAKE_KEYED_SUPPLIERS.has(r[3]))) return null;
    const known = (e.kind === "engine" ? ENGINE_BRANDS : ALT_BRANDS).some(([, n]) => n === r[2]) || MAKE_ORIGIN.some((o) => o[0] === r[0] && o[1] === r[2]);
    return { name: r[2], via: "nguồn ngoài bảng", supplierId: r[3], n: r[4], line: r[5], level: r[6], quote: r[7], ...(r[8] ? { own: true } : {}), ...(r[8] || !known ? { origin: false } : {}) };
  };
  const OWN_LABEL = " (nhãn riêng của NCC)";
  function makeOf(makes) {
    if (!makes.length) return null;
    const top = Math.max(...makes.map((m) => RANK[m.via] || 0));
    return [...new Set(makes.filter((m) => (RANK[m.via] || 0) === top).map((m) => (m.own ? m.name + OWN_LABEL : m.name)))].join(" / ");
  }
  // Names that are one engine maker, both right (Khoa 2026-11-16): Doosan Infracore, before that Daewoo, now HD Hyundai;
  // Weichai builds Deutz 226B (WP4 / WP6) and Baudouin under licence; Kofo builds the Ricardo-type 4105 / 6105; Xichai
  // (锡柴) is FAW's diesel works. Only these pairs; Weichai's two do not make Deutz / Baudouin one.
  const SAME_MAKER = [["Doosan", "Hyundai"], ["Doosan", "Daewoo"], ["Hyundai", "Daewoo"], ["Weichai", "Deutz"], ["Kofo", "Ricardo"], ["Baudouin", "Weichai"], ["FAWDE", "Xichai"]];
  const sameMaker = (a, b) => a === b || SAME_MAKER.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  // The makes an engine / alternator keeps (Khoa 2026-11-14 / 16), read from its rows:
  // 1. Only the names of the strongest kind of evidence (a row cell > a column title or the maker itself > a page
  //    title): a dealer page "Cummins Perkins Weichai generators" no longer adds Weichai to a Cummins row.
  // 2. Two names or more there that are not one maker (SAME_MAKER): the one that 3 suppliers or more give, 3 times or
  //    more as many as each other name, is kept (with the names that are the same maker as it); else no make
  //    ("chưa rõ hãng", not guessed). Returns { makes, conflict } (conflict: the names left out undecided, or null).
  function keptMakes(e) {
    if (!e.makes.length) return { makes: e.makes, conflict: null };
    const top = Math.max(...e.makes.map((m) => RANK[m.via] || 0));
    const best = e.makes.filter((m) => (RANK[m.via] || 0) === top), names = [...new Set(best.map((m) => m.name))];
    if (names.every((a) => names.every((b) => sameMaker(a, b)))) return { makes: best, conflict: null };
    const sups = new Map(names.map((n) => [n, new Set()]));
    for (const u of e.uses) for (const m of u.makes || []) if ((RANK[m.via] || 0) === top && sups.has(m.name)) sups.get(m.name).add(u.supplierId);
    const count = (n) => sups.get(n).size, lead = [...names].sort((a, b) => count(b) - count(a))[0];
    const win = count(lead) >= 3 && names.every((n) => sameMaker(lead, n) || count(lead) >= 3 * count(n));
    if (win) return { makes: best.filter((m) => sameMaker(lead, m.name)), conflict: null };
    return { makes: [], conflict: names.map((n) => ({ name: n, suppliers: count(n) })) };
  }
  // Engine makes Khoa decided one code at a time (not a rule: `keptMakes` and `SAME_MAKER` are untouched for every other code).
  // 1006TG2A (Khoa 25/11/2026: "Không sửa rule, ngoại lệ việc này để 1006TG2A là Lovol"): jet-power n137 writes Lovol (column
  // title) but camda-generator n158 puts the row under a "… powered by Perkins …" title line, so `keptMakes` saw one supplier
  // against one and kept no make. Every make a source gave stays in `makesAll`; only the kept `makes` is set to the Lovol entries.
  // Test: suppliers/ngoai-le-1006-182.test.mjs.
  const MAKE_EXCEPTIONS = [{ kind: "engine", key: "1006TG2A", make: "Lovol", khoa: "Khoa 25/11/2026",
    why: "Khoa quyết riêng mã 1006TG2A là Lovol (jet-power n137 ghi Lovol; camda-generator n158 ghi Perkins ở dòng tiêu đề, không phải ở dòng máy): ngoại lệ, không đổi luật chọn hãng" }];
  const makeException = (e) => {
    const x = MAKE_EXCEPTIONS.find((y) => y.kind === e.kind && y.key === e.key);
    const makes = x ? e.makes.filter((m) => m.name === x.make) : [];
    return makes.length ? { makes, conflict: null, exception: { khoa: x.khoa, why: x.why } } : null;
  };
  // A trailing "*" / "†" / "×" is a footnote mark, not part of the model ("QSK19-G4*", tellhow "KTA50-G15×"), and an en / em
  // dash is a hyphen ("KTA50–G3", "4135D—1"): the model left alone stood apart from the same model of other suppliers and
  // missed the majority rule (catalog-b). "★" is dropped by tidyModel, where the supplier is known (MARK_KEEP). O/0 and I/1
  // are NOT merged.
  // "^" STAYS in the key (Khoa 21/11/2026 "tách ra", doc-ma-2): on Baudouin / Weichai codes (baifa, aosif, mecca, landtop,
  // Weichai's own sheets…). Baudouin's sheets (sources/baudouin/1015, 1017–1020) footnote it "^ Primarily for ESP applications",
  // so "X^" is not the same offer as X. The merge of catalog-b also brought
  // one supplier's wrong figures to the others' rows: aosif "8M33D1012E311^" 12V / 31,8 L against 8 cyl / 26,14 L.
  // Doosan P-engine only (DOOSAN_P: P126TI / P222LE…): the suffix "II" typed "11" or "Il" ("P126TI-11", "P222LE-11", "P126TI-Il")
  // is the same engine as "-II" (Khoa duyệt 20/11/2026). NFKC already makes "-Ⅰ" / "-Ⅱ" "-I" / "-II". "-1" / "-2" stay apart
  // ("P222LE-2", "P126TI-2" of huatai n108 are not "-II"); no other maker's code is touched.
  const DOOSAN_II = /^(P\d{3}(?:TI|LE))(?:11|IL)$/;
  // Caterpillar C1.1 / C1.5 / C4.4 / C7.1 keep their dot (Khoa duyệt 01/12/2026, tach-khoa-caterpillar; explicit list): with
  // the dot gone "CAT C1.5" (1,5 L, 3 cyl) and "CAT C15" (15,2 L, 6 cyl) of rise-power n108 were one key. Only the code
  // standing alone (no letter / digit before the C, or "CAT" / "CATERPILLAR" before it) and not followed by a digit or dot;
  // every other dot is still dropped (WP4.1D100E200 = WP41D100E200). "\u0001" holds the dot through the strip.
  const CAT_DOT = /(?<![A-Z0-9])((?:CAT(?:ERPILLAR)?[\s\-_–—]*)?C[\s\-_–—]*)(1\.1|1\.5|4\.4|7\.1)(?![\d.])/g;
  const keyOf = (m) => String(m).normalize("NFKC").toUpperCase().replace(CAT_DOT, (x, c, d) => c + d.replace(".", "\u0001")).replace(/[\s\-_.·–—]/g, "").replace(/\u0001/g, ".").replace(/[*†‡×]+$/, "").replace(DOOSAN_II, "$1II");
  // The key of a GENSET name (to-may-dau-cham, Khoa duyệt 12/12/2026): keyOf, but a dot between two digits stays. A genset
  // name carries its power, so "GKW-1.5GF" (1,5 kW) and "GKW-15GF" (15 kW) of kangwo-guangdong, "EP-CU27.5" / "EP-CU275" of
  // excel-power-ningde are two sets (60 keys of 15 suppliers were one, all checked against their source rows). Engine /
  // alternator / controller codes keep keyOf: there the dot is often written or left out for ONE code (6KTAA25-G31.1 / G311,
  // WP4.1). Used for build().gensets, the "Genset rows" of spec-standard.mjs and the Tổ máy tab (GenbidToMay.indexOf).
  const gensetKeyOf = (m) => keyOf(String(m).normalize("NFKC").replace(/(?<=\d)\.(?=\d)/g, "\u0001"));
  const MARK_TAIL = /\s*[*＊†‡★☆×]+$/;
  // A mark a supplier's note gives a meaning that tells the model apart (catalog-b, not merged with the bare model): ettes-power
  // n146 "Models with mark of "★" means the engine made by Perkins China, other models are made in UK" (the place of
  // manufacture, which the row's own words do not say). Other suppliers' "★" (tellhow-power: "optional engines provided with
  // the national stage-III emission report") is only a note.
  const MARK_KEEP = { "ettes-power": "★" };
  // The model a row of a horizontal table names: footnote mark and a make written before it ("PERKINS 1103A-33G")
  // left out, only when what remains is still a model code. `keep`: a mark (MARK_KEEP) that stays at the end.
  const tidyModel = (cell, list, keep = "") => {
    const raw = String(cell || "").trim(), kept = keep && raw.endsWith(keep) ? keep : "";
    let s = raw.replace(MARK_TAIL, "").replace(/[–—]/g, "-");
    const m = s.match(/^(\S+)\s+(?:penta\s+)?(?=\S*\d)/i);
    if (m && brandIn(m[1], list).length && isCode(s.slice(m[0].length))) s = s.slice(m[0].length);
    else { const w = brandedCode(s, list); if (w) s = w; else if (/^deutz\s+(?:BF\d?M|TCD)\b/i.test(s) && isCode(s.replace(/^deutz\s+/i, ""))) s = s.replace(/^deutz\s+/i, ""); }
    return (list === ENGINE_BRANDS ? engineCode(s) : s) + kept;
  };
  // An engine cell with words or figures written next to the code (ma-dong-co-trung PR 1, Khoa 20/11/2026: one engine stood
  // under two keys and took two places of the top 30). Each part goes only when what remains is still a code; the row's own
  // line keeps every word (madeAt, makesFor read the line, not the model).
  //   the genset's power after the code: jet-power "YD385D/11KW", weiman "8M33D890E200/815/890KW", jinlongteng "(360KW)";
  //   a figure of the next cell run in: eastern-lion "WD129TAD23/1500" (speed), nenjo "4006-23TAG3A 1800", cgm-italia
  //     "1320 4012-46TAG2A" / "119,2 1106A-70TG1" (the kW cell before);
  //   the place of manufacture: kaihua "India 4006-23TAG2A" / "UK …", landtop "1103A-33G(India)", "(UK/EP)", "(USA/EU)",
  //     sr-genset "1104D-44TG2 EU", superwatt "S16R2-PTAW-C SME";
  //   a make or plant: "FAW CA6DL2-27D", "Mistubishi S16R-PTA2-C" (stone), "DCEC QSZ13-G10", "6ZTAA13-G2 (DCEC)", after the code
  //     ("QSK38-G5 cummins", superwatt), before a "/" (kc-generatorset "Chongkang/KTA38-G1B", "Dongfeng Cummins/4BT3.9-G2");
  //   nenjo "4006-23TAG2A Switchable" (its column "转速可调 Switchable": speed can be switched), aj-power "403D-11G Derate",
  //     "403D-11G commodity" (Khoa 20/11/2026: merged with the code).
  // NOT here: Perkins "… L" (no source says what L is; Khoa: kept apart), "3512B HD" (another displacement), codes written two
  // in one cell (PR 2), "(M)" / "(E)" (PR 3), a bare figure in brackets (elitech "4BTA3.9-G13(40)" / "(50)" for sets of 85 / 90
  // kVA: no source says what it is; bobig "6BT5.9-G2(115)").
  const MAKE_WORD = /^(faw|dcec|mistubishi)$/i;
  const PLANT_SLASH = /^(chongkang|shigeyasu|pangu\s+power|dongfeng\s+cummins|guangxi\s+yuchai)\s*\/\s*/i;
  const engineMakeWord = (w) => MAKE_WORD.test(w) || brandIn(w, ENGINE_BRANDS).length > 0;
  const ENGINE_TRIM = [
    (s) => s.replace(/\s+(switchable|derate|commodity)$/i, ""),
    (s) => s.replace(/^(india|uk)\s+/i, "").replace(/\s*\(\s*(india|uk|uk\s*\/\s*ep|usa\s*\/\s*eu)\s*\)$/i, "").replace(/\s+(EU|SME)$/, ""),
    (s) => s.replace(/\s*(?:\/\s*\d+(?:[.,]\d+)?\s*)?\/\s*\d+(?:[.,]\d+)?\s*k(?:w|va)$/i, "").replace(/\s*\(\s*\d+(?:[.,]\d+)?\s*k(?:w|va)\s*\)$/i, ""),
    // A leading figure only before a code that starts with a digit and has a hyphen and a letter ("1106A-70TG1"): a code written
    // with a space stays whole ("4006 23TAG2A", Jichai "6190 TL-2", "4190 ZLT1-2", Mahindra "3285 GM-C2", JCB "444 G-TCA-100").
    (s) => s.replace(/\s*\/\s*(1500|1800)$/, "").replace(/\s+(1500|1800)$/, "").replace(/^\d{3,4}(?:,\d+)?\s+(?=\d[\dA-Z.]*-\S*[A-Z])/i, ""),
    (s) => s.replace(PLANT_SLASH, ""),
    // Scania code + the kVA of the set ("DC13 505A 400KVA", baifa): the figure is a rating, not part of the code.
    (s) => s.replace(/^([DO]C\s?\d{1,2}\s\d{2,3}[A-Z])\s\d{2,4}\s?kva$/i, "$1"),
    (s) => { const m = s.match(/^([a-z]+)\s+(?=\S*\d)/i); return m && engineMakeWord(m[1]) ? s.slice(m[0].length) : s; },
    (s) => { const m = s.match(/\s+\(?([a-z]+)\)?$/i); return m && engineMakeWord(m[1]) ? s.slice(0, m.index) : s; },
  ];
  const engineCode = (cell) => {
    let s = String(cell || "");
    for (let again = true; again;) {
      again = false;
      for (const f of ENGINE_TRIM) { const t = f(s).trim(); if (t !== s && isCode(t) && keyOf(t).length >= 3) { s = t; again = true; } }
    }
    return s;
  };
  // "Volvo Penta TAD734GE", "Hyundai Infracore DM01VP", "Weichai Power WP13D490E310": a make of two words before the code
  // (isCode allows one space). Returns the code, or null. The second word must be part of a make's name, not a series
  // ("FPT NEF N67 TEVP05.00" names the series NEF, which stays out of this).
  const brandedCode = (cell, list) => {
    const m = String(cell || "").trim().replace(MARK_TAIL, "").match(/^([a-z]+)\s+(penta|infracore|heavy|power|diesel|engines?)\s+(\S.*)$/i);
    return m && brandIn(m[1], list).length && isCode(m[3]) ? m[3] : null;
  };

  // "Stamford UCI274H / Leroy-Somer TAL-A44-M": two alternators offered in one cell, each part a make word and a model code.
  // All or nothing: one part that is not "make + code" (a list of makes, a code with no make) leaves the cell as one (null).
  // One make written once before several codes ("Leroy Somer TAL-A44-M / TAL-A46-C", saudi-diesel n109; catalog-b): the make
  // stands for each code, which must be an alternator's (ALT_CODE). A frequency in brackets after a code ("TAL-A47-D (50 Hz) /
  // TAL-A47-F (60 Hz)", n115 / n117) is that code's. Returns [{ cell: "make code", freq }], or null.
  const FREQ_TAIL = /\s*[(（]\s*(50|60)\s*hz\s*[)）]$/i;
  const splitAltCell = (cell) => {
    const parts = String(cell || "").split(/\s*[/／]\s*/).map((p) => p.trim());
    if (parts.length < 2) return null;
    const fq = parts.map((p) => { const m = p.match(FREQ_TAIL); return m ? Number(m[1]) : null; }), bare = parts.map((p) => p.replace(FREQ_TAIL, ""));
    if (bare.every((p) => { const m = p.match(ALT_PREFIX); return m && isCode(p.slice(m[0].length)); })) return bare.map((p, i) => ({ cell: p, freq: fq[i] }));
    const m0 = bare[0].match(ALT_PREFIX);
    if (!m0 || !isCode(bare[0].slice(m0[0].length)) || !ALT_CODE.test(bare[0].slice(m0[0].length))) return null;
    if (!bare.slice(1).every((p) => !ALT_PREFIX.test(p) && isCode(p) && ALT_CODE.test(p))) return null;
    return bare.map((p, i) => ({ cell: i ? m0[0] + p : p, freq: fq[i] }));
  };
  // Two or more codes with no make, each an alternator's ("UC274D / UCI274D", acepow-fuan n127): which one the set has is not
  // known and no make tells them apart (catalog-b; before, the cell was one model "UC274D/UCI274D").
  const bareAltCodes = (cell) => {
    const parts = String(cell || "").split(/\s*[/／]\s*/).map((p) => p.trim());
    return parts.length >= 2 && parts.every((p) => !ALT_PREFIX.test(p) && isCode(p) && ALT_CODE.test(p));
  };

  // Bộ điều khiển (Khoa, 2026-11-01): make and model read from one line of a saved page or a table row, word for word.
  // A model code is taken where it is written (DSE7320, HGM6120N, InteliLite NT AMF25, DKG-309, easYgen-3000...); a
  // code that other things also use (AMF25, D-500, AGC-4) only on a line that names the make. A make with no model
  // counts only on a line about a controller ("Controller: Deepsea / Smartgen"). Deep Sea 2xxx / 9xxx are expansion
  // modules and battery chargers, not controllers. `text` is the part of the line that names it, as written.
  const CTRL_LINE = /controller|control\s?(panel|system|module|unit|box)|控制器|控制屏|控制系统/i;
  const up = (s) => s.toUpperCase().replace(/\s+/g, "");
  const CONTROLLERS = [
    { brand: "Deep Sea", word: /\bdeep\s?-?sea\b|深海/i, models: [
      // MKIII is its own generation (DSE6120 MKIII), not MKII.
      [/\bDSE\s?-?([3-8]\d{3})(\s?-?MK\s?(?:III|II|3|2)\b)?(?![\d])/gi, (m) => `DSE${m[1]}${m[2] ? (/III|3/i.test(m[2]) ? " MKIII" : " MKII") : ""}`],
      [/\bdeep\s?-?sea\s?(?:DSE)?\s?-?([3-8]\d{3})(?![\d])/gi, (m) => `DSE${m[1]}`]] },
    { brand: "SmartGen", word: /\bsmart\s?gen\b|众智/i, models: [
      [/\bHGM\s?-?(\d{4}[A-Z]{0,4}(?:-4G)?)(?![\dA-Z])/gi, (m) => `HGM${up(m[1])}`],
      // bdk-ten-tat: the only three-digit models SmartGen's own datasheet names (HGM410_HGM420_en.pdf, [smartgen 1010]). A closed list,
      // not \d{3}: Honny writes its gensets HGM550E / HGM625E / HGM1000E, and "HGM400" is the name of the series.
      [/\bHGM\s?-?(4(?:10|20))(?![\dA-Z])/gi, (m) => `HGM${m[1]}`],
      [/\bsmart\s?gen\s?(?:HGM)?\s?-?(\d{4}[A-Z]{0,3})(?![\dA-Z])/gi, (m) => `HGM${up(m[1])}`]] },
    { brand: "ComAp", word: /\bcomap\b/i, models: [
      // "InteliSys Gas" is a model of its own (bdk-ds-4: its datasheet is ComAp's). InteliDrive DCU (Marine / Industrial) is an ENGINE
      // controller, not a genset one: no model of its own, so its datasheet is attached to no model (điều phối 22/11/2026).
      [/\bInteli\s?(Lite|Gen|Sys|Compact|Drive|Mains|Nano)\s?(NTC|NT|4|500|1000|200|Gas\b)?\s?(?:(?:IL-?NT\s?)?(AMF|MRS)\s?-?(\d{1,2}))?(?![\w])/gi, (m) => ["Inteli" + m[1].replace(/^./, (c) => c.toUpperCase()), m[2] ? (/^(NTC|NT|\d+)$/i.test(m[2]) ? m[2].toUpperCase() : m[2][0].toUpperCase() + m[2].slice(1).toLowerCase()) : "", m[3] ? up(m[3]) + m[4] : ""].filter(Boolean).join(" ")],
      // ComAp order codes of InteliGen NT / NTC (IG-NT GC, IG-NTC-BB...).
      [/\bIG-?(NTC?)(?![\w])/gi, (m) => `InteliGen ${m[1].toUpperCase()}`],
      [/\bIL-?NT\s?(AMF|MRS)\s?-?(\d{1,2})(?![\w])/gi, (m) => `InteliLite NT ${up(m[1])}${m[2]}`],
      [/\b(AMF|MRS)\s?-?(20|25|9|8|10|11|15|16|18|19|5)(?![\w])/gi, (m) => `${up(m[1])}${m[2]}`, true]] },
    { brand: "DEIF", word: /\bdeif\b/i, models: [[/\b(AGC|SGC|GC|PPU|GPC|PPM)[\s-]?(\d{1,3}[A-Z]?|1F)(?![\w])/g, (m) => `${m[1]}-${m[2]}`, true]] },
    { brand: "Datakom", word: /\bdatakom\b/i, models: [
      [/\bDKG[\s-]?(\d{3})(?![\d])/gi, (m) => `DKG-${m[1]}`],
      [/\bD-?(\d{3,4})(?![\w])/g, (m) => `D-${m[1]}`, true]] },
    { brand: "Woodward", word: /\bwoodward\b/i, models: [[/\beasy\s?gen[\s-]?(\d{3,4})(?![\d])/gi, (m) => `easYgen-${m[1]}`]] },
    // bdk-ten-tat: SICES controllers (since the controller business went to Mecc Alte the datasheets are meccalte.com's). Only the models a saved
    // datasheet names ([sices 1001-1004]: GC315 / GC315Plus / GC315Link, GC400 / GC400Link / GC400Mains, GC600 / GC600Mains, DST4602 Evolution);
    // GC310, GC350 and GC500Plus have no sheet and are not read. "GC600" alone is also a genset's name (agestar GC-600(S)), so the make
    // comes first: "SICES" or "Mecc Alte" directly before the model, not "Mecc Alte, Stamford alternator ... controller" (no bare make here).
    { brand: "SICES", word: /\bsices\b|\bmecc\s?-?alte\s+(?=(?:GC\s?-?\d{3}|DST\s?-?4602))/i, models: [
      [/\bGC\s?-?(315|400|600)(Plus|Link|Mains)?(?![\w])/gi, (m) => `GC${m[1]}${m[2] ? m[2][0].toUpperCase() + m[2].slice(1).toLowerCase() : ""}`, true],
      [/\bDST\s?-?4602\s?Evolution(?![\w])/gi, () => "DST4602Evolution", true]] },
    // to-hang-ban-chuan (08/12/2026): Rehlko (Kohler) APM, only the models a saved datasheet names ([rehlko-controls 1001] APM303,
    // [1002] APM403). "APM403S" / "APM403P" (the two versions the APM403 sheet names: single set / paralleling) are read as models of
    // their own, so a line about the paralleling APM403P is not given to APM403. The make word only right before a model ("Rehlko
    // APM403"), like SICES: no bare "Rehlko" / "Kohler" controller (Kohler is also an engine make in many rows).
    { brand: "Rehlko", word: /\brehlko\s+(?=APM\s?-?\d)/i, models: [[/\bAPM\s?-?(303|403)([SP])?(?![\w])/gi, (m) => `APM${m[1]}${m[2] ? m[2].toUpperCase() : ""}`]] },
    { brand: "Harsen", word: /\bharsen\b/i, models: [] },
    { brand: "Mebay", word: /\bmebay\b/i, models: [] },
    { brand: "Lixise", word: /\blixise\b/i, models: [] },
    { brand: "Emko", word: /\bemko\b/i, models: [] },
  ];
  function controllersIn(line) {
    const s = String(line || ""), out = [];
    for (const c of CONTROLLERS) {
      const named = c.word.test(s) || (c.brand === "ComAp" && /\binteli\s?(lite|gen|sys|compact)/i.test(s)), found = new Set();
      for (const [re, canon, needsMake] of c.models) {
        if (needsMake && !named) continue;
        for (const m of s.matchAll(re)) {
          const model = canon(m), k = keyOf(model);
          if (found.has(k) || [...found].some((x) => x.includes(k))) continue;
          found.add(k);
          out.push({ brand: c.brand, model, text: m[0].trim() });
        }
      }
      if (!found.size && named && CTRL_LINE.test(s)) out.push({ brand: c.brand, model: null, text: (s.match(c.word) || s.match(/\binteli\s?(lite|gen|sys|compact)\w*/i))[0] });
    }
    return out;
  }

  // Genset tables that name no engine model (việc C, PR 1; Khoa 20/11/2026 "PA1 trước": kept and shown on the supplier's
  // page, NOT read by the Gợi ý: suppliers/config-bot.mjs does not read `gensets`). The 46 tables were checked by hand one
  // by one (dieu-phoi/nghiem-thu/catalog-c-de-xuat.md, 1.1): a list, not a rule (a rule tried there chose 30 of 46 and 7
  // wrong tables). A table is read only when supplier, source n AND its first header line, word for word, all match: a
  // re-crawled page whose header changed lapses by itself (note "bảng trong danh sách tổ máy đổi tiêu đề").
  // Each layout says which cell is which (cell indexes of cellsOf(row)), the reading guesses nothing:
  //   cells: the cell counts a row of the table has; a row with another count is not one of its gensets and is left out
  //     with a note (yingtai n109: the googol ENGINE rows of 12 cells under the gensets' 9 / 10; acepow: the 6-cell size
  //     rows "APX-200 | 2800 | 1100 | …" under the 3-cell genset row).
  //   prime / standby / rated: { kW, kVA } cell indexes, or { pair, order } for one cell "a/b" ("800/1000"),
  //     units in the cell win, else `order`; `rated` = figures with no prime / standby level, as fromSupplier's `rated`
  //     ("Rated Power"; "Continuous Power" is no level, web/CLAUDE.md; "电能 (kWe)"; "功率 KW KVA"; điều phối 20/11/2026:
  //     one convention, no separate `unrated`).
  //   freq: the cell of the frequency ("50", "60Hz"; "50/60Hz" gives none); specs: [key, cell, label as the header writes it].
  // A cell "/", "TBA", "N/A", "0" or empty gives nothing (teksan's gas sets write "0" / "TBA" under Prime). The engine's
  // make: as fromSupplier's makesFor (row > header > page title > the maker itself).
  const GENSET_TABLES = (() => {
    const pairs = (order) => ({ prime: { pair: 1 }, standby: { pair: 2 }, order });
    const L = {
      acepow: { cells: [3], model: 0, ...pairs(null) },
      frsGas: { cells: [9], model: 0, prime: { kW: 1 }, specs: [["cyl", 3, "气缸数"], ["disp", 4, "排量"], ["compr", 6, "压缩比"], ["dims", 7, "机组尺寸 - 开架 (mm)"], ["weight", 8, "机组重量 - 开架 (kg)"]] },
      frsSmall: { cells: [9], model: 0, prime: { kW: 1, kVA: 2 }, specs: [["phase", 3, "相数"], ["pf", 4, "功率因数"], ["bore", 5, "缸径*行程 （mm）"], ["disp", 6, "排量 （cc）"], ["dims", 7, "尺寸 （mm）"], ["weight", 8, "重量 （kg）"]] },
      googolGas: { cells: [6], model: 1, rated: { pair: 2 }, order: ["kW", "kVA"], freq: 3, specs: [["voltage", 4, "Voltage (V)"]] },
      // "Engine (Output Power)" Standby | Prime (cells 1, 2) is the ENGINE's kW, not the set's: only "Genset (Typical
      // Generation Output Power)" Standby | Prime (kW/kVA), cells 3 and 4, is read (catalog-c-de-xuat 1.4.1).
      googolV: { cells: [9], model: 0, standby: { pair: 3 }, prime: { pair: 4 }, order: ["kW", "kVA"], specs: [["cyl", 5, "No. of Cylinders"], ["disp", 6, "Displacement (L)"], ["weight", 7, "Weight (kg)"], ["fuel", 8, "Full Load Consumption (L/h)"]] },
      greenPower: { cells: [8], model: 0, decComma: true, prime: { kVA: 1 }, standby: { kVA: 2 }, specs: [["fuel", 4, "CONSUMO CONSUMPTION (l/h)"], ["tank", 5, "SERBATOIO TANK (l)"], ["dims", 6, "DIMENSIONI (LxLxA) DIMENSIONS (LxWxH) (mm)"], ["weight", 7, "PESO WEIGHT (kg)"]] },
      interpower: { cells: [4], model: 0, prime: { kVA: 1 }, standby: { kVA: 2 } },
      // The size column is titled "（cm）" over figures in mm ("4900X1800X2500"): left out.
      kangwo: { cells: [4], model: 0, rated: { pair: 1, sep: " " }, order: ["kW", "kVA"], specs: [["weight", 3, "重量（kg）"]] },
      swtKubota: { cells: [6], model: 0, freq: 1, prime: { pair: 3 }, standby: { pair: 4 }, specs: [["speed", 5, "Rated Speed"]] },
      swtCummins: { cells: [7], model: 0, ...pairs(null), freq: 3, specs: [["speed", 4, "Rated Speed"], ["voltage", 5, "Voltage"], ["pf", 6, "Power Factor"]] },
      teksan: { cells: [9, 10], model: 1, standby: { kVA: 4, kW: 5 }, prime: { kVA: 6, kW: 7 }, freq: 3, specs: [["phase", 2, "Phase"], ["voltage", 8, "Voltage"]] },
      vpower: { cells: [6], model: 0, rated: { kW: 1 } },
      westin: { cells: [9], model: 1, rated: { kW: 2, kVA: 3 }, specs: [["cyl", 5, "Cylinder"], ["bore", 6, "Bore*Stroke (mm)"], ["disp", 7, "Displacement (L)"], ["dims", 8, "Dimensions L*W*H (mm)"]] },
      // A row of 8 cells (yingtai n104 "| 12GF | 12 | 15 | 13 | 16.25 | 21.6 | 23.4 | 1.32* 0.552* 1.18": the weight cell is
      // missing): the model, power and currents (cells 0–6) stand where the header says; which later cell is missing is
      // not known, so the weight and size are left out (`short`).
      yingtai: (cells, i = "电流（主用） Power(A)", w = "净重 Net Weight (kg)", d = "外形尺寸 Overall Dimensions L*W*H(m)") => ({ cells: [8, ...cells], model: 0, prime: { kW: 1, kVA: 2 }, standby: { kW: 3, kVA: 4 }, specs: [["current", 5, i], ["weight", 7, w], ["dims", 8, d]], short: { 8: [["current", 5, i]] } }),
      zcGF: { cells: [11], model: 0, rated: { kW: 1 }, standby: { kW: 2 }, freq: 4, specs: [["voltage", 3, "Voltage"], ["tank", 6, "Fuel Tank"], ["runtime", 7, "Runtime (50%)"], ["noise", 8, "Noise (7m)"], ["start", 9, "Start"], ["weight", 10, "Weight"]] },
      zcGS: { cells: [10], model: 0, rated: { kW: 1 }, standby: { kW: 2 }, freq: 4, specs: [["voltage", 3, "Voltage"], ["noise", 5, "Noise (7m)"], ["tank", 6, "Fuel Tank"], ["runtime", 7, "Runtime (50%)"], ["start", 8, "Start"], ["weight", 9, "Weight"]] },
      // ncc-0-model-tiep (điều phối 13/12/2026, Khoa duyệt; nghiem-thu/ncc-0-model-tiep.md nhánh dieu-phoi): the engine cells
      // ("WEICHAI | 4M11G4N0/6") are NOT read here (no engine record; the brief: engine left empty, nothing inferred).
      // stemac n101 b3: STANDBY | PRIME | COP, each kVA | kWe | CV; "NA" = no figure (`na`); COP is no prime / standby: `rated`.
      stemac: { cells: [13], model: 0, na: true, standby: { kVA: 1, kW: 2 }, prime: { kVA: 4, kW: 5 }, rated: { kVA: 7, kW: 8 } },
      // mtu-rolls-royce n101 (product list, no header): one row = one rating of one set, "27 kW" in cell 0, its level written
      // in cell 1 (`level`): "Prime power …" = prime, "Standby power" = standby, "Data center continuous power" = rated
      // (continuous is no prime, as fromSupplier); the set's code in cell 5 ("3R0096 DS30"). No frequency on the page.
      mtuList: { cells: [8], model: 5, level: { cell: 1, map: [[/^prime power\b/i, "prime"], [/^standby power$/i, "standby"], [/^data center continuous power$/i, "rated"]] }, power: { kW: 0 } },
    };
    const YT = "| 机组型号 Genset Model | 功率（主用） | 功率（备用） | 电流（主用） Power(A) | 电流（备用） Power(A) | 净重 Net Weight (kg) | 外形尺寸 Overall Dimensions L*W*H(m)";
    const TK = "| | COMPARE | Model | Phase | Hz | Power 9 - 45 kVA 46 - 110 kVA 111 - 179 kVA 180 - 300 kVA 301 - 499 kVA 500 - 749 kVA 750 - 999 kVA 1000 - 1499 kVA 1500 - 2500 kVA 2501 - 4500 kVA | Voltage | Engine | ALL";
    const GV = "| Model | Engine (Output Power) | Genset (Typical Generation Output Power) | No. of Cylinders | Displacement (L) | Weight (kg) | Full Load Consumption (L/h)";
    const GG = "| No. | Gas Genset Model | Continuous Power（kW/kVA) | Frequency（Hz） | Voltage (V) | Generator Efficiency";
    return [
      { supplierId: "acepow-fuan", n: [103, 105, 106, 107, 110, 117, 140, 143, 144, 145, 148, 150, 152], header: "| Generating Set Model | Prime | Standby", ...L.acepow },
      { supplierId: "frs-shenyang", n: [107], header: "| 机组型号 | 机组主用功率 （kW） | 控制器型号 | 气缸数 | 排量 | 缸数/排列 (mm) | 压缩比 | 机组尺寸 - 开架 (mm) | 机组重量 - 开架 (kg)", ...L.frsGas },
      { supplierId: "frs-shenyang", n: [108], header: "| 型号 | 主用功率 （kW） | 主用功率 （kVA） | 相数 | 功率因数 | 缸径*行程 （mm） | 排量 （cc） | 尺寸 （mm） | 重量 （kg）", ...L.frsSmall },
      { supplierId: "googol", n: [101, 102], header: GG, ...L.googolGas },
      { supplierId: "googol", n: [107, 109, 111, 113, 115, 116, 117], header: GV, ...L.googolV },
      { supplierId: "green-power-generators", n: [130], header: "| | MODELLO MODEL | POTENZA POWER (PRP kVA) | POTENZA POWER (LTP kVA) | MOTORE ENGINE | CONSUMO CONSUMPTION (l/h) | SERBATOIO TANK (l) | DIMENSIONI (LxLxA) DIMENSIONS (LxWxH) (mm) | PESO WEIGHT (kg)", ...L.greenPower },
      { supplierId: "interpower-international", n: [2002], header: "| Genset Model | Prime kVA | Standby kVA | Data Sheet", ...L.interpower },
      { supplierId: "kangwo-xiamen", n: [101], header: "| 机组型号 | 功率 KW KVA | 长X宽X高（cm） | 重量（kg）", ...L.kangwo },
      { supplierId: "superwatt-swt", n: [102], header: "| Model | Frequency | Phase / Voltage | Prime Power | Standby Power | Rated Speed", ...L.swtKubota },
      { supplierId: "superwatt-swt", n: [123], header: "| Model | Prime Power | Standby Power | Frequency | Rated Speed | Voltage | Power Factor", ...L.swtCummins },
      { supplierId: "teksan", n: [101, 102, 104, 106], header: TK, ...L.teksan },
      { supplierId: "vpower-hk", n: [101, 102], header: "| | 输出 | 效率 |", ...L.vpower },
      { supplierId: "westinpower", n: [113], header: "| N0. | Genset Model | Rated Power | Engine Model | Cylinder | Bore*Stroke (mm) | Displacement (L) | Dimensions", ...L.westin },
      { supplierId: "yingtai-jiangsu", n: [101], header: YT, ...L.yingtai([9]) },
      { supplierId: "yingtai-jiangsu", n: [104], header: "| 机组型号 Genset Model | 主用功率（主用） | 备用功率（备用） | 电流（主用） Power(A) | 电流（备用） Power(A) | 净重 Net Weight (kg) | 外形尺寸 Overall Dimensions L*W*H(m) | 品牌 Brand", ...L.yingtai([9, 10]) },
      { supplierId: "yingtai-jiangsu", n: [105, 107, 118], header: `${YT} | 品牌 Brand`, ...L.yingtai([9, 10]) },
      { supplierId: "yingtai-jiangsu", n: [109], header: "| 机组型号 | 功率（主用） | 功率（主用） | 功率（备用） | 功率（备用） | 电流（主用） | 电流（备用） | 净重 | 外形尺寸 | 品牌", ...L.yingtai([9, 10], "电流（主用） A", "净重 kg", "外形尺寸 m*m*m") },
      { supplierId: "yingtai-jiangsu", n: [112], header: "| 机组型号 Engine Type | 功率（主用） | 功率（备用） | 电流（主用） Power(A) | 电流（备用） Power(A) | 净重 Net Weight (kg) | 外形尺寸 Overall Dimensions L*W*H(m)", ...L.yingtai([9]) },
      { supplierId: "zc-power", n: [109], header: "| | Model | Rated Power | Max Power | Voltage | Frequency | Engine | Fuel Tank | Runtime (50%) | Noise (7m) | Start | Weight", ...L.zcGF },
      { supplierId: "zc-power", n: [109], header: "| | Model | Rated Power | Max Power | Voltage | Frequency | Noise (7m) | Fuel Tank | Runtime (50%) | Start | Weight", ...L.zcGS },
      { supplierId: "stemac", n: [101], header: "| | MOD | STANDBY | PRIME | COP | MARCA | MODELO | *Cons Nm3/h", checked: "13/12/2026", ...L.stemac },
      { supplierId: "mtu-rolls-royce", n: [101], header: "", checked: "13/12/2026", ...L.mtuList },
    ].map((x) => ({ checked: "20/11/2026", ...x }));
  })();
  // Genset SHEETS that name no engine model (ncc-0-model-tiep, điều phối 13/12/2026, Khoa duyệt "danh sách tường minh từng
  // NCC, không nới luật chung"; nghiem-thu/ncc-0-model-tiep.md + .tsv nhánh dieu-phoi): one table = ONE set (or one set per
  // column, `columns`), read by gensetsOf like GENSET_TABLES (never by fromSupplier, so no engine / alternator record, and
  // config-bot does not read `gensets`: the Gợi ý is unchanged). Each entry: supplier + its source n's + a test of the
  // table's FIRST line word for word (`first`: header[0], else rows[0]; a re-crawl that changes it lapses by itself, noted).
  //   model: { title: RegExp } = group 1 of the page title (the test asks the name to be on a line of the source file too);
  //     { label: RegExp } = the value cell after that label; { line, cell } = cell of that exact line.
  //   levels: [{ label, level, kW?, kVA? }] = the value cells (0 = first after the label) of the FIRST line whose label
  //     matches (a later line with the same label is another part: dianbida "额定功率：23(kw)" under 柴油机 is the engine's);
  //     { line, level, pair, order } = cell `pair` of that exact line holding "a/b" in the order the header writes.
  //     A level written by kW and kVA on two lines (haut "Prime Power (KW)" / "Prime Power (KVA)") is joined; the same
  //     check as the rows (fitPair, kW ≤ kVA, prime / rated ≤ standby) applies, a failed level is left out with a note.
  //   pairs: every line is label | value | label | value (haut); stop: a label that opens the engine / alternator part.
  //   freq: label of the frequency line (one value 50 / 60, else none). No figure is ever taken from the page title.
  // Not listed, with the reason in the .tsv: itc-power (powers are ranges "6-6.5 KW / 7.5-8.1 KVA", no level), generac (every
  // page writes the same "Prime Power Range: 540 kW Prime"), wagna-power (pages mix two to four products; n101 prime 250 kW
  // above standby 220 kW), grupel n108 / n111 / n114 / n117 (no model name on the page), sevenpower pages other than n106
  // (the "model" line is the alternator's), stemac n101 tables 1–2 (no model), dianbida n126 / n150 (title not "DD-…").
  const GENSET_SHEETS = (() => {
    const HAUT = [101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 112, 114, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 144, 145, 146, 147, 148, 150, 151, 152, 153, 154, 155, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 172, 173, 177, 179, 2002];
    const DIANBIDA = [101, 102, 103, 104, 105, 106, 107, 109, 110, 111, 112, 113, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 128, 129, 130, 131, 132, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 151, 153, 154, 156, 157, 158, 159];
    return [
      // "| Genset | HT-400 | Prime Power (KW) | 400" / "| Rated frequency(Hz) | 50/60 | Prime Power (KVA) | 500": the
      // genset part ends where the engine part starts (n2002 "| Engine Item No. | 6KTAA25-G311 …" in the same table).
      { supplierId: "haut-power", n: HAUT, first: /^\| Genset \| [^|]+ \| Prime Power \(KW\) \| /, pairs: true, stop: /^Engine Item No\.$/,
        model: { label: /^Genset$/ }, levels: [{ label: /^Prime Power \(KW\)$/, level: "prime", kW: 0 }, { label: /^Prime Power \(KVA\)$/, level: "prime", kVA: 0 }], freq: /^Rated frequency\(Hz\)$/ },
      // Page "DD-16-玉柴发电机组-…": the first 额定功率 / 备用功率 lines are of "柴油发电机组 - 基本参数" (the source file
      // writes "型号：DD-16" above them); the second pair is of "柴油机 - 基本参数" (the engine).
      { supplierId: "dianbida", n: DIANBIDA, first: /^额定功率：\d+\(kw\)$/, title: /^DD-[0-9A-Z.]+-/,
        model: { title: /^(DD-[0-9A-Z.]+)-/ }, levels: [{ label: /^额定功率$/, level: "rated", kW: 0 }, { label: /^备用功率$/, level: "standby", kW: 0 }] },
      // "3KW小型柴油发电机ECP3500E-…" (source "产品型号： ECP3500E"); "| 额定功率[KW] | 5.0/6.3" (two figures under a kW
      // label, no kVA written) gives no level.
      { supplierId: "kaichen-genset-jiangsu", n: [101, 102, 103, 106, 108, 110], first: /^\| 频率\[Hz\] \| 50$/,
        model: { title: /^\d+KW小型柴油发电机(ECP\d+[A-Z])-/ }, levels: [{ label: /^额定功率\[KW\]$/, level: "rated", kW: 0 }], freq: /^频率\[Hz\]$/ },
      // "Portable Generator GR3000 - 3kW - GRUPEL", header "| | | kVA | kW", decimal comma ("3,8").
      { supplierId: "grupel", n: [101, 103, 105, 107], first: /^\| \| \| kVA \| kW$/, decComma: true,
        model: { title: /\b(GR\d{4,5})\b/ }, levels: [{ label: /^Stand-by Power \(STP\)$/, level: "standby", kVA: 0, kW: 1 }, { label: /^Prime Power \(PRP\)$/, level: "prime", kVA: 0, kW: 1 }] },
      // "| CHP | electrical output(KWe) | kVA/kWe | Continuous Power" over "| 100% | 75% | 50%": the 100 % cell "106/85".
      { supplierId: "sevenpower-chengdu", n: [106], first: /^\| Item \| \| Model \| SP90N$/,
        model: { line: "| Item | | Model | SP90N", cell: 3 }, levels: [{ line: "| 106/85 | 80/64 | 42.5", level: "rated", pair: 0, order: ["kVA", "kW"] }] },
      // Gas sets by column: header[1] "| 发电机组型号 | | LY1200AGL/M/H-T | …", header[0] "| 应用领域 | 单位 | 天然气应用 50Hz | …"
      // (the column's frequency), row "| 发电功率 3} ±5% | kW | 1200 | …" (no level: `rated`).
      { supplierId: "liyu-power", n: [101, 102, 103, 104], first: /^\| 应用领域 \| 单位 \| /, columns: { model: 1, freq: 0, from: 2, power: /^发电功率\s*3\} ±5%$/, unit: "kW" } },
    ].map((x) => ({ checked: "13/12/2026", ...x }));
  })();
  const NONE_FIG = /^(?:|[-–—/]+|tba|n\/a|0)$/i;
  // One figure of a cell: a number, the unit the cell writes (kW / kVA / kWe) if any. undefined: the cell holds nothing;
  // null: the cell holds something else (noted).
  const figOf = (c, decComma) => {
    const s = String(c ?? "").trim();
    if (NONE_FIG.test(s)) return undefined;
    const m = s.match(/^(\d+(?:[.,]\d+)?)\s*(kva|kwe?)?$/i);
    if (!m || (m[1].includes(",") && !decComma)) return null;
    return { v: Number(m[1].replace(",", ".")), unit: m[2] ? (/kva/i.test(m[2]) ? "kVA" : "kW") : null };
  };
  // One level of power from its layout; { level, bad } where bad says why the cells gave no level.
  function gensetLevel(lay, at, cells, order, decComma) {
    const p = {};
    if (at.pair != null) {
      const c = String(cells[at.pair] ?? "").trim();
      if (NONE_FIG.test(c)) return {};
      const parts = c.split(at.sep === " " ? /\s+/ : /\s*[\/／]\s*/);
      const fs = parts.map((x) => figOf(x, decComma));
      if (fs.length !== 2 || fs.some((f) => !f)) return { bad: c };
      const units = fs.every((f) => f.unit) ? fs.map((f) => f.unit) : fs.some((f) => f.unit) ? null : order;
      if (!units || units[0] === units[1]) return { bad: c };
      fs.forEach((f, i) => (p[units[i]] = f.v));
    } else for (const u of ["kW", "kVA"]) {
      if (at[u] == null) continue;
      if (lay.na && /^na$/i.test(String(cells[at[u]] ?? "").trim())) continue;
      const f = figOf(cells[at[u]], decComma);
      if (f === undefined) continue;
      if (!f || (f.unit && f.unit !== u)) return { bad: cells[at[u]] };
      p[u] = f.v;
    }
    if (!Object.keys(p).length) return {};
    // kW and kVA of one level must fit one set (fitPair: power factor 0.8 within rounding, 0.75–0.86, or 1): yingtai n109
    // "800GF | 8020 | 1000" (8020 kW for 1000 kVA), "900GF … | 990 | 1089" are typing slips of the source, the level is left out.
    if (p.kW != null && p.kVA != null && !fitPair(p.kVA, p.kW)) return { bad: `${p.kW} kW / ${p.kVA} kVA` };
    if (p.kW != null && p.kVA != null && p.kW > p.kVA) return { bad: `${p.kW} kW / ${p.kVA} kVA` };
    return { level: p };
  }
  function gensetsOf(s, notes) {
    const out = [];
    const lays = GENSET_TABLES.filter((x) => x.supplierId === s?.id), sheets = GENSET_SHEETS.filter((x) => x.supplierId === s?.id);
    if ((!lays.length && !sheets.length) || s.role === "controller_maker") return out;
    const note = notes ? (t, ti, row, reason, detail) => notes.push({ supplierId: s.id, n: t.n, table: ti, title: String(t.title || ""), row, reason, detail: detail == null ? null : String(detail).slice(0, 200) }) : () => {};
    const ownBrand = brandIn([s.names?.en, ...(s.names?.brands || [])].join(" "), ENGINE_BRANDS);
    const tables = s.specTables || [];
    // An entry whose page has no table with its header any more (re-crawled, header changed): read nothing, say so. Another
    // table of the same page (yingtai n101 b1 is an engine table) is simply not one of the list.
    for (const x of lays) for (const n of x.n) if (!tables.some((t) => t.n === n && String((t.header || [])[0] ?? "") === x.header)) {
      const ti = tables.findIndex((t) => t.n === n);
      note(ti >= 0 ? tables[ti] : { n, title: "" }, ti >= 0 ? ti : null, null, "bảng trong danh sách tổ máy đổi tiêu đề: không đọc", ti >= 0 ? (tables[ti].header || [])[0] : "không còn bảng nào của nguồn này");
    }
    tables.forEach((t, ti) => {
      const lay = lays.find((x) => x.n.includes(t.n) && String((t.header || [])[0] ?? "") === x.header);
      if (!lay) return;
      const title = String(t.title || ""), headerText = (t.header || []).join(" ");
      const hEng = brandIn(headerText, ENGINE_BRANDS), tEng = brandIn(title.split(/\s[|–-]\s|\|/)[0], ENGINE_BRANDS);
      (t.rows || []).forEach((line, ri) => {
        const cells = cellsOf(line);
        if (!lay.cells.includes(cells.length)) { note(t, ti, ri, "dòng không đúng bố cục cột của bảng tổ máy: không đọc", line); return; }
        const model = String(cells[lay.model] || "").trim();
        if (!/\d/.test(model) || keyOf(model).length < 3) { note(t, ti, ri, "dòng bảng tổ máy không có model", line); return; }
        const power = {};
        for (const lv of ["prime", "standby", "rated"]) {
          if (!lay[lv]) continue;
          const { level, bad } = gensetLevel(lay, lay[lv], cells, lay.order, lay.decComma);
          if (bad != null) note(t, ti, ri, `công suất ${lv} không đọc được: để trống`, bad);
          if (level) power[lv] = level;
        }
        // A row writing its own level in a cell (mtu-rolls-royce): the figures of `power` are of that level; a level text
        // not in the map gives no level (noted).
        if (lay.level) {
          const txt = String(cells[lay.level.cell] || "").trim(), lv = lay.level.map.find(([re]) => re.test(txt))?.[1];
          if (!lv) note(t, ti, ri, "mức công suất của dòng không đọc được: để trống", txt);
          else {
            const { level, bad } = gensetLevel(lay, lay.power, cells, lay.order, lay.decComma);
            if (bad != null) note(t, ti, ri, `công suất ${lv} không đọc được: để trống`, bad);
            if (level) power[lv] = level;
          }
        }
        // Prime above standby (either unit): which of the two is wrong is not known, both are left out.
        const top = power.standby;
        for (const lv of ["prime", "rated"]) {
          const p = power[lv];
          if (p && top && ((p.kW != null && top.kW != null && p.kW > top.kW) || (p.kVA != null && top.kVA != null && p.kVA > top.kVA))) {
            note(t, ti, ri, `${lv} lớn hơn standby: để trống cả hai`, line); delete power[lv]; delete power.standby;
          }
        }
        let freq = null;
        if (lay.freq != null) {
          const c = String(cells[lay.freq] || "").trim(), m = c.match(/^(50|60)\s*(?:hz)?$/i);
          if (m) freq = Number(m[1]);
          else if (c && !/^50\s*(?:hz)?\s*[\/／]\s*60\s*(?:hz)?$/i.test(c)) note(t, ti, ri, "tần số không đọc được", c);
        }
        const specs = [];
        for (const [key, i, label] of lay.short?.[cells.length] || lay.specs || []) {
          const v = specVal(cells[i]);
          if (!v || NONE_FIG.test(v)) continue;
          if (!specFits(key, v)) { note(t, ti, ri, "thông số không đúng dạng: để trống", `${key}=${v}`); continue; }
          specs.push({ key, label, value: v });
        }
        const makes = [], row = brandIn(line, ENGINE_BRANDS);
        if (row.length === 1) addMake(makes, row[0], "dòng bảng");
        else if (hEng.length === 1) addMake(makes, hEng[0], "tiêu đề cột");
        else if (tEng.length === 1) addMake(makes, tEng[0], "tên trang");
        else if (s.role === "engine_maker" && ownBrand.length === 1) addMake(makes, ownBrand[0], "hãng sản xuất");
        const o = { supplierId: s.id, n: t.n, table: ti, title, row: ri, line, header: t.header || [], kind: "genset", model, power: Object.keys(power).length ? power : null, freq, specs, makes };
        // Fuel only from the FUEL_PAGES list (zc-power n109): a genset table's own signs are not read here.
        const f = fuelPage(s.id, o, s.specTables[ti]?.header?.[0], "genset");
        if (f) { o.fuel = f.fuel; o.fuelFrom = f.from; o.fuelWhy = f.why; }
        out.push(o);
      });
    });
    if (sheets.length) out.push(...gensetSheets(s, sheets, note));
    // ROW_EXCEPTIONS apply to these set rows too (gia-tri-sai 24/11/2026: googol "Weight (kg)" `unsurespec`); they match by the
    // set model (`genset` of the entry) and the line word for word, like the rows of fromSupplier.
    return rowExceptions(s, out, note);
  }
  // The sets of GENSET_SHEETS (see there). A record has no `line` (the whole table is its source, as a sheet of fromSupplier:
  // the Tổ máy tab shows every line of the table), `row` null; a `columns` record has `column` (0 = first model column).
  const firstLineOf = (t) => String((t.header || [])[0] ?? (t.rows || [])[0] ?? "");
  const sheetFig = (v, unit, decComma) => {
    const m = String(v ?? "").trim().match(/^(\d+(?:[.,]\d+)?)\s*(?:\(\s*(kva|kwe?)\s*\)|(kva|kwe?))?$/i);
    if (!m || (m[1].includes(",") && !decComma)) return null;
    const u = m[2] || m[3];
    if (u && (/kva/i.test(u) ? "kVA" : "kW") !== unit) return null;
    return Number(m[1].replace(",", "."));
  };
  // [label, values] of a line: label | value | … , or label | value | label | value (`pairs`), or "label：value".
  // (Tên gsSheetLabels: `sheetLabels` của tờ PDF pauway (#1544) đã có ở trên, cùng phạm vi.)
  const gsSheetLabels = (line, pairs) => {
    const c = cellsOf(line);
    if (!pairs) return c.length ? [[c[0], c.slice(1)]] : [];
    const out = [];
    for (let i = 0; i + 1 < c.length; i += 2) out.push([c[i], [c[i + 1]]]);
    return out;
  };
  // Prime / rated above standby, kW above kVA, kW / kVA that make no set: the level(s) are left out (as the rows of gensetsOf).
  function sheetPowerChecks(power, note) {
    for (const [lv, p] of Object.entries(power)) {
      if (p.kW != null && p.kVA != null && (!fitPair(p.kVA, p.kW) || p.kW > p.kVA)) { note(`công suất ${lv} không đọc được: để trống`, `${p.kW} kW / ${p.kVA} kVA`); delete power[lv]; }
    }
    const top = power.standby;
    for (const lv of ["prime", "rated"]) {
      const p = power[lv];
      if (p && top && ((p.kW != null && top.kW != null && p.kW > top.kW) || (p.kVA != null && top.kVA != null && p.kVA > top.kVA))) {
        note(`${lv} lớn hơn standby: để trống cả hai`, `${lv} ${JSON.stringify(p)} / standby ${JSON.stringify(top)}`); delete power[lv]; delete power.standby;
      }
    }
    return Object.keys(power).length ? power : null;
  }
  function gensetSheets(s, sheets, note) {
    const out = [], tables = s.specTables || [];
    const matches = (x, t) => x.n.includes(t.n) && x.first.test(firstLineOf(t)) && (!x.title || x.title.test(String(t.title || "")));
    for (const x of sheets) for (const n of x.n) if (!tables.some((t) => t.n === n && matches(x, t))) {
      const ti = tables.findIndex((t) => t.n === n);
      note(ti >= 0 ? tables[ti] : { n, title: "" }, ti >= 0 ? ti : null, null, "bảng trong danh sách tổ máy đổi tiêu đề: không đọc", ti >= 0 ? firstLineOf(tables[ti]) : "không còn bảng nào của nguồn này");
    }
    tables.forEach((t, ti) => {
      const x = sheets.find((y) => matches(y, t));
      if (!x) return;
      const title = String(t.title || ""), lines = [...(t.header || []), ...(t.rows || [])];
      const n1 = (reason, detail) => note(t, ti, null, reason, detail);
      const hEng = brandIn((t.header || []).join(" "), ENGINE_BRANDS), tEng = brandIn(title.split(/\s[|–-]\s|\|/)[0], ENGINE_BRANDS);
      const makes = [];
      if (hEng.length === 1) addMake(makes, hEng[0], "tiêu đề cột");
      else if (tEng.length === 1) addMake(makes, tEng[0], "tên trang");
      const rec = (model, power, freq, extra = {}) => ({ supplierId: s.id, n: t.n, table: ti, title, row: null, line: null, header: t.header || [], kind: "genset", model, power, freq, specs: [], makes: makes.map((m) => ({ ...m })), ...extra });
      if (x.columns) {
        const c = x.columns, models = cellsOf((t.header || [])[c.model] || ""), hz = cellsOf((t.header || [])[c.freq] || "");
        const pl = (t.rows || []).find((l) => c.power.test(cellsOf(l)[0] || "")), pc = pl ? cellsOf(pl) : [];
        if (!pl || pc[1] !== c.unit) { n1("dòng công suất của bảng tổ máy theo cột không đọc được", pl || null); return; }
        for (let j = c.from; j < models.length; j++) {
          const model = String(models[j] || "").trim();
          if (!/\d/.test(model) || keyOf(model).length < 3) { n1("cột bảng tổ máy không có model", model); continue; }
          const v = sheetFig(pc[j], "kW");
          if (v == null) n1("công suất rated không đọc được: để trống", pc[j] ?? null);
          const m = String(hz[j] || "").match(/(?:^|\s)(50|60)\s*hz$/i);
          out.push(rec(model, v == null ? null : { rated: { kW: v } }, m ? Number(m[1]) : null, { column: j - c.from }));
        }
        return;
      }
      let model = null, freq = null, stopped = false;
      const power = {}, used = new Set();
      if (x.model.title) model = (title.match(x.model.title) || [])[1] || null;
      if (x.model.line) { const l = lines.find((y) => y === x.model.line); model = l ? cellsOf(l)[x.model.cell] || null : null; }
      const put = (lv, u, v) => {
        const p = (power[lv] ||= {});
        if (p[u] != null && p[u] !== v) { n1(`công suất ${lv} ghi hai số khác nhau: để trống`, `${p[u]} / ${v}`); p.bad = true; }
        else p[u] = v;
      };
      for (const line of lines) {
        if (stopped) break;
        for (const lv of x.levels) if (lv.line && line === lv.line) {
          const parts = String(cellsOf(line)[lv.pair] || "").split(/\s*[\/／]\s*/);
          const vs = parts.map((y) => sheetFig(y, "kW"));
          if (parts.length !== 2 || vs.some((y) => y == null)) n1(`công suất ${lv.level} không đọc được: để trống`, line);
          else lv.order.forEach((u, i) => put(lv.level, u, vs[i]));
        }
        for (const [label, vals] of gsSheetLabels(line, x.pairs)) {
          if (x.stop && x.stop.test(label)) { stopped = true; break; }
          if (x.model.label && model == null && x.model.label.test(label)) model = String(vals[0] || "").trim() || null;
          if (x.freq && freq == null && x.freq.test(label)) { const m = String(vals[0] || "").trim().match(/^(50|60)\s*(?:hz)?$/i); freq = m ? Number(m[1]) : 0; }
          x.levels.forEach((lv, li) => {
            if (!lv.label || used.has(li) || !lv.label.test(label)) return;
            used.add(li);
            for (const u of ["kW", "kVA"]) {
              if (lv[u] == null) continue;
              const cell = vals[lv[u]], v = sheetFig(cell, u, x.decComma);
              if (v == null) n1(`công suất ${lv.level} không đọc được: để trống`, `${label} | ${vals.join(" | ")}`);
              else put(lv.level, u, v);
            }
          });
        }
      }
      for (const [lv, p] of Object.entries(power)) if (p.bad || !Object.keys(p).length) delete power[lv];
      if (!model || !/\d/.test(model) || keyOf(model).length < 3) { n1("tờ tổ máy không có model", model); return; }
      out.push(rec(model, sheetPowerChecks(power, n1), freq || null));
    });
    return out;
  }

  // fromSupplier() of a supplier record and the controllers named in its engine rows, kept while that record object is
  // unchanged (the web builds again on every change of state.supplier, which keeps the objects of the suppliers that did
  // not change).
  const rowsMemo = new WeakMap();
  // The line a row's controllers are read from: in a CTL_GENSET_TABLES table the first cell is the genset's model ("HGM1000E EA",
  // honny-dongguan), not a SmartGen controller, so it is left out (soat-1539 L4, 12/12/2026: 36 "HGM…" of honny were in the
  // controller tab); every other cell of the row is read as before. Only the tables of that list.
  const ctlLineOf = (s, o) => {
    const t = (s.specTables || [])[o.table];
    if (!t || !CTL_GENSET_TABLES.some((x) => x.supplierId === s.id && x.n.includes(+t.n) && (t.header || []).includes(x.header))) return o.line;
    return "| " + cellsOf(o.line).slice(1).join(" | ");
  };
  const rowsOf = (s) => {
    if (!rowsMemo.has(s)) {
      const rows = fromSupplier(s);
      rowsMemo.set(s, { rows, ctrls: rows.map((o) => (o.kind === "engine" && o.line ? controllersIn(ctlLineOf(s, o)) : [])), gensets: gensetsOf(s) });
    }
    return rowsMemo.get(s);
  };
  // A supplier's reading (rowsOf: rows, ctrls, gensets) depends on that record and this script alone, never on the other
  // suppliers given to build(): fromSupplier, controllersIn and gensetsOf read the record and constant tables (and the
  // cache of the pure specKey: specKeys); they do not read `madeFrom` (useManufacturing), which only madeIn reads. So a
  // reading kept from an earlier build of the same record and script (catalog-worker.js keeps one per supplier on the
  // device, danh-muc-nhanh 01/12/2026) is handed back with useReads before build(): only changed suppliers are read
  // again. Across suppliers (not kept): the entries of builder() (models joined over suppliers, makes and figures voted
  // in `finish`), the sort, and the places of manufacture (useManufacturing, madeOf). Test suppliers/catalog-luu-ncc.test.mjs.
  // readsOf(s): the reading of s, null when build() reads nothing of it (no specTables).
  const readsOf = (s) => (s && typeof s === "object" && s.specTables?.length ? rowsOf(s) : null);
  // useReads(s, r): r (what readsOf gave for the same record, e.g. a structured clone) stands as the reading of s. false
  // (and nothing kept) when r is not of that shape.
  const useReads = (s, r) => {
    const ok = !!(s && typeof s === "object" && s.specTables?.length && r && Array.isArray(r.rows) && Array.isArray(r.ctrls) && Array.isArray(r.gensets) && r.ctrls.length === r.rows.length);
    if (ok) rowsMemo.set(s, r);
    return ok;
  };
  // All suppliers → { engines, alternators, controllers }: one entry per model, with every row that names it.
  // What the catalog does not read (chat-luong-3, Khoa 18/11/2026): every note of fromSupplier (a row, figure or value
  // left out by a guard, with its reason) and every table with rows that gave no record at all (a layout not understood,
  // or a table that is no genset's: accessories, lighting towers). Same suppliers as build(): not "incomplete", not a
  // controller maker. suppliers/unread-tables.mjs prints and saves it; spec-diff --md counts it before / after.
  function unread(suppliers) {
    const notes = [];
    for (const s of suppliers || []) {
      if (!s || s.status === "incomplete" || s.role === "controller_maker") continue;
      const recs = fromSupplier(s, notes), used = new Set();
      for (const o of recs) { used.add(o.table); for (const a of o.also || []) used.add(a.table); }
      // The genset tables of GENSET_TABLES (gensetsOf) are read too, with their own notes.
      for (const o of gensetsOf(s, notes)) used.add(o.table);
      (s.specTables || []).forEach((t, ti) => {
        if ((t.rows || []).length && !used.has(ti)) notes.push({ supplierId: s.id, n: t.n, table: ti, title: String(t.title || ""), row: null, reason: "bảng không cho bản ghi nào", detail: String((t.header || [])[0] || t.rows[0] || "").slice(0, 200) });
      });
    }
    return notes;
  }
  function build(suppliers) {
    const b = builder(suppliers);
    b.step();
    return b.result();
  }
  // build() in small steps, so a page can spread it over idle time: step(timeLeft) works until timeLeft() (ms) is 4 or
  // less, at least one supplier or model a call, and returns true once done; result() is then what build() returns.
  function builder(suppliers) {
    useManufacturing(suppliers);
    // `genset`: the rows of gensetsOf (genset tables naming no engine model), one entry per supplier + model (a genset's
    // name is its supplier's own: "200GF" is many suppliers' sets), keyed `supplierId|gensetKeyOf(model)`.
    const maps = { engine: new Map(), alternator: new Map(), controller: new Map(), genset: new Map() };
    // A controller: from the supplier's `controllers` (suppliers/controllers.mjs, each with its source line) and from
    // the genset rows of its tables that name one (then with that row's genset, power and engine).
    const addCtrl = (s, c, u) => {
      const k = c.model ? keyOf(c.model) : `BRAND:${keyOf(c.brand)}`, m = maps.controller;
      let e = m.get(k);
      if (!e) { e = { key: k, kind: "controller", model: c.model || `${c.brand} (không ghi model)`, brandOnly: !c.model, names: new Set(), makes: [], uses: [], suppliers: new Set(), freq: new Set() }; m.set(k, e); }
      if (e.uses.some((x) => x.supplierId === s.id && x.line === u.line)) return;
      e.names.add(e.model);
      if (!e.makes.some((x) => x.name === c.brand)) e.makes.push({ name: c.brand, via: "trang nguồn", supplierId: s.id, n: u.n });
      e.uses.push({ supplierId: s.id, text: c.text, ...u });
      e.suppliers.add(s.id);
      if (u.freq) e.freq.add(u.freq);
    };
    const addSupplier = (s) => {
      if (!s || s.status === "incomplete") return;
      for (const c of s.controllers || []) addCtrl(s, c, { n: (c.src || [])[0], line: c.line, genset: null, power: null, other: null, specs: [] });
      if (!s.specTables?.length) return;
      const { rows, ctrls, gensets } = rowsOf(s);
      for (const o of gensets) {
        const k = `${s.id}|${gensetKeyOf(o.model)}`, m = maps.genset;
        let e = m.get(k);
        if (!e) { e = { key: k, kind: "genset", model: o.model, names: new Set(), makes: [], uses: [], suppliers: new Set(), freq: new Set() }; m.set(k, e); }
        e.names.add(o.model);
        for (const mk of o.makes) if (!e.makes.some((x) => x.name === mk.name && x.via === mk.via)) e.makes.push({ ...mk, supplierId: o.supplierId, n: o.n });
        e.uses.push(o);
        e.suppliers.add(o.supplierId);
        if (o.freq) e.freq.add(o.freq);
      }
      rows.forEach((o, i) => {
        for (const c of ctrls[i]) addCtrl(s, c, { n: o.n, line: o.line, header: o.header, genset: o.genset, power: o.power, freq: o.freq, other: o.model, specs: [] });
        const k0 = keyOf(o.model);
        if (k0.length < 3) return;
        // A series name many factories use ("STC-10", LOOSE_TABLES scope "supplier"): keyed per supplier, never joined.
        // MODEL_MAKES khoá theo NCC (MAKE_KEYED_SUPPLIERS, Khoa 08/12/2026): dòng của NCC đó tách khỏi khoá chung.
        const k = o.keyScope === "supplier" || makeKeyedOf().has(`${o.kind}|${o.supplierId}|${k0}`) ? `${o.supplierId}|${k0}` : k0;
        const m = maps[o.kind];
        let e = m.get(k);
        if (!e) { e = { key: k, kind: o.kind, model: o.model, names: new Set(), makes: [], uses: [], suppliers: new Set(), freq: new Set() }; m.set(k, e); }
        e.names.add(o.model);
        for (const mk of o.makes) if (!e.makes.some((x) => x.name === mk.name && x.via === mk.via)) e.makes.push({ ...mk, supplierId: o.supplierId, n: o.n });
        e.uses.push(o);
        e.suppliers.add(o.supplierId);
        if (o.freq) e.freq.add(o.freq);
      });
    };
    const finish = (e) => {
      const kva = [], kw = [];
      // A row flagged `powerDoubt` (POWER_DOUBT, soat-1539 L3) keeps its power on the row, but does not widen the model's range.
      for (const u of e.uses) if (!u.powerDoubt) for (const p of Object.values(u.power || {})) { if (p.kVA) kva.push(p.kVA); if (p.kW) kw.push(p.kW); }
      // Other figures, grouped by kind: each distinct value with how many rows give it. An alternator does not
      // show engine figures and an engine not alternator ones; genset figures (fuel, noise, size...) go with both.
      const specs = new Map();
      for (const u of e.uses) for (const sp of u.specs || []) {
        const def = SPEC[sp.key];
        // A genset row of a table naming no engine model gives the figures of its unnamed engine too (cylinders, displacement).
        if (!def || (def.scope !== "genset" && def.scope !== e.kind && !(e.kind === "genset" && def.scope === "engine"))) continue;
        if (!specs.has(sp.key)) specs.set(sp.key, { key: sp.key, vi: def.vi, scope: def.scope, values: new Map() });
        const vk = sp.value.toLowerCase().replace(/\s+/g, "");
        const vs = specs.get(sp.key).values;
        if (!vs.has(vk)) vs.set(vk, { value: sp.value, label: sp.label, rows: 0, suppliers: new Set() });
        const v = vs.get(vk); v.rows++; v.suppliers.add(u.supplierId);
      }
      const specList = SPECS.filter(([k]) => specs.has(k)).map(([k]) => {
        const g = specs.get(k);
        // Engine constants: one vote per supplier, and the value that wins by the majority rule (see `tally`). `values`
        // keeps every value as written; `votes` is per value (vk), `win` its key or null.
        if (e.kind === "engine" && VOTE_KEYS.has(k)) {
          const by = new Map();
          for (const [vk, v] of g.values) for (const s of v.suppliers) by.set(s, [...(by.get(s) || []), vk]);
          const t = tally(by);
          return { ...g, win: t.win, votes: Object.fromEntries([...t.votes].map(([vk, ss]) => [vk, ss.length])), values: [...g.values.values()].map((v) => ({ ...v, suppliers: [...v.suppliers] })).sort((a, b) => b.suppliers.length - a.suppliers.length || b.rows - a.rows) };
        }
        return { ...g, values: [...g.values.values()].map((v) => ({ ...v, suppliers: [...v.suppliers] })).sort((a, b) => b.suppliers.length - a.suppliers.length || b.rows - a.rows) };
      });
      // `makes`: the makes kept (keptMakes), which make, origin and group are read from; every make a source gave stays in
      // `makesAll`; `makeConflict`: the names the sources disagree on when none is kept.
      const sheet = e.kind === "alternator" && !e.makes.length ? SHEET_MAKE[e.key] : null;
      if (sheet) e.makes.push({ name: sheet.name, via: "tờ hãng", supplierId: sheet.supplierId, n: sheet.n });
      let kept = e.kind === "controller" ? { makes: e.makes, conflict: null } : makeException(e) || keptMakes(e);
      const listed = (e.kind === "engine" || e.kind === "alternator") && !kept.makes.length ? modelMakeOf(e) : null;
      if (listed) { e.makes.push(listed); kept = { makes: [listed], conflict: null }; }
      return { ...e, ...(kept.exception ? { makeException: kept.exception } : {}), specs: specList, names: [...e.names], suppliers: [...e.suppliers], freq: [...e.freq].sort(),
        kva: kva.length ? [Math.min(...kva), Math.max(...kva)] : null, kw: kw.length ? [Math.min(...kw), Math.max(...kw)] : null,
        makesAll: e.makes, makes: kept.makes, makeConflict: kept.conflict, make: makeOf(kept.makes) };
    };
    const sort = (a, b) => b.suppliers.length - a.suppliers.length || b.uses.length - a.uses.length || a.model.localeCompare(b.model);
    // Suppliers one by one, then the models of each kind one by one (in the order they were met), then the sort.
    const list = [...(suppliers || [])], kinds = ["engine", "alternator", "controller", "genset"], done = { engine: [], alternator: [], controller: [], genset: [] };
    let si = 0, ki = 0, todo = null, out = null;
    function unit() {
      if (si < list.length) return addSupplier(list[si++]);
      while (ki < kinds.length) {
        todo ||= [...maps[kinds[ki]].values()];
        if (done[kinds[ki]].length < todo.length) return done[kinds[ki]].push(finish(todo[done[kinds[ki]].length]));
        ki++; todo = null;
      }
      out = { engines: done.engine.sort(sort), alternators: done.alternator.sort(sort),
        controllers: done.controller.sort((a, b) => a.brandOnly - b.brandOnly || sort(a, b)),
        gensets: done.genset.sort((a, b) => a.suppliers[0].localeCompare(b.suppliers[0]) || a.model.localeCompare(b.model)) };
    }
    return {
      step(left = () => Infinity) {
        while (!out) { unit(); if (!out && left() <= 4) return false; }
        return true;
      },
      result: () => out,
    };
  }

  // Tender needs read from the analysis (technicalSpecs, keyInfo) and the HSMT text: power, rating, frequency and
  // the brands it names for the engine and the alternator. Each need keeps the words it was read from.
  function needsOf(texts) {
    const need = { kVA: null, kW: null, rating: null, freq: null, engineBrands: [], altBrands: [], quotes: [] };
    for (const t of texts) {
      const s = String(t?.text || t || ""), item = String(t?.item || "");
      const all = item + " " + s;
      if (!s) continue;
      const isAlt = /đầu phát|alternator|máy phát xoay chiều|phần phát/i.test(item) || (/^\s*(đầu phát|alternator)/i.test(s));
      const isEng = /động cơ|engine/i.test(item) || /^\s*(động cơ|engine)/i.test(s);
      if (isEng || (!isAlt && /động cơ|engine/i.test(s))) for (const b of brandIn(s, ENGINE_BRANDS)) if (!need.engineBrands.includes(b)) { need.engineBrands.push(b); need.quotes.push({ what: "Hãng động cơ", text: all.trim().slice(0, 240) }); }
      if (isAlt || /đầu phát|alternator/i.test(s)) for (const b of brandIn(s, ALT_BRANDS)) if (!need.altBrands.includes(b)) { need.altBrands.push(b); need.quotes.push({ what: "Hãng đầu phát", text: all.trim().slice(0, 240) }); }
      if (!need.freq) { const f = /(\b50\s?hz\b)/i.test(s) && !/60\s?hz/i.test(s) ? 50 : /(\b60\s?hz\b)/i.test(s) && !/50\s?hz/i.test(s) ? 60 : null; if (f) need.freq = f; }
      if (isEng && !isAlt) continue;
      if (/công suất|capacity|power|output|kva|kw/i.test(all) && !/động cơ|engine|tiêu hao|consum|ắc quy|battery|sạc|charg|quạt|fan|đèn|light|ups|bơm|pump|tủ ats|ats/i.test(item)) {
        for (const m of s.matchAll(/(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d+)?|\d+(?:[.,]\d+)?)\s*(kva|kw)\b/gi)) {
          let v = m[1];
          v = /^\d{1,3}([.,]\d{3})+$/.test(v) ? v.replace(/[.,]/g, "") : v.replace(",", ".");
          const n = Number(v), u = m[2].toLowerCase() === "kva" ? "kVA" : "kW";
          if (!(n >= 1 && n <= 20000) || need[u]) continue;
          need[u] = n;
          const ctx = s.slice(Math.max(0, m.index - 80), m.index + m[0].length + 40);
          if (!need.rating) need.rating = PRIME.test(ctx) || /thường xuyên/i.test(ctx) ? "prime" : STANDBY.test(ctx) ? "standby" : PRIME.test(item) && !STANDBY.test(item) ? "prime" : STANDBY.test(item) && !PRIME.test(item) ? "standby" : null;
          need.quotes.push({ what: "Công suất", text: all.trim().slice(0, 240) });
        }
      }
    }
    return need;
  }

  // Top engines / alternators for a need. A model is a candidate when a genset row that uses it gives the needed
  // power in the same unit (kVA with kVA, kW with kW) with the needed rating when the tender names one; the
  // closest power at or above the need ranks first (up to 35% over). Then: a brand the tender names, frequency, how
  // many suppliers list it, and the make being stated by a source.
  function suggest(cat, need, kind, limit = 3) {
    const list = kind === "engine" ? cat.engines : cat.alternators;
    const brands = kind === "engine" ? need.engineBrands : need.altBrands;
    const unit = need.kVA ? "kVA" : need.kW ? "kW" : null, want = unit ? need[unit] : null;
    const scored = [];
    for (const e of list) {
      let best = null;
      for (const u of e.uses) {
        if (!u.power) continue;
        const ratings = need.rating ? [need.rating, "rated"] : ["prime", "rated", "standby"];
        for (const r of ratings) {
          const p = u.power[r];
          if (!p || !want || p[unit] == null) continue;
          const over = p[unit] / want;
          if (over < 1 || over > 1.35) continue;
          // Unknown rating: a prime figure is the safer reading, then an unlabelled one, then standby.
          const sc = (need.rating ? (r === need.rating ? 0 : 0.04) : r === "prime" ? 0 : r === "rated" ? 0.03 : 0.05) + (over - 1);
          if (!best || sc < best.sc) best = { sc, use: u, rating: r, value: p[unit], over };
        }
      }
      if (want && !best) continue;
      const brandHit = brands.length ? e.makes.some((m) => brands.includes(m.name)) : null;
      if (brands.length && !brandHit && !(want && best)) continue;
      const freqOk = need.freq ? (e.freq.length ? e.freq.includes(need.freq) : null) : null;
      let score = 100;
      if (best) score -= best.sc * 100;
      if (brandHit === true) score += 25; else if (brandHit === false) score -= 30;
      if (freqOk === false) score -= 20;
      score += Math.min(e.suppliers.length, 6) * 2 + (e.makes.length ? 4 : 0);
      if (!want && !brands.length) continue;
      scored.push({ entry: e, score, best, brandHit, freqOk });
    }
    return scored.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  // The origin of a catalog engine (an entry of build().engines), from the makes its rows give and its model code.
  const originOf = (e) => engineOrigin((e.makes || []).filter((m) => m.origin !== false).map((m) => m.name), e.model);
  // The origin of an engine named in a text (a make, a model, a row).
  const originIn = (text, model) => engineOrigin(brandIn(String(text || ""), ENGINE_BRANDS), model);
  // The countries of an engine's makes: CN for a Chinese make, the make's country for a foreign one; [] when unknown.
  function engineCountries(names, model) {
    const o = engineOrigin(names, model), m = String(model || "").trim();
    if (o !== "other") return o === "cn" ? ["CN"] : [];
    return [...new Set([...names, ...FOREIGN_MODEL.filter(([re]) => re.test(m)).map(([, n]) => n)].filter((n) => FOREIGN_ENGINE.has(n) && !NO_GROUP.has(n)).map((n) => ENGINE_COUNTRY[n]))];
  }
  // Whether an engine (catalog entry, or one named in a text) is of a make from a country of the group ("g7" / "g20").
  // A Chinese make the sources name is a licence build ("6M33D670E200 | WEICHAI (China)", a Baudouin design): not of the
  // group, as config-prompt.md says ("kể cả loại sản xuất theo giấy phép"); for Xuất xứ Trung Quốc it stays foreign.
  const cnMade = (names) => names.some((n) => !FOREIGN_ENGINE.has(n));
  const groupOf = (e, g) => { const names = (e.makes || []).filter((m) => m.origin !== false).map((m) => m.name); return !cnMade(names) && engineCountries(names, e.model).some((c) => COUNTRY_GROUP[g].includes(c)); };
  const groupIn = (text, model, g) => engineCountries(brandIn(String(text || ""), ENGINE_BRANDS), model).some((c) => COUNTRY_GROUP[g].includes(c));

  // Thương hiệu and Nơi sản xuất of a catalog entry, apart (Khoa, 2026-11-16: "nên phân biệt rõ thương hiệu và nơi sản
  // xuất"; filters of Thông số cấu hình 2026-11-17). Brand: the country the make comes from. Place: China when the make
  // is Chinese or a row names a Chinese plant of a foreign make; for the alternator / controller makes Khoa settled on
  // 2026-11-16 (makers' pages), their own country; else not known (an engine of a foreign make: the rows mostly do not
  // say, and the model is not guessed from).
  const ALT_COUNTRY = { Stamford: "GB", "Leroy-Somer": "FR", "Mecc Alte": "IT", Marathon: "US", Engga: "CN", Faraday: "CN", Siemens: "DE",
    AvK: "DE", "Linz Electric": "IT", Sincro: "IT", WEG: "BR" };
  for (const [part, n, c] of MAKE_ORIGIN) if (part === "a") ALT_COUNTRY[n] = c;
  const CTRL_COUNTRY = { "Deep Sea": "GB", SmartGen: "CN", ComAp: "CZ", DEIF: "DK", Datakom: "TR", Woodward: "US", Harsen: "CN",
    Mebay: "CN", Lixise: "CN", Emko: "TR" };
  // Fallback only (catalog-manufacturing, Khoa 19/11/2026): the place of a make's own plant now comes from the
  // `manufacturing[]` of the maker's record (suppliers/cn, PR #862 / #866; `madeFrom` below). This table answers only for a
  // make whose record is not among the suppliers given to build() / builder() (a partial list, a test), or whose record
  // gives no place for it: nothing is guessed beyond what it said before.
  const MADE_DEFAULT = { Stamford: "GB", "Leroy-Somer": "FR", "Mecc Alte": "IT", AvK: "RO", "Deep Sea": "GB", DEIF: "DK", Woodward: "PL",
    Datakom: "TR", ComAp: "CZ" };
  // manufacturing[] of the maker records → the place of a make's own plant: Map make → { at, why } | { models: [[token, at, why]] }.
  // Rules (suppliers/CLAUDE.md, manufacturing[]; Khoa's answers 16/11/2026 in config-suggest / supplier-db memory; no rule of its own):
  // - only `scope: "manufacture"` entries count; `scope: "design"` (ComAp Praha, SICES Italy) is not a place of manufacture;
  // - the entry `khoa` without `src` ("Khoa chốt dd/mm/yyyy", no `products`) is the place Khoa settled for the record's first
  //   make (Stamford → GB, Leroy-Somer → FR, Mecc Alte → IT, ComAp → CZ, Datakom → TR);
  // - a sourced entry for "All products" (DSE, DEIF) is the place of every make of the record, "<make> (all)" (AvK) of that make;
  // - a sourced entry listing products only ("easYgen-1500/2000/3000/3000XT, LS5, …", Woodward) is the place of those models and
  //   of no other model of the make; used only when the make has no entry of the kinds above (Stamford's "S4, S5, S6, S7" is
  //   not: the Khoa default stands); an entry that names no products and has no `khoa` (Datakom Istanbul, Mecc Alte's four
  //   plants) says nothing of which products and is left out; two different places among the entries of one make → no place.
  const madeFrom = new Map();
  const productTokens = (products) => String(products || "").split(/[,;]/).flatMap((part) => {
    const p = part.trim(), [first, ...rest] = p.split("/");
    if (!rest.length) return [p];
    const pre = first.replace(/[0-9A-Za-z]+$/, "");
    return [first, ...rest.map((x) => pre + x.trim())];
  }).map((x) => x.toLowerCase().replace(/[^a-z0-9]/g, "")).filter((x) => x.length >= 3);
  function useManufacturing(suppliers) {
    const recs = (suppliers || []).filter((s) => s && Array.isArray(s.manufacturing) && s.manufacturing.length);
    // A list with no maker record (one supplier given to build()) leaves what an earlier list gave.
    if (!recs.length) return;
    madeFrom.clear();
    const makeOf = (b) => [...brandIn(String(b || ""), ALT_BRANDS), ...brandIn(String(b || ""), CONTROLLERS.map((c) => [c.word, c.brand]))];
    for (const s of recs) {
      const makes = [...new Set((s.brands || s.names?.brands || []).flatMap(makeOf))];
      if (!makes.length) continue;
      const places = new Map(), lists = new Map();
      const put = (m, at, why) => { const o = places.get(m); if (!o) places.set(m, { at, why }); else if (o.at !== at) o.conflict = true; };
      for (const e of s.manufacturing) {
        if (e.scope !== "manufacture" || !e.country) continue;
        const pr = String(e.products || "").trim();
        if (e.khoa && !pr && !e.src) put(makes[0], e.country, `mặc định theo hãng (${e.khoa})`);
        else if (e.src && /^all(\s+products)?$/i.test(pr)) for (const m of makes) put(m, e.country, `hãng ghi nơi sản xuất — hồ sơ hãng, nguồn ${[].concat(e.src).join("/")} (${e.city || e.country}, mọi sản phẩm)`);
        else if (e.src && /\(all\)\s*$/i.test(pr)) for (const m of makeOf(pr)) put(m, e.country, `hãng ghi nơi sản xuất — hồ sơ hãng, nguồn ${[].concat(e.src).join("/")} (${e.city || e.country}, ${pr})`);
        else if (e.src && pr) for (const m of makes) lists.set(m, [...(lists.get(m) || []), ...productTokens(pr).map((t) => [t, e.country, `hãng ghi nơi sản xuất — hồ sơ hãng, nguồn ${[].concat(e.src).join("/")} (${e.city || e.country}: ${pr})`])]);
      }
      for (const [m, p] of places) if (!p.conflict && !madeFrom.has(m)) madeFrom.set(m, { at: p.at, why: p.why });
      for (const [m, l] of lists) if (!places.has(m) && !madeFrom.has(m)) madeFrom.set(m, { models: l });
    }
  }
  // Nơi sản xuất of one row (Khoa, 2026-11-16/17, việc "thương hiệu ≠ nơi sản xuất"): what the row, its column titles
  // and the page title say of the make, never guessed from the model.
  // - A Chinese plant of the make (CN_PLANT: DCEC / CCEC, Perkins Wuxi, SME, MTU Yuchai, 潍柴博杜安, 无锡斯坦福,
  //   福州利莱森玛…), "合资 / 国产 <make>", or China written beside the make ("Perkins China", "Stamford (China)"): CN.
  // - Imported ("进口康明斯", "Imported Cummins Series": the make's own country) or a country written beside the make
  //   ("UK Perkins", "日本三菱", "德国MTU", "瑞典沃尔沃", "Cummins India"): that country.
  // - Both kinds, or two countries ("进口康明斯系列_..._合资康明斯系列", sanq-power's page title): not known.
  // - Nothing written: China for a Chinese make, the country Khoa settled on for the make (MADE_DEFAULT), else not known.
  // { at: "CN" | "GB" | … | "?", why: the words read (or how it was decided), null when nothing tells }.
  const CN_PLANT = {
    Cummins: /\b[DCX]CEC\b|(dong\s?feng|chong\s?qing|xi'?an)[\s-]*cummins|(东风|重庆|西安)康明斯/i,
    Perkins: /wuxi[\s-]*perkins|perkins[\s-]*wuxi|无锡(珀|帕)金斯/i,
    Mitsubishi: /\bSME\b|上海菱重|上海三菱|shanghai[\s-]*(mhi|mitsubishi)/i,
    MTU: /mtu[\s-]*(yuchai|yc)\b|yuchai[\s-]*mtu|玉柴\s*mtu/i,
    Baudouin: /weichai[\s-]*baudouin|潍柴\s*博杜安/i,
    Doosan: /烟台\s*斗山|doosan[\s-]*yantai/i,
    Stamford: /wuxi[\s-]*stamford|stamford[\s-]*wuxi|无锡\s*斯坦福/i,
    "Leroy-Somer": /fuzhou[\s-]*leroy|leroy[\s-]?somer[\s-]*\(?\s*fuzhou|福州\s*利莱森玛/i,
  };
  // Names of a make in a row beyond the catalog's own (ENGINE_BRANDS / ALT_BRANDS / CONTROLLERS).
  const MAKE_ALSO = { Perkins: "帕金斯", Mitsubishi: "菱重" };
  // China only right after the make, in brackets or not followed by a trader's words: "China Perkins Series Diesel
  // Generator factory and manufacturers" (mamo-power), "Powered by Kubota China Manufacturers" (superwatt-power) are page
  // titles of a seller in China, not of a plant.
  const CN_AFTER = "[\\s-]*[(（]\\s*(china|p\\.?r\\.?c\\.?|中国)|[\\s-]+china(?![a-z])(?![\\s-]*(manufactur|supplier|factor|export|wholesal|compan|co\\b|co\\.|ltd|price|quot|dealer|seller|brand))";
  const COUNTRY_WORD = [["GB", "uk|u\\.k\\.?|england|britain|英国"], ["US", "usa|u\\.s\\.a\\.?|america|美国"],
    ["JP", "japan|日本"], ["DE", "germany|德国"], ["FR", "france|法国"], ["IT", "italy|意大利"], ["SE", "sweden|瑞典"], ["KR", "korea|韩国"],
    ["IN", "india|印度"]];
  const makeWord = (kind, n) => {
    const list = kind === "engine" ? ENGINE_BRANDS : kind === "alternator" ? ALT_BRANDS : CONTROLLERS.map((c) => [c.word, c.brand]);
    const src = list.filter(([, b]) => b === n).map(([re]) => re.source);
    return src.length ? `(?:${[...src, MAKE_ALSO[n]].filter(Boolean).join("|")})` : null;
  };
  const madeRe = new Map();
  // The signs of one make: [[place ("CN", a country, or "home" for imported), RegExp], …].
  function madeSigns(kind, n) {
    const k = `${kind}|${n}`;
    if (madeRe.has(k)) return madeRe.get(k);
    const mk = makeWord(kind, n), out = [];
    if (CN_PLANT[n]) out.push(["CN", CN_PLANT[n]]);
    if (mk) {
      out.push(["CN", new RegExp(`(合资|国产)\\s*${mk}`, "i")]);
      out.push(["home", new RegExp(`(进口|imported\\s*)${mk}|${mk}\\s*(diesel\\s*)?(engines?\\s*)?[-(（]?\\s*(进口|imported\\b)`, "i")]);
      out.push(["CN", new RegExp(`${mk}(${CN_AFTER})`, "i")]);
      for (const [c, w] of COUNTRY_WORD) out.push([c, new RegExp(`(?<![a-z])(${w})(?![a-z])\\s*[-(（]?\\s*${mk}|${mk}\\s*[-(（]?\\s*(made\\s*in\\s*)?(${w})(?![a-z])`, "i")]);
    }
    madeRe.set(k, out);
    return out;
  }
  // The signs in one text: [{ at, why }].
  const signsIn = (kind, list, t) => {
    const hits = [];
    for (const n of list) for (const [p, re] of madeSigns(kind, n)) {
      const m = t.match(re);
      if (m) hits.push({ at: p === "home" ? makeCountry(kind, n) || "?" : p, why: m[0].trim() });
    }
    return hits;
  };
  // A make of MODEL_MAKES with `origin: false` (a name the brand lists do not have, or a supplier's own label) tells no country.
  const entryMakes = (e) => ((e.makes || []).some((m) => m.origin === false) ? [] : String(e.make || "").split(" / ").filter(Boolean));
  const makeCountry = (kind, n) => (kind === "engine" ? (FOREIGN_ENGINE.has(n) ? ENGINE_COUNTRY[n] : "CN") : (kind === "alternator" ? ALT_COUNTRY : CTRL_COUNTRY)[n]) || null;
  // Woodward: Kraków makes the easYgen-1500 / 2000 / 3000 / 3000XT; the easYgen-800 may be made in China (not checked).
  // { at, why } | null. The maker's record (madeFrom) first; without it the old table.
  const madeDefault = (n, model) => {
    const f = madeFrom.get(n);
    if (f?.at) return { at: f.at, why: f.why };
    if (f?.models) {
      const m = String(model || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const hit = m && f.models.find(([t]) => m.includes(t));
      return hit ? { at: hit[1], why: hit[2] } : null;
    }
    const at = n === "Woodward" ? (/easy\s?gen\s?-?(1500|2000|3000)/i.test(String(model || "")) ? "PL" : null) : MADE_DEFAULT[n] || null;
    return at ? { at, why: "mặc định theo hãng (Khoa chốt 16/11/2026)" } : null;
  };
  // `text`: one text, or the texts from the nearest to the farthest (the row, its column titles, the page title): the
  // nearest that tells decides ("Cummins (USA)" on fdk-energy's row under a page title naming CCEC and Cummins India).
  function madeIn(kind, makes, text, model) {
    const levels = [].concat(text ?? "").map((x) => String(x || "").normalize("NFC")).filter(Boolean), list = (makes || []).filter(Boolean);
    // No make the sources agree on: only a Chinese plant (which names its make) tells.
    if (!list.length) {
      for (const t of levels) for (const [n, re] of Object.entries(CN_PLANT)) { const m = t.match(re); if (m && makeWord(kind, n)) return { at: "CN", why: m[0] }; }
      return { at: "?", why: null };
    }
    for (const t of levels) {
      const hits = signsIn(kind, list, t), at = [...new Set(hits.map((h) => h.at))];
      if (!hits.length) continue;
      if (at.length === 1 && at[0] !== "?") return { at: at[0], why: hits.map((h) => h.why).join("; ") };
      return { at: "?", why: `nguồn ghi nhiều nơi: ${hits.map((h) => h.why).join("; ")}` };
    }
    const cnMake = list.find((n) => makeCountry(kind, n) === "CN");
    if (cnMake) return { at: "CN", why: `hãng Trung Quốc (${cnMake})` };
    const ds = list.map((n) => madeDefault(n, model)), d = [...new Set(ds.map((x) => x?.at || null))];
    if (d.length === 1 && d[0]) return { at: d[0], why: ds[0].why };
    return { at: "?", why: null };
  }
  // The text of one row of an entry that may tell the place: the row, its column titles, the table / page title.
  const useText = (u) => [[u.line, u.text, ...(u.lines?.rows || [])], [...(u.header || []), ...(u.lines?.header || [])], [u.title]].map((l) => l.filter(Boolean).join(" \n "));
  // Place of manufacture of one row of a catalog entry.
  const madeAt = (e, u) => madeIn(e.kind, entryMakes(e), useText(u || {}), e.model);
  // Countries of the brand; [] when no source names the make.
  const brandOf = (e) => [...new Set(entryMakes(e).map((n) => makeCountry(e.kind, n)).filter(Boolean))];
  // Places of manufacture over the rows of the entry ("?" for a row that does not tell).
  const madeOf = (e) => [...new Set((e.uses.length ? e.uses : [{}]).map((u) => madeAt(e, u).at))];

  // Động cơ, đầu phát, bộ điều khiển named in a won goods row (bidhist goods: "Cấu hình, tính năng kỹ thuật cơ bản",
  // Khoa 2026-11-09): after each label ("Động cơ:", "Đầu phát:", "Bộ điều khiển:", "Engine", "Alternator"...) up to the
  // next label, the make (ENGINE_BRANDS / ALT_BRANDS, or any word after "hãng" / "thương hiệu" / "nhà sản xuất") and the
  // model, as written: the code after "model" / "mã hiệu" / "kiểu", else the first code of the part. A controller is
  // read by controllersIn, else the same way. Only codes (isCode) count, never voltages, powers, ratings or sizes, so a
  // part that names no code is left out. `text` is the part of the row it was read from.
  const PART_LBL = [
    ["engine", /(?:động|đông|dộng)\s*cơ(?!\s*(?:và|\+|,|\/)\s*(?:đầu|máy))|\bengine\b(?!\s*(?:speed|oil|and))|发动机|柴油机/gi],
    ["alternator", /(?:đầu|củ|phần)\s*(?:máy\s*)?phát(?:\s*điện)?|\balternator\b|generator\s*end|máy\s*phát\s*điện\s*xoay\s*chiều|发电机/gi],
    ["controller", /(?:bộ|bảng|tủ|màn\s*hình)\s*điều\s*khiển(?:\s*(?:tự\s*động|kỹ\s*thuật\s*số|trung\s*tâm))?|\bcontroll?er\b|control\s*(?:panel|module)|控制器/gi],
  ];
  const PART_STOP = /^(?:DC|AC)\d|^\d+(?:v|mm|db|kg)(?![a-z\d])|^\d+(?:m|cm3|lits?|ma|kwm|bkw|ekw|vdc|vac|ai|ao)$|^DN\d|kwm\/|\d+-\d+ma$|^\d+D[IO]\b|^\d+P-|^\d+x\d|\d(?:k?w|kva|v|vac|hz|rpm|a|ah|l|mm|kg|db|%)$|\d(?:kw|kva|hz|rpm)\b|\/\d*(?:hz|v|pha|ph)\b|^(?:IP|IEC|ISO|TCVN|EN|BS|EURO|TIER|STAGE|CLASS|G7|G20|MKI*|MK\d|RS\d{3}|USB\d?|CAN|J1939|AVR|ATS|ACB|MCCB|SX\d{3}|AS\d{3}|MX\d{3}|R\d{3}|DVR\d*)$/i;
  // Series prefixes written apart from the code ("TAL A44K", "UCI 274", "ECP 34"): taken together with the next word.
  const PART_PREFIX = /^(TAL|LSA|UC[DIM]{0,2}|HC[IKM]?|PI|PE|S\d?|LL|ECP|ECO|NPE|MP|MX|LV[ISM]?|DSE|HGM|AMF|DKG|QS[BKLMNTXZ]|KTA?A?|NTA?A?|VTA?|TAD|TWD|BF\d?M|SY\d+)$/i;
  const partCode = (w) => isCode(w) && w.split(" ").every((x) => !PART_STOP.test(x) && /^[A-Z0-9][A-Z0-9.\-/+]*$/i.test(x)) && !/^cm\d$/i.test(w);
  function partModel(seg) {
    const words = seg.replace(/[,;()"“”|]/g, " ").split(/\s+/).map((w) => w.replace(/^[:：\-–.]+|[:：.,\-–]+$/g, "")).filter(Boolean);
    // A series word written apart ("KYO 164D", "SMF 180E", "TAL A44K") goes with the code after it. A bare short code
    // (digits and one or two letters: "184G") counts only right after "model", never met in passing.
    const at = (i, named) => {
      const w = words[i] || "", n = words[i + 1] || "";
      if (n.length >= 3 && /\d/.test(n) && (PART_PREFIX.test(w) || (/^[A-Z]{2,5}$/.test(w) && /^\d/.test(n) && !/^(AC|DC|IP|ISO)$/.test(w)
        && !brandIn(w, [...ENGINE_BRANDS, ...ALT_BRANDS]).length)) && partCode(`${w} ${n}`)) return `${w} ${n}`;
      return partCode(w) && (named || !/^\d+[A-Z]{1,2}$/i.test(w)) ? w : null;
    };
    // "Model: X", "model X", "Mã hiệu: X", "kiểu X", "type X" first.
    for (let i = 0; i < words.length - 1; i++) if (/^(model|mã|mã\s*hiệu|hiệu|kiểu|type|loại)$/i.test(words[i]) || /^model[:：]/i.test(words[i])) {
      const inl = words[i].match(/^model[:：](.+)$/i);
      if (inl && partCode(inl[1])) return inl[1];
      for (let j = i + 1; j < Math.min(words.length, i + 3); j++) { const m = at(j, true); if (m) return m; }
    }
    for (let i = 0; i < words.length; i++) { const m = at(i); if (m) return m; }
    return null;
  }
  function partsIn(text) {
    // "Ðộng cơ" written with the Icelandic Ð (U+00D0) on some rows.
    const s = String(text || "").normalize("NFC").replace(/Ð/g, "Đ").replace(/ð/g, "đ"), hits = [];
    for (const [kind, re] of PART_LBL) for (const m of s.matchAll(re)) hits.push({ kind, at: m.index, end: m.index + m[0].length });
    hits.sort((a, b) => a.at - b.at);
    const out = [];
    hits.forEach((h, i) => {
      if (i && hits[i - 1].end > h.at) return;
      const stop = hits.slice(i + 1).find((x) => x.at >= h.end);
      const seg = s.slice(h.end, Math.min(stop ? stop.at : s.length, h.end + 200));
      let make = null, model = null;
      if (h.kind === "controller") {
        const c = controllersIn(seg)[0] || controllersIn(s.slice(h.at, h.end) + seg)[0];
        if (c) { make = c.brand; model = c.model; }
      }
      if (!model) model = partModel(seg);
      if (!model) return;
      if (!make) make = brandIn(seg, h.kind === "engine" ? ENGINE_BRANDS : h.kind === "alternator" ? ALT_BRANDS : CONTROLLERS.map((c) => [c.word, c.brand]))[0]
        || (seg.match(/(?:hãng|thương\s*hiệu|nhãn\s*hiệu|nhà\s*sản\s*xuất|hiệu)\s*[:：]?\s*([A-Za-zÀ-ỹ][\wÀ-ỹ&.\- ]{1,24}?)(?=\s*[-,;+|(•]|\s+(?:model|mã|ký|xuất|sản|hãng|nhà|-)|$)/i) || [])[1]?.trim() || null;
      const k = keyOf(model);
      if (out.some((o) => o.kind === h.kind && keyOf(o.model) === k)) return;
      out.push({ kind: h.kind, make, model, text: (s.slice(h.at, h.end) + seg).replace(/\s+/g, " ").trim().slice(0, 160) });
    });
    return out;
  }

  const VOTE_KEYS = new Set(["cyl", "disp", "bore", "compr"]);
  // One supplier, one vote per figure (depco-sua, Khoa 17/11/2026; majority rule of 16/11: a value wins with 3 suppliers
  // or more and 3 times as many as each other value). `bySup`: Map supplierId → the values that supplier gives for one
  // model and one key. A supplier giving two different values (two tables of one model) votes for the one that the
  // others' majority has; with no such majority, or without that value among its own, it gives no vote.
  // → { votes: Map value → [supplierId], win: value | null, split: [supplierId] (suppliers giving two values),
  //     dropped: [supplierId] (no vote) }.
  function tally(bySup) {
    const sups = [...bySup].map(([s, vs]) => [s, [...new Set((vs || []).filter((v) => v != null))]]).filter(([, vs]) => vs.length);
    const support = new Map();
    for (const [, vs] of sups) for (const v of vs) support.set(v, (support.get(v) || 0) + 1);
    const each = sups;
    const winOf = (m) => {
      const e = [...m].sort((a, b) => b[1] - a[1]);
      return e.length && e[0][1] >= 3 && e.slice(1).every(([, c]) => e[0][1] >= 3 * c) ? e[0][0] : null;
    };
    const single = new Map();
    for (const [, vs] of each) if (vs.length === 1) single.set(vs[0], (single.get(vs[0]) || 0) + 1);
    const win0 = winOf(single), votes = new Map(), split = [], dropped = [];
    const vote = (v, s) => votes.set(v, [...(votes.get(v) || []), s]);
    for (const [s, vs] of each) {
      if (vs.length === 1) { vote(vs[0], s); continue; }
      split.push(s);
      if (win0 != null && vs.includes(win0)) vote(win0, s); else dropped.push(s);
    }
    return { votes, win: winOf(new Map([...votes].map(([v, ss]) => [v, ss.length]))), split, dropped };
  }

  // ---------- Bảng động cơ nhiều model của hãng động cơ (bang-ngang, điều phối 09/12/2026) ----------
  // Trang HTML của hãng (to-hang-html, #1378) lưu hai dạng bảng nhiều model mà build() không ra bản ghi:
  // (A) NGANG (Yuchai "| Model | YCA4.8140-G30 | YCA4.8155-G30 | …"): model là cột, thông số là hàng. Ô model có thể kèm tên thứ hai
  //     trong ngoặc ("YCC105TA3000-G31 (YC16VC3000-D31)"), hoặc tên thứ hai nằm ở dòng tiêu đề kế ("| (YC4A140-D30) | …", đúng một ô mỗi
  //     cột): hãng tự ghi hai tên cho CÙNG một cột, nên số của cột thuộc cả hai tên. Ngoặc có hai mã ("YC6B160Z-D20/ YC6B145Z-D20") thì
  //     tên trong ngoặc bỏ (không biết số của mã nào). Hàng có ô gộp (rowspan: "| Generator | PRP(kWe) | 80 | …" hơn hàng dưới một ô)
  //     không ra fact: n ô cuối là n cột model, phần trước ghép thành nhãn ("Generator PRP(kWe)") nên không khớp trọn danh sách
  //     trắng (soát #1385 N2: căn trái hay phải ra cùng kết quả); hàng ít hơn n + 1 ô không đọc.
  // (B) DÒNG MÁY (Weichai "| Engine Model | Displacement (L) | … | Prime Power/Speed (kWm/rpm) | …", "| 机型 | 排量(L) | …"): mỗi hàng một
  //     động cơ, ô đầu là model, đọc theo tiêu đề cột khi hàng đúng số ô của tiêu đề.
  // Chỉ đọc nhãn trong danh sách trắng bên dưới (nhãn khớp TRỌN), không qua specKey: specKey xếp "Number of valves per cylinder" vào
  // `cyl`, "COP/Speed(kW/rpm)" thành prime (COP ≠ PRP), "PRP/Speed(r/min)" vào `speed`, "Recommended Prime Power of the genset (kWe)"
  // là công suất TỔ MÁY. Công suất động cơ chỉ khi nhãn ghi kW ("PRP/Speed(kW/rpm)"; "PRP/Speed(r/min)" không ghi đơn vị công suất →
  // không đọc, không đoán theo độ lớn), ô phải đúng "kW/tốc độ" (tốc độ đi kèm số, quyết tần số; ô một số không biết tần số → bỏ); COP /
  // DCP không đọc. Ô "/" (không có) bỏ.
  // Trả [{ model, key, label, value, line, col, rating?, kW?, rpm? }]: `line` là hàng nguồn nguyên văn chứa số, `col` là cột model (0 = cột
  // model đầu), `model` là tên như nguồn ghi. Hàm thuần; `modelFacts` (suppliers/config-bot.mjs) gắn vào khoá động cơ của danh mục.
  const ACROSS_CYL_BORE = /^cylinder\s+quantity\s*-\s*bore\s*\/\s*stroke\s*\(mm\)$/i;
  const ACROSS_DISP = /^(?:displacement\s*\(L\)|排量\s*[(（]L[)）])$/i;
  const ACROSS_RATED = [
    [/^PRP\s*\/\s*Speed\s*\(kW\s*\/\s*rpm\)$/i, "prime"], [/^ESP\s*\/\s*Speed\s*\(kW\s*\/\s*rpm\)$/i, "standby"],
    [/^Prime\s+Power\s*\/\s*Speed\s*\(kWm\s*\/\s*rpm\)$/i, "prime"], [/^Standby\s+Power\s*\/\s*Speed\s*\(kWm\s*\/\s*rpm\)$/i, "standby"],
    [/^常用功率\s*\/\s*转速\s*[(（]kWm\s*\/\s*rpm[)）]$/i, "prime"], [/^备用功率\s*\/\s*转速\s*[(（]kWm\s*\/\s*rpm[)）]$/i, "standby"],
  ];
  const acrossCell = (label, v) => {
    const out = [], x = String(v || "").trim();
    if (!x || x === "/") return out;
    if (ACROSS_CYL_BORE.test(label)) {
      const m = x.match(/^(\d{1,2})\s*-\s*(\d+(?:\.\d+)?\s*[×xX*]\s*\d+(?:\.\d+)?)$/);
      if (m) out.push({ key: "cyl", value: m[1] }, { key: "bore", value: m[2] });
      return out;
    }
    if (ACROSS_DISP.test(label)) { if (/^\d+(?:\.\d+)?$/.test(x)) out.push({ key: "disp", value: x }); return out; }
    const r = ACROSS_RATED.find(([re]) => re.test(label));
    if (r) {
      // Nhãn nào trong danh sách cũng ghi "kW / tốc độ": ô chỉ một số (Weichai 16M55 "| 2500 |") không cho tốc độ → không biết tần số → bỏ.
      const m = x.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d{3,4})$/);
      if (m) out.push({ key: "engPower", value: x, rating: r[1], kW: Number(m[1]), rpm: Number(m[2]) });
    }
    return out;
  };
  const acrossName = (c) => {
    const m = String(c || "").trim().match(/^([^\s()（）]+)\s*[(（]\s*([^()（）]*?)\s*[)）]$/);
    if (!m) return isCode(String(c || "").trim()) ? [String(c).trim()] : [];
    return isCode(m[1]) ? [m[1], ...(!/[\s/,，、]/.test(m[2]) && isCode(m[2]) ? [m[2]] : [])] : [];
  };
  function makerAcrossFacts(s, t) {
    if (s?.role !== "engine_maker" || !t?.header?.length) return [];
    const head = t.header.map(cellsOf), out = [];
    const h0 = head[0];
    // (A) ngang
    if (/^model$/i.test(h0[0] || "") && h0.length >= 3) {
      const n = h0.length - 1;
      const names = h0.slice(1).map(acrossName);
      if (names.some((x) => !x.length)) return [];
      const al = head[1] && head[1].length === n && head[1].every((c) => /^[(（][^()（）]+[)）]$/.test(c.trim())) ? head[1] : null;
      if (al) al.forEach((c, i) => { const a = c.trim().slice(1, -1).trim(); if (!/[\s/,，、]/.test(a) && isCode(a)) names[i].push(a); });
      for (const line of t.rows || []) {
        const c = cellsOf(line);
        if (c.length < n + 1) continue;
        const label = c.slice(0, c.length - n).join(" ").trim(), vals = c.slice(c.length - n);
        vals.forEach((v, col) => { for (const f of acrossCell(label, v)) for (const model of names[col]) out.push({ model, label, line, col, ...f }); });
      }
      return out;
    }
    // (B) dòng máy
    if (/^(?:engine\s*model|机型)$/i.test(h0[0] || "") && h0.length >= 3) {
      for (const line of t.rows || []) {
        const c = cellsOf(line);
        if (c.length !== h0.length || !isCode(c[0])) continue;
        const model = c[0].trim();
        for (let i = 1; i < c.length; i++) for (const f of acrossCell(h0[i], c[i])) out.push({ model, label: h0[i], line, col: 0, ...f });
      }
    }
    return out;
  }

  // fuelOf(table, url, line?): { fuel, from, why } or null (the rule of the section "Fuel of a table and of its rows").
  const fuelOf = (t, url, line = null) => fuelFrom(fuelSigns(t, url), line);
  const api = { build, builder, fuelOf, tally, partsIn, fromSupplier, gensetsOf, adjustCell, lineKey, GENSET_TABLES, MODEL_MAKES: MODEL_MAKES_LIST, MAKE_ORIGIN, HEADER_LINES, TABLE_CAPTIONS, MECCA_FREQ, unread, linePower,prime: (s) => { if (s && typeof s === "object") rowsOf(s); }, readsOf, useReads, needsOf, suggest, isCode, powersIn, cellsOf, keyOf, gensetKeyOf, specKey, headingOf, originOf, originIn, groupOf, groupIn, brandOf, entryMakes, madeOf, madeAt, madeIn, useManufacturing, controllersIn, SPEC, NEW_KEYS: [...NEW_KEYS], dispTwo, ENGINE_BRANDS, ALT_BRANDS, FOREIGN_ENGINE, ENGINE_COUNTRY, NO_GROUP, COUNTRY_GROUP, CONTROLLERS, columnSheets, COLUMN_FIRST, V_SECOND_ENGINE, sheetPick, SHEET_FORMATS, makerAcrossFacts, isPageNo, isSheetNo };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.GenbidCatalog = api;
})(typeof window !== "undefined" ? window : globalThis);
