# bdk-don-1324: dọn bộ đọc BĐK sau #1324 (07/12/2026)

## Tóm tắt (30 dòng đầu)
- **Kết luận:** xong cả ba việc. Mỗi việc sửa bằng luật, không thêm ngoại lệ từng dòng.
  - PR nháp **#1342**, nhánh `bdk-don-1324`, đầu nhánh `72c98a77`, từ main `fd86da63` (đã có #1324). Chưa merge.
- **Bản chuẩn: 9.830 doc giống hệt từng byte** so với main (`spec-standard.mjs --out`, `diff -r`).
  - Cả ba việc đều không đổi giá trị nào, không đổi dòng nguồn nào.
  - `controllers-features --list`: 7.252 cặp, giống hệt main.
- **Việc 1, phím gắn nhầm model.** Luật mới trong `controllerSheetFacts` (config-bot.mjs):
  - Đuôi "(unavailable for X)" / "(only suit for X)" nằm ở dòng SAU giới hạn model của phím ngay trên, tính từ dòng "| Phím | …" tới trước dòng đuôi.
  - Phím đôi Close ↔ Open ngay sau, không có đuôi riêng, nhận cùng giới hạn (cùng tên và cùng chữ, chỉ đổi close ↔ open). Lý do: bản PDF chỉ để lại một đuôi cho cả cặp.
  - Mức dòng, so TOÀN BỘ mọi (NCC, n, dòng, model): 95.802 → 95.793 cặp. **9 mất, 0 thêm.**
    - 6 cặp đúng như soát lần 2 nêu: 1006:293–296 bỏ HGM9620; 1007:196, 198 bỏ HGM7120N.
    - **3 cặp thêm, cùng loại lỗi, main vốn có** (soát chỉ so main ↔ #1324 nên không thấy):
      - 1006:290 "| Gen Close/Open | … (unavailable for" + "HGM9610)": bỏ HGM9610.
      - 1006:298 "| Open | Control open" (đôi của Close "… (unavailable for HGM9620)"): bỏ HGM9620.
      - 1007:194 "| C/O | … close or open …" + "(only suit for HGM7120N)": bỏ HGM7110N.
    - Cả 9 cặp đúng theo chữ nguồn. Mọi tờ / bảng khác không đổi cặp nào.
  - Giữ như cũ:
    - 1006:292 "Mains Close/Open": đuôi bị mất trong PDF, không có phím đôi, nên vẫn thuộc cả hai model.
    - Các dòng đuôi "HGM9610)", "HGM9620)", "(only suit for …)" vẫn chỉ thuộc model mà chúng nêu.
- **Việc 2, `VARIANT_WORD`.** Thêm SMS, Ethernet, RS232, GPS, 3G, 4G, NB-IoT.
  - 6 dòng của sices 1002 nay không còn là "dòng GC315 gốc": 53, 55, 87, 98, 115, 194.
  - 0 giá trị đổi:
    - 53, 87, 194: trước đây bị chặn nhờ bảng loại, nay bị chặn bằng luật.
    - 55, 98, 115: trước đây cũng không cho giá trị.
- **Việc 3, bỏ ngoại lệ woodward 1003** trong `SHARED_ALARM_SHEETS`. Đầu ra giống hệt: EASYGEN3200 vẫn đủ 9 protections và cùng bộ trường với EASYGEN3100 (test `bdk-bo-doc-c`).
- **Kiểm:**
  - `node --test suppliers/*.test.mjs`: 2.376 pass / 0 fail / 2 skip. `bot/test`: 184/184.
  - `verify.mjs`: 436 bản ghi, 0 lỗi; one-source 0 lỗi. `spec-standard-check`: ctlSheetBad 0.
  - CI của `72c98a77`: suppliers success, server success, Vercel success.
- **Top 30: giống hệt từng byte** (`cmp` out.json). Main `fd86da63` ↔ nhánh `72c98a77`, cùng một bidhist: 875 gói, 995 lượt, 0 lượt lỗi.
- Câu cần Khoa quyết: không có.

## Chi tiết
### Cách đo (script tạm ở scratchpad, không commit)
- `rows.mjs <repo>`: ghi mọi (NCC, n, bảng, dòng, model) của `controllerSheetFacts` trên mọi tệp `suppliers/cn/*.json` có role `controller_maker`. Dòng là chỉ số 0 của `rows`, cùng cách đánh số với soát #1324. Sau đó `diff` main ↔ nhánh.
- `spec-standard.mjs --out` trên main và nhánh, rồi `diff -rq`: không khác tệp nào.
- `controllers-features.mjs --list` trên main và nhánh, rồi `diff`: không khác dòng nào.
- `gc315.mjs`: so `baseGC315Line` cũ ↔ mới trên mọi dòng của mọi tờ sices.
- Top 30: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <code> <cn> out.json`, main và nhánh dùng chung một bản bidhist (lưu ngoài repo).

### Luật phím (config-bot.mjs, trong vòng lặp `controllerSheetFacts`)
- Dòng phím: `| Chữ hoa … | …`. Các dòng sau thuộc phím đó khi bắt đầu bằng chữ thường hoặc "(", hoặc khi chúng đóng đuôi.
- Đuôi: chữ gộp của phím (bỏ dấu "|") kết thúc bằng `(unavailable|not available|only suit|only suitable|only available) for MODEL)`. MODEL phải là model của tờ, và không phải mọi model của tờ.
- Một dòng mà giới hạn sẽ làm mất hết model thì giữ nguyên.
- Phím đôi: phải là dòng phím ngay sau dòng đuôi. Tên của nó là tên phím trước sau khi đổi close ↔ open. Chữ mô tả (≥ 2 từ) là đầu của mô tả phím trước sau khi đổi close ↔ open. Phím đôi có đuôi riêng thì theo đuôi đó.
- Test: `ctl-sheet-facts.test.mjs` có thêm một test cho 1006 / 1007 thật và một bảng dựng tay (Start sau Stop không phải phím đôi; model ngoài tờ không giới hạn).
- `suppliers/CLAUDE.md`: đã ghi luật và bẫy ("Mains Close/Open" mất đuôi).

### Tệp
- `nghiem-thu/bdk-don-1324.tsv`: bảng A gồm 9 cặp đổi (chữ dòng, đánh giá); bảng B gồm 6 dòng GC315.
