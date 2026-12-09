---
name: argon-gemini-web
description: "Gọi Argon qua Gemini web (Edge, tài khoản Pro của Khoa) bằng extension Claude in Chrome, tải tệp về tự động; cách làm, giới hạn, điều đã thử hỏng"
metadata:
  node_type: memory
  type: feedback
  originSessionId: aef577e3-3dac-4ed6-bd8e-e7d7a68707d5
  modified: 2026-12-09T05:15:17.339Z
---

**Khoa chốt (14/11/2026):** thay vì trả OpenRouter, được điều khiển Gemini web (gemini.google.com, Edge đã đăng nhập, gói Pro) để gọi Argon. Tải tệp từ Gemini về máy **không cần hỏi lại** (chỉ cho tải từ Gemini). Vẫn theo [[argon-delegate]]: chỉ gọi khi Khoa bảo.

**Vì sao không API / LiteLLM:** key Gemini API gói Free hạn mức 0 cho Argon; Gemini CLI báo `UNSUPPORTED_CLIENT`. LiteLLM đã cài (`genbid-work\argon\litellm.yaml` + `litellm-start.ps1`, cổng 4000) nhưng TẮT, chỉ hữu ích khi bật billing.

**Cách làm (đã chạy):**
1. `tabs_context_mcp`, mở `gemini.google.com/app`. "Lập kế hoạch & phân tích" = Argon; "Trả lời ngay" = Hydrogen.
2. Đính tệp: nút `+`, `find` tìm `file-input` ẩn, `file_upload` (< 10 MB mỗi lượt); sau khi đính bấm lại ô "Hỏi Gemini" rồi mới gõ; ô nhập giữ nháp cũ → Ctrl+A + Delete trước khi gõ. Chụp màn hình trước mỗi bước (bấm toạ độ dễ lệch).
3. Prompt yêu cầu xuất MỘT tệp trong Canvas, nêu tên tệp; Canvas "Xuất" > "Tải xuống" → `C:\Users\Khoa\Downloads`.
4. Kiểm: chạy test với hàm gốc, rồi phá cố ý hàm gốc xem test có bắt.

**Đã thử, đừng lặp:** nhập repo GitHub ("Nhập mã", cả repo hoặc nhánh nhỏ `argon-slim`) đều treo rồi trả trang trống → chỉ đính tệp. Argon web KHÔNG tự duyệt web. Hydrogen + Google Search tìm URL trang NCC CHẠY ĐƯỢC: prompt bắt đầu "Hay dung Google Search (khong tra loi tu tri nho)", truy vấn `site:<miền> …`, đòi tối đa 8 URL thật kèm câu nguyên văn, không có thì "khong co"; PDF ảnh phải qua `ocr-specs.mjs`.

**Tìm datasheet bằng Gemini web (thử 09/12, 30 động cơ lô 5):** 3 model / lượt, cuộc trò chuyện mới mỗi lượt; 7 / 30 có nguồn hãng / đại lý đã kiểm tay, 21 chỉ bán lẻ; 12 câu chép đúng số nhưng 3 lần xếp sai loại nguồn → luôn mở trang kiểm. Tốn ~9.000 token Claude / model (266k / 30). Tốt với Perkins, Baudouin, Scania, Cummins; gần như không ra nguồn hãng cho Yuchai, FAWDE, Wudong, Weichai M33. sdec.vn = trang SDEC chính hãng đọc được (sdec.com.cn chặn). Kết quả: `genbid-work\agy\gemini-web-thu\`. Khoa 09/12: chạy tiếp TUẦN SAU (hết token tuần), theo hãng tìm tốt; SDEC đọc thẳng sdec.vn bằng script.

**Giới hạn:** chỉ trong phiên có extension; mỗi lượt tạo một cuộc trò chuyện trong lịch sử Gemini của Khoa; hạn mức Pro chưa rõ; rủi ro Google chặn (Khoa đã biết). Việc rất lớn nên đi OpenRouter.
