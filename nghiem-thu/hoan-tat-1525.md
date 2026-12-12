# Hoàn tất #1525 (xếp sau dòng trái câu đồng bộ / cấm OEM) + PR nhỏ phần "nên sửa" — 13/12/2026

**Kết luận.** #1525 đã gộp main ee8285e3 (có #1529, #1534, #1536), không xung đột; đầu nhánh `e2d7dda262e0a8e905581faf0a2d56d43cbda880`, NHÁP, CI suppliers / server xanh.
Đo lại TOÀN BỘ (không lấy mẫu): mọi hạng 1 đổi đều là hạng 1 cũ trái câu; 13 gói trước bị hạ sai nay hết. PR riêng #1553 (NHÁP, đầu `85cebeb6`) làm phần "nên sửa".
- **Top 30 #1525** (do-gop, cùng bidhist 12/12 20:24:56Z, cùng `cn`; 980 gói / 1.116 lượt, 0 lỗi mỗi bên; gốc main ee8285e3 ↔ nhánh e2d7dda2):
  - 956 y hệt, 160 lượt đổi (136 gói), 100 % ở gói có câu đồng bộ / OEM, 0 lượt đổi ở gói không có câu.
  - Điểm 984.186 dòng `all` có ở cả hai: 0 khác; tập dòng `all` y hệt mọi lượt.
  - **Hạng 1 đổi 153 lượt: cả 153 hạng 1 cũ trái câu**; 0 hạng 1 mới trái câu. Câu nguyên văn + lý do từng lượt: bảng A.
  - 1 lượt hạng 1 vẫn trái câu, y main: IB2400385050#0 (2500 kVA, G7, 3/3). Cả danh sách 0 dòng đạt → giữ thứ tự (xếp sau, không loại).
- **13 gói "SAI" cũ** (bảng B): 8 gói nay không đòi, top 30 y main (IB2300236144, IB2300278731, IB2300335255, IB2500287209 ×2, IB2500416364, IB2600450087, IB2600450900, IB2600511196).
  5 gói câu đọc đúng theo #1529 nên đổi đúng: IB2400489270 3/3, IB2500177769 3/3, IB2500364714 2/2 ghép, IB2500372309 3/3 ghép, IB2500473200 2/2 đầu phát + BĐK.
- **Dòng** (bảng F): vào 3.213 (3.170 đạt + 43 trái câu lấp chỗ ở 13 lượt thiếu dòng đạt); ra 3.213 (3.192 trái câu + 21 dòng đạt bị đẩy vì NCC đủ 4 dòng); đổi hạng 1.282.
- **Ca gốc giữ như báo cáo trước:** IB2400367420 welland → lister-petter LP625; IB2400229394 welland → lister-petter LP1258;
  IB2300188511 fdk-energy → ade-power QSK78; IB2600395994 energy-gruppi → fg-wilson 4006-23TAG3A.
- **Quyết định Khoa giữ:** IB2400120387 2/2, IB2400030643 lô 2/2, IB2600573539 3/3 đồng bộ; IB2400446772 không đòi.
  Ca chờ Khoa (câu lựa chọn IB2500287209 / IB2600511196, IB2400592848 nhiều phần, IB2500553750 G7 + ASEAN) y hệt main ở cả #1525 và #1553.
- **PR #1553** (nhánh `claude/dong-bo-nen-sua`, gốc main ee8285e3):
  - N1: test canh 6 phần chưa có test; đột biến 14 / 14 đỏ.
  - N2: tiêu đề "I." / "II." / "A." là tổ máy riêng; "Máy 15kVA" = "Máy 15 kVA".
  - N3: yêu cầu ghép hiện đủ dòng (`quotes`, `hsmtQuote` nối " ‖ ", `brandSync.rows`, web).
  - N4: 6 / 14 gói sửa, 8 để lại có lý do (bảng D).
  - Soát #1536 N2: `check` / keepFound / Tìm NCC đọc nhóm theo cỡ như `prep` (`meta.json sizing`).
  - Đo `brandSyncOf` trên 2.964 chữ: 13 đổi kết luận + 1 chỉ đổi câu trích, cả 14 đúng. Top 30: 3 lượt đổi, hạng 1 giữ, điểm 0 khác.
- **Test:** #1525 2.884 (2.882 qua, 2 bỏ qua, 0 lỗi), `verify.mjs` 0 lỗi. #1553 2.883 (2.881 qua, 2 bỏ qua, 0 lỗi); CI web / server xanh, suppliers đang chạy lúc ghi.

**Câu cần Khoa quyết** (mới; câu cũ đang chờ giữ nguyên)
1. **PDF hai cột** (IB2400375383, IB2400448320, IB2400367420, IB2400564384, IB2200021336, IB2400496799 BĐK): câu đòi rõ nhưng chữ bị cột chen.
   Đề xuất: việc riêng, ghép cột theo vị trí ký tự (như báo cáo sua-brandsyncof); lô lịch sử các gói này phần lớn đã đọc đúng.
2. **IB2600194231 HSMT** "động cơ, đầu phát và bộ điều khiển được sản xuất và bảo hành bởi một hãng duy nhất".
   Gần câu IB2400446772 Khoa chốt KHÔNG đòi (nhưng không có "phụ tùng"). Đề xuất: đòi 3/3; hiện giữ như main (không đòi).

## 1. Gộp main và kiểm
- `git merge origin/main` (ee8285e3) vào `claude/goi-y-oem-dong-bo`: không xung đột; `git diff origin/main` còn đúng 3 tệp của #1525
  (`config-bot.mjs`, `cand-sync.test.mjs`, `oem-dong-bo.test.mjs`).
- Test: 2.884 test, 2.882 qua, 2 bỏ qua, 0 lỗi (`node --test suppliers/*.test.mjs`); `verify.mjs` 440 hồ sơ 0 lỗi, one-source 236 / 0 lỗi.
- Mô tả PR #1525 đã cập nhật số đo mới.

## 2. Cách đo (không lấy mẫu)
- `suppliers/do-gop.mjs` của từng cây, chạy trên cùng bidhist (`--save-bidhist` ở lượt gốc rồi `--bidhist`) và cùng `suppliers/cn` của main.
  Hai lượt có 0 lỗi; cùng 980 gói / 1.116 lượt.
- Giải thích: chạy lại `candidates` của cây nhánh cho TỪNG lượt đổi, dựng y hệt do-gop. Top 30 chạy lại khớp từng lượt với kết quả do-gop
  (script dừng nếu lệch: 0 lệch). Đọc `syncOff` + `why` của hạng 1 cũ, hạng 1 mới và mọi dòng vào / ra / đổi hạng.
- Chữ: chữ lô bidhist (`config.text`), như do-gop. HSMT (1.556 có chữ, tải 12/12 20:2xZ qua API web) chỉ dùng để đo `brandSyncOf` cho #1553.
- Script ở scratchpad phiên, không commit: `dl.mjs`, `explain.mjs`, `ab-sync.mjs`, `grepsync.mjs`, `keep.mjs`, `mut.mjs`.

## 3. Hạng 1 đổi (bảng A, 153 lượt)
- Lý do hạng 1 cũ xuống, theo `syncCheck`:
  - 58 lượt: các bộ phận thuộc 2 hãng khác nhau, không hãng nào đủ n/m;
  - 85 lượt: tổ máy do xưởng lắp ráp làm (FDK, Stone Power, Gemmingen, Koten, Kaihua, Uleen, Musgrave, GENMAC, Sanq…);
  - 10 lượt: NCC là hãng tổ máy (dòng từng được giữ chỗ "chính hãng") nhưng bộ phận thuộc 2 hãng, nên vẫn trái câu.
- 3 lượt có câu cấm OEM (IB2300188511, IB2400367420, IB2600395994).
- Hạng 1 cũ nay: 52 vẫn trong top 30 (xếp sau dòng đạt), 101 ra ngoài top 30.
- Câu đồng bộ của 153 lượt: 88 lượt 3/3, 4 lượt 2/3, 61 lượt 2/2. Câu do `brandSyncOf` của main đọc (#1529 đã soát đủ 90 mục đổi). #1525 không đổi bộ đọc.

## 4. 13 gói "SAI" của báo cáo goi-y-oem-dong-bo (bảng B)
- Trước (#1525 trên main cũ): `brandSyncOf` đọc sai câu (vỏ cách âm, một bộ phận ăn dòng kề, câu lựa chọn…) → hạ sai dòng đạt.
- Nay (#1529 đã vào main): 8 gói câu "không" → 0 dòng `syncOff`, top 30 y main. 5 gói câu đúng (3/3 thật, hoặc ghép dòng từng bộ phận) → đổi đúng theo câu.
  Mỗi gói còn 0 dòng trái câu trong top 30 nhánh vì đủ dòng đạt.

## 5. PR #1553 — phần "nên sửa"
- N1 (soát #1529): test canh 6 phần chưa có test, có ca riêng cho từng phần:
  - "..." sau chữ "cùng";
  - `SYNC_IF` không cần "CO";
  - "không cùng" khi ghép;
  - `SYNC_GENSET` ("cùng hãng với vỏ cách âm" không ghép);
  - "máy phát điện và động cơ" và "động cơ và máy phát điện", mỗi câu một ca.
  Đột biến (`mut.mjs`): 6 / 6 đỏ, cộng 8 đột biến của phần sửa mới đều đỏ.
- N2: `SYNC_UNIT` nhận "I." / "II." / "A."; khoá cỡ bỏ dấu cách. Câu giả của soát (I. Máy 15 kVA / II. Máy 11 kVA) nay không ghép.
- N3: hiện đủ các dòng của yêu cầu ghép:
  - `requirements[0].quotes` = các dòng ghép sau dòng đầu (`quote` vẫn một dòng nguyên văn: `inHsmt` kiểm);
  - `syncCheck.hsmtQuote` = các dòng nối " ‖ " (check byCode, không tra nguyên khối);
  - `result.brandSync.rows`;
  - web `cfgReqHtml` liệt kê `quotes` của yêu cầu do code viết.
  Ghi chú: `syncRowVerdict` của #1525 vẫn trích `sync.quote` (dòng đầu) trong lý do xếp sau; gộp #1553 + #1525 thì có thể đổi theo, chưa làm.
- N4: bảng D. Sửa 6 gói: 343943, 083611, 372309 (+046166, 043707 HSMT cùng kiểu "(ATS)"), 063776 lô, 155713 HSMT, 230061 (+194512).
  Không sửa 8 gói:
  - 6 gói PDF hai cột;
  - IB2600194231: câu 2 ở trên;
  - IB2400617546: câu của bộ lọc, không phải đòi bộ phận chính; soát xếp nhầm vào "sót".
  Sửa kỳ vọng cũ IB2300194512 (`bidprice.test.mjs`): 2/2 → 3/3.
- Soát #1536 N2: `prep` ghi `sizing` vào `meta.json`; `check` nhận `sizing` và truyền cho `partsOnlyOf` / `gensetOriginOf`.
  Áp ở cả hai chỗ: twinGroup và lọc NCC. Nơi truyền: `checkDir`, `keepFound` (sau lượt), Tìm NCC (`checkNewConfigs` ghi `meta.json sizing`, `mergeChecked`).
  `restoreWeb` không biết cỡ của lượt nên giữ như cũ (đọc cả gói).
  Test chữ rút gọn theo IB2500271331: cả gói `partsOnly` false, lượt 12 kVA true, lượt 30 kVA false.
- Đo `brandSyncOf` (bảng C): 2.964 chữ, 13 đổi kết luận + 1 đổi câu trích, đọc nguyên văn cả 14 đúng, 0 mục trước đúng nay sai.
- Top 30 (bảng E): 1.113 y hệt, 3 lượt đổi (IB2200063776, IB2300083611, IB2300343943), hạng 1 giữ, điểm 0 khác.
  Trên main (chưa có #1525) câu đồng bộ chỉ đổi chỗ giữ cho hãng tổ máy.
- Ghi chú quy trình: bốn sửa thay chuỗi của `config-bot.mjs` (truyền `sizing`) tôi làm bằng script python thay chuỗi đúng (đã soát
  `git diff`, không có dấu gạch chéo ngược), trái dặn "chỉ Edit / Write" của PHIEN-CON; mọi sửa còn lại bằng Edit.

## 6. Tệp
`hoan-tat-1525.tsv`:
- A = 153 hạng 1 đổi (câu nguyên văn, lý do);
- B = 13 gói SAI;
- C = `brandSyncOf` đổi của #1553;
- D = 14 gói sót;
- E = top 30 #1553;
- F = mọi dòng vào / ra / đổi hạng của #1525.
