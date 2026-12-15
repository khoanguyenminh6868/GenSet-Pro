# Soát độc lập #1759 lần 2 (15/12/2026): ĐẠT

**Kết luận.** #1759 @`46905ac0c6d12734b6f42be59903638c2796fa45` ĐẠT: 8.236 ô có điều kiện / 1.844 động cơ đúng như tác giả, mọi dòng điều kiện đúng chữ nguồn, 0 mất / lặp bộ, không đổi số, không ô nào cắt chữ ở 360–1920 px sáng + tối. Gộp thử vào origin/main `0d20f2ee4a2a1cf6594ee833dc5cfeac6a019cb3` sạch. Xung đột với #1750 còn, nặng hơn lần trước (mục 3). Không sửa mã, không đẩy PR, không merge.

**SHA đã soát**
- #1759 `feat/tach-dieu-kien` `46905ac0c6d12734b6f42be59903638c2796fa45` (nền cũ `cafd1f07`); gộp thử trên origin/main `0d20f2ee` (có #1755, #1756, #1757, #1761): không xung đột.
- #1750 `feat/gop-nhan-dong-co` (đầu nhánh lúc fetch 15/12 ~08:00 UTC): xung đột 3 tệp với #1759.

**Số liệu chính (tự đếm trên bản gộp)**
- 7.103 doc động cơ: **8.236 ô, 1.844 động cơ** (phần hãng 1.740, phần NCC 1.357, bản đầy đủ 5.139). Khớp từng số với báo cáo tác giả.
- 0 ô sai ở các phép: nối lại " · " → ", " ra đúng chuỗi cũ; không dòng lặp; mỗi phần là một trong năm dạng chữ nguồn (prime / standby, "N rpm", "N Hz", "công suất net / gross") đúng thứ tự; mọi bộ ở phần NCC / bản đầy đủ có mặt trong tập (mức, rpm, Hz, output) đọc thẳng từ mục `power_kwm` / `power_hp` của bản chuẩn (kể cả cặp hai số có `cond.ratings`).
- Danh sách: `nghiem-thu/soat-1759-lan-2.tsv` (8.236 dòng: doc, khung nhìn, ô, các dòng hiển thị).
- Playwright trên bản gộp: 77 / 77 (1 bỏ qua là ca "chụp").

**PR**: #1759 (nháp). Câu cần Khoa: xem `cau-hoi/soat-1759-lan-2.md` (không có câu chặn). Đề nghị: cho merge #1759; #1750 gộp tay sau theo mục 3.

---

## Chi tiết

### 1. Dữ liệu / chữ
- Script của tôi (ngoài nhánh): `standardOf` trên 438 hồ sơ `suppliers/cn`; ba khung nhìn như trang (`groupOf` đầy đủ, `mk`, `ncc` của `makerSplit`); nhãn như trang (phần hãng bỏ nhãn rỗng, phần NCC / đầy đủ có " (số NCC)" và "không ghi điều kiện"); chạy `GenbidToMay.condLines` rồi so như trên. Lần chạy đầu báo 42 "ô lạ": lỗi của script tôi (chưa tính `cond.ratings` của cặp hai số khác mức, ví dụ 1D81C 4,9 / 5,4 kW); sửa script thì 0 lỗi.
- Diff không đụng `web/spec-std.js`, `suppliers/spec-standard.mjs`, `web/api/*`: bản chuẩn, Gợi ý, ô lọc, tab Tổ máy không đổi, không cần đo top 30. Ô không có nhãn điều kiện nào giữ nguyên (`condLines` chỉ trả null khi không có nhãn; trang giữ chữ cũ).
- Số in đậm không đi qua `condLines`; Playwright kiểm lại ở 8 động cơ.
- Chữ "điều kiện:" / "điều kiện nguồn ghi" không còn trong khối Công suất (kiểm bằng `not.toContainText` ở 16 ca ngoài). Giữ "công suất net / gross" như Khoa chọn.

### 2. Hiển thị
- 16 ca của tôi: 8 động cơ (4BT39G2 6 bộ, 2206CE13TAG2, 401246TAG3A, 401246TAG2A, 6ETAA118G31, TAD842GE, 6M33G2D0/S, 1106A70TAG4) × 5 bề rộng (360, 390, 768, 1366, 1920) × sáng / tối, mở mọi khối gập: không `.mkval` / `.mkconds` / `dd` nào tràn (`scrollWidth > clientWidth`), không `.mscroll` tràn, trang không cuộn ngang, mọi dòng điều kiện đang hiện nằm trong tập 8.236 ô quét, không còn "điều kiện:".
- Spec của tác giả + spec liên quan chạy lại trên bản gộp (`tach-dieu-kien`, `so-hang-tiep-e`, `spec-std`, `dong-co-chinh-hang`, `man-dong-co-don-vi`, `so-hang-con-thieu`): cùng 77 / 77 nói trên. CI trên `46905ac0` xanh (suppliers, server, web, khong-cat-chu; Supabase Preview `skipped` = chưa chạy), nhưng trên nền cũ nên tôi chạy lại trên bản gộp. Node `tach-dieu-kien.test` 3 / 3.
- Ảnh trước / sau (`truoc-c1-*`, `sau-c1-*`): không xem lại.

### 3. Xung đột với #1750 (`mkVals` / `mkNote`)
Gộp thử #1750 vào bản gộp rồi huỷ: **3 tệp xung đột**.
1. `web/index.html` `catEngSplit`: cùng khối `mkVals` (#1759: `mkNote`; #1750: `merge ? TM.mkPowerMerge(...) : ...`). Hướng gộp: `merge ? TM.mkPowerMerge(mg.values, sp.mk) : mg.values.map((v) => ({ label: v.label, ...mkNote(v) }))`.
2. `web/to-may.js`: hai dòng `Object.assign(api, …)` cạnh nhau, giữ cả hai (`condLines`, `mkPowerMerge`).
3. `web/test/so-hang-con-thieu.spec.mjs` (lần trước chưa có): hai bên cùng sửa dòng kiểm điều kiện của Perkins 1103A-33TG1. #1759 đã đổi sang `.mkval .mkconds > div`; #1750 kiểm chữ gộp "tờ hãng ghi: 41 kWm (liên tục (prime), 50 Hz); 41 kW (…)". Gộp tay theo kết quả mong muốn của mục 4.
4. **Điểm cần quyết khi gộp (không chỉ là cú pháp):** theo Khoa C1 / C2 mọi điều kiện đi xuống dòng " · " và ngoặc không còn "điều kiện:". Nhưng `mkPowerMerge` của #1750 vẫn (a) tự dựng `plain` = "điều kiện: a, b" cho ô không gộp (`condNote`, trong to-may.js, nên sửa `mkNote` ở index.html không đủ), và (b) ô gộp mang điều kiện của hai tờ trong `note` ("cùng số, tờ hãng ghi: 41 kWm (liên tục (prime), 50 Hz); 41 kW (liên tục (prime), 1500 rpm, công suất net)"), cố ý gộp hai bộ từ hai tờ nên khó thành một "•" mỗi bộ. Đề xuất: ô không gộp → trả `{label}` kèm `conds` cho `catEngSplit` gọi `mkNote`; ô gộp → giữ ghi chú hiện có (chữ từng tờ) hoặc tách mỗi tờ một dòng " · " nếu Khoa muốn đồng bộ. Cái nào merge sau tự xử; chạy `tach-dieu-kien.spec`, `gop-nhan-dong-co.spec`, `so-hang-con-thieu.spec` sau khi gộp.

### 4. Phép nào lấy từ đâu
- **CI:** `46905ac0` xanh (nền cũ). Link: `gh api repos/khoanguyenminh6868/genset-pro/commits/46905ac0c6d12734b6f42be59903638c2796fa45/check-runs`.
- **Lấy từ tác giả:** ảnh, `tach-dieu-kien-c1.tsv` (chỉ đối chiếu số tổng và tách theo khung nhìn), lời "không cần đo top 30" (tôi xác nhận bằng diff).
- **Tự chạy:** quét 8.236 ô; 16 ca Playwright ngoài (`soat-ngoai.spec.mjs`, không commit); Playwright 77 ca trên bản gộp; node test; gộp thử #1759 và #1750 trên main mới.
- Không chạy: toàn bộ bộ test, `quality --check`, `tab-to-may-so`, top 30 (PR không đụng bộ đọc / bản chuẩn / cách chọn máy).
