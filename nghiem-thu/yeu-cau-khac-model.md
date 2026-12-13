XONG: PR nháp #1651 `claude/yeu-cau-khac-model-dau-phat`, SHA cuối `83bf7c10` (bản đầu `fb73be6e`; sửa sau soát `5cfa2913`; gộp main `e612db65`), CI xanh (suppliers, server), mergeable clean.

**Sửa sau soát #1651 (lỗi điều phối nêu):** cấu hình dùng đúng model "Yêu cầu khác" nêu mà HSMT nêu model khác ở MỤC KHÁC: trước đây check HSMT vẫn not_met nên cấu hình bị bỏ; nay check đó là chưa rõ "theo Yêu cầu khác" (`altUser`), check của chính người dùng không đụng. Lượt sau người dùng bỏ "Yêu cầu khác" → luật HSMT (chưa rõ + NCC chứng minh tương đương); đổi model → not_met. Test hai mục khác nhau qua `rankConfigs`: UCI274 được giữ, TAL-A44-J và UC274F bị bỏ; lũy đẳng hai lượt. Cây gộp main `e612db65`: suppliers 3.208 qua / 0 đỏ; chấm lại 22 lượt giống từng byte với main (55 / 38).

# yeu-cau-khac-model — "Yêu cầu khác" nêu model đầu phát; tên BĐK giữ chỗ (13/12/2026)

## Tóm tắt (30 dòng đầu)
- **Kết luận:** làm xong hai việc điều phối giao (Khoa chốt 13/12). Chấm lại 22 lượt / 102 cấu hình: **0 đổi**, kết quả giống hệt `main` từng byte, như kỳ vọng (còn 54, bỏ 39).
- **(1) `altModelChecks` phân biệt nguồn yêu cầu** (`suppliers/config-bot.mjs`):
  - Yêu cầu `alt_model` người dùng gõ (`from: "user"`): model khác → **không đạt** (không hạ), nên cấu hình bị bỏ.
  - Yêu cầu từ HSMT: chưa rõ, như #1642.
  - HSMT và "Yêu cầu khác" cùng nêu: theo "Yêu cầu khác". Check `altEquiv` đã bị hạ ở lượt trước thì trả về not_met và gỡ đúng câu code đã ghi (dựng lại câu bằng `altEquivText`, không dùng regex).
  - Cấu hình dùng đúng model người dùng nêu: không đổi gì, kể cả khi HSMT nêu model khác.
- **`config-prompt.md`:** dòng 134–137 ("Yêu cầu khác": nêu hãng / model thì cấu hình không chào là `not_met`) nay ghi rõ là cả model đầu phát, chỉ model HSMT nêu mới là `unclear`, cả hai cùng nêu thì theo "Yêu cầu khác". Đoạn model đầu phát (dòng 326–330) thêm câu "không áp cho model gõ ở Yêu cầu khác". Hai chỗ nay khớp mã.
- **(2) Soát #1642 L2:** hàm `ctlName` coi "Không có", "không", "N/A", "-", "—", "chưa rõ", "chưa có", "chưa ghi", "none", "null", "unknown", "tbd", "?", chuỗi chỉ có dấu cách / dấu gạch là KHÔNG có tên. Hàm dùng ở cả vế "có BĐK" (trước đây `controller.model` toàn dấu cách vẫn được coi là có BĐK, từ trước #1642) lẫn vế "có tên / hãng chưa nguồn" của `noController`. Kết quả: các ca này vẫn không đạt.
- **Chấm lại 22 lượt** (`check` + `rankConfigs`, không AI, không ghi web; nền `main` `64d46135` ↔ PR `fb73be6e`, cùng dữ liệu): `cmp` hai tệp kết quả giống từng byte. Chạy hai lần: 0 lệch. Lý do 0 đổi: không lượt nào có yêu cầu `from: "user"`, và không cấu hình nào có tên BĐK giữ chỗ (đã quét).
- **Test:**
  - Test mới `yeu-cau-khac-model.test.mjs` 5 ca: người dùng gõ → bỏ; chỉ HSMT → chưa rõ; cả hai → theo người dùng, gồm cả trả về not_met và lũy đẳng; đúng model người dùng → không đổi; 12 chữ giữ chỗ × 4 dạng `controller` → bỏ, tên thật như cũ.
  - `chua-ro-ba-ca.test.mjs` vẫn 10 / 10.
  - `node --test suppliers/*.test.mjs`: **3.184 qua, 0 đỏ, 2 bỏ qua**. `verify.mjs`: 0 lỗi (438 bản ghi).
- **Top 30:** không đụng `candidates` / `modelFacts` (chỉ `noController`, `altModelChecks` và tài liệu), nên không đổi.
- **Không làm:** không đăng lại lượt cũ. Câu 1 và câu 2 của `chua-ro-ba-ca.md` giữ như đề xuất (điều phối đã trả lời).
- **Câu chờ Khoa:** không có.
- **Hạn chế:** chưa có ca thật "Yêu cầu khác" nêu model đầu phát trong 22 lượt, nên luật này chỉ được kiểm bằng test. Code nhận yêu cầu người dùng qua `from: "user"`, trường mà agent ghi theo `config-prompt.md`; agent quên ghi `from` thì yêu cầu bị coi như của HSMT (chưa rõ).
