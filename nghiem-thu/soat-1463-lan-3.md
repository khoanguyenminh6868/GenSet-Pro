ĐẠT — soát độc lập lần 3 PR nháp #1463 (`claude/codex-sua-d-tan-so-50`), SHA đã soát **21ccea75f216c5adcf7d8af125147395a8cdd977** (gốc main 30ac73b5, như lần 2)

Phiên soát độc lập, 12/12/2026. Không sửa PR, không merge. Bản sửa N1 do điều phối viết; phiên này không viết mã.
Quyết định Khoa 10/12: gói không nêu tần số = 50 Hz; máy 60 Hz không bị loại, chỉ xếp sau.

## Kết luận: **ĐẠT**. N1 của lần 2 đã sửa, không có tác động ngoài phạm vi
| Mục | Kết quả |
|---|---|
| 1. Diff 2478903f..21ccea75 | Đúng một dòng mã: `silent60 = freqSilent && (hzOfRow(u) \|\| hzOfName(u) \|\| hzOfCode(e)) === 60`, thêm 1 test. Ô / tốc độ của chính dòng đứng trước mã, giống thứ tự của `freqVerdict`. Nhánh không gộp thêm main (gốc vẫn 30ac73b5) ⇒ dùng lại kết quả main của lần 2 |
| 2. do-gop 21ccea75 (995 lượt, cùng bidhist 1.623 doc, 0 lỗi) | So với 2478903f: **27 lượt đổi top**, cả 27 thuộc nhóm không nêu tần số; gói nêu tần số và 6 gói 50 Hz: 0 lượt đổi. 27 lượt này đúng bằng tập lượt có dòng mã "/6" trong top của 2478903f (không thừa, không thiếu). **28 dòng ra đều là dòng mã "/6"** (longkai-power) xuống sau; 28 dòng vào đều không phải 60 Hz; 0 dòng 60 Hz vào |
| Điểm / `all` / `dropped` | So với 2478903f: 0 lượt khác ở mọi lượt. So với main (ngoài 6 gói): 0 khác, **0 dòng âm mới** |
| Thứ tự | Top 21ccea75 ở 134 lượt không nêu: **0 dòng 60 Hz (gồm cả theo mã) đứng trước dòng không-60**; 0 dòng mã "/6" nào chưa xếp sau. Chạy lại 134 lượt như gói ghi "50 Hz": cả 16.381 dòng mà luật 50 Hz có sẵn loại nay đều là `silent60` (lần 2: thiếu 1.519 dòng mã "/6"). Tổng `silent60` trong `all`: 22.416 → 23.935 (+1.519, đúng số dòng mã "/6" không ghi Hz) |
| So với main | 127 lượt đổi top (123 không nêu + 4 trong 6 gói), giống lần 2 về tập lượt; chỉ khác nội dung ở 27 lượt trên |
| Cấu hình ghép | Tập dòng đủ điều kiện ghép (`ok`) không đổi ở cả 140 lượt. Kết quả ghép chỉ đổi ở 1 lượt: IB2400470041#0, 20M33G2200/6 (60 Hz theo mã) rời, 12M55G2550/5 vào |
| 3. Mã "/6" mà ô của chính dòng ghi 50 Hz / 1500 v/p | **0 dòng bị xếp sau**. Nhưng ở 134 lượt không nêu, dữ liệu không có dòng "/6" nào ghi 50 Hz: 910 dòng ghi 60 Hz, 1.519 dòng không ghi. Kết quả 0 này có được nhờ thứ tự `hzOfRow` trước `hzOfCode`; dữ liệu thật chưa thử được ca này. Test mới chỉ thử đuôi "/5", chưa có ca "/6" + ô 50 Hz (chỉ là lưu ý, không chặn) |
| 4. Test, CI | 21ccea75: `node --test suppliers/*.test.mjs` cho 2.663 test, 2.661 đạt, 0 lỗi (2 bỏ qua). Test mới chạy trên 2478903f thì đỏ vì AssertionError (`c-none` ≠ `a-code`), 5 test kia xanh. CI đầu 21ccea75: `suppliers`, `server`, Vercel đều xanh; Supabase bỏ qua |

## Câu cần Khoa quyết: không

## Chi tiết
- Cách đo giống lần 2: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây 21ccea75> <cây>/suppliers/cn <out> --bidhist <bản lần 2>` chạy 773 s, RAM đỉnh 3.029 MB. Đo phụ (script tạm, không commit) trên 140 lượt cho top / `all` / `dropped` kèm tần số từng dòng, cờ `silent60` và `composeConfigs`. Thêm một lần chạy 134 lượt với `freq: 50` để đối chiếu với luật 50 Hz.
- Còn từ lần 2, PR không đổi phần này: IB2600321165 / IB2200028736 (máy phát chính đầu máy: "1800 vòng/phút", tần số kích từ 150 Hz) vẫn coi là không nêu. IB2600603983 không có `config.text` trong bidhist.
- `soat-1463-lan-3.tsv`: mọi dòng ra / vào / đổi hạng của 27 lượt (2478903f ↔ 21ccea75) và 1 lượt ghép đổi. Chỉ có số thông báo, khoá dòng NCC, điểm và tần số; không có chữ HSMT.
