// VNeGP trên điện thoại: mở muasamcong trong app và tự tải tệp, không cần VNeGP Client Agent, không qua máy chủ nào khác.
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, BackHandler, FlatList, Linking, Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { WebView } from "react-native-webview";
import { BRIDGE, LIST, getScript } from "./src/injected";
import { HOME, SHARE, tenderOfLink } from "./src/names";
import { download, listFiles, openFile, removeFile, saveBase64, saveTo, shareFile } from "./src/store";

const mb = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const trusted = (url) => { try { return new URL(url).hostname === "muasamcong.mof.gov.vn"; } catch { return false; } };

function Btn({ label, onPress, main, disabled }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [s.btn, main && s.main, (pressed || disabled) && s.dim]}>
      <Text style={[s.btnText, main && s.mainText]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

function Sheet({ title, open, onClose, children }) {
  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={s.fill}>
          <View style={s.head}><Text style={s.title} numberOfLines={1}>{title}</Text><Btn label="Đóng" onPress={onClose} /></View>
          {children}
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

export default function App() {
  const web = useRef(null), nextId = useRef(0), warned = useRef(false), wait = useRef(null);
  const [start, setStart] = useState(HOME);
  const [canBack, setCanBack] = useState(false);
  const [progress, setProgress] = useState(0);
  const [sheet, setSheet] = useState(null); // "tender" | "saved"
  const [tender, setTender] = useState(null); // { loading } | { notifyNo, files, error }
  const [jobs, setJobs] = useState([]); // { id, name, done, total, error }
  const [saved, setSaved] = useState([]);

  const refresh = useCallback(() => { try { setSaved(listFiles()); } catch (e) { Alert.alert("Không đọc được danh sách tệp", String(e?.message || e)); } }, []);
  useEffect(refresh, [refresh]);
  useEffect(() => {
    const h = BackHandler.addEventListener("hardwareBackPress", () => { if (!canBack) return false; web.current?.goBack(); return true; });
    return () => h.remove();
  }, [canBack]);
  useEffect(() => () => clearTimeout(wait.current), []);
  // genbidvnegp://goi?url=<link gói muasamcong>: mở thẳng gói đó.
  useEffect(() => {
    const go = ({ url }) => { const t = tenderOfLink(url); if (t) { setSheet(null); setStart(t); } };
    Linking.getInitialURL().then((url) => go({ url })).catch(() => {});
    const h = Linking.addEventListener("url", go);
    return () => h.remove();
  }, []);

  const run = useCallback(async (name, work) => {
    const id = ++nextId.current;
    const patch = (p) => setJobs((a) => a.map((j) => (j.id === id ? { ...j, ...p } : j)));
    setJobs((a) => [...a, { id, name: name || "Đang tải tệp…", done: 0, total: 0 }]);
    setSheet("saved");
    try {
      await work((done, total) => patch({ done, total }));
      setJobs((a) => a.filter((j) => j.id !== id));
      refresh();
    } catch (e) { patch({ error: String(e?.message || e) }); }
  }, [refresh]);

  const onMessage = useCallback((e) => {
    if (!trusted(e.nativeEvent.url)) return; // chỉ nghe trang muasamcong
    let m; try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (m.type === "file") run(m.name, (p) => download(m, p));
    else if (m.type === "blob") run(m.name, () => saveBase64(m.name, m.base64));
    else if (m.type === "list") { clearTimeout(wait.current); setTender({ notifyNo: m.notifyNo, files: m.files || [], error: m.error, warning: m.warning }); }
    else if (m.type === "error") Alert.alert("Không tải được tệp", [m.name, m.message].filter(Boolean).join("\n"));
    else if (m.type === "unsupported" && !warned.current) {
      warned.current = true;
      Alert.alert("Cần máy tính", "Chức năng này (ký số, nộp hồ sơ dự thầu…) cần VNeGP Client Agent trên Windows. App điện thoại chỉ tra cứu và tải tệp.");
    }
  }, [run]);

  const askTender = () => {
    setTender({ loading: true }); setSheet("tender");
    clearTimeout(wait.current);
    wait.current = setTimeout(() => setTender({ files: [], error: "Trang chưa trả lời. Đợi trang gói thầu hiện xong rồi bấm lại." }), 70000); // đọc danh sách chờ trang tới ~50 giây
    web.current?.injectJavaScript(LIST);
  };
  // Link tệp mở thẳng trên trang: app tải thay vì để WebView mở.
  const onNav = useCallback((r) => {
    const url = r.url.split("#")[0];
    if (SHARE.test(url)) { run("", (p) => download({ url }, p)); return false; }
    return /^(https?|about|blob|data):/i.test(r.url);
  }, [run]);

  const act = (fn) => async () => { try { await fn(); } catch (e) { Alert.alert("Không làm được", String(e?.message || e)); } };
  const del = (f) => Alert.alert("Xoá tệp?", f.name, [{ text: "Giữ lại", style: "cancel" }, { text: "Xoá", style: "destructive", onPress: act(() => { removeFile(f); refresh(); }) }]);
  const active = jobs.filter((j) => !j.error).length;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.fill}>
        <StatusBar style="dark" />
        <WebView
          ref={web} style={s.fill} source={{ uri: start }} originWhitelist={["*"]}
          injectedJavaScriptBeforeContentLoaded={BRIDGE} onMessage={onMessage}
          onShouldStartLoadWithRequest={onNav} onNavigationStateChange={(n) => setCanBack(n.canGoBack)}
          setSupportMultipleWindows={false} allowsBackForwardNavigationGestures pullToRefreshEnabled
          domStorageEnabled sharedCookiesEnabled thirdPartyCookiesEnabled
          onLoadStart={() => setProgress(0.05)} onLoadProgress={(e) => setProgress(e.nativeEvent.progress)} onLoadEnd={() => setProgress(1)}
          onContentProcessDidTerminate={() => web.current?.reload()} onRenderProcessGone={() => web.current?.reload()}
          renderError={() => <View style={s.cover}><Text style={s.note}>Không mở được muasamcong. Kiểm tra kết nối mạng.</Text><Btn main label="Thử lại" onPress={() => web.current?.reload()} /></View>}
        />
        {/* muasamcong tải rất lâu: thanh mảnh, không che trang đang hiện dần. */}
        {progress < 1 ? <View style={s.track}><View style={[s.fillBar, { width: `${Math.round(progress * 100)}%` }]} /></View> : null}
        <View style={s.bar}>
          <Btn label="‹ Lùi" disabled={!canBack} onPress={() => web.current?.goBack()} />
          <Btn label="Tải lại" onPress={() => web.current?.reload()} />
          <Btn main label="Tệp của gói" onPress={askTender} />
          <Btn label={active ? `Đang tải ${active}` : `Đã tải ${saved.length}`} onPress={() => { refresh(); setSheet("saved"); }} />
        </View>

        <Sheet title={tender?.notifyNo ? `Tệp gói ${tender.notifyNo}` : "Tệp của gói"} open={sheet === "tender"} onClose={() => setSheet(null)}>
          {tender?.loading ? <View style={s.center}><ActivityIndicator size="large" /><Text style={s.note}>Đang đọc danh sách tệp…</Text></View> : (
            <FlatList
              data={tender?.files || []} keyExtractor={(f) => f.id}
              ListHeaderComponent={tender?.files?.length > 1 || tender?.warning ? <View>
                {tender.warning ? <View style={s.row}><Text style={s.err}>{tender.warning}</Text></View> : null}
                {tender.files.length > 1 ? <View style={s.row}><Btn main label={`Tải cả ${tender.files.length} tệp`} onPress={() => tender.files.forEach((f, i) => setTimeout(() => web.current?.injectJavaScript(getScript(f)), i * 800))} /></View> : null}
              </View> : null}
              ListEmptyComponent={<Text style={s.note}>{tender?.error || "Không thấy tệp nào."}{"\n\n"}Mở trang chi tiết một gói thầu rồi bấm "Tệp của gói".</Text>}
              renderItem={({ item }) => <View style={s.row}><Text style={s.name}>{item.name}</Text><Btn label="Tải" onPress={() => web.current?.injectJavaScript(getScript(item))} /></View>}
            />
          )}
        </Sheet>

        <Sheet title="Tệp đã tải" open={sheet === "saved"} onClose={() => setSheet(null)}>
          <FlatList
            data={saved} keyExtractor={(f) => f.uri}
            ListHeaderComponent={<View>{jobs.map((j) => ( /* phải là MỘT phần tử: đưa mảng vào đây là app văng */
              <View key={j.id} style={s.item}>
                <Text style={s.name}>{j.name}</Text>
                <Text style={j.error ? s.err : s.sub}>{j.error || `Đang tải ${j.done ? mb(j.done) : ""}${j.total > 0 ? ` / ${mb(j.total)}` : ""}`}</Text>
                {j.error ? <View style={s.acts}><Btn label="Bỏ dòng này" onPress={() => setJobs((a) => a.filter((x) => x.id !== j.id))} /></View> : null}
              </View>
            ))}</View>}
            ListEmptyComponent={jobs.length ? null : <Text style={s.note}>Chưa tải tệp nào.</Text>}
            renderItem={({ item }) => (
              <View style={s.item}>
                <Text style={s.name}>{item.name}</Text><Text style={s.sub}>{mb(item.size)}</Text>
                <View style={s.acts}>
                  <Btn main label="Mở" onPress={act(() => openFile(item))} />
                  <Btn label="Chia sẻ" onPress={act(() => shareFile(item))} />
                  {Platform.OS === "android" ? <Btn label="Lưu ra máy" onPress={act(async () => { if (await saveTo(item)) Alert.alert("Đã lưu", item.name); })} /> : null}
                  <Btn label="Xoá" onPress={() => del(item)} />
                </View>
              </View>
            )}
          />
        </Sheet>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: "#fff" },
  cover: { ...StyleSheet.absoluteFill, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", gap: 12 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  track: { height: 3, backgroundColor: "#eee" }, fillBar: { height: 3, backgroundColor: "#f9b31d" },
  bar: { flexDirection: "row", gap: 6, padding: 6, borderTopWidth: StyleSheet.hairlineWidth, borderColor: "#c9c9c2", justifyContent: "space-between" },
  btn: { minHeight: 44, paddingHorizontal: 11, borderRadius: 9, borderWidth: 1, borderColor: "#d5d5ce", alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  btnText: { fontSize: 14, fontWeight: "600", color: "#1b1b19" },
  main: { backgroundColor: "#f9b31d", borderColor: "#e9a20c" }, mainText: { color: "#1b1b19" }, dim: { opacity: 0.45 },
  head: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "#c9c9c2" },
  title: { flex: 1, fontSize: 18, fontWeight: "700", color: "#1b1b19" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "#e4e4de" },
  item: { padding: 12, gap: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "#e4e4de" },
  name: { flexShrink: 1, flexGrow: 1, fontSize: 15, color: "#1b1b19" }, sub: { fontSize: 13, color: "#63635e" }, err: { fontSize: 13, color: "#b3261e" },
  acts: { flexDirection: "row", flexWrap: "wrap", gap: 8 }, note: { padding: 20, fontSize: 15, color: "#63635e", textAlign: "center" },
});
