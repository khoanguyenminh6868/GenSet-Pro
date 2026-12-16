# easygen-2-dong — tách 2 dòng ghép hai cột của tờ Woodward n1004 (easYgen-600 / 800)

- Kết luận: XONG. PR nháp #1797 (nhánh `claude/easygen-2-dong`, đầu nhánh 097e47d4), CI xanh (`suppliers`, `server`). Không merge.
- Việc: Khoa duyệt 16/12/2026 (`cau-hoi/sua-nho-1612.md` C2 "sửa luôn 2 dòng"); C1 (`CTL_LINE_MODELS` dòng "| X | 166 | x 45 | mm3") giữ nguyên.
- Sửa = ngoại lệ TƯỜNG MINH, không nới luật nối dòng / `contEnd`:
  - `CTL_LINE_PARTS` (config-bot.mjs, cạnh `CTL_LINE_MODELS`): NCC + n + dòng nguyên văn → các phần; phần chung → cả 600 và 800, phần
    "easYgen-800: | 237 / 214" → chỉ 800. Các phần ghép bằng một dấu cách phải ra đúng dòng (không thì ngoại lệ không áp).
  - `CTL_VALUE_JOIN` (controllers-features.mjs): "| Operating Voltage | 8.0 VDC to 35.0 VDC, Continuous Power" + ô "Supply." của dòng
    đuôi → một giá trị `dc_supply`; `src.joinRow` = dòng đuôi; `raw` = dòng đầu + PHẦN của model ở dòng đuôi (raw 600 không có ô 800).
  - Kiểm chéo `checkCtlFeatureValues` nhận dạng mới, bắt `joinRow` / `raw` sửa tay (test).
- Thứ tự cột: xác định từ chính tệp nguồn `sources/woodward/1004.md` (ô cột trái luôn đứng trước ô "easYgen-800:" của cột phải) và tờ chị
  em n1001 cùng câu "Operating Voltage | … Continuous Power" + "(Reverse polarity protected) | Supply.". KHÔNG xem được ảnh trang / chữ
  -layout: cloud bị chặn www.woodward.com (403), repo không có PDF. Nếu cần chắc theo ảnh trang thì soát trên máy Windows.
- Đo (so MỌI dòng, main b56bf40e ↔ nhánh; script riêng ngoài repo):
  - Fact `modelFacts` BĐK (mọi `controller:*`, 111.801 → 111.805 dòng): chỉ easYgen-600 180 → 182, easYgen-800 180 → 182 (chi tiết dưới).
  - `controllerFeatures` (mọi model): chỉ 2 giá trị đổi — `dc_supply` easYgen-600 và 800:
    "8.0 VDC to 35.0 VDC, Continuous Power" → "8.0 VDC to 35.0 VDC, Continuous Power Supply". Không giá trị nào thêm / mất.
  - Bản chuẩn BĐK (`standardOf` 7 hãng BĐK): 154 doc, băm `hashOf` giống hệt; easYgen-600 / 800 CHƯA có doc (không có trong danh mục
    BĐK `controllers`) nên bản chuẩn không đổi. Kiểm chéo 4.057 giá trị ctl-sheet, 0 lỗi (cả main và nhánh).
  - Top 30 (`do-gop.mjs`, cùng bidhist tải 16/12 00:00 UTC, 990 gói, 1.129 lượt, 0 lượt lỗi): main ↔ nhánh GIỐNG TỪNG BYTE
    (sha256 9ff95ee5f9b860a8…). Lượt nhánh chạy trên cây b56bf40e + diff = nội dung 097e47d4 (meta ghi commit gốc).
- Test: mới `suppliers/easygen-2-dong.test.mjs` (5 test, đọc tệp nguồn thật); `easygen-to-chung.test.mjs` đổi số fact 180/180 → 182/182;
  tự chạy: `controllers-features` 28/28, 189 test bdk-* / ctl-* / dse-hai-cot / r154-r276 / std-ctl / spec-std-ctl … đạt, `verify.mjs` 0 lỗi.
- Bẫy ghi vào `suppliers/CLAUDE.md` (thay đoạn "Bẫy còn lại, CHƯA sửa" của mục tờ chung, không cộng dồn).
- Câu hỏi: `cau-hoi/easygen-2-dong.md` — C1 (không chặn): tờ chị em n1001 (easYgen-1600 / 1700 / 1800) vỡ cột y hệt và ba model
  KHÔNG có `dc_supply`; đề xuất giao một việc nhỏ cùng kiểu (thêm mục `CTL_LINE_PARTS` / `CTL_VALUE_JOIN`), soát theo ảnh trang.

## Chi tiết fact đổi (woodward n1004, `row` = chỉ số dòng trong bảng lưu)

| model | trước | sau |
|---|---|---|
| EASYGEN600 | (không có dòng 69) | + 69 `\| (Reverse polarity protected) \| Supply.` |
| EASYGEN600 | (không có dòng 74) | + 74 `\| Minimum supply voltage \| 6.5 V` |
| EASYGEN800 | 69 `\| (Reverse polarity protected) \| Supply. \| easYgen-800: \| 237` | 69 `\| (Reverse polarity protected) \| Supply.` + 69 `\| easYgen-800: \| 237` |
| EASYGEN800 | 74 `\| Minimum supply voltage \| 6.5 V \| easYgen-800: \| 214` | 74 `\| Minimum supply voltage \| 6.5 V` + 74 `\| easYgen-800: \| 214` |

Dòng nối tiếp "| x | 172 | x 45 | mm3" và "| x | 160 | mm2" vẫn chỉ của 800 (đi với PHẦN CUỐI = cột phải); "| X | 166 | x 45 | mm3",
"| x | 141 | mm2" vẫn chỉ của 600.

## Chi tiết giá trị đổi (`controllerFeatures`)

| model | trước | sau |
|---|---|---|
| EASYGEN600 | `dc_supply` "8.0 VDC to 35.0 VDC, Continuous Power", src row 66, raw = dòng 66 | "8.0 VDC to 35.0 VDC, Continuous Power Supply", src row 66 + joinRow 69, raw = dòng 66 + " \| (Reverse polarity protected) \| Supply." |
| EASYGEN800 | như trên | như trên, raw = dòng 66 + " " + cả dòng 69 (cả hai phần là của 800) |

Ghi chú: dấu chấm cuối "Supply." bị bộ đọc chung (`tidy`) bỏ như mọi giá trị khác; "(Reverse polarity protected)" là chú thích ở cột
nhãn, không vào giá trị (giữ trong `raw`).

## Cách đo
- Script tạm (scratchpad, không commit): `modelFacts({engines:[],alternators:[]}, mọi cn)` lọc `controller:*` + `controllerFeatures(7 hãng)`
  + `standardOf(7 hãng)` băm từng doc + `checkCtlFeatureValues`; in TSV đã sắp, `diff` main ↔ nhánh: 8 dòng khác (liệt kê ở trên).
- Top 30: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --save-bidhist / --bidhist` (main lưu bidhist,
  nhánh dùng lại), `cmp` hai tệp kết quả.
- Phép kiểm CI: lượt chạy `suppliers` https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49680425626 (xanh trên 097e47d4).
