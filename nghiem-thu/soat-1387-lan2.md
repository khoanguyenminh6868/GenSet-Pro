# Soát độc lập #1387 lần 2 (fix/s1l2-r1-pha 2b38ded7, tờ đầu phát theo số pha) — 09/12/2026

## Tóm tắt (30 dòng đầu)
- **KẾT LUẬN: KHÔNG ĐẠT** — L1 lần 1 (fdk "| Phase | Three") đã sửa, nhưng còn cùng loại lỗi: **29 / 565 nguồn tự ghi số pha mà ra null** (L2 dưới),
  nên luật hai chiều Khoa chốt vẫn áp lệch: **19 lượt hạng 1** đổi khi đọc đúng số pha các nguồn đó. Sửa nhỏ, không đổi thiết kế.
- **L2 (chặn):** (a) himoinsa ×13 + himoinsa-china ×13: mỗi trang là MỘT tổ máy, ghi số pha ở bảng dòng gộp "| | Voltage | Frequency | Phase |
  Alternator | Type of connection | … | 230 V (m) | 50 Hz | Single phase | S0L1.P1 | Double delta" (11 trang Three, 15 trang Single). Báo cáo tác giả
  ghi "trang liệt kê máy 1 và 3 pha" là SAI: "Single phase / Three phase" ở dòng 57–59 là menu lọc của trang. (b) aosif n1065 "| Phases/Poles | 03/04"
  (giá trị "03"). (c) sanq-power n1001 / n1069 "| • Number of phase power | 3" (nhãn có "•", chữ "power"). Fact của các nguồn này (airflow himoinsa;
  avr / eff / insul / ip / overspeed S7L1DG4; excit / insul / ip AS1359) đang cộng cho mọi tổ máy.
- **Ảnh hưởng đo được** (PR ↔ PR + ghi đè đúng số pha 29 nguồn, cùng bidhist): 98 lượt top 30 đổi, **19 lượt đổi hạng 1** (16 HSMT 1 pha, 3 HSMT không
  nêu): dòng hạng 1 của PR luôn là kaihua-genset 403D11G / S0L1H1, giữ +3 khoá airflow chỉ từ trang himoinsa BA pha (HYW-8 T5) ở gói 1 pha → 266 → 263,
  sanq-power 403D11G / PI044E (266, không đổi) lên hạng 1. Gốc ↔ PR+sửa: 181 lượt top 30, 91 hạng 1.
- **72 lượt đổi hạng 1 của PR: xác nhận** (gốc ac0c7577 ↔ 2b38ded7, bidhist tải lại 2026-12-09T03:24:05Z, 875 gói / 995 lượt, 0 lỗi): đúng 143 lượt
  top 30 / 72 hạng 1 như tác giả; mọi dòng chỉ giảm (5.792 dòng-lượt giảm trên toàn `all`, 0 tăng — đếm theo khoá dòng ra 123 "tăng" giả vì khoá trùng,
  so theo đa tập điểm thì 0). Dòng cũ bị đẩy xuống vì fact nguồn ba pha của đầu phát không còn cộng ở gói 1 pha (đúng luật). Dòng hạng 1 mới: **72 / 72
  giữ nguyên điểm khi sửa L2** → không dùng fact nguồn khác số pha theo nghĩa điểm (S0L1L1 vẫn có khoá airflow từ trang himoinsa-china n146 MỘT pha).
- **Test / CI:** CI đầu nhánh 2b38ded7: suppliers / server xanh. Gộp thử origin/main 2113030a: sạch (main sau ac0c7577 chỉ đổi bot / bộ nhớ);
  `node --test suppliers/*.test.mjs` trên bản gộp 2.527 ca, 2.525 qua, 0 lỗi, 2 bỏ qua; verify 440 bản ghi 0 lỗi, one-source 236 / 0 lỗi.
- **Soát 565 nguồn (không lấy mẫu, bảng A ở `.tsv`):** 495 ba pha đúng, 2 một pha đúng (stamford 1085, long-gen 1001), 38 null đúng, 29 null SAI (L2),
  1 lệch luật: beidou-yangzhou n103 "| Phase | Three phase / Single Phase" ra 3 (ô mở bằng Three) — theo luật "ghi cả hai → null" phải null (N1).
  Không nguồn nào ra số pha ngược chữ nguồn.
- **Đề xuất sửa L2 (cho tác giả):** ô trọn "Single phase" / "Three phase" trong dòng CÓ "|" ở trang NCC (dòng menu không có "|"); giá trị nhãn pha
  nhận số 0 đầu ("03"); nhãn bỏ ký tự đầu dòng "•" và nhận "Number of phase power" bằng mẫu tường minh; chạy lại soát 565 nguồn + đo top 30.
- **Câu hỏi nguồn ghi CẢ HAI số pha — ý kiến độc lập: GIỮ dùng cho mọi tổ máy (đồng ý tác giả).** 15 nguồn (leroy-somer-fuzhou ×12, genlitec 1002 / 1003,
  kwise 1002), 526 fact: excit 117, ip 116, insul 98, vreg 90, thd 53, wires 24, overspeed 24, eff 2, avr 2 — đặc tính chung của khung, tờ ghi MỘT giá
  trị cho cả bản 1 và 3 pha. Đo biến thể bỏ hẳn (PR ↔ biến thể): 469 lượt top 30 đổi, **56 lượt đổi hạng 1, 33 là gói BA pha** (TAL-A44D / A46F /
  A40G … mất 18 điểm = 6 khoá) — phạt Leroy-Somer ở gói ba pha mà không có lý do số pha. Ngoại lệ nhỏ (N2): kwise n1002 "| 50Hz400V Efficiency | % | 83.7 …"
  là hiệu suất ở 400 V ba pha → nên mang pha 3 riêng dòng đó (2 fact eff KAL184E3).
- **Câu cần Khoa / điều phối quyết:** (1) trả #1387 về tác giả sửa L2 (đề xuất: có); (2) chốt "nguồn ghi cả hai số pha dùng cho mọi tổ máy" (đề xuất: giữ).

## Không chặn
- N1 beidou-yangzhou n103 ghi cả hai mà ra 3 (test tác giả cố ý: `P("| Phase | Three phase / Single Phase", {free:false}) === "3"`) — lệch với luật "ghi cả hai → null".
- N2 kwise n1002 eff "50Hz400V" (trên).
- N3 30 tờ hãng stamford-avk-china 1001–1008 / 1011–1015 / 1040 / 1041 / 1060–1063 và wintpower 1002–1011 / 1013 ra 3 chỉ nhờ chữ tự do "three-phase full
  wave bridge rectifier" (chỉnh lưu kích từ), "MX341 … three-phase rms" (cảm biến AVR), "Three-phase | Short Circuit Decrement Curve". Kết quả ĐÚNG (tờ cuộn
  dây 311 / 312 / 14 / 13 "STAR CONNECTED"), nhưng căn cứ không phải số pha đầu ra: tờ một pha định dạng cũ sẽ ra 1/3 → null → lại cộng cho tổ máy 3 pha.
  Nên thêm "rectifier" / "MX341…rms" / "short circuit" vào PH_SKIP và lấy căn cứ từ "Star / Delta / Series Star".
- N4 tecgen-fujian n133 chỉ có "14, Three-phase output meets differing requirements" (chữ tự do trang NCC) → null; theo luật hiện tại chấp nhận được.
- N1 / N3 soát lần 1 (`check` lấy số pha HSMT cả bài; "AVR Power") còn nguyên, tác giả đã ghi "sửa sau".

## Chi tiết cách soát
- `audit.mjs` (script tạm, không commit): dựng `modelFacts` trên `cn/` của nhánh, gom mọi fact đầu phát theo nguồn (565), lấy `phase` từng fact (mỗi nguồn chỉ
  một giá trị) + `sheetPhaseOf` + `sourcePhases` có / không chữ tự do + số pha dòng `ratingsOf`; `why.mjs` in từng dòng làm `sourcePhases` ra số pha (đúng cờ
  `free` như `sheetPhaseOf`), gộp theo mẫu (138 mẫu, đọc hết); bộ dò rộng độc lập (single / one / 1-ph / 1φ / 单相, three / 3-ph / 三相 …) in mọi dòng pha
  của 565 nguồn: 91 nguồn ba pha có dòng chữ "single" — đọc hết, đều là ổ bi đơn, "single step", loại sự cố ngắn mạch, câu mẫu gfe, cảm biến AVR, bài viết
  huali về tải một pha trên máy ba pha, thanh bên (hosem 112, tecgen 117 / 121), "One phase is optional" (huachai-deutz ×11, nhãn "| Phase | three phase").
- Đo top 30: `do-gop.mjs` 4 cây trên CÙNG bidhist (tải 2026-12-09T03:24:05Z, lưu ngoài repo): gốc ac0c7577 (cha main của PR), PR 2b38ded7, PR + ghi đè số pha
  29 nguồn L2 (đọc tay, bảng A), PR + "ghi cả hai → không dùng" (`phaseFits` trả false). Bảng B (19 lượt), C (72 lượt), D (56 lượt) ở `soat-1387-lan2.tsv`.
