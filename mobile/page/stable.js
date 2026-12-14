async (read, wait = (ms) => new Promise((r) => setTimeout(r, ms))) => {
  // Trang nạp tệp nhiều đợt: đọc ngay khi khung vừa hiện thì thiếu (IB2600617747, 15/12/2026: 3 tệp, 1,5 giây sau mới đủ 4, sót bản vẽ).
  // Đọc tới khi ba lần liền cùng số tệp (cách nhau 1,5 giây), tối đa 10 lần. Không có tệp / lỗi: files-extract.js đã tự chờ 20 giây.
  let r = await read(), same = 1;
  for (let i = 1; i < 10 && same < 3 && r.files && r.files.length; i++) {
    await wait(1500);
    const n = await read(), count = (n.files || []).length;
    if (count < r.files.length) continue; // đọc hụt: giữ bản đủ hơn
    same = count === r.files.length ? same + 1 : 1;
    r = n;
  }
  return r;
}
