# dong-co-chuan-hoa-43 — 43 động cơ công suất đường cũ (việc 1, Khoa 14/12/2026)

**Kết luận:** công suất 43 → 0 động cơ đường cũ; tốc độ (cùng nguyên nhân) 46 → 0. PR nháp **#1709** (`feat/dong-co-chuan-hoa-43`,
đầu nhánh 12f55f0a, base main f7b34c49, không phụ thuộc #1704). Dung tích 71 và tỉ số nén 4: nguyên nhân KHÁC, không sửa (liệt kê + C1–C3).

**Nguyên nhân thật** (đo bằng `standardOf` trên mọi bản ghi `suppliers/cn`, không dùng giả thuyết sẵn):
- 34 máy "một số đơn" (winco "ENGINE HP | 281", acepow "Max power output(HP)", bison "Output power(HP)" / "10HP"): bản chuẩn ĐÃ có số,
  ở `power_hp`; màn (`powerOf` + `has: power_kwm`) đòi `power_kwm` → đường cũ. Không phải khoá model, không phải lọc xăng / khí.
- 7 yangdong (Y4100, Y4102, YD380, YD385, YD480, YND485, YSD490): "| Rated power (HP) | 75/3000 | …" — spec-norm cố ý không đọc (nhãn
  chỉ nêu HP, ô hai số) → bản chuẩn không có mục công suất nào.
- 6BT5.9-G2, 8M33D975E310: fdk-energy n1007 "| Prime power / Speed (KW/RPM) | 961500", n1274 "… | 8901500" — chính tệp nguồn ghi vậy;
  số 961500 kW vượt dải → luật "một mục không hiện được thì cả model đường cũ" kéo cả 17 / 3 giá trị khác về đường cũ.
- 46 máy tốc độ: cùng luật đó (một ô hai tốc độ `[1500, 1800]` / khoảng "3000-3600" kéo cả model).

**Cách chuẩn hoá đã làm (#1709):**
- HP trơn: `powerOf` nhận model chỉ có `power_hp`, nhóm tải thêm một lượt `power_hp` (`GROUPS.power.more`). HP giữ HP, không quy đổi.
- "HP / tốc độ": `hpSpeedOf` (chỉ bản chuẩn) đọc 75 HP @ 3000 rpm, cùng luật `kwSpeed` có sẵn của spec-norm (tốc độ chuẩn
  1000/1200/1500/1800/3000/3600 và > 3 lần số đầu; nhãn nêu HP, không nêu kW / rpm).
- Ô dính số: `POWER_CELL_FIX` hai ca tường minh 961500 → 96/1500, 8901500 → 890/1500. Chứng minh trong CHÍNH tệp nguồn: nhãn "(KW/RPM)",
  dòng kế "| Standby power/ Speed (KW/RPM) | 106/1500" (975/1500), "| Output Frequency / Rated speed | 50Hz/1500rpm", "| Rated speed |
  1500 rpm"; tách khác (961/500…) trái tốc độ tờ ghi. Dòng nguồn đổi → ngoại lệ hết hiệu lực. `raw` vẫn là ô nguồn. → C4.
- Luật mới (được phép theo brief): một mục không đọc được → CHỈ mục đó hiện chữ nguồn nguyên văn "… (nguồn ghi như vậy, chưa đọc được
  số)", số khác vẫn bản chuẩn (công suất + tốc độ). Ô hai tốc độ / khoảng là một giá trị "1500 / 1800 rpm" / "3000–3600 rpm".
- Không đơn vị: giữ cột `figure` "(nguồn không ghi đơn vị)" như cũ (0 ca trong 43).

**Đo trước ↔ sau (6.952 động cơ, 11.131 doc; script riêng, TSV `dong-co-chuan-hoa-43-truoc-sau.tsv`):** 43 công suất + 46 tốc độ cũ→chuẩn,
không nhóm nào chuẩn→cũ; 9 doc đổi (chỉ `power_kwm` ×2, `power_hp` ×7); 0 số mất (rpm ở điều kiện; 961500 / 8901500 thay bằng
96 / 890 kWm theo ngoại lệ); khoá lọc tab Động cơ: 0 động cơ đổi. **Gợi ý cấu hình:** `candidates` chỉ đọc xi lanh / tỉ số nén / dung tích
của bản chuẩn — 0 doc đổi ở ba trường → top 30 không đổi theo cấu tạo (không đo lại); `power_kwm` 2 doc chỉ vào ghi chú `stdOther` lúc chấm.
**Test:** mới Node 5/5 + Playwright 4/4 (ảnh), liên quan Node 121/121, Playwright 67/67 (tự chạy); CI chờ trên 12f55f0a.
**Sau merge:** đăng lại bản chuẩn (dấu `readers`). **Câu hỏi:** `cau-hoi/man-dong-co-2.md` C1–C4 (không câu nào chặn #1709).

---

## Chi tiết

### Danh sách đủ: `dong-co-chuan-hoa-43.tsv` (164 dòng: nhóm, khoá, model, nguyên nhân, đường sau PR, giá trị cũ, giá trị bản chuẩn sau)

### Dung tích 71 (KHÔNG sửa — khác nguyên nhân, và dung tích bỏ phiếu ở Gợi ý cấu hình)
- 55 máy ô thiếu đơn vị: honny-dongguan n101 (45) / n102 (1) tiêu đề cột "排量 (A)" (nguồn ghi "A", không phải L); jlmech-wuhan n104 (7) /
  n102 (2) tiêu đề "Displacement" không đơn vị. Không suy đơn vị theo độ lớn → giữ đường cũ (màn hiện chữ nguồn). → C1.
- 16 máy số có dấu phẩy không đọc chắc (`unread`, luật 30/11/2026): powerpack "| Displacement | lt | 30,561" (11), himoinsa /
  himoinsa-china "Displacement: 1,642 L" (5). → C2.

### Tỉ số nén 4 (KHÔNG sửa)
- voltgent n1560–1563 (4D30TIG01/5, 4D36TIG00/5, 4D36TIG01/5, 4D36TIG03/5): "16.8±1:1" / "16.6±1:1" bản chuẩn đọc ra 1 → ngoài 4–30.
  Lỗi bộ đọc (dấu ±). Sửa sẽ đổi tỉ số nén Gợi ý dùng → PR riêng + đo top 30. → C3.

### Ảnh (`dong-co-chuan-hoa-43/`, dữ liệu thử dạng doc thật, tỉ lệ 2)
- `chi-hp-hai-toc-do-may-tinh.png` / `-dien-thoai.png`: 75 HP (3000 rpm) bản chuẩn; tốc độ 1500 rpm + 1500 / 1800 rpm.
- `mot-o-nguyen-van-may-tinh.png` / `-dien-thoai.png`: 106 kWm + "618-680 (nguồn ghi như vậy, chưa đọc được số)".

### Ghi chú quy trình
- Một lần sửa test bằng python heredoc: đã hoàn lại (`git checkout`) và sửa lại bằng Edit trước khi commit.
- `git commit && git push` chạy ghép một lệnh (PHIEN-CON nói ba lệnh riêng); không bị từ chối.
- `hpSpeedOf` / `POWER_CELL_FIX` chỉ ở bản chuẩn: catalog (đường cũ, tab Tổ máy, modelFacts) vẫn đọc như cũ.
