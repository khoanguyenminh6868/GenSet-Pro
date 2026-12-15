"""Máy ảo Android (CI): mở một gói thật, bấm "Tệp của gói", tải một tệp, chờ tệp hiện trong "Tệp đã tải"."""
import re, subprocess, sys, time, urllib.parse
from goi_url import URL
ADB = sys.argv[1]

def sh(*a):
    try: return subprocess.run([ADB, *a], capture_output=True, timeout=60).stdout
    except subprocess.TimeoutExpired: return b""
def shot(n): open(f"shots/{n}.png", "wb").write(sh("exec-out", "screencap", "-p"))
def ui():
    sh("shell", "uiautomator", "dump", "/sdcard/u.xml")
    return sh("exec-out", "cat", "/sdcard/u.xml").decode("utf8", "replace")
def find(text, secs):
    end = time.time() + secs
    print(time.strftime("%H:%M:%S"), f"chờ '{text}' (tối đa {secs} giây)", flush=True)
    while time.time() < end:
        m = re.search(r'<node[^>]*text="' + text + r'"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', ui())
        if m: a = list(map(int, m.groups())); return (a[0] + a[2]) // 2, (a[1] + a[3]) // 2
        if not sh("shell", "pidof", "store.power247.vnegp").strip(): shot("loi"); sys.exit(f"APP VĂNG khi đang chờ '{text}'")
        print(time.strftime("%H:%M:%S"), "  app đang chạy, chưa thấy", flush=True); time.sleep(5)
    shot("loi"); sys.exit(f"Không thấy '{text}' sau {secs} giây")
def tap(p): sh("shell", "input", "tap", str(p[0]), str(p[1]))

sh("shell", "am", "start", "-W", "-a", "android.intent.action.VIEW", "-d", "'genbidvnegp://goi?url=" + urllib.parse.quote(URL, safe="") + "'")
files = find("Tệp của gói", 90)
time.sleep(45); shot("1-goi")
tap(files); find("Tải cả 4 tệp", 60); one = find("Tải", 10); shot("2-danh-sach")
tap(one); find("Mở", 120); time.sleep(1); shot("3-da-tai")
print("Đã tải được tệp trên máy ảo")
