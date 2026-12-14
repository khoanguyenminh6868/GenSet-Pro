# Gợi ý IB2600626251 + 3 sửa (PR #1671, nháp, 14/12/2026)

Khoa 14/12 03:31Z: bấm Gợi ý lại IB2600626251 vẫn không thấy động cơ đạt tỉ số nén. 03:43Z: "ok làm cả 3".

## Nguyên nhân (đo trên main 8cc4f209, chữ HSMT thật: release hsmt-IB2600626251 tệp 02.pdf)
- Bot kéo main trước mỗi lượt Gợi ý (GenBid-Bot.ps1 Update-Repo); không xem được kết quả đã lưu.
- Mục E1 "MCCB … tương đương các hãng: Mitsubishi, Schneider, Clipsal, LS" → hãng động cơ Mitsubishi +300: 4 dòng Mitsubishi không số nén hạng 1–4.
- Chỉ 12 / 273 ứng viên có số nén đạt ≥ 19; cả 12 đều trượt điều tốc điện tử (Kubota V3300, S4S-DT) hoặc hút khí tự nhiên (4F24TIG11/12, 404D-22TAG, V3300-T): trong dữ liệu KHÔNG có động cơ đạt cả ba.

## Sửa
1. Dòng thiết bị đóng cắt / tủ điện / kể hãng thiết bị điện không tính khi dò hãng động cơ, đầu phát (SWITCHGEAR_LINE).
2. "Hút khí tự nhiên" → yêu cầu nạp khí na; nguồn tăng áp −300.
3. HSMT tỉ số nén ≥ / ≤ / khoảng: dòng số đạt + không trượt mục thông số chuẩn nào đứng trước dòng chưa rõ số (comprTier); đầu danh mục + config-prompt.md ghi luật.

## Kiểm
- Suite 3.323 (3.321 đạt, 2 bỏ qua), verify sạch, spec-norm 251/251.
- Top 30 trên 41 gói (40 gói analysis + IB2600626251 thật), main ↔ nhánh: 8 đổi thứ tự, 7 đổi tập, 3 đổi hạng nhất; 5 gói bỏ hãng đọc nhầm (4 Mitsubishi dòng CB, 1 "MAN" phím OFF-AUTO-MAN).
- IB2600626251: trước RDC4-N1 / S4SDTZ3DT61SD / S4S-DT65SAG / S4K-D65SAG (Mitsubishi); sau 4BTAA3.3-G14 | ade-power, 4DX21-53D | acepow, 4M06G8D0/S | welland.

## Trạng thái
- Đã merge 14/12/2026, squash aad602d8 (Khoa "merge đi. làm 2,3").

## Đề xuất bước AI (Khoa chọn mục 2 và 3, làm ở ai-chon-dat-het)
- AI đã nhận hsmt.txt + "lý do xếp" từng ứng viên; thêm bảng đối chiếu: mỗi yêu cầu bắt buộc HSMT × mỗi ứng viên đạt / không đạt / cần xác nhận.
- Luật cứng trong config-prompt.md: chọn dòng không có mục "không đạt" trước; chọn dòng "cần xác nhận" mục bắt buộc phải ghi rõ ở gaps.
- Khi không dòng nào đạt mọi mục bắt buộc: ghi một câu nói rõ, để Tìm NCC / tìm trên mạng (PR C) tìm thêm.
