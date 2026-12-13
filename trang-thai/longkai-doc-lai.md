# longkai-doc-lai (PDF đợt 1a: đọc lại longkai-power, Khoa 13/12/2026 "Đọc lại đi")
- 2026-12-13 15:20 UTC XONG, DỪNG. PR nháp #1643 `pdf-dot-1a/longkai`, SHA cuối bf456fd4aa5c62614951bb9149ba97318a1093e4 (gộp main mới nhất, sạch), CI xanh cả 5 việc, chưa merge.
- Sau duyệt Khoa 13/12 câu 1: bỏ riêng ô nén 17.3 QSL8.9-G2 n1074 (danh sách tường minh LONGKAI_DROP + test); QSNT-G1 14, QSK38-G6 14.5 giữ. Đo lại 11 lượt liên quan (do-gop có lý do loại): 94 / 94 dòng QSL8.9-G2 NCC khác nay là ứng viên.
- Đầu mới: test suppliers 3.188 đạt / 0 lỗi / 2 bỏ qua; spec-diff khác 0 (chỉ longkai 315 / 326); verify 0; quality --check qua.
- Câu 2 (5 tờ chỉ kVA), 4 (4 tờ đầu ≠ thân giữ bảng cũ): giữ như đề xuất; câu 3 (LG160C hai dòng): #1637 xử lý.
- 160 tờ đọc lại; kiểm chữ 9.969 mục 0 lệch; 15 ngoại lệ theo n giữ kết quả. Báo cáo: `nghiem-thu/longkai-doc-lai.md` + `.tsv` (số đo top 30 đủ ở b053d2ad).
- Câu chờ Khoa: không. Bị chặn: tin báo về điều phối (send_message) bị từ chối quyền (elevated_session_untrusted_device): không gửi được, điều phối đọc tệp này.
