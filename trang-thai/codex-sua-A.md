# codex-sua-A — bước 1 SỬA, nhóm A Web (09/12/2026)

- Đã merge: #1408 (R325), #1416 (R096), #1419 (R098–R100).
- PR nháp chờ: #1392 (R319), #1396 (R327), #1399 (R335), #1402 (R014), #1406 (R313), #1412 (R323, đã gộp main 77054c72), #1423 (R318, R321 một phần, R322, R326; đã gộp main be8971aa), #1425 (R316, R317), #1432 (R331, R334, R337), #1435 (Web 3: R324, R330, R332, R333, R336; R329 bỏ vì nằm vùng thẻ cấu hình PR 4). Web 2, Web 3 xong. #1436: hai điểm nên sửa của soát #1412 N1, #1408 N1.
- 09/12 (phiên Claude nối tiếp): API + test → PR nháp #1440 (fix/a-api c4af51a7); spec-norm → #1442 (b177d48c, sau merge đăng lại bản chuẩn); R024 → #1443 (cd64ae63, SQL trong PR, Khoa tự áp); R321 trọn → #1446 (4d2420e4, chép bot sau merge). CÒN: (xong, xem dòng dưới).
- 09/12 ~UTC chiều (phiên nối tiếp 2): gộp nhỏ #1391 N1–N4 + #1435 R330 → PR nháp #1447 (fix/a-nho f17f4ea5, worktree wt-a-nho). Test mới đỏ trên main / xanh trên nhánh (composed 29/29, Playwright cfg-composed + web3 9/9). Nhóm A hết việc trong bàn giao; chờ soát / merge các PR nháp. wt-a-api giữ (#1446).
- R024: chỉ sửa schema.sql, lệnh SQL ghi trong PR để Khoa áp.
- Việc riêng cuối nhóm A (sau Web 3 / API, điều phối 09/12): R321 trọn, đổi id hsmttext ở web + genbid-sync + config-bot + Publish-GenBidHsmt.ps1, đọc được id cũ, có test, chép bot chỉ sau merge.
