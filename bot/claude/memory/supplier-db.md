---
name: supplier-db
description: "CSDL nhà cung cấp máy phát (suppliers/): không bịa + verify, quy tắc thu thập, luật số đông + gán hãng, prime/standby, loại trừ NCC, hãng chưa làm được; số sai ở so-sai-nguon, tờ hãng ở nguon-datasheet-hang"
metadata:
  node_type: memory
  type: project
  originSessionId: 712171b8-1398-4e8a-b507-1e2692a83bce
  modified: 2026-12-16T04:22:30.831Z
---

CSDL ở `suppliers/cn/<id>.json` (cả nước ngoài, `country` ghi nước thật); merge vào main thì workflow tự đăng web. Luật nguồn [n] + câu trích, `verify.mjs`, `web/conversions.js`, URL từ kết quả tìm kiếm, Firecrawl; lệnh, cách đọc catalog PDF / OCR, bẫy cào: `suppliers/CLAUDE.md` (dòng đầu). Số sai của nguồn: [[so-sai-nguon]]. Nguồn tờ hãng, hồ sơ hãng: [[nguon-datasheet-hang]].

**Why:** Khoa yêu cầu tuyệt đối không bịa, không suy ra thông tin NCC.

**How to apply:** mọi thay đổi qua `discover.mjs` + `verify.mjs` rồi PR. Sửa cách đọc dữ liệu thì kiểm chéo toàn bộ ([[kiem-cheo-toan-bo]]).

## Quy tắc Khoa chốt
- KHÔNG thu thập đơn vị lắp ráp / phân phối Việt Nam (Kibii, Kyopower, VNGPOWER, MPMAX, FADI, Vinagenset, NHSTAR, GenParts…). Trang bên bán (tier C) không vào danh mục. EPA / vecc.org.cn: không nhập.
- GIỮ bản ghi không có bảng (danh bạ). NCC đã có thì catalog mới chỉ bổ sung thông số thiếu. OCR được, chỉ giữ dòng code kiểm được.
- Khoa 12/12: NCC có datasheet PDF thì đọc PDF thay số trên trang web (web chỉ bù chỗ PDF thiếu), áp cho MỌI NCC; PDF ảnh thì OCR và so với trang web (model, kW / kVA, Hz, tiêu hao 100 %, động cơ) trước khi nhận. Trình cào BỎ giới hạn số trang; chỉ giữ chốt chống lặp vô tận, chạm chốt phải báo. Khoa 12/12 (duyệt tiếp): đọc lại TẤT CẢ NCC để bù thông số, kiểm từng NCC có datasheet PDF không, có thì ưu tiên đọc.
- Luật thay số PDF (điều phối quyết 12/12, đã báo Khoa): chỉ thay khi tờ PDF CÙNG model và CÙNG bản (trần / vỏ / container), thay cả cặp kVA + kW, bỏ qua chênh làm tròn; khác bản thì giữ cả hai kèm điều kiện (soát #1478: làm không có luật này sai 32 / 98 số). Tờ không ghi model đầu phát / BĐK thì không gán model. Số OCR ngoài khoảng hợp lý theo kW, trường < 5 tờ đã soát, tờ tự mâu thuẫn: để trống, không sửa số; kết quả OCR thô vẫn lưu nên đủ mẫu thì tính lại bằng `--rejudge`, không OCR lại.
- Khoa 13/12: tờ PDF của model chưa có trên web thì nạp; tờ ghi động cơ khác web thì nạp thành cấu hình riêng; "基本功率" để trống, không coi là prime; đọc cả thương hiệu, nơi SX, loại máy, bước tải, ISO 8528. Web chặn trình cào (403 / CAPTCHA): đọc bằng Edge trên máy Khoa (13/12: 17 / 19 NCC mở bình thường), vẫn không giải CAPTCHA.
- Chuẩn hoá `web/spec-norm.js` (Khoa 14/11): "T3" / "Tier 3" / "Stage V" không kèm EPA / EU / China → không gán thang khí thải (15/12: bản chuẩn cũng giữ nguyên chữ "Stage" / "Tier", không gán thang); "OP" ở ô kích thước không phải máy trần; "1,642" đọc 1642, "0,667 L" giữ thập phân; bảng tự cho thấy phẩy thập phân (Himoinsa) thì để thiếu. Dung tích không đơn vị: 0,4–100 = L, 400–100.000 = cc, ngoài dải để thiếu (ngoại lệ duy nhất của luật không đoán theo độ lớn).
- Ngoại lệ thứ hai (Khoa 08/12): tờ riêng green-power ghi dung tích không đơn vị (33 tờ) → hiểu là cc. green-power giữ 1 bản tờ / tổ máy (ST → LE → LI → MC); số tờ NCC lệch tờ hãng → dropspec theo tờ hãng (Khoa 08/12 ok 5 động cơ #1340 / #1343).
- Bảng tổng NCC ≠ tờ riêng (Khoa 08/12): MÃ động cơ theo tờ riêng; xi lanh / dung tích theo tờ hãng, không có tờ hãng thì để trống; công suất theo tờ riêng. Hyundai dòng C (DP158CC/CD, DP086CB…) KHÁC khối máy dòng L cùng số: không lấy số dòng L điền cho dòng C. Khoa 08/12: mã tờ NCC có đuôi cấu hình (GP280 "DC09 072A 0211") = cùng động cơ tờ hãng "DC09 072A"; tờ hãng của HỌ động cơ ghi một số xi lanh cho cả họ (Baudouin 6M33) thì áp cho mã trong họ dù tờ không liệt kê đúng mã (6M33G660/5).
- Tờ đầu phát chỉ áp cho đúng số pha / winding (08/12): tờ MỘT PHA (S1L2-R1 Wdg 05/705) không gắn cho tổ máy 3 pha; số pha NCC ghi sai cho đầu phát (gfe-power S1L2-R1) thì bỏ (Khoa duyệt N2 soát #1361).
- Khoa bảo BỎ (14/11): lập bảng chuẩn động cơ / đầu phát từ nguồn hãng để phân xử NCC; gộp model chỉ khác O/0, I/1.
- **Luật số đông (luật duy nhất ở đây; Khoa 16/11 "nên nhớ có luật mới"):** một giá trị được ≥ 3 NCC ghi VÀ gấp ≥ 3 lần mỗi giá trị khác thì lấy; ngang ngửa hơn thì "chưa rõ". Áp cho hãng động cơ / đầu phát (`keptMakes`), dung tích và số xi lanh (cả trần, hãng không gộp).
- Gán hãng (16/11): chỉ hãng ở mức bằng chứng cao nhất (dòng bảng > tiêu đề cột / hãng tự SX > tên trang); hãng chỉ từ tên trang không dùng khi model đã có hãng mức cao hơn; còn mâu thuẫn → chưa rõ hãng. Cặp cùng hãng giữ cả hai: Doosan / Hyundai / Daewoo, Weichai / Deutz, Kofo / Ricardo, Baudouin / Weichai, FAWDE / Xichai. KHÔNG duyệt: Lovol / Perkins, Ricardo / Huachai / Weichai.
  Khoa 08/12 (nghiem-thu/gan-hang-2.md): hãng có bằng chứng ngoài bảng (mức A + B) ghi vào danh sách tường minh `MODEL_MAKES` (khoá + hãng + NCC + n + nguyên văn, chỉ khi khoá chưa có hãng; mức "chỉ tên trang" để ngoài); hãng do chính NCC ghi cho tổ máy của mình (comler-power 康姆勒, voltgent RAYWIN) giữ, đánh dấu "nhãn riêng của NCC"; tên viết khác của cùng hãng (无锡动力 / Wudong, Kaipu / Kaixun, Huafeng / Weichai…) KHÔNG gộp khi chưa có trang hãng nói rõ. #1369: Easternlion là hãng thật (không phải nhãn riêng); hãng theo nguồn NCC giữ nguyên (LK224F ← Stamford); tên hãng mới (Hatz, Wärtsilä, Jenbacher…) được thêm xuất xứ thương hiệu ở PR riêng, có nguồn (#1377: địa chỉ trụ sở chính hãng ghi tới tỉnh / bang là đủ, Khoa 08/12). Mã nhiều NCC bán mà chỉ một NCC ghi hãng (19 mã kiểu Perkins changsong → 长松): khoá hãng theo NCC đó, không lan sang NCC khác (Khoa 08/12).
- Tên đầu phát / tờ hãng (Khoa 08/12, kiểm agy lô 4): "mã hãng + chú thích kW" (LSA47.2M7/400KW) và "mã NCC / mã hãng" (DPC404F/TAL-A49-E) gán theo mã hãng, công suất lấy từ tờ; tên khác dạng mà tờ không ghi cả hai (TAL-A47-C ↔ TAL 047 C) chờ Khoa; IG500 = InteliGen 500.
- Dòng nguyên văn lặp ở nhiều bảng cùng NCC → GỘP một bản ghi, cộng dồn hãng + nguồn (14/11). Làm xong đo tắt ↔ bật trên toàn bộ gói.
- Repo từng public: phần trích manual hãng trong `sources/` Khoa chọn "giữ nguyên" (21/11).

## Mức prime / standby (16/11)
- Khoa: "ESP chính là Standby. Hiện cả 2, sửa cho toàn bộ". Dòng một model hiện "prime · standby" khi dòng bảng cùng nguồn có cả hai; động cơ cũng mang cả hai mức.
- Khoa 09/12 (#1418): prime tờ hãng ghi "for reference only" (HD Hyundai 7001) → bỏ; Baudouin "^" = PRP tham khảo → bỏ prime theo dấu của mã, không theo từng tờ; "a" / "ᴬ" cuối mã Baudouin là dấu chú thích → bỏ khỏi mã.
- Em tự chốt, Khoa chưa duyệt riêng: mức chỉ lấy từ chữ nguyên văn; "Rated" / "额定" không đổi thành prime; DCC không gán continuous; chữ mức của model / cột khác hay câu chung không gán.
- Khoa bảo BỎ QUA: igsa-mexico (cột không ghi mức), sdec bảng 2002. Cố ý vẫn bỏ (đã giải thích): krauter, denyo (Continuous ≠ Prime), powerco PCS400P/500P, deman (ô "/"), số đứng trước chữ mức khi có ≥ 2 số, powerlink VR200XS.

## Tạm loại trừ NCC (Khoa 16/11)
- NCC không góp dòng nào vào `GenbidCatalog.build` và `modelFacts` → `supexcl/<id>` `{on:true, reason:"tạm loại: chưa có dữ liệu gợi ý cấu hình (16/11/2026)"}`; bỏ cả loạt: lọc theo `reason`. Danh sách `genbid-work\ncc-khong-du-lieu-cau-hinh.md`. Bot bỏ qua chúng cả ở Tìm thông số → muốn bổ sung thì bỏ loại trừ trước.
- Khoa: bỏ loại trừ NCC có hàng trúng thầu, và "NCC nào cào được thông số thì bỏ loại trừ". sanq-power Khoa tự loại. Ghi `supexcl`: Edge của Khoa (Claude in Chrome), chèn `<script>` rồi `window.claude.use("db")`.

## Cách làm, mẹo
- Bảng lưu NGUYÊN VĂN (`specTables`), `web/catalog.js` đọc lúc chạy → `spec-norm.js` → `quality.mjs --check` trong CI. Lỗ hổng lớn là nguồn thiếu điều kiện đo và mâu thuẫn thật giữa trang NCC, không phải lỗi đọc. Catalog Khoa tải lên → GitHub Release `datasheets-upload`: `suppliers/README.md`.
- `suppliers/gaps.mjs` + workflow hằng tuần đăng `gaps/current` và gửi specreq (biến repo `GAPS_QUEUE`, 0 = tắt).
- Tìm NCC mới: tiếng Trung theo tỉnh ("<thành phố> 柴油发电机组 有限公司 官网"), tiếng bản địa + AMPS / EGSA cho G7. Kém: made-in-china, b2bdata.baidu.com. Một pháp nhân có website thứ hai (HiChai = Kaihua) → tách bản ghi + `relatedIds`.
- Cào lại toàn bộ: lượt dài có thể dừng im lặng (exit 0) → đếm dòng log, chạy tiếp id còn thiếu; cào lại đánh số lại nguồn 1xx làm `controllers[]` trỏ sai → giữ bản main cho NCC đó.

## Chưa làm được
- G7 trong watchlist: Mosa (chặn lưu), Multiquip, Shindaiwa, T&R, Eisemann, Ausonia, Nippon Sharyo, SE2M. Chưa có bảng: Tecnogen, Interpower, Mase, Geko, CPS, VM Motori, John Deere, Sanyu. Tempest = Allam, Broadcrown = JCB.
- Hãng có hàng trúng chưa có nguồn: KUMA, Euenon, Benzen, Dianyou, Foryou, Lingge/CKV, Leega, Orson, Wetech, Kokuro, Makawa, Lance Power, Sinocox.
- Model trúng chưa có datasheet: Stamford S4L1M-D41 / S3L1D / UCM274E1 / HCKI634Z, Mecc Alte ECO / ECP, DSE4522, Cummins QSB6.7-G22 / QSB7-DM / BT4.5-DM, Baudouin 6M12G6D2/5, Deere 6068HFS55, Hyundai AD126TIF / AD136TF, Kohler KH01221TO4N. PowerStart PC0602 = Cummins PS0602.
- Kachai datasheet đòi mật khẩu; Keypower 59 tờ scan chưa OCR; 35 đại lý Cummins chưa tìm website; Volvo TAD1641/1642GE, TAD1350/1353GE, TWD1653GE chưa đọc được PDF. Còn thiếu dữ liệu: đầu phát TQ, tiêu hao / quá tải tổ máy TQ, kWm theo tốc độ (Perkins, Cummins -G2), LSA đời ngừng, InteliLite NT AMF20/25, MRS10.

## Cào lại, đọc theo NCC (12–15/12/2026)
- Khoa 12/12/2026: cào lại NCC thì KHÔNG giữ trang cũ (lấy bản mới thay hẳn), chỗ nào lệch so bản cũ phải LIỆT KÊ cho Khoa. AOKE-H55 / ZCDL-H55 đưa vào danh mục, để trống dung tích. HSMT đòi vỏ thì Gợi ý so bằng số của máy có vỏ. Chữ trên màn: "Máy trần" / "Máy có vỏ giảm thanh" (không "bản vỏ").
- Khoa 13/12/2026 duyệt cách đọc: chú thích / đề mục của bảng thắng tên trang (minsun n109: 60 Hz); điện áp + tần số ghi ở tiêu đề cột áp cho cả bảng (jet-power, agestar; danh sách tường minh); sanq "SQP10（S）" = "SQP10"; agg cột "EPS" = standby theo chú thích của tờ; chấp nhận mất tổ máy khi nguồn chỉ ghi tên họ động cơ (elitech EPS1100WC-3S, "12M26"); bruno-generators thêm vai `other`, không xoá.
- Khoa 13/12/2026 duyệt tiếp (nhóm B): westinpower cùng động cơ khác đầu phát T / L / Z chỉ giữ một bản (T → L → Z) trong CÙNG tần số + điện áp, khác tần số / điện áp là cấu hình riêng (14/12); fdk "FDK-CG250/H1" = "CG250-H1" khi cùng động cơ, tờ 2021 ↔ 2026 lấy bản 2026; 50 tờ trên trang taihai là của Kaihua: không nạp; Winco Honda GX / iGX / Vanguard ghi nhiên liệu xăng; ghi nhiên liệu máy khí / xăng của liyu, stemac, sevenpower, haut, grupel; hai tờ PDF chữ giống hệt thì nạp một (powerzoo P1250P5 chỉ khác dòng liên hệ chân trang: cũng nạp một; gfe-power 67 model nhiều bản tờ: nạp một chỉ khi MỌI số giống hệt, khác số thì không nạp); longkai ĐỌC LẠI cả 165 tờ bằng bộ đọc mới. Mã in sai ở catalog cgm-italia (e80F, e100F, 30B): "Ngoại lệ sửa cho đúng" = nạp với mã ĐÚNG qua ngoại lệ tường minh có căn cứ, không bỏ dòng.
- Khoa 15/12/2026: trang động cơ công nghiệp của chính hãng (weichai-power "Industrial Engine") GIỮ làm động cơ của hãng, không thành tổ máy, đừng đề xuất bỏ. Tờ ghi tên máy khác trang: máy khác thật thì nạp thành máy mới (KP-D70P); trang sai tên thì sửa theo tiêu đề. Tờ chỉ ghi kVA hoặc in đảo kW (lees LSP88S3-E / LSP200S3-E): chỉ giữ kVA.
- Máy TÀU (Khoa 15/12/2026, đổi ý): KHÔNG bỏ trang tổ máy / động cơ tàu; gắn phân loại "tàu" theo chữ nguồn, còn lại là "máy phát điện"; khôi phục trang tàu đã bỏ (#1764 mecca n190 / walter n116, #1730 huayuan n103 / n104); màn Tổ máy có bộ lọc loại này (khối lọc gọn 2 dòng). Gợi ý KHÔNG chọn máy tàu trừ khi HSMT ghi rõ tàu / marine (Khoa 15/12 ~19:00).
- **Winco (13/12/2026):** robots.txt của wincogen.com cấm đích danh `Claude-User` / `ClaudeBot` → Claude KHÔNG vào bằng công cụ nào; Khoa cho phép cũng không gỡ thay hãng được. Robots không cấm OpenAI: Khoa tự chạy Codex rồi Claude đọc tệp ở `genbid-work\winco\codex\`; Claude không tự bật Codex để lách. `winco\sp`, `winco\pdf` là tờ đại lý SteadyPower, không dùng. "2026 Winco Catalog" trên mạng là Winco đồ bếp trùng tên.

Liên quan [[config-suggest]], [[quy-tac-luong]].
