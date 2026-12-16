# codex-nap-1612: nghiệm thu (16/12/2026, phiên máy Windows)
- LƯỢT 2 (sau Khoa duyệt C1–C6 + codex-3lo C1 / C3): NẠP 18 tờ / bảng mã, 3 PR nháp từ origin/main 327986fae (chưa merge).
  - #1830 `codex-nap/sdec` aa9d8645d35f157c7063e53ca30566ebbb7d041b: sdec.vn n1001 Z / n1002 H / n1003 D (14 mã khớp đúng),
    n1004 VK chỉ nguồn (cùng số n2012), `MAKER_LISTS.sdec` (`catalog: false`), bẫy ghi ở suppliers/CLAUDE.md.
  - #1831 `codex-nap/lister` a9ccdb1cae6fa2be2e4cfb09a5d073e24a246498: listerpetter.com n1018–1020 cho mã gốc
    LP322EVG1 / LP322EVG2 / LP430EVG2 (không gán "_sNNN").
  - #1832 `codex-nap/perkins` c7ccb77b24b0b4edfbc2c37023f286220f3afdaf: dbg.co.th 1306C-E87TAG5 n1143 (chữ poppler -bbox, 9 dòng).
  - Kiểm (mọi bản ghi, so 327986fae): verify 0 lỗi; spec-diff 88.290 / 88.290 khác 0, chỉ cũ / mới 0, đảo vai 0, soát tay 0
    (cả 3 nhánh); `quality --check` (sdec, đổi catalog.js) không xấu đi; md5 `C.build` y main; modelFacts mất 0, thêm 48 / 24 / 6,
    mọi số có trong dòng nguồn; bản chuẩn 11.803 doc mất 0 doc / 0 giá trị (chỉ `hash`), thêm 104 / 88 / 19 mục ở đúng 14 / 3 / 1
    doc; test mới 4 + 3 + 4 xanh, test tờ hãng liên quan 33 / 33. Không đo top 30 (máy này).
  - Không nạp (lượt 2): sdec.vn 3Z1.1 / 3ZT1.1-G41 (3000 rpm), 4HT4.3-G21 + SC13G355D2 / SC13GT260D2 (trang download 0 dòng),
    SC12E500D2 + 10 mã tàu (bảng tổ máy), 12KTA58-G37 (chỉ nguồn n1004). Scania giữ bỏ, Deutz cửa hàng / Volvo vpcenter.bg không dùng,
    varriale chờ Khoa, Baudouin brochure sau #1819. TSV: ghaddar / dieselpartsdirect / shopify / baifapower → `reseller` (15 dòng).
  - Sửa lượt 1: lượt 1 ghi "cột theo dải nên không khớp 4HT4.3-G22" là SAI cho bảng H / D / Z: các bảng có dòng ghi đủ mã
    (4HT4.3-G22 …); chỉ một số dòng ghi dải. Câu hỏi mới C7 (Lister 130 kg).
- LƯỢT 1 — KẾT LUẬN: NẠP 0 tờ. Không có PR, không commit mã. Worktree `wt-codex-nap-1612` đã tạo từ origin/main 919aedcf3 rồi xoá vì không có thay đổi.
- Phạm vi: 141 model có nguồn maker / licensed / name variant của codex-3lo-1612. Lô A SDEC có 45, lô B hãng phương Tây có 96.
  Mỗi model một dòng kèm lý do ở `codex-nap-1612.tsv`.
- Lô A SDEC (45): không nạp 45.
  - sdec.vn 31: nguồn không dùng theo Khoa 08/12. Câu này đang mở ở cau-hoi/codex-3lo-1612 C1.
    12KTA58-G37 cũng đã có trên main ở sdec n2012 (sdeciepower).
  - sdec-engine.com 4: Sinomac tự xưng đại lý; agy-nap-lo5 đã quyết không dùng nguồn này.
  - sdeciepower.com 10. Có 9 model ở SC-DF_series / SC-SC_series: đây là trang TỔ MÁY ("Genset Model | Engine Type…").
    Model còn lại 12V135BZLD1: bảng cả họ ô gộp lệch cột, bẫy (20).
- Lô B (96): đã có trên main 29, không nạp 67.
  - Đã có 29:
    - Perkins 26: cùng URL scene7 / perkins.com đã có bảng. 13 mã có ★, tức bản Perkins China (MARK_KEEP), cố ý không gộp với mã gốc.
    - 5016C-E61TRG6 / TRG7: trùng catalog n5001 (Power Selector).
    - 4M10G66/6: trùng weichai-power n158.
  - Tên miền chưa xác nhận hoặc không tải được, 28 model:
    - Perkins licensed 16: varriale 7 (301), tech-expo.ru 5, megastar.com.bd, dbg.co.th, leedspower.uk, baifapower (404).
    - Deutz 9: dieselpartsdirect 5, cdn.shopify 3, deutzuk.com 401.
    - Lister OWTA6, Volvo 2.
  - Nguồn không dùng: Ghaddar 6 (Deere).
  - Mã không khớp đúng / bảng cả họ / tờ một mã nhiều mức, 28 model:
    - Lister 8: đuôi `_sNNN` của bảng giá.
    - Scania 8.
    - Baudouin 6: flyer 60 Hz đọc 0 hàng, Rating Card 2021 đọc 0 hàng, Fiche 6M21 đang ở PR #1819.
    - Perkins 2806A-E18TAG4 / TAG5 / 5016A-E61TRGO: mã không có trên tờ.
    - Perkins 404D-22 Industrial (3000 rpm, không phải bản phát điện).
    - Deere 2: brochure cả họ.
  - Trùng tờ đã có, khác URL, 5 model:
    - 404D-22TG (n1113), 403J-07G (n1057, tờ cả họ), 2806A-E18TAG3 (n1090), 403A-15G1 (n1024).
    - Tên gộp "1104A/C-44TG2/ 1104D-E44TAG1" (n5001).
- Kiểm: không có thay đổi repo nên KHÔNG chạy verify / quality / spec-diff / modelFacts / bản chuẩn / test (không có gì để so).
  Mọi kết luận "0 hàng / 0 dòng / trang tổ máy / lệch cột" lấy từ chạy khô `pageSheets` / `makerSheet` / `brochureRatings`.
  Các hàm này chạy trên chính tệp đã tải, với mã origin/main 919aedcf3.
- Firecrawl: 0 lượt. curl: 0 lượt (không tải thêm).
- Câu hỏi: `cau-hoi/codex-nap-1612.md` C1–C6, đều không chặn.
- Top 30: không cần đo vì không đổi dữ liệu.

## Chi tiết
- Đường dẫn tệp đã xét: `genbid-work\firecrawl-sdec-1612\<model>\`, `genbid-work\firecrawl-tay-1612\<model>\`.
  Danh sách tải lấy ở `tai.tsv`, kết quả tìm ở `codex\sdec-1612\ket-qua.tsv` và `codex\tay-1612\ket-qua.tsv`.
- Tên miền dùng làm "đã xác nhận":
  - Theo bộ nhớ nguon-datasheet-hang: baudouin.com, sdeciepower.com, perkins.com / emc.perkins.com, deere.com, cummins.
  - Tên miền đã nạp ở agy-nap-lo5: s7d2.scene7.com (Caterpillar, chủ Perkins), weichai.com / weichaipower.com, listerpetter.com.
  - scania.com là trang hãng, nhưng Khoa đã bỏ dạng tờ DC13 072A ("4 mức cho cùng một mã", agy-nap-bc).
- Chạy khô:
  - SC-DF_series: 26 dòng "SD-Dxx | <động cơ> | kVA | kW …" là tổ máy.
  - SC-SC_series: 20 dòng tổ máy SD-SC / SD-C.
  - 3-12v135: "Bore/Stroke | 135/150 | 135/155" và "Total Displacement (L) | 25.8 | 26.6" chỉ có 2 ô cho 5 cột model.
    Ô "1h Power (kW)" không phải prime / standby.
  - sdec.vn (để trả lời C1 của codex-3lo-1612): bảng Z / H / D ghi cột theo DẢI mã ("4Z3.2 (G41-G42)", "SC4H (80-115D2)").
    Vì vậy cột không khớp đúng mã NCC như 3Z1.1-G41, 4HT4.3-G22. Trang marine / SD-SC là bảng tổ máy.
    Trang VK cùng số n2012. Trang download 0 dòng bảng. Nếu Khoa cho dùng sdec.vn thì cũng gần như không nạp được model nào của lô A.
  - Baudouin:
    - 2021-PowerKit-Rating-Card-50-Hz-3.pdf: brochureRatings 0 hàng, dù có dòng "6M16G275/5 240 264 200 250 220 275 …".
    - 2020-Baudouin-flyer-60Hz.pdf: 0 hàng, makerSheet chỉ 1 dòng văn xuôi.
    - Fiche-A4-6M21-2020.pdf: brochureRatings bỏ 6 model (cột RPM). PR #1819 nạp tờ này bằng mục Fiche của MAKER_LISTS.
  - Perkins:
    - CM20230109-5dfcf-bd9bb (24 trang) cùng số với catalog n5001, ví dụ dòng "5016C-E61TRG6 1658 1842 1575 1969 1750 2188".
    - CM20190227-14078-63105 là Power Selector 2019, brochureRatings 0 hàng.
    - C10378999 cùng chữ n1113.
    - PN3214 là bản "kWm" của tài liệu "403J and 403F" n1057, còn n1057 ghi "kW".
    - C10345540 là bảng nhiều model, tiêu đề 402D-05Gv.
    - C10378989 là "404D-22 Industrial 38 kW / 51 hp @ 3000 rpm".
  - Scania:
    - DC16_44A / 45A: tiêu đề "16-LITRE ENGINE DC16 … KVA", nhiều cột công suất; mã NCC có đuôi "10-27" / "10-30A".
    - DC09-072A: 4 cột công suất một mã.
    - power_generation.pdf (Ấn Độ): không có mã DC13 320A 02-62 / 02-63.
  - Lister Petter: trang lp322evg1 / lp322evg2 / lp430evg2 (Firecrawl khoá 2 của codex-3lo, chưa có trên main) ghi mã gốc "LP322EVG1"….
    Các mã NCC "LP322EVG1_s543"… là dòng tổ máy của bảng giá (lister-petter n2012–2019). Khoá khác nhau nên không gán được.
- Script tạm (scratchpad phiên, không commit): keys.mjs, dry.mjs (chạy khô pageSheets / makerSheet / brochureRatings), build-tsv.mjs, decide.mjs.
