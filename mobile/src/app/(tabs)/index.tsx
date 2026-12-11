import { useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { Chips, Loading, Message, SelectionCard, s } from "@/components/ui";
import { useStore } from "@/lib/store";
import { C, PREFS } from "@/lib/theme";
import { useSelections } from "@/lib/useSelections";

export default function SelectionList() {
  const { items, error, refreshing, refresh, reload } = useSelections();
  const { settings } = useStore();
  const prefTabs = useMemo(() => ["すべて", ...(settings.prefectures.length ? settings.prefectures : PREFS)], [settings.prefectures]);
  const [pref, setPref] = useState("すべて");
  const [jOnly, setJOnly] = useState(false);

  const list = useMemo(() =>
    (items ?? [])
      .filter((x) => (pref === "すべて" ? (settings.prefectures.length ? settings.prefectures.includes(x.prefecture) : true) : x.prefecture === pref))
      .filter((x) => !jOnly || x.is_jleague),
  [items, pref, jOnly, settings.prefectures]);

  if (error && !items) return <Message icon="cloud-offline-outline" title="読み込めませんでした" body="通信状況を確かめて、もう一度お試しください。" action="再読み込み" onAction={reload} />;
  if (!items) return <Loading />;

  return (
    <FlatList
      data={list}
      keyExtractor={(x) => x.id}
      renderItem={({ item }) => <SelectionCard item={item} />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.primary} />}
      contentContainerStyle={{ paddingBottom: 24 }}
      ListHeaderComponent={
        <View>
          <Chips items={prefTabs} value={pref} onChange={setPref} />
          <View style={{ flexDirection: "row", paddingHorizontal: 16, paddingBottom: 10, gap: 8, alignItems: "center" }}>
            <Pressable onPress={() => setJOnly((v) => !v)} style={[s.chip, jOnly && s.chipOn]}>
              <Text style={[s.chipText, jOnly && s.chipTextOn]}>Jアカデミーのみ</Text>
            </Pressable>
            <Text style={{ marginLeft: "auto", color: C.muted, fontSize: 13 }}>{list.length}件</Text>
          </View>
        </View>
      }
      ListEmptyComponent={<Message icon="calendar-clear-outline" title="条件に合う募集はまだありません" body="地域を変えるか、気になるクラブをお気に入りに入れておくと、募集が出たときにお知らせします。" />}
      ListFooterComponent={
        list.length ? <Text style={{ color: C.muted, fontSize: 12, textAlign: "center", padding: 16, lineHeight: 18 }}>情報は各クラブの公式発表をもとにしています。{"\n"}申込の前に必ず公式の案内をご確認ください。</Text> : undefined
      }
    />
  );
}
