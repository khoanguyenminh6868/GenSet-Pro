# Sửa 18 giá trị "sai" (Khoa duyệt 02/12/2026 "1,2,3,4: có")

**Kết luận:** 18 ca đã sửa trong PR NHÁP [#1316](https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1316) (nhánh `sua-gia-tri-sai-67`, commit đầu nhánh 4cab1bb6, từ main 9d54d808). `spec-value-check` "sai" **69 → 53** (main hôm nay đã là 69, không phải 67): bớt đúng 18, thêm 2 ca mới (xem Câu 1) → net −16.
Cách sửa: 15 `fixspec` tường minh depco (`SUA_GIA_TRI_SAI_67`), 1 luật hẹp ở `spec-norm` (ricardo), 1 danh sách tường minh `COLUMN_SPAN` (tecgen), 1 `dropspec` tường minh (wintpower). Luật chung "≥ 2 NCC khác" không đổi (đã ghi ở `web/CLAUDE.md`).

| Nhóm | Ca | Cách |
|---|---:|---|
| Q1 (tờ hãng / ≥ 2 NCC): n2622 V3300, n2051 LR4B5-D, n2020 WP12D317E201 | 3 | `fixspec` |
| Q2 trang chị em + 1 NCC khác, hình học 0 %: BF6M1013EC G1, LR6A3L-D, YT3A2Z-D, V3300-T, V2003-T, CR13TE7W, CURSOR13TE3A, CURSOR13TE2A, CR13TE6W, CR16TE1W | 10 | `fixspec` |
| Q2 loại 4: 4D35ZD n2165 / n2166 (chỉ trang chị em n2570 / n2571, KHÔNG NCC khác) | 2 | `fixspec` |
| Bộ đọc: ricardo 495ZD | 1 | luật hẹp ở `spec-norm` `engPower` (nhãn kw/rpm + ba số, số 3 là tốc độ chuẩn, số 2 / số 1 trong 1,30–1,37) |
| Bộ đọc: tecgen n127 TG34YDS | 1 | NGOẠI LỆ TƯỜNG MINH `COLUMN_SPAN` (không sửa được bằng luật chung) |
| Bộ đọc: wintpower WT-YTO261 `fuel_100` | 1 | NGOẠI LỆ TƯỜNG MINH `dropspec` `fuel` (không sửa được bằng luật chung) |

**Kiểm (đủ mọi bản ghi)**
- `fromSupplier` + `gensetsOf` main ↔ nhánh (66.666 ↔ 66.670 bản ghi): 24 đổi, 6 thêm, 2 mất, chỉ đúng các ca trên (9 bản ghi ĐẦU PHÁT cùng dòng depco đổi theo vì mang chung thông số; tecgen: TG34YDS đổi sang cột 1, thêm TG34YDS / TG41YD / TG41YDS). Phần tổ máy `gensetsOf` 0 đổi. Chi tiết `sua-gia-tri-sai-67.tsv`.
- `spec-diff git:origin/main .`: khác 26, chỉ mới 4, đảo vai 0 → 0; chuẩn hoá 27 thông số đổi (cyl 3, bore 20, tank 2, engPower 1 [ricardo], fuel 1).
- `build()` (10.446 khoá): 19 khoá đổi, 1 khoá đổi số thắng: WP12D317E201 xi lanh null → "6" (depco + jianghao + shanhua, 3 NCC); 14 khoá bore / cyl chỉ thêm phiếu / giá trị mới; 0 khoá mới / mất.
- `verify` 0 lỗi; `quality --check` không xấu đi; `node --test suppliers/*.test.mjs web/test/spec-norm.test.mjs`: 2.516 test, 2.516 xanh sau khi sửa 4 test cũ khẳng định hành vi cũ (`dong-nghi-sai` 4D35ZD, `dung-tich-285` CURSOR13TE3A, `bo-doc-9-mau` B1, `kw-hp-sua` n103). Test mới `suppliers/sua-gia-tri-sai-67.test.mjs`.

**Câu cần Khoa quyết**
1. **tecgen TG41YD / TG41YDS**: sau khi sửa cột, "standby 33 kW / 34 kVA" (nguồn gõ sai; n130 ghi TG41YDS 33 kW / 41 kVA) nằm ở hai model đúng của nó và bị `nham-muc` báo (+2 "sai", −1 của TG34YDS). Đề xuất: bỏ riêng standby kVA của hai dòng bằng ngoại lệ tường minh (giữ prime 30/38), PR sau; không làm trong PR này vì ngoài ba việc được giao.
2. 4D35ZD ×2 chỉ có trang chị em depco làm căn cứ (không NCC khác): đã làm theo Q2 Khoa duyệt; nếu muốn chặt hơn thì gỡ hai mục cuối `SUA_GIA_TRI_SAI_67`.
3. ricardo là luật hẹp trong `spec-norm`, không phải ngoại lệ theo dòng; `cn/` hôm nay chỉ có đúng một ô khớp. Nếu muốn ngoại lệ theo dòng thì đổi.

Việc chưa làm: không chạy đo top 30 (PR không đụng `candidates` / `modelFacts` theo thiết kế, nhưng `bore` của 15 bản ghi depco đổi nên điểm có thể nhích; để điều phối đo nếu cần).
