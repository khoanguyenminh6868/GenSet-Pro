# perkins-87: nạp 87 tờ perkins.com (bản TẠM, 14/12/2026 18:40 UTC)

**Kết luận tạm: dữ liệu đã nạp xong, CHƯA sẵn sàng merge vì chưa có số top 30.** PR nháp #1696, đầu nhánh `5c05463f0`
(đã gộp main `3be7163e6`, có #1697, #1705, #1686).

| Việc | Kết quả | Đo trên |
|---|---|---|
| Nạp tờ | 87 tờ → 151 bảng (55 tờ mới n1070–1124, 32 tờ đã có được bổ sung) | |
| CI | 4 đạt, 0 trượt | `ec74f5307`; `5c05463f0` chưa xem |
| `verify` | 438 bản ghi, 0 lỗi | trước khi gộp main; đang chạy lại |
| spec-diff | Perkins 278 → 278 theo nội dung, 0 mất, 0 thêm; đảo vai 0 | trước khi gộp main lần này |
| Cờ tờ hãng | 63 dòng đổi cờ, toàn Perkins; hãng khác 0 | trước khi gộp main lần này |
| Top 30 | **CHƯA CÓ** | phiên cloud đo, gốc `3be7163e6` ↔ nhánh `5c05463f0` |

- Lượt đo trước dừng ở 432 / 992 gói của bên gốc, bỏ vì main đổi. Không có số nào dùng được từ lượt đó.
- Câu chờ Khoa: không có câu nào chặn. Một câu không chặn ở `cau-hoi/perkins-87.md` (tờ 5006A, 5006AC, 5008A, 5008AC có dấu chìm "Provisional").

## Thay đổi mã ngoài phần nạp dữ liệu
- `modelFacts` (`config-bot.mjs`): dòng trùng nguyên văn giữa tờ chung và tờ riêng một mã thì giữ bản có cờ tờ hãng. Trước đó
  4016-61TRG, 1106D-E70TAG2–5, 5012AC… mất cờ nên luật "tờ hãng thắng" không áp.
- `freq-maker-one.test.mjs`: bỏ 2206D-E13TAG3 khỏi danh sách một tần số (nay có tờ riêng); khoá thêm bảng riêng của từng mã.

## Tờ perkins.com lệch số nhà cung cấp (206 dòng, đủ ở `perkins-87.tsv`)
Số NCC giữ nguyên. Tỉ số nén 57 dòng, nòng × hành trình 51, dung tích 49 (20 dòng chỉ khác làm tròn), công suất NCC 10, công suất net ↔
Power Selector 39 (phần lớn do Selector chỉ in một tần số).

| Mã | Tờ perkins.com | NCC ghi |
|---|---|---|
| 4012-46 TAG2A / TAG3A / TWG2A / TWG3A | 12,8 | 13 / 13,1 / 13,6 |
| 4008-30TAG3 | 12,8 | 13 |
| 4016-61TRG | 13 | 13,6 |
| 1106A-70TAG2 | 18,2 | 9 NCC ghi 16, 9 NCC khác khớp tờ |
| 1104D-44TG2 | 18,2 | 19,3 |
| 2506D-E15TAG2 | 16 | 17 |
| 2206D-E13TAG3 | 16,3 | 15,8 (pauway) |
| 2806A-E18TAG2, 2806C-TAG1A | 14,5 | 16 (voltgent) |

## Tờ mới lệch tờ hãng đã có
- [1036] (bản dbg.co.th, 4012-46): dầu 177,6 ↔ 157,5; nước 216 / 198 ↔ 223. Theo tờ mới, bỏ hai dòng cũ.
- [1018] 2806A-E18TTAG4, net kW: 596 / 655 / 693 / 766 ↔ 595 / 657 / 675 / 748.
- [1019] 2806A-E18TTAG5, net kW: 646 / 714 / 693 / 766 ↔ 648 / 716 / 675 / 748.
- [1027] 403D-15G: 13,3 ↔ 13,2. [1029] 404D-22TG: 24,3 / 26,7 / 28,8 / 31,7 ↔ 24,9 / 27,4 / 29,6 / 32,6. Bảng cũ còn giữ.

## Lỗi in ngay trên tờ
- 4012-46TAG2A, 1500 v/p, standby in "1359 (1870)". 4012-46TAG in 2979 in³. 4006-23TAG4 gross 845.
- hp sai: 2206A-TAG6 (468), 2806A TTAG4 / 5 / 7 (905). kVA / kWe in đảo: 1104D-E44TG1, 1104C-44G1.
- 1204J / 1206J: tỉ lệ kWe / net thấp. 5006A, 5006AC, 5008A, 5008AC: dấu chìm "Provisional".

## Top 30
CHƯA CÓ. Khi có sẽ ghi mọi dòng vào / ra và mọi dòng bị loại hoặc mở loại vì tỉ số nén. Cần để ý: tờ 12,8 đứng cạnh NCC ghi 13 / 13,6 thành
nguồn mâu thuẫn, mà `candidates` chỉ loại khi mọi nguồn cùng một số, nên có thể MỞ loại chứ không chỉ loại thêm.

## Việc lân cận, không sửa trong PR này
- `web/catalog.js` đang bỏ ô nén 16,3:1 của lees LSP450S3-E và mpmc MPL400(S)-2 (2206D-E13TAG3); nay số đó trùng tờ hãng.
- "12 / 16 60° vee" chưa đọc thành số xi lanh.
