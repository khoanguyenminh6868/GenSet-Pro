# Gợi ý cấu hình: câu cấm tổ máy lắp ráp OEM + đồng bộ thương hiệu trong `candidates` (12/12/2026)

**Kết luận.** PR #1525 (NHÁP, đầu `f3fdfdb5f8b65eb9b98192e3d0e94474c624a6c2`, đã gộp main daf090a0; mã đo `27308b729fce390bfc759571e07477e98cc92bc8`):
`candidates` đọc câu cấm OEM (`oemBanOf`) và chấm từng dòng theo câu đồng bộ bằng CHÍNH `syncCheck` của bước chấm; dòng trái câu
xếp sau mọi dòng khác, KHÔNG loại (danh sách không rỗng, ghi rõ trái câu nào). Không tạo luật mới về đồng bộ: dùng nguyên luật Khoa đã duyệt.
- **Vì sao trước đó không đọc:** `brandSyncOf` (#424, 06/11) ĐÃ đọc câu 3/3 của IB2400229394 / IB2400367420. Nhưng `candidates` chỉ dùng
  nó để GIỮ 6 chỗ cho dòng hãng tổ máy (#543 66e65f0b, 12/11: "gói không đòi đồng bộ: không đổi"), không hạ dòng xưởng lắp ráp; `syncCheck`
  (#424, #427 4bb88164) chỉ chạy ở `check` SAU khi agent chọn từ top 30. Ở hai gói G7 này không NCC nào là hãng tổ máy đủ cỡ → không có
  chỗ giữ → welland (điểm cao nhất) hạng 1. Câu "tổ máy lắp ráp OEM không được chấp nhận": KHÔNG mã nào đọc (chữ OEM chỉ ở `SPEC_TOPICS` #425,
  kiểm agent không bỏ mục); cả 3 gói có câu cấm đều có câu đồng bộ 3/3 trong cùng câu.
- **Khảo sát bộ đo (903 gói):** đồng bộ đọc được 114 gói; cấm OEM 3 gói (IB2300188511, IB2400367420, IB2600395994; quét 1.215 doc, không nhận
  nhầm câu "chứng nhận OEM" IB2400389856 / "thương hiệu OEM" IB2600511162). `brandSyncOf` SÓT 18 gói (6 chữ chặn ATS / bồn ở dòng kề,
  4 chữ chặn ngay trong câu, 2 "cùng 01 thương hiệu", 6 mỗi bộ phận một dòng — loại này theo luật 18/11 là không đòi).
- **Top 30** (do-gop, cùng bidhist 13:58:34Z, 1.027 lượt, 0 lỗi mỗi bên; gốc e17f3b17 ↔ nhánh 27308b72): 894 y hệt, 133 đổi (113 gói) — 100 % ở gói
  có câu; 0 lượt đổi ở gói không có câu; điểm mọi dòng của mọi `all` y hệt. Dòng vào 2.726 / ra 2.726 / đổi hạng 1.041, giải thích hết (dưới).
  Hạng 1 đổi 129 lượt; 0 lượt có hạng 1 mới là dòng trái câu.
- Ca thật: IB2400367420 welland ×3 → lister-petter LP625 (cần xác nhận); IB2400229394 welland → lister-petter LP1258 (welland hạng 3, trái câu);
  IB2300188511 fdk-energy → ade-power QSK78 + Stamford + PowerCommand (3 bộ phận họ Cummins, NCC phân phối: cần xác nhận); IB2600395994
  energy-gruppi (Perkins + ECO43) → fg-wilson 4006-23TAG3A.
- Test: `node --test suppliers/*.test.mjs` 2.765 đạt / 0 lỗi (27308b72), sau gộp main 2.793 đạt / 0 lỗi (f3fdfdb5); `verify.mjs` 0 lỗi; test mới đỏ trên main. CI suppliers XANH trên f3fdfdb5.

**Câu cần Khoa quyết**
1. `brandSyncOf` đọc SAI 13 / DƯ 5 / NGHI 9 trong 113 gói đổi (bảng A của `.tsv`): câu vỏ cách âm, câu một bộ phận ghép dòng kề, "một trong bốn
   tổ hợp", IB2500416364 (Khoa 18/11 đã chốt không đòi, nay đọc đầu phát + BĐK). PR này làm lỗi đó tác động thêm lên top 30 (trước chỉ ở `check`).
   Đề xuất: PR riêng sửa `brandSyncOf` (cửa sổ dòng kề, chữ chặn ATS trong câu, "cùng 01", câu lựa chọn) đo trên mọi HSMT như suppliers/CLAUDE.md
   dặn, MERGE TRƯỚC PR này; hoặc merge PR này ngay (cùng cách chấm với `check` đang chạy) nếu Khoa chấp nhận 13 gói sai tạm thời.
2. Mỗi bộ phận một dòng ("Động cơ: cùng thương hiệu với hãng sản xuất tổ máy" + "Đầu phát: …", 6 gói): luật 18/11 tính TỪNG câu nên không đòi;
   nhưng `brandSyncOf` lại ghép dòng kề ở một số gói khác. Đề xuất: GHÉP các dòng từng bộ phận của cùng tổ máy thành một yêu cầu (đúng ý HSMT).
3. Dòng của hãng ĐỘNG CƠ (lister-petter, role engine_maker, dòng LP… không đầu phát / BĐK; `familyOf` không có họ "Lister Petter") lên hạng 1 ở
   IB2400367420 / IB2400229394 với "cần xác nhận". Đề xuất: giữ (không đoán Lister không làm đầu phát); thêm họ hãng nếu Khoa muốn chấm được.

## 1. Luật trước khi sửa (mã + git log)
- `web/bidprice.js brandSyncOf` (#424 1eef5dc8, 06/11; sửa 18/11 theo Khoa): đọc `SYNC_N` ("đồng bộ 02 trong 03") và `SYNC_SAME` ("cùng (một) hãng /
  thương hiệu / nhãn hiệu / nhà sản xuất", "bởi một nhà sản xuất", "đồng bộ thương hiệu"); bỏ câu có `SYNC_NOT` (ATS, đấu nối, bồn, phụ tùng, sạc…)
  trong ±60 ký tự; cửa sổ là dòng i-1..i+3 GHÉP lại; bộ phận lấy theo `syncListParts` (cắt ở "," ";"), < 2 bộ phận thì không đòi.
- `candidates` (#543): `sync` → why "tổ máy của chính hãng" + giữ `SYNC_ROWS` = 6 chỗ, `SYNC_PER_SUPPLIER` = 2 cho dòng `gensetMakerOf`; không gì khác.
- `check` → `syncCheck` (#424, #427): met / not_met / unclear theo họ hãng (supplier-family.mjs), xưởng lắp ráp tối đa 1 bộ phận.
- Sót: (a) `SYNC_NOT` xét cửa sổ ±60 ký tự trên chữ đã GHÉP dòng kề → câu đúng bị chặn bởi "Kết nối ATS" / "bồn chứa dầu" của dòng sau
  (IB2300035759, IB2400044943, IB2400317224, IB2500008885, IB2500360231, IB2500381511); (b) chữ chặn ngay trong câu ("…, vỏ chống ồn, ATS do cùng
  một nhà sản xuất": IB2200021336, IB2300046166, IB2400043707; IB2400446772 "thiết kế và bảo hành bởi 1 nhà sản xuất" — nghi); (c) "cùng 1 / 01
  thương hiệu" (IB2400155713, IB2400496799); (d) mỗi bộ phận một dòng (IB2200016199, IB2200069368, IB2200093803, IB2400099464, IB2500314001, IB2600194231).
  Câu nguyên văn: bảng A của `goi-y-oem-dong-bo.tsv`. PR này KHÔNG sửa `brandSyncOf` (đụng Gợi ý giá + `check`; câu 1).

## 2. Sửa (config-bot.mjs)
- `oemBanOf(text)` → `{ quote, clause }`; `hintsOf` thêm `oemBan` chỉ khi có (gói khác: hints y hệt).
- `syncRowVerdict(sync, oem, { e, a, s, ctl, altAsk })`: hãng động cơ / đầu phát (catalog; `altAsk` → chưa rõ) / BĐK (chỉ khi dòng ghi đúng một hãng);
  hãng tổ máy = `gensetMakerOf(hồ sơ)`; NCC phân phối không là hãng. Hồ sơ mang tên hãng mà `gensetMakerOf` không nhận (NCC TQ "Fujian Cummins…")
  → cần xác nhận (không coi là xưởng lắp ráp: không đoán theo tên). OEM: off khi hãng động cơ rõ và NCC không phải hãng đó.
- `late` = (syncOff 2) + (60 Hz 1); dòng off không vào chỗ giữ đồng bộ, 12 chỗ hãng TQ, chỗ mỗi hãng G7; lượt lấp chung lấy dòng không off trước,
  kể cả vượt trần hãng (đo lần 1: 14 lượt dòng đạt bị trần hãng chặn trong khi dòng off hãng khác vào — đã sửa, test `oem-dong-bo` ca 6 đỏ trên bản trước).

## 3. Giải thích mọi dòng đổi (bảng B, C của `.tsv`)
- Điểm: 0 dòng đổi điểm ở mọi `all` → mọi thay đổi do thứ tự / chỗ giữ.
- ra 2.726: 2.707 là dòng trái câu (xếp sau, bị dòng không trái câu đẩy ra); 19 không trái câu: NCC đã đủ 4 dòng (PER_SUPPLIER) bằng dòng xếp trên.
- vào 2.726: 2.665 dòng không trái câu (lên thay); 61 dòng trái câu ở 15 lượt không đủ 30 dòng không trái câu (lấp chỗ, đứng cuối).
- đổi hạng 1.041: 451 không trái câu (dời vì dòng vào / ra phía trên), 590 trái câu (dời xuống sau dòng không trái câu).
- Soát "còn dòng không trái câu ngoài top khi top có dòng trái câu": 4 lượt báo, cả 4 là dòng trùng khoá chọn (NCC + động cơ + đầu phát) với dòng đã ở top → 0.

## 4. Tệp
`goi-y-oem-dong-bo.tsv`: A = mọi gói có câu (đọc / sót + lý do + câu nguyên văn + đánh giá tay ĐÚNG / SAI / DƯ / NGHI ở gói đổi); B = 133 lượt đổi;
C = mọi dòng vào / ra / đổi hạng kèm syncOff + lý do. Script ở scratchpad phiên (không commit): survey, classify, cmp, explain, why, oemscan.
