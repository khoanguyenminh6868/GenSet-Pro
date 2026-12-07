# bdk-4-model (phiên con, chỉ điều tra) — cập nhật 2026-12-07 UTC
- Xong: điều tra 4 model GC315 / GC315PLUS / GC400 / HGM9420LT + quét đủ 256 doc BĐK trên origin/main a6a01959. Không sửa mã, không PR.
- Kết luận: cả 4 bị bỏ sót thật. A1 HGM9420LT: tiêu đề "HGM9420N_HGM9420LT" gạch dưới. A2 GC315 / Plus / GC400: luật `sharedManual` đòi dòng nêu tên model.
- Không có model thứ 5 cùng nguyên nhân. Đề xuất: E1 (+99 giá trị LT, 0 model khác đổi) và E2b (+16 giá trị GC315); chỉ sửa `controllers-features.mjs`, KHÔNG đụng config-bot → không cần đo top 30.
- Báo cáo: `nghiem-thu/bdk-4-model.md` (+ `bdk-4-model.tsv`, `bdk-4-model-cap-de-xuat.tsv`).
- Chờ Khoa: 4 câu ở báo cáo (sửa A1; sửa A2 hẹp; loại cellular_sms của LT; tìm datasheet GC400). Bị chặn: không.
