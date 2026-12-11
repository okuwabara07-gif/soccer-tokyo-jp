import Constants from "expo-constants";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { Alert, Pressable, ScrollView, Switch, Text, View } from "react-native";
import { PrefPicker } from "@/components/PrefPicker";
import { PrimaryButton } from "@/components/ui";
import { siteUrl } from "@/lib/api";
import { useStore } from "@/lib/store";
import { C, R } from "@/lib/theme";

export default function Settings() {
  const { settings, saveSettings, pushToken, enablePush } = useStore();

  const onEnable = async () => {
    const r = await enablePush();
    if ("error" in r && r.error === "denied") {
      Alert.alert("通知がオフになっています", "iPhoneの「設定」→「通知」から、このアプリの通知をオンにしてください。", [
        { text: "閉じる", style: "cancel" },
        { text: "設定を開く", onPress: () => Linking.openSettings() },
      ]);
    } else if ("error" in r) {
      Alert.alert("通知を設定できませんでした", "時間をおいて、もう一度お試しください。");
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
      <View style={box}>
        <Text style={h}>通知</Text>
        {pushToken ? (
          <Text style={note}>この端末で通知を受け取れます。</Text>
        ) : (
          <>
            <Text style={note}>お気に入りクラブの募集公開や、締切の3日前にお知らせします。</Text>
            <PrimaryButton label="通知をオンにする" icon="notifications-outline" onPress={onEnable} />
          </>
        )}
        <Row label="新しい募集のお知らせ" sub="お気に入りクラブと、選んだ地域の新着" value={settings.notify_new} onChange={(v) => saveSettings({ ...settings, notify_new: v })} />
        <Row label="締切・開催の3日前" sub="お気に入りクラブの募集だけ" value={settings.notify_deadline} onChange={(v) => saveSettings({ ...settings, notify_deadline: v })} />
      </View>

      <View style={box}>
        <Text style={h}>見たい地域</Text>
        <Text style={note}>一覧と新着のお知らせに使います。選ばない場合は全地域を表示し、新着はお気に入りクラブの分だけ届きます。</Text>
        <PrefPicker value={settings.prefectures} onChange={(prefectures) => saveSettings({ ...settings, prefectures })} />
      </View>

      <View style={box}>
        <Text style={h}>このアプリについて</Text>
        <LinkRow label="サッカーセレクション（Webサイト）" url={siteUrl("/")} />
        <LinkRow label="プライバシーポリシー" url={siteUrl("/privacy")} />
        <LinkRow label="利用規約" url={siteUrl("/terms")} />
        <LinkRow label="お問い合わせ・掲載情報の修正" url={siteUrl("/contact")} />
        <LinkRow label="運営会社" url={siteUrl("/company")} />
        <Text style={[note, { marginTop: 8 }]}>バージョン {Constants.expoConfig?.version}</Text>
      </View>
    </ScrollView>
  );
}

function Row({ label, sub, value, onChange }: { label: string; sub: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.border, marginTop: 8 }}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={{ fontSize: 15, color: C.text, fontWeight: "600" }}>{label}</Text>
        <Text style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{sub}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.primary }} />
    </View>
  );
}

function LinkRow({ label, url }: { label: string; url: string }) {
  return (
    <Pressable onPress={() => WebBrowser.openBrowserAsync(url)} style={{ paddingVertical: 12, borderTopWidth: 1, borderTopColor: C.border }}>
      <Text style={{ fontSize: 15, color: C.primaryDark }}>{label}</Text>
    </Pressable>
  );
}

const box = { backgroundColor: C.surface, borderRadius: R.md, padding: 16, borderWidth: 1, borderColor: C.border };
const h = { fontSize: 16, fontWeight: "800" as const, color: C.text, marginBottom: 6 };
const note = { fontSize: 13, color: C.muted, lineHeight: 20, marginBottom: 8 };
