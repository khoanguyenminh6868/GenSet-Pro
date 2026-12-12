# Trình Khoa sáng 13/12/2026

Khoa 12/12 ~23:15: đi ngủ, điều phối làm tiếp việc còn lại / chưa giao; việc cần duyệt gom vào đây. Tệp này điều phối cập nhật trong đêm, sáng báo Khoa rồi ghi vào bộ nhớ / sổ theo trả lời.

## KHOA ĐÃ DUYỆT HẾT 13/12 ~05:55 (7, 8, 10 ok; "các câu còn lại làm theo đề xuất")

1. Năm tổ máy tên lạ: đã mở nguồn, KHÔNG có ca nào là hai máy bị gộp, chỉ là web NCC gõ sai. Đề xuất giữ nguyên chữ web, không tự sửa, trừ chỗ ghi dưới:
   - hosem A-P226H: 26 / 24 kVA, Perkins 404D-22G (các máy cùng bảng đặt tên theo kVA dự phòng, nên có lẽ là A-P26H).
   - huayuan HY20MC: 200 kW, NTA885-G1(M), nằm giữa HY180MC và HY250MC (có lẽ là HY200MC).
   - kaihua HC-65GF-60: 38 / 35 kVA, 1103A-33G, trùng hết số với dòng HC-34GF-60; nằm giữa 57 và 82 kVA nên công suất web rất có thể sai. Đề xuất: bỏ trống công suất, cùng nhóm "web NCC ghi sai" đang hoãn.
   - pauway PWY60-60: 30 kW / 38 kVA, YC4D65-D20: bình thường, đợt đọc PDF sẽ có số từ tờ hãng.
   - kingway YC6C935N-D30: đây là mã động cơ khí biogas; tổ máy thật là KGD625BS 500 kW / 625 kVA. Lỗi bộ đọc, điều phối tự sửa, không cần duyệt.
2. Đầu phát pingchang KH420-1-4 và KH420-14: hai trang ghi y hệt (380 kW chính, 420 kW dự phòng, 230/400 V, IP23), bảng tổng cũng dùng KH420-1-4. Đề xuất: coi là một đầu phát KH420-1-4.
3. 45 NCC có bảng mà 0 tổ máy (PR #1539): sửa bộ đọc được 11 NCC, thêm 484 tổ máy. 34 NCC còn lại (chi tiết `45-ncc-0-model.tsv`):
   a. Phiên sửa đề nghị xoá 10 NCC, phiên soát độc lập chỉ đồng ý 2: **meikangsi-sichuan** (một đoạn giới thiệu, không model) và **panda-power** (trang chép mẫu, số tự mâu thuẫn: trang 220 kW ghi bảng 21 kW). Đề xuất: xoá 2 NCC này. GIỮ 8 NCC còn lại: genpower-turkey và mhi-china là hãng có máy trúng thầu thật ở VN; calsion-hefei, leton-power, bertoli chưa cào trang sản phẩm; avs-aggregatebau có 13 cỡ máy + 3 bộ điều khiển; abz-power, powgen-argentina có số động cơ. (Anh từng dặn không ra model thì xoá luôn, nên cần anh chốt lại.)
   b. Giữ 5 NCC không có tổ máy nhưng còn số động cơ dùng được: usuper, huazhong, kc-generatorset, zhongdong, huaquan. Đề xuất: giữ.
   c. 11 NCC có model nhưng trang không ghi mã động cơ (haut, dianbida, grupel, kaichen, liyu, itc, generac, sevenpower, stemac, wagna, mtu-rolls-royce). Đề xuất: làm tiếp bộ đọc cho các NCC này.
   d. 8 NCC web có model mà bản lưu thiếu (molong, kerui-gas, owell, atlas-copco, haitai, calsion-hefei, leton-power, bertoli). Đề xuất: cào lại.
   e. 3 NCC bán sản phẩm khác (bruno tháp đèn, mwm động cơ khí, hiearns động cơ rời). Đề xuất: đổi vai, không xoá.
4. Đọc câu đồng bộ / xuất xứ trong HSMT (soát #1529, #1534):
   a. Câu cho CHỌN, vd. IB2500287209 "một trong bốn tổ hợp: cùng thương hiệu với tổ máy; động cơ G7 + đầu phát cùng thương hiệu…", IB2600511196 "cùng một hãng hoặc cấu hình được nhà sản xuất xác nhận đồng bộ": đề xuất KHÔNG coi là đòi đồng bộ (đang làm vậy).
   b. Một dòng có cả "thương hiệu G7" và "xuất xứ ASEAN" (IB2500553750, IB2500084609, IB2500211376, IB2500386628): nay bỏ cả dòng. Đề xuất: lấy thương hiệu G7 làm điều kiện, bỏ phần xuất xứ ASEAN.
   c. Gói nhiều phần cùng cỡ, mỗi phần đòi khác nhau (IB2400592848: máy diesel 8,5 kVA đòi G7, máy xăng 8,5 kVA cho G20 + đồng bộ): nay áp chung. Đề xuất: đọc riêng từng phần.
5. kingway KGD250B (trang 117): nhiên liệu đang để trống theo anh quyết 20–22/11, nên Gợi ý coi là máy dầu (51 lượt gói có nó ngoài top 30). Nay thấy chính bảng trang đó ghi "Fuel | Biogas". Đề xuất: ghi là máy khí để không lọt vào Gợi ý.
6. taylor TM25 / TM50 / TM80: công suất web ghi cao hơn cùng động cơ ở NCC khác (TM25 25 kW ↔ 20–22 kW), có thể là mức 60 Hz mà trang không ghi. TM25 đang đứng hạng 11 ở IB2500001551. Đề xuất: đưa cả ba vào "cần xác nhận" tới khi có tờ thông số ghi tần số.
7. [KHOA OK 13/12 sáng; 19 NCC bị chặn: Khoa bảo thử Edge trên máy] Khảo sát datasheet PDF / web của 367 NCC đã xong (aksa lỗi hai lần, không đọc được): ước bù được khoảng 230 nghìn ô đang trống, 128 nghìn từ PDF (69 NCC), 102 nghìn từ trang web (93 NCC). Chia 6 đợt:
   - Đợt 1: 14 NCC lớn, mỗi model một tờ PDF, 68 nghìn ô, khoảng 5,5 giờ tải (pauway, voltgent, kaihua đang làm). Đợt 2: 8 NCC dạng catalogue, 23 nghìn ô. Đợt 3: 17 NCC phải OCR, 31 nghìn ô, 37 giờ máy. Đợt 4: 30 NCC nhỏ, 5 nghìn ô. Đợt 5: 31 NCC chỉ có trang web, 83 nghìn ô. Đợt 6: 62 NCC nhỏ chỉ có web, 19 nghìn ô.
   a. Đề xuất: làm nốt 11 NCC của đợt 1, song song đợt 2 và đợt 5; đợt 3 (OCR) sau đợt 1.
   b. 19 NCC web chặn (403 / CAPTCHA: perkins, fg-wilson, cummins-inc, yanmar, deutz…). Đề xuất: bỏ qua, không lách.
8. [KHOA OK 13/12 sáng] Đọc PDF đợt 1 (pauway 460 tờ, voltgent 535, kaihua 153):
   a. Tờ PDF của model chưa có trên web (pauway 2, voltgent 1, kaihua 36): có nạp không? Đề xuất: nạp, vì là tờ chính hãng.
   b. Tờ ghi động cơ khác với web của chính hãng đó (pauway 21, voltgent 29, kaihua 70): nay không nạp. Đề xuất: nạp thành cấu hình riêng (model + động cơ), giống cách tách tổ máy theo động cơ anh đã duyệt.
   c. pauway ghi "基本功率" (công suất cơ bản) ở dòng PWSC: có coi là công suất liên tục (prime) không? Đề xuất: không, để trống, vì tờ không ghi prime.
   d. Tờ có ghi thêm thương hiệu, nơi sản xuất, loại máy, bước tải, cấp ISO 8528 mà bộ đọc chưa lấy: có thêm không? Đề xuất: có, vì HSMT hay hỏi.
9. IB2600194231: "động cơ, đầu phát và bộ điều khiển được sản xuất và bảo hành bởi một hãng duy nhất": có phải đòi đồng bộ cả ba không? Đề xuất: có. (Gần câu IB2400446772 anh chốt là không.)
10. [KHOA OK b 13/12 sáng] So mắt số đọc từ PDF với tờ gốc (kaihua 25 tờ, pauway và voltgent mỗi NCC 25 tờ): phiên soát trên cloud không được phép vào host chứa PDF (static.yybcdn.com, v6-file.globalso.com…). Mã đã kiểm mọi số khớp nguyên văn chữ trong tờ, chưa ai soát lại bằng mắt trên PDF. Chọn một:
   a. Anh mở các host đó cho môi trường cloud. 
   b. Cho điều phối tải khoảng 75 tờ PDF này về máy Windows để so (đề xuất; xong thì xoá).
   c. Chấp nhận kiểm bằng mã, không so mắt.
(Các câu khác Khoa đã trả lời 13/12 ~00:25, ghi ở sổ.)

## Cần Khoa tự làm

1. SQL R024 đã chạy: kiểm bằng một tài khoản thành viên thường (không phải superadmin).
2. Xoá tay thư mục rỗng `C:\Projects\GenSet Pro\wt-cdt-giao-dien` (lệnh xoá của điều phối bị chặn).

## Đã quyết hoãn, nhắc khi cào xong datasheet

- Bỏ trống công suất trang NCC ghi sai (Elitech EPS…SDA-3, 4 model Keypower, 2 model Depco, longkai LG22C tờ n1049).
- Quét khối lượng / kích thước / tiêu hao / tần số mọi NCC.
- Tự so số Gợi ý dùng ↔ bản chuẩn.
- Chuyển Gợi ý sang đọc bản chuẩn theo model + động cơ.

## Đã làm trong đêm

- #1519 (đọc thêm số máy trần / máy có vỏ) merge 23:25, 192732f5.
- #1520 (Gợi ý so đúng máy trần / máy có vỏ HSMT đòi) đã merge; top 30 giống hệt trước.
- #1523 (số gió hipower, teksan) đã merge; top 30 đổi 180 lượt do đầu phát hipower có thêm số gió, đúng nguồn.
- #1497 (màn Chủ đầu tư: yêu cầu kỹ thuật tự cập nhật theo Sync) đã merge, bot trên máy đã cập nhật, vẫn tắt.
- #1524 (bộ đọc koten, camda) đã merge.
- #1531 đã merge: chi tiết Tổ máy hiện bảng gốc của máy là tờ riêng; Gợi ý bấm tổ máy mở thẳng chi tiết; "Bảng gốc từ website" chỉ superadmin thấy.
- #1528 đã merge: tổ máy tách theo động cơ, 33.712 model thành 43.423 dòng.
- #1533 (chặn ô công suất đọc sai ở tờ Keypower) và #1532 (trình cào hết đi vòng link, không lấy chữ của web khác) đã merge.
- #1530 đã merge: chi tiết tổ máy hiện luôn thông số động cơ, đầu phát, bộ điều khiển đi kèm; trường trống ghi "Chưa có số". Đã mở web thật kiểm.
- #1529 và #1534 đã merge: đọc câu đồng bộ theo từng bộ phận (gồm ba gói anh chốt), động cơ và đầu phát đòi nước khác nhau thì tách riêng.
- #1540 đã merge: trình cào hỏi đúng địa chỉ trang; đang cào lại Xingguang.
- Keypower: soát lại 266 ô công suất của 133 tờ đầu, 0 sai; lượt 4 thêm 42 tờ, 0 sai; đang chạy tiếp.
- #1536 đã merge: gói nhiều cỡ máy đọc nhóm nước riêng từng cỡ (IB2500280002 15 kVA ra EU/G7).
- #1545 đã merge: tab Tổ máy gõ ô tìm nhanh hơn 3–6 lần; phần dựng chỉ mục trong worker đang làm tiếp.
- #1542 đã merge: sửa công suất động cơ longkai bị đọc thành công suất tổ máy, mã đầu phát lẫn vào động cơ ở 10 NCC; 9 tờ longkai tự mâu thuẫn rút khỏi Gợi ý.
- #1541 đã merge: OCR Keypower giữ ảnh ô công suất của mọi tờ để soát.
- #1539 đã merge: 11 NCC trước đây 0 tổ máy nay có 484 tổ máy (soát từng dòng, khớp nguồn); taylor TM704 / TM1000 / TM1250 công suất bất thường vào "cần xác nhận". #1548: kingway máy khí ra đúng tên KGD625BS / KGD2500BS.
- #1543 đã merge: 31 gói đọc đúng công suất tổ máy trong HSMT (trước lấy nhầm đầu phát hoặc để trống).
- #1500, #1504 đã merge: dữ liệu cào mới koten, zhengchi, elitech, ettes, eastern-lion. #1547: trình cào gặp 404 thì thử thêm một cách viết địa chỉ.
- Keypower: 6 / khoảng 19 lượt, 261 tờ nhận, 0 ô công suất sai.
- #1503 đã merge: dữ liệu cào mới acepow, bobig, aoke; 6 dòng động cơ CA6 của acepow bỏ trống số của bảng máy khác.
- #1549 đã merge: mở lại tab Tổ máy nhanh hơn khoảng 1–1,5 giây.
- Chạy bù Chủ đầu tư: gói có chữ yêu cầu kỹ thuật 1.181 → 1.405, còn thiếu 62 (51 gói HSMT không có tệp yêu cầu kỹ thuật); không gói nào mất dữ liệu.
- #1506, #1550 đã merge: dữ liệu cào mới powerzoo, yongcai, genlitec, jiuan; bộ đọc xingguang nhận đúng đầu phát STC-12 / STC-15.
