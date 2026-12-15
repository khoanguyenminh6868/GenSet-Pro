KẾT LUẬN: nhóm điện áp cố định (Khoa duyệt 15/12/2026, C1 của cau-hoi/dien-ap-sua.md) xong, PR NHÁP #1736 (base `claude/dien-ap-hsmt` = #1717), CI xanh, CHỐT SHA 593241b065439584f57ea32754dd2421cfd4200b (nhánh `claude/dien-ap-nhom`), ngừng đẩy. Không merge.
# dien-ap-nhom — điện áp theo nhóm cố định thay dung sai 10 % (15/12/2026, phiên con cloud)
- Mã (`suppliers/config-bot.mjs`): `VOLT_GROUPS` = {380, 400, 415}, {220, 230, 240}; 440 V riêng; mọi điện áp khác (127/220, 416, 480, 6,3 / 6,6 kV…) chỉ khớp đúng số. Dùng ở `voltFitOf` (bước chọn `candidates` và bước chấm `voltChecks`) và kiểm "các dòng HSMT cùng một mức" của `voltNeedOf`. Dải của dòng ("380–415 V") khớp khi chứa một số cùng nhóm HSMT, không còn nới 10 % ra ngoài dải. `currentChecks` (dòng điện) giữ cách 10 % của nó (không phải cộng / trừ điểm điện áp).
- Thêm (phát hiện khi quét): `voltNeedOf` bỏ số trong ghi chú "(văn bản scan ghi …)" của bản trích bidhist — IB2600327742#0 "Điện áp 220V/380V (văn bản scan ghi 220VI390V)": 390 khác nhóm 380 sẽ làm mất điện áp cần; nay 380 (bản #1717: 380/390). Câu trích giữ nguyên văn. 0 dòng đổi điểm ở lượt này.
- Giữ nguyên: P = 5; HSMT một pha, dòng chỉ ghi hệ ba pha, không rõ pha → 0 điểm; bước chấm "đạt" chỉ khi dòng ghi đúng số HSMT, cùng nhóm → "xác nhận khi đặt hàng".
- Test: `suppliers/dien-ap-nhom.test.mjs` (8 test: từng nhóm; ca biên 440 ↔ 400, 380 ↔ 415, 240 ↔ 220, 480 ↔ 440; dải; 6,3 / 6,6 kV; 127/220; bước chấm 440 ↔ 400 → chưa rõ; ghi chú scan). `dien-ap-hsmt.test.mjs`: ca "400 & 440 VAC" nay null (trước [400, 440]). CI 593241b0: suppliers https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49427827581 , server https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49427827744 — cả hai success.
- Quét MỌI chữ (bidhist 1.630 doc / 990 gói / 1.129 lượt + hsmttext 1.988 chữ, tải 15/12 00:09–00:10Z), #1717 c7c95bfc ↔ nhánh: điện áp cần đổi ở 2 / 1.129 lượt và 10 / 1.988 chữ HSMT (.tsv A):
  - IB2400073761#0 (và chữ _0): "400 & 440 VAC" → không chấm (400 và 440 khác nhóm) — câu C1.
  - IB2600327742#0: 380/390 → 380 (ghi chú scan, trên).
  - Chữ HSMT (không lượt nào dùng các dòng này): 6.600 V + "điện áp 7,2 kV" của thiết bị khác (IB2300030459_0, IB2300042764_0 / _1); 6.300 + 6.600 V hai dòng (IB2400248480_0, IB2500027056_0, IB2600060676_0); 6 kV + 6,3 kV (IB2400385050_0); 440 V + 400/230 V hai mục (IB2400065926_0); số đo thử 395–401 V (IB2300376827_0) → nay đều không chấm (trước gộp một mức nhờ 10 %).
- Top 30 (do-gop, cùng bidhist, cùng `cn` của #1717, 1.129 lượt mỗi bên, 0 lỗi, RAM đỉnh 4,8 / 5,1 GB, 2 lượt song song): 217 lượt đổi `all`, 16 lượt đổi top (9 đổi tập, 7 chỉ thứ tự), hạng 1 đổi 1. MỌI dòng đổi điểm (1.861) giải thích được bằng lý do điện áp của chính dòng ở hai cây (0 dòng lệch):
  - −10 × 1.243 (khớp → lệch): HSMT nhóm 380/400/415, dòng ghi 440 (440, 440/254, 440/220, 255/440, 440/460/480: 862) hay 416 (416, 416/240, 240/416: 163), 1 dòng ghi cả 240/416 và 254/440 — 215 lượt; và IB2600457659#1 (HSMT 416 V, chỉ khớp đúng số): 217 dòng 380 / 400 / 415 / 380~415 nay lệch — câu C2.
  - −5 × 585 / +5 × 33: IB2400073761#0 hết điện áp cần (khớp → 0; lệch 220/127, 127/220 → 0).
  - 0 dòng +10 (không cặp nào từ lệch thành khớp: nhóm chỉ hẹp hơn dung sai cũ).
- Vào / ra top 30 (36 / 36, .tsv B): ra 30 dòng bị trừ (440 V / 416 V / IB2400073761 khớp → 0); ra 6 dòng không đổi điểm do trần NCC / chia chỗ theo model của luật B khi dòng khác đổi điểm (IB2300056149#0, IB2300194791#0 camda KDGC440SQ, uleengen UD500GF; IB2400073761#0 uleengen UD250GF; IB2600457659#1 sr-genset 4004); vào 35 dòng không đổi điểm (chỗ trống) + 1 dòng +5 (IB2400073761#0 camda KDGC220S1 lệch → 0).
  - Hạng 1 đổi: IB2400393855#0 kaihua HC1000GF2 (440 V / 1800 rpm / 60 Hz, HSMT 400 V) 292 → 282 → sanq SQC1100.
- Câu hỏi: `cau-hoi/dien-ap-nhom.md` (C1 "400 & 440 V", C2 416 V; không chặn).
- Chưa kiểm được: bước chấm `voltChecks` trên kết quả thật (cần lượt agent), chỉ bằng test.

---

## Chi tiết

### Đã chạy gì
- TỰ CHẠY (script ở scratchpad phiên, không commit): `fetch-hsmt.mjs` (tải hsmttext qua proxy, chỉ đọc), `vscan.mjs` (hints.volt mọi lượt như do-gop + mọi chữ hsmttext, mỗi cây), `vlines.mjs` (dòng cho điện áp của mục đổi), `cmp.mjs` (top 30 mọi lượt), `dg-why.mjs` (lý do điện áp của mọi dòng `all` ở 217 lượt đổi, hai cây), `explain.mjs` (đối chiếu chênh điểm với lý do: khớp +5 / lệch −5 / không so 0). `suppliers/do-gop.mjs` của mỗi cây (#1717 c7c95bfc, nhánh 593241b0; lượt đo đầu của nhánh 7a09b53d bị dừng vì thêm sửa ghi chú scan, đo lại `--fresh`). `node --test suppliers/dien-ap-hsmt.test.mjs suppliers/dien-ap-nhom.test.mjs` cục bộ (17 đạt).
- LẤY TỪ CI (593241b0): test trọn bộ `suppliers/*.test.mjs` + verify + quality (job suppliers), server.

### Vì sao không có dòng +10
Nhóm cố định ⊂ dung sai cũ ở mọi cặp gặp trong dữ liệu: cặp cũ "khớp" mà nay "lệch" là 400 ↔ 440, 380/400/415 ↔ 416, 400 ↔ dải chứa 440; không cặp nào cũ lệch mà nay cùng nhóm (380 ↔ 415 lệch 9,2 % vốn đã khớp).

### 416 V
Dòng NCC ghi 416 V (416V, 416/240) có trong dữ liệu (163 dòng-lượt ở top `all` bị −10 khi HSMT 380 / 400 / 415). HSMT 416 V có ở IB2600457659#1 (chữ HSMT ghi). Theo brief, 416 là "điện áp khác" → chỉ khớp 416. Xem C2.
