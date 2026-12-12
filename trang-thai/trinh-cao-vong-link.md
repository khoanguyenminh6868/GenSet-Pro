# trinh-cao-vong-link
- 2026-12-12 ~18:50 UTC. #1532 đã merge (main `0c7679a79e7dac1b1e47c47bdd3301e60153c7bb`).
- MỚI: PR nháp #1540 `fix/trinh-cao-dia-chi` đầu nhánh `570aeed8bd3c2d9797964556e1da3c17638fb2a9` (từ main 0c7679a7): hỏi đúng địa chỉ như trang viết (giữ "/" cuối, `askUrl`; `urlKey` không đổi), cả `controllers --crawl`; M1 `baseOf` chỉ thẻ thật trong `<head>` cùng host, bỏ chú thích / script; M2 test `datasheetLinks`. 2.852 test (1 kỳ vọng cũ đổi theo "/"), verify 0 lỗi.
- Đo URL đã lưu (`nghiem-thu/trinh-cao-dia-chi.tsv`): 1.411 địa chỉ / 107 NCC nay hỏi có "/" (1.309 trang cũ, 93 trang bắt đầu, 9 website); 93 cặp cùng urlKey (91 khác www / http, 2 chỉ khác "/" linz-electric) vẫn hỏi một lần → không đọc trùng.
- xingguang: CHỜ điều phối merge #1540 rồi cào lại với starlightgenset.com (nhánh dữ liệu `data/xingguang-starlight` `b551e07be57f8367e30dcd05d9179b0fd2a8bd38`, chưa PR). Điều kiện nhận: không mất model web còn; mất thì chỉ trang đã gỡ; kém hơn thì giữ cũ. jsxggx.com lỗi TLS không lách.
- Bị chặn: send_message về phiên điều phối bị từ chối (elevated_session_untrusted_device) → chỉ ghi tệp này.
