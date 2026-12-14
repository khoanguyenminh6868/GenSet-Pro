# Điều tốc ghi cả điện tử lẫn cơ khí — điều tra (dieu-toc-hai-loai, 14/12/2026)
KẾT LUẬN: 108 model động cơ có điều tốc ra cả hai loại; 22 model giải được bằng nguồn, 86 model không (27 trong số đó là NCC ghi CẢ HAI kiểu, tức "có thể cấp, cần xác nhận", không phải mâu thuẫn).
- (A) cùng một ô ghi hai chữ: 28 ô / 24 model / 8 NCC. (B) các nguồn của cùng mã trái nhau: 95 model / 38 NCC / 888 dòng (11 model có cả A lẫn B). "ECU; Mechanical" ở màn hình là (B): giá trị của nhiều nguồn đặt cạnh nhau.
- Nguyên nhân THẬT (kiểm trên chữ nguồn, chi tiết mục 2): G1 tờ Perkins ghi điện tử là TUỲ CHỌN (5 model) · G2 tờ hãng đúng mã ghi một kiểu (11) · G3 chữ "Mechanically actuated" là kim phun MEUI, không phải điều tốc (3) ·
  G4 trang NCC tự mâu thuẫn / lệch hàng (3) · G5 NCC ghi cả hai kiểu hoặc bán hai bản cùng mã động cơ (27) · G6 mã FAW thiếu đuôi gộp bản HMS20W (điện tử) với YFD10W (cơ khí) (2) · G7 chưa rõ (57, gồm 6 Cummins theo mẫu G1 cơ / G2 điện tử chưa có tờ hãng).
- Giả thuyết bị bác: ô hai model tách theo thứ tự (0 ca); bộ đọc ghép hai ô (0 ca: mọi ô A là một ô nguyên văn); tiêu đề chung cả series (0 ca gây lỗi).
- Common rail (mục 4): 155 model có chữ common rail / EUI / EUP ở nguồn đúng mã; 145 có ô điều tốc: 142 chỉ điện tử, 3 có ô cơ khí (QSZ13G10, WP13D490E310: trang mẫu longkai; 2806C-E18TAG1A: ô "Electric/Mechanical"), 0 ca hãng ghi cơ khí. 10 model ô điều tốc TRỐNG.
  Nguồn hãng trong repo khẳng định: Volvo Penta (volvo-penta[1013] "– Common rail … – Electronic governor"), Baudouin (baudouin[1012] "Fuel System | High Pressure Common Rail/ Mechanical" ↔ "Governor | ECU/ Electronic"), Perkins 2206A/2506A (EUI "full authority electronic control").
  Ngược lại "bơm cơ" KHÔNG suy ra điều tốc cơ: baudouin[1012] "In line fuel injection pump with flanged electronic governor", sdec "m-FIP: mechanical fuel injection pump; e-gov: electronic governor", longkai "Mechanical Pump+Electronic Speed Governor" (18 trang).
- Đo thử (mục 5, không đẩy mã; main 8ecd1221): thống nhất GAC / 电控 → 0 model đổi trạng thái (14 ô "GAC governor" của sanq-power đều ở model có nguồn điện tử khác). Đề xuất S1 (luật đọc, không đụng tờ hãng) → 19 model đổi; S2 (= S1 + chấm theo tờ hãng đúng mã) → thêm 11.
  Gói có yêu cầu điều tốc: 267 / 990 (điện tử 246, cơ khí 21). Gói có model đổi nằm trong top 30 (do-gop, 317 lượt, 0 lỗi): S1 32 gói, S2 thêm 66 gói.
- Lệch thêm giữa hai bước: `govWant` (config-bot) không nhận "ECU" trong chữ HSMT, `govWantOf` (spec-wants) nhận → 3 dòng HSMT "điều tốc ECU/EMS/ĐIỆN" chỉ một bước hiểu.
- PR: không (phiên điều tra). Danh sách mọi dòng: `nghiem-thu/dieu-toc-hai-loai.tsv` (968 dòng = mọi fact điều tốc của 108 model; nhóm, căn cứ nguyên văn, đề xuất, giải được / không).

CÂU CẦN KHOA QUYẾT (kèm đề xuất):
1. Ô / NCC ghi cả hai kiểu (G5, 27 model): chấm là "NCC ghi có cả hai kiểu — có thể cấp, cần xác nhận khi đặt hàng" (0 điểm, ghi rõ) thay vì coi ô đó như không ghi (hiện `govKind` trả null). ĐỀ XUẤT: đồng ý.
2. Bước chọn ứng viên theo TỜ HÃNG ĐÚNG MÃ khi các nguồn trái nhau (G2, 11 model), trừ khi NCC của chính dòng ghi kiểu kia (như luật makerSheetChecks của config-bot). ĐỀ XUẤT: đồng ý.
3. Đọc thêm câu tờ Perkins thành fact điều tốc của tờ hãng, danh sách tường minh theo số nguồn: "Mechanically / Electronically governed cassette type fuel injection pump" (perkins[102] [103] [2009]) và "Optional equipment … Woodward electronic governor (LCG2)" (perkins[1031] [1032] [1033] [1034] [1037]) → trạng thái "tiêu chuẩn cơ khí, tuỳ chọn điện tử". ĐỀ XUẤT: đồng ý.
4. Luật common rail đúng như brief: CHỈ khi ô điều tốc của mã TRỐNG và hệ nhiên liệu của ĐÚNG mã là common rail / EUI / EUP → bước chấm hiểu là điện tử, ghi "suy từ common rail", không ghi vào bản chuẩn; có ô ghi cơ khí → chưa rõ. 10 model. ĐỀ XUẤT: đồng ý.
5. Ngoại lệ tường minh: bỏ ô điều tốc của 5 trang tự mâu thuẫn / lệch hàng (depco-power [2255] [2256] [2257], powerpack [202] [207]) và đọc 3 ô younes-bros [1038] [1039] [1041] "Mechanically actuated electronically controlled" là điện tử. ĐỀ XUẤT: đồng ý.
6. Cummins / DCEC G1 – G2 (6 model) và Weichai WP2.3 / WP4.1 (11 model, G5): mở một phiên tìm tờ hãng đúng mã (DCEC, Weichai) rồi mới kết luận; không theo số đông. ĐỀ XUẤT: đồng ý.
7. Thống nhất `govKind` (thêm GAC / 电控 cho config-bot) và `govWant` (thêm ECU cho HSMT) về một hàm chung. ĐỀ XUẤT: đồng ý (0 model đổi, chỉ chặn lệch về sau).

---

## Cách làm, phạm vi, SHA
- Mã + dữ liệu: `main` 8ecd1221 (worktree tách). `modelFacts(CAT.build(cn), cn, { stdKeys: true })` → mọi fact `gov` của 6.946 động cơ (1.720 có ô điều tốc, 6.328 ô).
- Kiểu của ô: `govKind` của config-bot (`electr|ECU|电子|电喷` ↔ `mechan|机械`) và bản của spec-wants (thêm `GAC`, `电控`). (A) = ô khớp cả hai; (B) = model có ô e và ô m (theo một trong hai bản; hai bản cho cùng 95 model).
- Ngữ cảnh: đọc `suppliers/sources/<NCC>/<n>.md` (dòng chứa giá trị ± 2 dòng, chữ "option / optional / 可选 / 选配 / standard" gần đó, số động cơ cùng trang), tờ hãng: mọi trang của NCC vai `engine_maker` nhắc đúng mã (mã khớp ký tự, cho phép "-", ".", " " xen giữa).
- Không gọi API tốn tiền: không tìm web; nguồn hãng dùng là tài liệu hãng đã lưu trong `sources/`. bidhist đọc qua API web của dự án (chỉ đọc), lưu ở scratchpad, không commit.
- Script tạm (không commit): quét fact, phân loại, ngữ cảnh, tờ hãng, common rail, đo trạng thái, TSV.

## 1. Đếm
| Loại | model | NCC | dòng (fact) |
|---|---|---|---|
| (A) hai chữ trong một ô | 24 | 8 | 28 |
| (B) nguồn khác nhau trái nhau | 95 | 38 | 888 |
| A ∪ B (TSV) | 108 | 38 | 968 |

Ô (A) nguyên văn: "Electronic/mechanical" 5 · "Electronic/Mechanical" 3 · "Electronic / Mechanical" 1 · "Electric/Mechanical" 1 · "Mechanical/Electrical" 4 · "Mechanical/ Electrical" 7 (depco, Xinchai) · "机械/电子式" 3 · "Mechanically actuated electronically controlled" 3 · "Mechanical Governor Speed Droop: 4–5%; Electronic Governor Speed Droop: 0–3%" 1.
(B): 63 model chỉ có MỘT NCC ở phía thiểu số, 32 model có ≥ 2.

## 2. Nguyên nhân theo nhóm (bằng chứng nguyên văn)
| Nhóm | model | dòng | Nguyên nhân | Bằng chứng | Giải được |
|---|---|---|---|---|---|
| G1 tờ hãng: tuỳ chọn | 5 (1103A-33G, -33TG1, -33TG2, 1104A-44TG1, -44TG2) | 111 | Tờ Perkins không ghi điều tốc tiêu chuẩn, ghi điện tử ở mục tuỳ chọn; NCC chép một trong hai | perkins[1031] "Optional equipment" / "Woodward electronic governor (LCG2)"; kaihua-genset[1054] "Electronic(optional)" | được: tiêu chuẩn cơ, tuỳ chọn điện tử |
| G2 tờ hãng đúng mã | 11 | 125 | Hãng ghi một kiểu, một số NCC ghi khác (đời cũ / bản khác / chép nhầm) | perkins[103] "404D-22TG Standard Equipment … Electronically governed cassette type fuel injection pump"; perkins[102] / [2009] "Mechanically governed …" (404D-22G, 403D-11G); weichai-power[113] [114] [1005] "Electronic Governor" (WP10D200/238/264/320E200, WP6D132/152E200), [112] "Electronic control" (WP13D490E310); huachai-deutz[122] "| Governor | mechanical |" (BF6L913CD) | được (theo tờ hãng) |
| G3 MEUI không phải điều tốc | 3 (2206A-E13TAG2/3, 2506A-E15TAG2) | 17 | younes-bros chép câu kim phun của tờ Perkins vào ô điều tốc | perkins[1043] "Mechanically actuated electronically controlled unit fuel injectors with full authority electronic control" + "Governing to ISO 8528-5 class G2 with isochronous capability" | được: điện tử |
| G4 trang tự mâu thuẫn | 3 (S6B3-PTA, S6B-PTA2, 2806A-E18TTAG5) + 2506A | 9 | Trang mẫu depco: đầu trang "Governor: Electrical", bảng chi tiết "| Governor | Mechanical |" (cùng trang "| Details Engine | Brand | Electrical"); powerpack [202] [207]: "| Governing Type | | Mechanic" ngay trên "| Cooling Method | | Electronic" (lệch hàng) | depco-power[2255] [2256] [2257]; powerpack[202] [207] | được: bỏ dòng hỏng |
| G5 NCC ghi cả hai | 27 | 158 | Ô liệt kê hai kiểu, hoặc cùng NCC bán hai bản: acepow-fuan[104] mỗi tổ máy hai dòng "Mechanically" / "Electronic"; jet-power[135] cột "Mechanical" nhưng cùng trang "• Governing control: Mechanical or Electrical"; voltgent VFxx-6 "Mechanical" / VFxx-6E "Electronic" cùng "Diesel Engine | 4DW81-28D"; ade-power hai trang X3.3-G1; sanq / westinpower / fdk / longkai / pauway "Electronic/mechanical"; depco Xinchai "Mechanical /Electrical"; genlitec[453] độ trượt theo từng kiểu | trong TSV | không (cần tờ hãng); là "có thể cấp, cần xác nhận", KHÔNG phải mâu thuẫn |
| G6 mã thiếu đuôi | 2 (4DX21-53D, 4DX21-45D) | 12 | Bảng landtop-fuzhou[120]: "4DX21-53D-HMS20W | FORTRUST Electronic", "4DW93-42D-YFD10W | Mechanical"; NCC khác ghi mã không đuôi → khoá gộp hai bản | landtop-fuzhou[120] | không (mã thiếu đuôi) |
| G7 chưa rõ (Cummins G1/G2) | 6 | 120 | Theo NCC: 4B3.9-G1 cơ 10 / điện tử 0, -G2 15 / 1 ngược lại; 4BT3.9-G1 12 / 1, -G2 0 / 17; 6BT5.9-G1 8 / 2, -G2 0 / 16; 6CTA8.3-G1 6 / 3, -G2 0 / 16; 4B3.9-G11 6 / 2, -G12 0 / 9 | không có tờ DCEC / Cummins đúng mã trong sources | không (cần tờ hãng) |
| G7 chưa rõ | 51 | 416 | Hai NCC trái nhau, không tờ hãng ghi điều tốc, không chữ tuỳ chọn / đuôi / lệch ô. Đáng chú ý: Doosan DP / P (powerpack là nguồn cơ khí duy nhất, tờ HD Hyundai không ghi điều tốc); Perkins 403J / 404J / 403F (baifa-power[101] "ECU" Stage V ↔ mpmc-powertech "Mechanical"); 1106A-70T* (tờ perkins[1007] không ghi); FAW -HMS20W đủ đuôi (landtop E ↔ depco M); 6M26D484E200 | TSV | không |

Giả thuyết "Mechanical là bơm / quạt": chỉ đúng ở G3 (kim phun). Ô "mechanical" của longkai (WP13D490E310, WP6D167E200) nằm dưới nhãn "Governor type" thật, cùng trang có "| Fuel system | mechanical pump" (trang mẫu longkai: "Mmechanical speed governors" lặp ở nhiều trang) — không đổi được bằng luật đọc.

## 3. Đề xuất cách đọc
1. Ô hai kiểu (A, trừ G3): giữ `governorOptions` của bản chuẩn (ghi cả hai). Bước chấm: trạng thái mới "NCC ghi cả hai kiểu" → với HSMT đòi một kiểu là "cần xác nhận" (0 điểm), không phải "nguồn ghi khác nhau". Cùng NCC hai dòng / hai trang cho một mã (acepow-fuan, jet-power, voltgent, ade-power) cũng vào trạng thái này.
2. Tờ hãng có câu "optional / tuỳ chọn" cho điều tốc điện tử (G1): "tiêu chuẩn cơ khí, tuỳ chọn điện tử": HSMT đòi cơ khí → đạt; đòi điện tử → "có thể cấp, cần xác nhận khi đặt hàng".
3. Nguồn trái nhau mà có tờ hãng đúng mã ghi một kiểu (G2): theo tờ hãng (cùng luật `makerSheetChecks`), trừ khi NCC của chính dòng ghi kiểu kia (khi đó vào trạng thái 1).
4. Ngoại lệ tường minh (G3, G4): bỏ 5 trang hỏng; 3 ô MEUI đọc là điện tử. KHÔNG nới luật chung ("Mechanically actuated" chỉ ở 3 ô này).
5. Còn lại (G6, G7): giữ "chưa rõ" như luật chua-ro-ba-ca ca 2; ghi rõ lý do trong ghi chú (mã thiếu đuôi / chưa có tờ hãng).

## 4. Common rail / EUI / EUP
- Phạm vi đối chiếu: (i) fact hệ nhiên liệu (`fuelsys`, `inject`) của đúng mã; (ii) ô điều tốc mà chữ là hệ nhiên liệu ("Electronically Controlled Common Rail System"…; bản chuẩn đã bỏ theo `FUEL_SYSTEM_TEXT`); (iii) chữ common rail / HPCR / MCRS / XPI / EUI / MEUI / unit pump / 电控单体泵 / 高压共轨 trên CHÍNH trang nguồn của ô điều tốc (trang một động cơ) hoặc chính dòng (trang nhiều động cơ).
- Kết quả: 155 model; 145 có ô điều tốc: 142 chỉ điện tử; 3 có ô cơ khí:
  - QSZ13G10: genlitec[1156] "HPCR", younes-bros[1048] "XPI" ↔ longkai-power[1096] "| Governor type | mechanical" (cùng trang "| Fuel system | TDCI").
  - WP13D490E310: genlitec[1248] "| Fuel system | Common-rail", weichai-power[112] "Electronic control" ↔ longkai-power[1141] "| Fuel system | mechanical pump" + "| Governor type | mechanical".
  - 2806C-E18TAG1A: kaihua-genset[1065] / sanq-power[1066] "MEUI" ↔ fdk-energy[1100] "Electric/Mechanical" (ô hai kiểu).
  Cả ba ngoại lệ đều là NCC ghi trái với nguồn hệ nhiên liệu của chính mã; không có tờ hãng nào ghi common rail + điều tốc cơ.
- 10 model ô điều tốc trống mà hệ nhiên liệu đúng mã là CR / EUI / EUP: QSK50G7, DP126CAK, DP126CBK, YCMJ12520D40, 4B552C31, LP625EG3, LP665EG4 (CR), TWD1673GE (EUI), 12V175PZL1/0, YC6C1020D31 (EUP; YC6C1020D31 chỉ có ô "…unit pump…" dưới nhãn điều tốc).
- Nguồn hãng (tài liệu hãng đã lưu trong repo): volvo-penta[1013] (pubs.volvopenta.com) "Fuel system / – Common rail / – Gear driven fuel feed pump / – Electronic governor"; baudouin[1012] (6M33 PowerKit) "Fuel System | High Pressure Common Rail/ Mechanical" ↔ "Governor (Gov.) | ECU/ Electronic" và "In line fuel injection pump with flanged electronic governor, for engines with electronic governor"; perkins[1043] / [1049] EUI "full authority electronic control". Không tìm thêm trên web (brief cấm gọi API tốn tiền; ba nguồn trên đủ khẳng định). Nguồn brief nêu (shipcalculators, dieselgeneratortech, tờ QSB5.9) không mở lại.
- Luật đề xuất đúng như brief: chỉ ô TRỐNG + hệ nhiên liệu của ĐÚNG mã là CR / EUI / EUP → bước chấm hiểu điện tử "suy từ common rail" (không ghi vào bản chuẩn); có ô cơ khí → chưa rõ (3 ca trên giữ chưa rõ, ghi chú). "Bơm cơ" KHÔNG suy ra điều tốc cơ (Baudouin, SDEC "m-FIP+e-gov", longkai "Mechanical Pump+Electronic Speed Governor").

## 5. Đo thử
Cách đo: trạng thái điều tốc của từng model = E / M / CẢ HAI / TRỐNG theo mọi fact `gov`; trước = hiện nay (`govKind` hai bản), sau = áp đề xuất. Không đẩy mã: script tạm đọc cùng fact.
- Thống nhất GAC / 电控 vào `govKind` của config-bot: **0** model đổi (14 ô "GAC governor" của sanq-power nằm ở 13 model đã có nguồn điện tử khác).
- S1 = ngoại lệ G3 / G4 + trạng thái "tuỳ chọn" G1 + luật common rail: **19 model** đổi: CẢ HAI → "cơ, tuỳ chọn điện tử" 5; CẢ HAI → E 4 (2506A-E15TAG2, 2806A-E18TTAG5, S6B3-PTA, S6B-PTA2); TRỐNG → E suy CR / EUI / EUP 9; E → E (suy EUP) 1 (YC6C1020D31: ô duy nhất là chữ bơm).
- S2 = S1 + chấm theo tờ hãng đúng mã (G2): thêm **11 model** CẢ HAI → E (8) / M (3).
- Gói: 990 gói cung cấp tổ máy có Chương V; 267 có yêu cầu điều tốc rõ (`wantsOf`: điện tử 246, cơ khí 21). Chạy `do-gop.mjs` (main 8ecd1221, bidhist tải 14/12 13:25 UTC, 317 lượt, 0 lỗi) trên đúng 267 gói, đối chiếu top 30:
  - S1: **32 gói** có model đổi trong top 30 (yêu cầu điện tử 29, cơ khí 3). Theo model (số gói): 1104A-44TG2 9, 1104A-44TG1 5, 1103A-33TG2 3, 2506A-E15TAG2 3, YC6C1020D31 3, 1103A-33TG1 2, LP665EG4 2, S6B-PTA2 2, 2806A-E18TTAG5 2, 1103A-33G 1, S6B3-PTA 1, LP625EG3 1, QSK50G7 1.
  - S2 thêm: **66 gói** (điện tử 60, cơ khí 6): 403D-11G 15, 404D-22G 14, WP13D490E310 13, WP10D200E200 8, WP10D238E200 6, WP6D152E200 6, WP6D132E200 6, WP10D320E200 4, WP10D264E200 4, 404D-22TG 2, BF6L913CD 2.
  - "Ảnh hưởng" = model đổi trạng thái có mặt trong top 30 hiện nay; thứ hạng sau đổi chưa đo (cần mã thật). Đổi điểm: CẢ HAI → kiểu đúng HSMT +40, kiểu trái −300 (luật spec-wants); "tuỳ chọn" với HSMT điện tử giữ 0 điểm + ghi "cần xác nhận".
- Lưu ý S2: 403D-11G / 404D-22G theo tờ hãng là CƠ KHÍ → với 14–15 gói đòi điện tử chuyển từ "chưa rõ" sang "không đạt" (−300), trừ khi NCC của dòng ghi điện tử (giữ chưa rõ). Đây là lý do câu 2 nêu điều kiện NCC của chính dòng.
