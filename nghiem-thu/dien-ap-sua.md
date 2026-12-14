KẾT LUẬN: #1717 đã sửa D1 / D2 / D3 của soát (soat-1695-1716-1717.md), CI xanh, CHỐT SHA 893bfebd0a8c49d8f96c147fae2d7e1e21040de7 (nhánh `claude/dien-ap-hsmt`, PR NHÁP, không merge, ngừng đẩy). Cần soát lại bằng SHA này.
# dien-ap-sua — sửa #1717 (điện áp HSMT) sau soát KHÔNG ĐẠT (14/12/2026, phiên con cloud)
- Gộp origin/main 872e1a12 (có #1703, #1695, #1716, #1698) sạch. Test trọn bộ trên CHÍNH main 872e1a12: 3.479 test, 3.477 đạt, 0 hỏng, 2 bỏ qua → main KHÔNG có test hỏng. CI của 893bfebd: suppliers (verify + `node --test suppliers/*.test.mjs` + spec-norm + quality --check) và server đều `success`.
- D1 (`onePhaseVolts`, MỘT hàm nhỏ để đảo lại nếu Khoa chọn khác ở C2): HSMT một pha, ô là HỆ ba pha ("400/230", "415/240", "220/380", "127/220") hay dải ba pha chỉ so khi `rowPhaseOf` của dòng = 1; không rõ pha → không so, 0 điểm. "230 V" / "220–240 V" một mình vẫn khớp. HSMT ba pha không đổi.
- D2: `hints.volt` tính theo pha CUỐI của lượt; gói nhiều cỡ dùng pha `sized.mins.phase` và chữ `sizeTextOf().all` của cỡ. Cả 19 lượt người soát nêu: 14 nay điện áp một pha (vd IB2600457659#0 416 V → 240 V), 5 không còn điện áp cần (cỡ không có dòng điện áp của chính nó).
- D3 (`VOLT_OTHER` + `VOLT_SWITCH`): bỏ dòng MCCB / ACB / cầu dao / máy cắt / công tắc / cầu chì, tủ / lưới trung thế, chuyển tần số / biến tần, tụ bù / tụ điện, điện áp vào / đầu vào / sơ / thứ cấp / lưới / điều khiển / cuộn hút, thí nghiệm / thử / độ bền / chịu đựng / "Uo=", dải "a tới b V", dòng dự toán "| - Vật liệu |". Không dùng `SWITCHGEAR_LINE` sẵn có: chữ "CB" trơn của nó là cột "CB" (cơ bản) của bảng tiêu chí HSMT, bản thử đầu bỏ oan dòng tổ máy "Cấp điện áp 220/380 V - 230/400 V CB" (IB2300134577 …).
- Giữ P = 5 và 380 / 400 / 415 V cùng mức (lệch ≤ 10 %) như brief.
- Quét MỌI chữ (bidhist 1.630 doc / 990 gói / 1.129 lượt + hsmttext 1.987 chữ, tải 14/12 21:39Z), bản PR cũ gộp main (90f32e1f) ↔ 893bfebd: điện áp cần đổi ở 62 / 1.129 lượt (19 D2-pha; 32 mất điện áp cần: dòng của cỡ khác hay chỉ dòng MCCB; 6 có thêm: hết xung đột với dòng thiết bị khác; 5 hẹp lại) và 41 / 1.987 chữ HSMT. 420 dòng chữ bị D3 bỏ ở 147 tài liệu, 0 dòng mới được đọc. Danh sách đủ: `.tsv` phần A / B.
- Top 30 (do-gop, cùng bidhist, cùng `cn` của main 872e1a12, 1.129 lượt mỗi bên, 0 lỗi, RAM đỉnh ~5,1–5,4 GB):
  - main ↔ nhánh: 578 lượt top đổi (447 đổi tập, 131 chỉ thứ tự), hạng 1 đổi 165; MỌI dòng đổi điểm đúng ±5 (+5: 93.178, −5: 1.407, khác 0).
  - PR cũ ↔ nhánh: 175 lượt đổi `all` = 120 lượt một pha (D1) + 55 lượt đổi điện áp cần (D2 / D3), 0 lượt ngoài hai nhóm; 162 lượt top đổi, hạng 1 đổi 33. Chênh điểm: D1 −5 ×3.164 (hệ ba pha thôi được cộng), +5 ×879 (thôi bị trừ); D2/D3 −5 ×4.201, +5 ×1.002, −10 ×2 (IB2200040782#0: HSMT 380/415 → 380, dòng 440 V từ khớp 415 thành lệch 380).
  - Lượt một pha (149) so main: chỉ còn +5 (1.425 dòng), 0 dòng −5.
  - main ↔ PR cũ tái tạo đúng số người soát (669 lượt, hạng 1 196, +5 100.013, −5 2.754) → đo hợp lệ.
- Mọi dòng vào / ra main ↔ nhánh (2.543 / 2.543) có lý do: vào 2.393 khớp +5; 149 không so + 1 lệch vào vì chỗ trống do dòng khác ra (trần NCC / hãng: 146) hay luật B ghim / chia chỗ (4); ra 2.471 không so bị dòng +5 vượt, 21 lệch −5, 51 khớp +5 ra vì luật B / trần (48: top nhánh còn dòng điểm thấp hơn) hay bằng điểm (3). PR cũ ↔ nhánh (412 / 412): ra 352 dòng thôi +5 (D1), vào 372 dòng 0 + 3 dòng thôi +5 nhờ chỗ trống / luật B; vào 37 dòng +5 (điện áp cần mới D2 / D3). `.tsv` phần C / D.
- Câu hỏi: C2 của soat-1695-1716-1717 (D1) vẫn chờ Khoa — làm theo đề xuất. Câu mới: `cau-hoi/dien-ap-sua.md` (C1 nhóm điện áp cố định, C2 cỡ không có dòng điện áp riêng), không chặn.
- Chưa kiểm được: bước chấm `voltChecks` chỉ bằng test (cần lượt agent thật).

---

## Chi tiết

### Đã chạy gì
- TỰ CHẠY (script ở scratchpad phiên, không commit): `fetch.mjs` (tải bidhist / hsmttext qua proxy, chỉ đọc), `vscan.mjs` (điện áp cần hai cây trên mọi lượt + mọi chữ, dòng bị bỏ / thêm), `vlines.mjs` (dòng cho điện áp của một lượt), `hdump.mjs`, `cmp.mjs` (top 30 mọi lượt), `odd.mjs` (lý do dòng vào / ra ngược điểm). `suppliers/do-gop.mjs` của mỗi cây (main 872e1a12, PR cũ gộp main 90f32e1f, nhánh 893bfebd). `node --test --test-concurrency=2 suppliers/*.test.mjs` trên main 872e1a12.
- LẤY TỪ CI (893bfebd): suppliers https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49403179871 , server https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49403179701 — không chạy lại verify / quality / test trọn bộ cục bộ trên nhánh.
- Test mới `dien-ap-hsmt.test.mjs` (9 test): D1 (ô / dải / căn cứ một pha / ca ngược ba pha), D1 ở `candidates`, D2 (gói hai cỡ một pha 240 V + ba pha 416/240 V; cỡ không có dòng điện áp riêng; gói một cỡ như cũ), D3 (21 dòng thiết bị khác × 1 / 3 pha; ca ngược: cột "CB", "điện áp trung thế 6,3 kV", "Điện áp ra"; hết xung đột; gói chỉ có MCCB). 4 test mới đỏ trên bản PR cũ, xanh trên nhánh.

### D2 — 62 lượt đổi điện áp cần (đủ ở `.tsv` A)
- 19 lượt pha 1 từng nhận điện áp ba pha: nay 14 có điện áp một pha, 5 không (IB2300363623#0, IB2400427929#0 #1, IB2400514548#0 #1).
- 32 mất điện áp cần: dòng điện áp ghi cho cỡ khác ("Máy 11 kVA: …" ở lượt 15 kVA; "Phần I - Máy 2500 kVA: 6300V" ở lượt 750 / 550 kVA — IB2300162912#0, IB2500039578#0), hay chỉ có dòng MCCB (IB2400224420#0, IB2500598824#2). Mất = 0 điểm, không sai chiều. Một ca mất đáng tiếc: IB2500067556#1 (Phần B ba pha 220/380 V không ghi kVA nên `sizeTextOf` không gắn vào cỡ 12,5 kVA) — xem C2.
- 6 có thêm (IB2200016981#0, IB2400216847#0, IB2400385050#0, IB2400389856#0, IB2400429380#0, IB2400563426#0): trước null vì dòng máy cắt / cầu dao / tủ trung thế xung đột; đã đọc từng dòng: điện áp tổ máy đúng (6,3 kV của máy 2.500 kVA; 230/400 V; 380/220 V…).
- 5 hẹp lại (IB2200040782#0 380/415 → 380, IB2300356962#1 → 400, IB2400433961#0 → 380/415, IB2500114642#1 → 380, #2 → 400): bỏ điện áp của dòng thiết bị khác / của cỡ khác.

### D3 — soát dòng bị bỏ
- Đọc hết 420 dòng bị bỏ (mọi chữ): MCCB / ACB / cầu dao / máy cắt (kể cả "Máy cắt 6kV (thuộc tổ máy phát)" — dòng của máy cắt, điện áp tổ máy có ở dòng khác), tụ bù / tụ điện, biến áp sơ / thứ cấp, bộ chuyển tần số 50 → 400 Hz, ổn áp / UPS "điện áp đầu vào", điều hoà inverter, điện áp điều khiển / cuộn coil, tiêu chuẩn IEC 62271 / 60871 / BS 88, thí nghiệm / thử cách điện cáp. Không có dòng nào là điện áp ra của tổ máy.
- Bẫy: bỏ một dòng làm hết xung đột có thể LỘ dòng thiết bị khác thứ hai (IB2400184214: tụ bù 0,4 kV ↔ "thí nghiệm tụ điện ≤ 1000 V" → bản thử thứ hai đọc 1.000 V; đã chặn "tụ điện", "thí nghiệm", "thử"). Chữ hsmttext không phải gói máy phát (cáp, trạm, dự toán) vẫn có thể đọc ra mức lạ (vd IB2500240059_0 385 VAC, thiết bị không rõ): chỉ dùng khi chữ đó là của một yêu cầu cấu hình.

### Giữ nguyên
- P = 5, dung sai 10 % (380 ↔ 400 ↔ 415; không bắc cầu: 400 ↔ 440 khớp, 380 ↔ 440 lệch — C1), `voltChecks`, `rowVoltsOf`.
