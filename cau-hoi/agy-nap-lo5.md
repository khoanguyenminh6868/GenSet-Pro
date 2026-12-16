# agy-nap-lo5 — câu hỏi cho Khoa (16/12/2026)

- [x] C1 | không chặn | ~200 dòng không nạp vì tên miền chưa xác nhận là hãng / đại lý chính thức: wandipower.com (52), cnpcjichai.com + ru. / tr. (34), yuchaiie.com (10; suppliers/CLAUDE.md ghi Khoa đã nhận cn.yuchaiie.com — chưa rõ có gồm yuchaiie.com bản tiếng Anh), hensingpower.com, wattekalternator.com, en.yuchaicd.com, aslabruna.it, yc-europe.com, yuchaiinternational.com, thtsales.com.au, en.changchai.com, ytopower.com, weichaihm.com, weichai.co.th, shawdiesels.co.nz, ricardoengines.com (khác ricardoengine.com), kofopower.com… (đủ danh sách ở `nghiem-thu/agy-nap-lo5.tsv`) | Đề xuất: Khoa đánh dấu tên miền nào là chính hãng; lượt sau nạp các dòng đó (cnpcjichai / yuchai còn vướng bảng ô gộp, xem C5).
  - Khoa 16/12 11:00 (sửa câu 10:00): jichai.com và cnpcjichai.com là MỘT (hồ sơ jichai). 17 model cnpcjichai đã có trong jichai.json; nạp chỉ khi có dòng mới → agent máy html-o-gop.
  - Khoa 16/12 10:00: cnpcjichai là NHÀ RÁP TỔ MÁY lớn (không phải hãng động cơ) → không nạp như tờ chính hãng. Các tên miền còn lại chưa đáp.
- [x] C2 | chặn | Googol GPDG* (10 model): curl bỏ kiểm chứng chỉ TLS bị bộ kiểm quyền của phiên từ chối dù Khoa cho phép 16/12, nên không đối chiếu được 4 tệp `firecrawl-googol-1612\*.md` với trang gốc | Đề xuất: Khoa chạy tay curl -k, hoặc cho lấy rawHtml qua Firecrawl khoá dự phòng (4 lượt) rồi nạp bằng `maker-datasheets --html`.
  - Khoa 16/12 10:00: ok. Điều phối lấy rawHtml 4 trang qua Firecrawl khoá dự phòng (4 lượt, skipTls riêng Googol) → `genbid-work\firecrawl-googol-raw-1612\` (đủ 10 model); giao agent máy nạp (nhánh agy-nap/googol).
- [x] C3 | không chặn | MTU 11 tờ "DS…" là tờ TỔ MÁY chỉ ghi mã động cơ | Đề xuất: lọc tay từng dòng có nhãn động cơ rõ như #1727, PR riêng.
  - Khoa 16/12 11:30: theo đề xuất → PR riêng sau khi #1802–#1804 merge.
- [x] C4 | không chặn | Baudouin Fiche 6M21 / 12M26 và các trang dòng máy Baudouin (1024–1028: thêm vào thì đổi tần số 6 bản ghi n118, cả model /6 60 Hz) | Đề xuất: thêm mục `MAKER_LISTS.baudouin` cho bố cục Fiche (như #1763), không nạp trang dòng máy.
  - Khoa 16/12 11:30: theo đề xuất → MAKER_LISTS.baudouin Fiche (cùng PR C3).
- [x] C5 | không chặn | jichai / sdec / yuchai trang HTML có ô gộp (rowspan) bị lệch cột (C6190ZLC tiêu hao = 39.13 là dung tích) | Đề xuất: bộ đọc bảng HTML theo rowspan / colspan trước khi nạp.
  - Khoa 16/12 11:00: sửa bộ đọc bảng HTML ô gộp → agent máy html-o-gop.
- [x] C6 | không chặn | Stamford fact `eff` lấy ô đầu và có ô "REFER TO … CURVE" (giống tờ Stamford cũ trên main) | Đề xuất: giữ như main; nếu cần thì việc riêng sửa bộ đọc hiệu suất.
  - Khoa 16/12 11:30: theo đề xuất (giữ như main).
- [x] C7 | không chặn | Tờ đã nạp mà 0 fact: Ricardo 1001 / 1002 (tiêu đề trang "160KW Weifang Ricardo Engine R6113AZLD_…"; 490D là mã nhiều hãng dùng chung), John Deere 1003 (6135HF475 chưa có trong danh mục). Chưa nạp: deere.ca 6135HFG06 (chữ PDF lệch hàng), kubotaengine.com V3300-T-E2BG2 (hồ sơ kubota-japan là genset_oem, số hệ Anh) | Đề xuất: sửa tiêu đề Ricardo 1001 thành "Datasheet: R6113AZLD" (giữ 490D), thêm MAKER_LISTS cho Kubota nếu Khoa muốn dùng.
  - Khoa 16/12 11:30: theo đề xuất → sửa tiêu đề Ricardo 1001 (cùng PR C3); Kubota không thêm.
