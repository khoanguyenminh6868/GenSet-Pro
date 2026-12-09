09/12. Sửa nhóm B (bot vận hành): XONG, đủ mọi mục bảng kiểm (bỏ R061, R062, R183, R187, R188, R191, R192). Phiên dừng.
Đã merge: #1390, #1394, #1395, #1398, #1401, #1403, #1404, #1407.
Chờ soát: #1415 @a3b3cf69 (P1–P4 của #1403 theo Khoa chốt, C1–C3 của #1404, F1 của #1407; kèm sửa 1 dòng test Wait-Worker).
Chưa chép #1415 sang genbid-hsmt\; sau merge chạy update-bot. Chưa chạy thật Sync / Lấy tệp (bot tắt).
Sổ "treo": git chạy rất chậm (fetch 153 s, rev-list 114 s, quá 480 s thì tự dừng); lượt sau bình thường. Chưa rõ vì sao git chậm.
Kiểu treo khác: tiến trình tác vụ -Quiet PID 3048 (từ 10:42 09/12, CPU gần 0) không ghi dòng "bắt đầu": đứng trước khi script chạy. Không tắt.
