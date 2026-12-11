import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PrefPicker } from "@/components/PrefPicker";
import { PrimaryButton } from "@/components/ui";
import { useStore } from "@/lib/store";
import { C } from "@/lib/theme";

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const { settings, saveSettings, enablePush, finishOnboarding } = useStore();
  const [step, setStep] = useState<0 | 1>(0);
  const [prefs, setPrefs] = useState<string[]>(settings.prefectures);

  const done = () => {
    finishOnboarding();
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }}>
      {step === 0 ? (
        <>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 24, gap: 16 }}>
            <Text style={title}>どの地域のセレクションを見ますか？</Text>
            <Text style={body}>関東・関西のジュニアユース・ジュニアの募集を、日程・会場・申込先つきでまとめています。複数選べます。あとから設定で変えられます。</Text>
            <PrefPicker value={prefs} onChange={setPrefs} />
          </ScrollView>
          <View style={{ paddingHorizontal: 24 }}>
            <PrimaryButton label={prefs.length ? "次へ" : "全地域を見る"} onPress={() => { saveSettings({ ...settings, prefectures: prefs }); setStep(1); }} />
          </View>
        </>
      ) : (
        <>
          <View style={{ flex: 1, paddingHorizontal: 24, gap: 16, justifyContent: "center" }}>
            <Text style={title}>募集が出たら、すぐに知りたいですか？</Text>
            <Text style={body}>お気に入りに入れたクラブが募集を公開したときと、締切の3日前に通知します。{prefs.length ? "選んだ地域の新着もまとめてお知らせします。" : ""}</Text>
            <Text style={[body, { fontSize: 13 }]}>通知は毎朝8時ごろに届きます。設定からいつでも止められます。</Text>
          </View>
          <View style={{ paddingHorizontal: 24, gap: 4 }}>
            <PrimaryButton label="通知を受け取る" icon="notifications-outline" onPress={async () => { await enablePush(); done(); }} />
            <Pressable onPress={done} style={{ alignItems: "center", padding: 14 }}>
              <Text style={{ color: C.muted, fontSize: 15 }}>あとで</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const title = { fontSize: 24, fontWeight: "800" as const, color: C.text, lineHeight: 32 };
const body = { fontSize: 15, color: C.muted, lineHeight: 23 };
