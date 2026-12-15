# Đợt 6 — bộ đọc cho trang NCC đổi bố cục (phiên con web-dot-6-bo-cuc, 14/12/2026 UTC)

**Cập nhật 15/12 (Khoa duyệt C1–C4):** #1701 đầu **604adaa2**: C1 xong — bỏ nguồn + tệp + bảng weichai-hm n120 / n121 (12 bản ghi lệch
cột, liệt kê ở `web-dot-6-supermaly-61.tsv` dòng "C1 bỏ"); mọi mã cũ có đúng vai ở n334 / n335 (test). C2 giữ astra 300/375. C3 + C4:
PR nháp **#1720** (chồng trên #1701, đầu 6e694176): bộ đọc mở cho 59 / 61 trang supermaly (n181 / n182 chưa: bất biến diesel ↔ khí, câu
C5); tổ máy liên quan không nhận hãng tên trang (64 bản ghi đổi hãng → trống); +28 bản ghi, 0 mất, 0 ô số mất; 869 / 869 nguyên văn; bỏ
riêng 4 ô mâu thuẫn mọi nguồn + bản ghi n128 tên tổ máy sai; verify 0 lỗi, test 3.407 / 0 lỗi, quality đạt, tab-to-may-so 0 lệch.
Top 30: đo một lần cho #1701 (+ #1720) sau khi #1666 / #1667 merge (chỉ dẫn điều phối). Câu mới: `cau-hoi/web-dot-6-supermaly-61.md` (C5, C6).
**Top 30 cả chuỗi ↔ main (15/12, sau #1666 / #1667 vào main):** gốc main ee30311a ↔ #1732 b50ef276 (gồm #1701 ba6405e3, #1720 d12df0d7),
bidhist 15/12 04:33Z, 1.129 lượt: **54 lượt đổi tập** (+45 chỉ đổi thứ tự). Mọi dòng có lý do (`web-dot-6-bo-cuc-top30.tsv`): 14 ra = bản ghi
lệch cột C1 đã bỏ; 86 ra bị đẩy / 36 vào lấp chỗ (điểm không đổi); ~67 vào vì điểm TĂNG ở NCC khác (acepow-fuan 65…) do thông số chuẩn của model
đầu phát UC274C / UC224E / UC274K / BC184H / HC534FS / HC534C nhận ô vreg / freg / compr… từ bản ghi đầu phát supermaly → câu **C7** (chặn #1720,
`cau-hoi/web-dot-6-bo-cuc-top30.md`). Chưa thử từng trường để biết đúng trường nào cho +33 điểm.
**Cập nhật 15/12 (Khoa đáp C5 / C6):** C5 trong #1720 (d54c0b53): bất biến nhiên liệu chỉ áp ĐỘNG CƠ, mở n181 / n182 (+4 bản ghi). C6: PR nháp
**#1732** (chồng trên #1720, đầu 1dfb3bc4): "Power:" sau "Model:" của động cơ / đầu phát supermaly không làm công suất tổ máy — 19 bản ghi bỏ công
suất sai (`web-dot-6-supermaly-cong-suat.tsv`), 0 khác đổi; verify 0 lỗi, test 3.410 / 0 lỗi, quality đạt, tab-to-may-so 0 lệch.

**Kết luận.** Trong 28 trang mà #1666 / #1667 "giữ bản cũ" (6 NCC), chỉ **supermaly** thật sự đổi bố cục (khối tổ máy chính nay hai
cặp "nhãn：giá trị" một hàng) → viết bộ đọc riêng `PAIR_LABEL_ROWS`. **16 trang không đổi bố cục**: bảng mới trùng NGUYÊN DÒNG bảng cũ
(weichai-power 13 trang, jlmech n104) — cờ "mất dữ liệu" là do lượt cào đánh số lại + xoá tệp nguồn của trang trùng. Ở weichai-heavy-machinery
n120 / n121 (và weichai-power n115) chính **bản CŨ lệch cột**, bản mới thẳng. astra n145: NCC **đổi số** → giữ cũ, liệt kê.

| | |
|---|---|
| PR | **#1701** nháp, nhánh `feat/web-dot-6-bo-cuc-moi`, đầu a4e72da0, **xếp chồng trên #1667** (base `web-dot-6/p2` = #1666 + #1667) |
| Bản ghi (mọi NCC) | 85.479 → 85.549: **0 đổi, 0 mất, +70** (supermaly 60, weichai-heavy-machinery 8, welland-power 2); 0 ô mất; đảo vai 0 → 0 |
| Kiểm chữ | 568 / 568 giá trị thêm có nguyên văn trong bảng + tệp nguồn của đúng trang (script riêng) |
| verify / test | verify 0 lỗi; `node --test suppliers/*.test.mjs` 3.365 qua / 0 lỗi; quality --check đạt; tab-to-may-so 0 lệch; CI a4e72da0 xanh |
| Top 30 | 1.129 lượt, bidhist tải 14/12 15:20Z: **0 lượt đổi** (sau khi bỏ riêng 1 ô nén DP126LB; trước đó 7 lượt đổi, đều do ô này) |

Từng trang (28 dòng, đủ số dòng / bản ghi / ô): `web-dot-6-bo-cuc.tsv`.

- **supermaly n101–n106**: bộ đọc mới đọc lại tổ máy chính của trang (SC700GFK, SW275GFK, SS350GFS, SN400GFK, SY500GFS, SW500GFS) với
  MỌI ô cũ trừ **độ ồn** (trang mới không in "Noise(LP1m)") → theo brief "thiếu ô thì giữ ô cũ, thêm ô mới": trang cũ giữ nguyên, bản cào
  13/12 thêm làm nguồn **n200–n205** (cùng URL). Ô thêm: tỉ số nén, ổn áp / ổn tần, và ô của tổ máy liên quan. n107: 0 bản ghi cả hai bản.
- **Ô bỏ riêng (1)**: supermaly n203 DP126LB tỉ số nén "15.75:1" (trang SN400GFK chép số của trang SC13G420D2) ↔ 17.2:1 của aosif,
  depco-power, keypower, mpmc-powertech, powerzoo (powerpack 17,2 : 1); làm đổi 7 lượt top 30 → bỏ riêng như `WEB_DOT6_DROPSPEC` (#1666).
- **weichai-heavy-machinery n120 / n121**: bản cũ 6 + 6 bản ghi RÁC (động cơ "WPGC2000B3" = mã tổ máy, đầu phát "6WH25LD1800-1" = mã
  động cơ); bản mới thẳng cột → thêm **n334 / n335** (8 động cơ 6WH25LD / 8WH25LD đúng ô, dung tích 97 / 129.5 L). Bản cũ CHƯA bỏ (câu C1).
- **welland-power n104**: thay bằng bản cào 13/12 (chỉ thêm 1 dòng 53WC1675B01, KTA50GS8 / LSA50.2L8, ESP 1650 kVA; không ô cũ nào mất).
  n101 / n102 giữ cũ: bản mới để TRỐNG ESP 846 của 53WP0850A02.
- **astra-fuan n145** (AS375W / WP12D353E200): "Standby Power (kW/kVA) | 300/375" (28/10) ↔ "| 275/344" (13/12) — giữ cũ (câu C2).

**Câu chờ Khoa** (đủ ở `cau-hoi/web-dot-6-bo-cuc.md`): C1 bỏ bảng lệch cột cũ weichai-hm n120 / n121 (đề xuất: bỏ); C2 astra n145 số
standby đổi (đề xuất: giữ cũ tới khi có tờ hãng); C3 mở bộ đọc supermaly cho 61 trang cùng bố cục của #1667 (đề xuất: có, PR riêng, đo top 30); C4 hãng "tên trang" supermaly
gắn cho tổ máy liên quan (có từ trước; đề xuất: sửa ở việc riêng).

## Cách làm

1. Ghép trang cũ ↔ mới theo `urlKey` (crawl-specs.mjs): weichai-power ← `thu-cao/dot6-g2`, jlmech ← g3, astra ← g4, weichai-hm ← g7,
   supermaly + welland ← g9. Không cào lại. 28 / 28 trang có bản mới cùng URL. weichai-power (n326–n338, n143) và jlmech (n139): lượt cào
   KHÔNG lưu tệp nguồn (bảng trùng trang khác), chỉ có bảng ở `specs/`.
2. So bảng (dòng mất / thêm) và bản ghi: thay bảng của trang n bằng bảng mới (giữ n), chạy `fromSupplier`, so từng ô theo
   loại | model | tổ máy (script tạm ở scratchpad, không commit).
3. Bộ đọc: `PAIR_LABEL_ROWS` (web/catalog.js, trước `readSupplier`): hàng có HAI ô, mỗi ô dạng "nhãn[:：]giá trị", đọc thành hai hàng
   (cặp trái trước); CHỈ NCC + n liệt kê (supermaly n200–n205). Không nới luật chung: NCC khác / n khác đọc như cũ.
4. Áp dữ liệu: thêm nguồn + bảng ở CUỐI `sources` / `specTables` (cn/ và specs/), không chạy `merge-specs` (bẫy đã biết: đảo nguồn, bỏ n1005
   weichai-power); welland n104 thay tại chỗ.
5. Kiểm: `spec-diff.mjs git:HEAD .` (gốc = đầu #1667 1d9b29ce) + script so đa tập nội dung riêng (NCC | n | loại | model | tổ máy | dòng | ô);
   kiểm chữ từng giá trị; ô nén / dung tích / xi lanh / đường kính mới so mọi NCC khác (chỉ DP126LB mâu thuẫn); verify; test đầy đủ;
   quality --check; tab-to-may-so.
6. Top 30: `do-gop.mjs`, gốc = worktree đầu #1667 (1d9b29ce, cn của nó), nhánh = a4e72da0 (cn của nó), CHUNG bidhist tải 14/12 15:20Z
   (990 gói, 1.129 lượt, lưu ngoài repo). Lượt 1 (4f537c75): 7 lượt đổi tập, mọi dòng vào / ra quanh DP126LB (supermaly / keypower / rcg / sr-genset
   / long-gen / kaihua ra; jet-power / rise-power / bobig / yunding / tecgen / uleengen vào) — đúng ô nén mới. Lượt 2 (a4e72da0): 0 / 1.129.

## Test

`suppliers/web-dot-6-bo-cuc.test.mjs` (8): dòng mẫu nguyên văn tệp n200; hàng hai cặp đọc ra SC700GFK đủ ô; **ca âm**: NCC khác, supermaly
n108 (ngoài danh sách), hàng mà một ô không phải "nhãn：giá trị" → như cũ; n200–n205 cùng URL + cùng số với bản cũ (trừ noise); ô nén n203 bỏ
riêng; weichai-hm n334 mã động cơ đúng cột; welland n104 thêm 53WC1675B01. `welland-cot-esp`: 594 → 596 bản ghi (ghi lý do).

## Bẫy (đã ghi vào suppliers/CLAUDE.md)

- Cờ "giữ bản cũ tự động" của #1666 / #1667 không có nghĩa trang đổi bố cục: so bảng theo `urlKey` trước.
- Luật "bản mới mất ô cũ → giữ cũ" giữ cả bản ghi SAI khi bản cũ lệch cột (weichai-hm n120 / n121, weichai-power n115).
- Bản ghi supermaly sau bộ đọc mang hàng ĐÃ TÁCH trong `lines.rows`: ngoại lệ theo dòng phải ghi hàng tách ("| Compression ratio：15.75:1").
- Trang supermaly có một tổ máy (một dòng "Genset Model") thì "Model:" trần không đọc (bareModel cần ≥ 2 khối).
- Hãng "tên trang" supermaly gắn cả cho tổ máy liên quan (n104 / n203: SDEC cho WP13D385E200, WP2.3D25E200…): CÓ TỪ TRƯỚC, bản ghi mới n203
  lặp y bản cũ n104; chưa sửa (ngoài phạm vi).
- Hai số n cùng URL (n101 ↔ n200…, n120 ↔ n334): lượt ghép cào sau theo `urlKey` phải xử lý cả hai.

## Không làm / còn lại

- weichai-power n115: bản mới thẳng cột nhưng lượt cào không lưu tệp nguồn (trùng n233 của #1666, cùng model và số) → không thay.
- 61 trang supermaly khác của #1667 cùng bố cục hai cột (59 / 61 trang hiện không ra bản ghi cho tổ máy chính của trang): chưa liệt kê (C3).
- Không gửi tin về phiên điều phối (brief: bị chặn).
