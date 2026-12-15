"""Máy ảo Android (CI): Firefox thật + Violentmonkey + web/vnegp.user.js trên một gói thật, xem tệp có vào thư mục Download không.
Chạy trong mobile/test: python3 firefox_e2e.py <adb> <cổng geckodriver> <violentmonkey.xpi> <link script>. Ảnh và nhật ký ở shots/ff-*.
Cài được Violentmonkey thì script chạy y như trên điện thoại; không cài được thì chèn script vào trang và in rõ "CHÈN TAY"."""
import base64, json, re, subprocess, sys, time, urllib.request
from goi_url import URL
ADB, PORT, XPI, SCRIPT_URL = sys.argv[1:5]
BASE = f"http://127.0.0.1:{PORT}"

def sh(*a, t=60):
    try: return subprocess.run([ADB, *a], capture_output=True, timeout=t).stdout.decode("utf8", "replace")
    except subprocess.TimeoutExpired: return ""
def shot(n): open(f"../shots/ff-{n}.png", "wb").write(subprocess.run([ADB, "exec-out", "screencap", "-p"], capture_output=True, timeout=60).stdout)
def log(*a): print(time.strftime("%H:%M:%S"), *a, flush=True)

def wd(method, path, body=None, t=120):
    req = urllib.request.Request(BASE + path, method=method, data=None if body is None else json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=t) as r: return json.loads(r.read() or b"{}").get("value")
    except urllib.error.HTTPError as e: raise RuntimeError(f"{method} {path}: {e.read().decode()[:400]}")

sid = None
def s(method, path, body=None, t=120):
    try: return wd(method, f"/session/{sid}{path}", body, t)
    except RuntimeError as e:
        if "unexpected alert open" not in str(e): raise
        global ok; ok = False  # hộp thoại alert() của trang hay của script: in nội dung rồi đóng
        log("HỘP THOẠI:", wd("GET", f"/session/{sid}/alert/text")); wd("POST", f"/session/{sid}/alert/dismiss", {})
        return wd(method, f"/session/{sid}{path}", body, t)
def js(code, *args): return s("POST", "/execute/sync", {"script": code, "args": list(args)})
def go(url): s("POST", "/url", {"url": url}, t=180)

def downloads():
    out = sh("shell", "ls", "-l", "/sdcard/Download/")
    return {m.group(2): int(m.group(1)) for m in re.finditer(r"\s(\d+)\s+\d{4}-\d\d-\d\d \d\d:\d\d (.+?)\s*$", out, re.M)}
def tap_text(pattern):
    sh("shell", "uiautomator", "dump", "/sdcard/u.xml")
    x = sh("exec-out", "cat", "/sdcard/u.xml")
    for m in re.finditer(r'<node[^>]*?(?:text|content-desc)="([^"]+)"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', x):
        if re.fullmatch(pattern, m.group(1), re.I):
            a = list(map(int, m.groups()[1:])); sh("shell", "input", "tap", str((a[0] + a[2]) // 2), str((a[1] + a[3]) // 2))
            log("bấm trên màn hình:", m.group(1)); return True
    return False
# Màn chào lần đầu của Firefox, hộp "Violentmonkey was added", gợi ý đặt làm trình duyệt mặc định...: che trang và phần tải tệp.
CLEAR = r"Cancel|Not now|Skip|Maybe later|Got it|Dismiss|Agree and continue|Continue|Start browsing|No thanks|OK|Allow"
def clear_screens(rounds=20):
    for _ in range(rounds):
        if not tap_text(CLEAR): return
        time.sleep(2)
def go_soft(url):
    try: go(url)
    except Exception as e: log("mở trang chưa xong:", url, str(e)[:150])
def wait_new(before, secs, what):
    end, asked = time.time() + secs, False
    while time.time() < end:
        # Firefox có lúc hỏi trước khi tải: bấm Download MỘT lần (thanh "Download" của trình xem PDF bấm mãi thì tải lặp tệp cũ).
        if not asked and tap_text(r"Download|Tải xuống|Tải về"): asked = True
        else: clear_screens(2)
        now = downloads(); new = {k: v for k, v in now.items() if k not in before or before[k] != v}
        if new and all(v > 0 for v in new.values()):
            time.sleep(3)
            if downloads() == now: log(f"{what}: có tệp", new); return new
        time.sleep(3)
    shot("loi-" + re.sub(r"\W+", "-", what)); log(f"{what}: KHÔNG thấy tệp mới sau {secs} giây"); return {}

def ui_state():
    return js("""const h = document.getElementById('vnegp-safari'); if (!h || !h.shadowRoot) return null;
      const r = h.shadowRoot; return { open: !!r.querySelector('.open') && !r.querySelector('.open').hidden,
        panel: !r.querySelector('.panel').hidden, note: r.querySelector('.note').textContent,
        rows: [...r.querySelectorAll('.row:not(.head) .n')].map(e => e.textContent) };""")

ok = True
sh("shell", "rm", "-rf", "/sdcard/Download/*")
sid = wd("POST", "/session", {"capabilities": {"alwaysMatch": {"moz:firefoxOptions": {"androidPackage": "org.mozilla.firefox"}, "unhandledPromptBehavior": "ignore"}}}, t=300)["sessionId"]
log("đã mở Firefox trên máy ảo")
s("POST", "/timeouts", {"pageLoad": 60000}); time.sleep(5); clear_screens(); shot("0-mo")
mode = "VIOLENTMONKEY"
try:
    s("POST", "/moz/addon/install", {"addon": base64.b64encode(open(XPI, "rb").read()).decode(), "temporary": True}, t=180)
    log("đã cài Violentmonkey"); time.sleep(8); clear_screens()
    go_soft(SCRIPT_URL); time.sleep(10)  # không đóng màn ở đây: trang cài script có nút Close
    installed = False
    for _ in range(20):
        # Trang cài của Violentmonkey là trang tiện ích (moz-extension): Marionette không chạy được script ở đó, bấm trên màn hình.
        if tap_text(r"(Confirm installation|Install|Reinstall)( script)?"): installed = True; time.sleep(5); break
        seen = []
        for h in s("GET", "/window/handles"):
            s("POST", "/window", {"handle": h}); u = s("GET", "/url"); seen.append(u[:80])
            if not u.startswith("moz-extension://"): continue
            try: clicked = js("""const b = [...document.querySelectorAll('button')].find(b => /^(install|reinstall|confirm|cài)/i.test(b.textContent.trim()) && !b.disabled);
              if (b) { b.click(); return b.textContent.trim(); } return [...document.querySelectorAll('button')].map(b => b.textContent.trim()).join(' | ');""")
            except RuntimeError as e: clicked = ""; log("trang tiện ích không chạy được script, bấm trên màn hình")
            log("trang cài của Violentmonkey:", clicked)
            if re.match(r"(?i)install|reinstall|confirm|cài", clicked or ""): installed = True
        if installed: break
        log("các thẻ đang mở:", seen); clear_screens(2); time.sleep(3)
    shot("1-cai-script")
    if not installed: raise RuntimeError("không bấm được nút cài script của Violentmonkey")
    time.sleep(5); s("POST", "/window", {"handle": s("GET", "/window/handles")[0]})
except Exception as e:
    mode = "CHÈN TAY"; log("không cài được qua Violentmonkey:", str(e)[:300])

go_soft(URL); time.sleep(20); clear_screens()
if mode == "CHÈN TAY" or not ui_state():
    if mode != "CHÈN TAY": log("Violentmonkey đã cài nhưng script không chạy trên trang (không thấy nút 'Tệp của gói')"); ok = False
    mode = "CHÈN TAY"
    src = urllib.request.urlopen(SCRIPT_URL, timeout=60).read().decode()
    go_soft(URL); time.sleep(2)
    js("const e = document.createElement('script'); e.textContent = arguments[0]; document.documentElement.appendChild(e);", src); time.sleep(15)
log("cách chạy script:", mode)
st = ui_state(); log("giao diện:", st); shot("2-goi")
if not st or not st["open"]: sys.exit("KHÔNG thấy nút 'Tệp của gói'")
js("document.getElementById('vnegp-safari').shadowRoot.querySelector('.open').click()")
for _ in range(30):
    st = ui_state()
    if st["rows"]: break
    time.sleep(2)
log("danh sách:", st["rows"], "|", st["note"]); shot("3-danh-sach")
if not st["rows"]: sys.exit("KHÔNG đọc được danh sách tệp")

home = s("GET", "/window")
def back_home(): # như người dùng: tải xong thì đóng thẻ trình xem PDF, về thẻ gói
    for h in s("GET", "/window/handles"):
        if h != home: s("POST", "/window", {"handle": h}); log("  đóng thẻ:", s("GET", "/url")[:60]); s("DELETE", "/window")
    s("POST", "/window", {"handle": home}); time.sleep(3)
for i in range(len(st["rows"])):
    before = downloads()
    js("[...document.getElementById('vnegp-safari').shadowRoot.querySelectorAll('.row:not(.head) button')][arguments[0]].click()", i)
    new = wait_new(before, 180, f"tải tệp {i + 1} ({st['rows'][i]})"); shot(f"4-tai-{i + 1}")
    good = bool(new) and all(re.fullmatch(re.escape(st["rows"][i]).replace(r"\.", r"(\(\d+\))?\."), k) for k in new)
    if new and not good: log("  TÊN TỆP KHÔNG KHỚP:", list(new), "≠", st["rows"][i])
    back_home(); stay = "notifyNo=" in s("GET", "/url") and bool(ui_state())
    log("trang gói vẫn mở:", stay, "| bảng:", (ui_state() or {}).get("note")); ok &= good and stay

js("document.getElementById('vnegp-safari').shadowRoot.querySelector('.panel button').click()")
before = downloads()
js("""document.querySelector('a[href="#info-general"]')?.click();
  setTimeout(() => [...document.querySelectorAll('span.tags-fileAttach')].find(e => /Tải TBMT/.test(e.textContent))?.scrollIntoView({ block: 'center' }), 1500);""")
time.sleep(4); log("chạm nút Tải TBMT:", tap_text(r"\s*Tải TBMT\s*"))  # chạm thật như người dùng: click() từ WebDriver trang bỏ qua
ok &= bool(wait_new(before, 90, "Tải TBMT")); shot("5-tbmt"); back_home()
log("thư mục Download:", downloads())
try: s("DELETE", "")
except Exception: pass
print("KẾT QUẢ:", "ĐẠT" if ok else "CHƯA ĐẠT", "| cách chạy script:", mode)
sys.exit(0 if ok else 1)
