# qua-tai-senci — 2026-11-30T15:31Z — XONG, chờ điều phối
- PR NHÁP https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1278, nhánh `qua-tai-senci` @ e374d68c (rebase lên e707521f).
- M1 + M2 trong `web/catalog.js`: tiêu đề chữ Hán cách / đuôi 技术, "型 号"; dòng "| X | |" chỉ là tiêu đề khi X toàn chữ Hán (chặn slong n107 SL390); cặp nhãn thứ hai khi W === 3, ô 1 và ô 3 phải là nhãn.
- spec-diff toàn cn/: +2 bản ghi (senci n113 engine YCMJ12520-D40, alternator SC314G300D7), 0 đổi, 0 mất, đảo vai 0 → 0; gensetsOf 0 đổi.
- Bản chuẩn: `alternator.overload` 0 → 1 ("过载 10%一小时"); `genset.overload` vẫn 0.
- modelFacts +7 fact, 0 mất (khoá mới alternator:SC314G300D7). YCMJ12520-D40 thêm 1 dòng uses của senci (rated 300 kW / standby 330 kW) → candidates có thể đổi: CẦN điều phối đo top 30.
- quality --check đạt, verify 0 lỗi, 2.255 test đạt (test mới `suppliers/qua-tai-senci.test.mjs`).
- Không câu chờ Khoa. Worktree wt-qua-tai đã xoá.
