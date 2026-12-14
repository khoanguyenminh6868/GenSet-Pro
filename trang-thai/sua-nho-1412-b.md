# sua-nho-1412-b (phiên con) — cập nhật 2026-12-14 UTC
- XONG cả hai PR nháp, không merge. Báo cáo `nghiem-thu/sua-nho-1412-b.md` + `.tsv`.
- PR A #1692 `fix/cong-suat-5-dong` (base đã đổi về main sau khi #1679 vào main; đã gộp main), đầu nhánh 8cc726ae, CI 5/5 xanh: depco n2548 / n2632 / n2013 + genlitec n523 (`fixpower`), repower-gas n1001 (bộ đọc "500/625 kw/kva"). 8 bản ghi đổi, chỉ `power`. Top 30: 0 / 1.129 lượt đổi.
- PR B #1693 `fix/sua-nho-1412-b` (từ main a9ad4fde), đầu nhánh 43301e4c, CI 5/5 xanh: genlitec n1041, westinpower bỏ n1118, deman ghép 9 dòng tách (`joins`), deman (4)/(5) đã có trên main, koten tờ khác tần số (+3 tờ n1008 / 1023 / 1024). +12 / −1 / 1 đổi. Top 30: 1 / 1.129 lượt đổi, giải thích được.
- Xung đột có thể: PR B ↔ #1686 chỉ ở `suppliers/cn/koten-power.json` (3 bảng + 3 mục sources của PR B; giữ cả hai).
- Câu chờ Khoa: không. Việc bị chặn: không (không gửi tin về điều phối theo brief).
