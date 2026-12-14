# Chấm 7 mục thông số chuẩn ở bước chọn ứng viên + độ ồn tổ máy (PR #1670, ĐÃ MERGE 14/12, 8cc4f209)

Khoa 14/12: "Làm hết đi. và thêm độ ồn vào datasheet chuẩn, nhưng khoan hãy tính điểm độ ồn".

## Luật
- Mục: điều tốc (+40), tỉ số nén (+60, cả "=" và "≥"), cấp cách điện (+30), IP đầu phát (+20), kích từ PMG / AREP (+30), tăng áp (+20), AVR ±% (+30).
- Có nguồn đạt, không nguồn trái: cộng điểm trên. Mọi nguồn không đạt: −300, KHÔNG loại dòng. Không dữ liệu / nguồn khác nhau: 0, ghi "cần xác nhận: …".
- Tỉ số nén ≥ không đạt vẫn giữ −600 / loại như cũ.
- Cờ GENBID_SPEC_POINTS=0 tắt. Độ ồn KHÔNG chấm.

## Độ ồn
- Trường genset.noise đã có (773 model trên main) → 777: jet-power +4 (72/74 dB(A) @7m); baudouin 6M31G825/5 117.6 (độ ồn động cơ) → 101.4 dB(A) tổ máy.
- Còn hở: trang KV một tổ máy của mpmc-powertech, elitech, vpower-hk, camda, lister-petter, naipute… không ra bản ghi tổ máy nào (mất cả kích thước, tiêu hao, độ ồn). Việc riêng.

## Kiểm
- node --test suppliers/*.test.mjs: 3.320 test, 2 lỗi lượt đầu (spec-readers closure, snapshot std-truoc-bat +60 cho 6LTAA89G2) đã sửa, chạy lại đạt.
- verify.mjs sạch; spec-norm 251/251; spec-diff 5 bản ghi đổi (chỉ noise), 0 đổi vai.

## Gợi ý mini top 30 (41 gói, chữ kỹ thuật trong analysis.json, std tắt, cờ 0 ↔ bật)
- Đổi thứ tự 28, đổi tập 27, đổi hạng nhất 10.
- IB2600626251 (chữ HSMT dựng lại: 40 kVA, nén ≥ 19:1, điều tốc điện tử): trước V3300T | wintpower; sau 1. 1103A-33G | gfe-power [331] nén 19.25 / 19.3 đạt, điều tốc cần xác nhận; 2. 4DX21-53D-HMS20W | acepow [277]; 3. 4F24TIG11 | voltgent [269] cả hai đạt. 8 dòng mới vào top 30.
- Lưu ý: kích từ phần lớn chỉ ghi "Brushless" → đa số "cần xác nhận". Điều tốc / tăng áp đọc từ fact, chưa từ bản chuẩn. Sau merge Khoa bấm Gợi ý lại.
