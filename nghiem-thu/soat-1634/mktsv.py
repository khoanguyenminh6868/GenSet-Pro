import json,sys,re
src=sys.argv[1]; out=sys.argv[2]
b=json.load(open(src))
J=lambda *a:a
def judge(k,lab,c,x):
    it=x['item']; name=c['name']
    q=lambda s:(s or '').replace('\t',' ').replace('\n',' ')
    if it=='Đồng bộ thương hiệu':
        if k=='IB2600594596' and 'Cummins' in name: return ('NGHI','Hai bộ phận (động cơ Cummins + đầu phát Stamford, cùng nhóm Cummins) cùng hãng, nhưng code lấy "nhà sản xuất tổ máy" là xưởng lắp ráp (FDK / Victory / Koten) nên 0/3. HSMT: "đồng bộ 02 trong 03 bộ phận … bởi nhà sản xuất máy phát điện". Luật có sẵn; nếu hiểu "2/3 cùng hãng" thì cấu hình đạt.','luật có sẵn; 594596 cỡ 300 (1 cấu hình)')
        return ('ĐÚNG','Hai bộ phận đã rõ hãng khác nhau (hoặc 3 hãng khác nhau / xưởng lắp ráp không làm động cơ ngoại): không thể đạt 3/3 hay 2/3 theo cách đọc HSMT.','')
    if it=='Tỷ số nén': return ('ĐÚNG','Mọi nguồn của động cơ ghi số ngoài ngưỡng HSMT (kiểm lại trong DB NCC: không có nguồn nào trong ngưỡng).','')
    if it=='Bộ điều tốc':
        if k=='IB2600574589': return ('NGHI','Nguồn mâu thuẫn: bảng jet-power n135 và haitai-weifang n104 ghi "Mechanical" cho WP13D385E200 nhưng jet-power n113 (WP-400), agestar 103/107, landtop 104 ghi "Electronic / Electrical" cho cùng động cơ. not_met dựa trên nguồn mâu thuẫn lẽ ra "chưa rõ" (bộ điều tốc không đi qua luật nguồn mâu thuẫn).','luật có sẵn; 574589 (1 cấu hình)')
        return ('ĐÚNG','Dòng nguồn của chính cấu hình ghi bộ điều tốc cơ khí, HSMT đòi điện tử; không nguồn nào ghi điện tử.','')
    if it=='Bộ điều khiển của cấu hình':
        if k=='IB2600581977': return ('LƯỢT ĐO','Bản lưu có BĐK DSE8610 (nguồn sanq-power n3001); khi chấm lại bằng DB NCC hôm nay nguồn đó không còn (sanq-power bị đọc lại) nên code coi như không BĐK. Không ảnh hưởng: cấu hình còn trượt đồng bộ thương hiệu.','không đổi kết quả')
        if k=='IB2600595853': return ('NGHI','Cấu hình internet (QSZ13-G3, depco-power) không ghi BĐK nào; agent đã viết check "chưa rõ", code (NO_CONTROLLER, luật Khoa 02/11) đổi thành không đạt. Không có chữ nguồn nói BĐK trượt. Bản lưu là của lượt 02/11/2026 01:32Z, có thể trước khi agent được dặn luôn chọn BĐK; chạy lại agent thì khả năng cao có BĐK. Đây là cấu hình DUY NHẤT của gói → chấm lại bằng code cho 0 cấu hình chỉ vì thiếu tên BĐK.','luật có sẵn + lượt cũ; 595853 về 0')
        return ('NGHI','Bản lưu đã có check not_met này (BĐK chỉ nêu hãng "Deepsea, Smartgen, ComAp" ở dòng tuỳ chọn của NCC, không có model). Coi như không có BĐK; cũng có thể là "chưa rõ" (NCC chào BĐK tuỳ chọn).','luật có sẵn; 604739 cỡ 1.000 (1 cấu hình)')
    if it=='Hãng động cơ': return ('ĐÚNG','HSMT: động cơ phải do chính nhà sản xuất tổ máy sản xuất; tổ máy do xưởng lắp ráp (Westinpower / Mecca / Longkai / FDK) với động cơ hãng khác.','')
    if it=='Dung tích xi lanh':
        if k=='IB2600601829' and 'Perkins' in name: return ('NGHI','4,4 L (4400 cm³) so với "4,5 L" bare: đúng luật 03/11 (số trơ = mức tối thiểu) nhưng chỉ thấp hơn 2,2 %, sát ngưỡng làm tròn của HSMT; luật tỉ số nén có làm tròn, luật dung tích thì không.','luật có sẵn; 601829')
        return ('ĐÚNG','Nguồn ghi dung tích thấp hơn hẳn HSMT.','')
    if it=='Số xi lanh': return ('ĐÚNG','3 xi lanh so với 4 xi lanh HSMT (dòng bảng ghi L3).','')
    if it.startswith('Kích từ đầu phát'): return ('NGHI','Nguồn: bản tiêu chuẩn SHUNT, ghi chú "cần đặt bản AREP" nghĩa là đặt được; lẽ ra là "xác nhận khi đặt hàng" (chưa rõ). Cấu hình vẫn trượt số xi lanh / dung tích nên không đổi kết quả.','không đổi kết quả')
    if it=='Model đầu phát': return ('NGHI','HSMT nêu đích danh đầu phát Leroy-Somer TAL-A44-J, không ghi "hoặc tương đương" ở dòng này; đầu phát khác (Stamford UC274F / Bobig BW-274E) bị agent chấm not_met. Theo chữ HSMT là trượt, nhưng Luật Đấu thầu coi nhãn hiệu nêu đích danh là "hoặc tương đương" và config-prompt (dòng 309) dặn không viết not_met cho hàng tương đương chỉ vì khác hãng.','chính sách; 609805 (2 cấu hình)')
    if it.startswith('Truyền thông'): return ('ĐÚNG','Tờ hãng SmartGen: HGM6120N không có cổng RS485 (bản HGM6120NC mới có).','')
    if it=='Công suất đầu phát': return ('ĐÚNG','Tờ hãng: cột Continuous H 125 K / 40 °C 380-400 V thấp hơn 40 kVA HSMT.','')
    if it=='Ổn định điện áp': return ('NGHI','Nguồn là dòng tiếng Trung "电压调整 Voltage Regulation ±5%" của NCC, HCI444E (Stamford) thường ±1 % có AVR. Cấu hình vẫn trượt đồng bộ thương hiệu nên bỏ vẫn đúng.','không đổi kết quả')
    if it=='Xuất xứ động cơ': return ('OAN','HSMT: "Xuất xứ: G7/ASIA hoặc tương đương" (cả ba dòng của cỡ 400 kVA); code chỉ đọc G7 nên động cơ Doosan sản xuất tại Trung Quốc (thuộc ASIA) bị coi ngoài nhóm. Cấu hình này là Kohler SDMO D440 (Rehlko) mà Khoa đã yêu cầu giữ lại 12/11 (keptWeb).','luật có sẵn; 594596 cỡ 400 (1 cấu hình)')
    if it.startswith('Nạp khí'): return ('ĐÚNG','Perkins 1103A-33G hút khí tự nhiên (nguồn: Aspiration Naturally); HSMT đòi turbo + làm mát khí nạp.','')
    if it.startswith('Tiêu hao nhiên liệu'): return ('ĐÚNG','Tờ Kubota SQ-3300: 7,7 L/h ở đầy tải, HSMT ≤ 7,1 L/h.','')
    return ('?','','')
rows=[]
for k,v in b.items():
    for r in v.get('runs',[]):
        if 'error' in r: continue
        for c in r['post']:
            if not c['notMet']: continue
            mand={n['item'] for n in c['notMet']}
            for x in c['raw']:
                full=x['item']
                ok=any(n['item']==full or n['item'].startswith(full+':') for n in c['notMet'])
                if not ok: continue
                j=judge(k,r['label'],c,x)
                g=lambda f:re.sub(r'\s+',' ',(x.get(f) or ''))
                rows.append([k,r['label'],f"{c['name']} (genset {c['genset']})".strip(),full,g('hq')[:160],g('off')[:200],(g('sq') or '')[:160],j[0],j[1],j[2]])
open(out,'w').write('goi\tco\tcau_hinh\tmuc\thsmt\tchao\tnguon\tphan_quyet\tly_do\tanh_huong\n'+'\n'.join('\t'.join(c.replace('\t',' ') for c in r) for r in rows)+'\n')
from collections import Counter
print(len(rows),Counter(r[7] for r in rows))
