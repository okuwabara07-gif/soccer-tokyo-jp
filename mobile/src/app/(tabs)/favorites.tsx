import { router } from "expo-router";
import { useMemo } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { FavButton, Message, SelectionCard, s } from "@/components/ui";
import { useStore } from "@/lib/store";
import { C } from "@/lib/theme";
import { useSelections } from "@/lib/useSelections";

export default function Favorites() {
  const { favorites, pushToken, settings } = useStore();
  const { items } = useSelections();
  const favIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);
  const favSelections = useMemo(() => (items ?? []).filter((x) => favIds.has(x.club_id)), [items, favIds]);

  if (favorites.length === 0) {
    return (
      <Message
        icon="star-outline"
        title="お気に入りのクラブはまだありません"
        body="気になるクラブの☆を押すと、ここにまとまります。募集が出たときや締切の3日前にお知らせします。"
        action="クラブを探す"
        onAction={() => router.navigate("/clubs")}
      />
    );
  }

  return (
    <ScrollView contentContainerStyle={{ paddingVertical: 12, paddingBottom: 32 }}>
      {(!pushToken || !settings.notify_new) && (
        <Pressable onPress={() => router.navigate("/settings")} style={[s.card, { backgroundColor: "#FFF8E1", borderColor: C.accent }]}>
          <Text style={{ fontSize: 14, color: C.text, lineHeight: 20 }}>通知がオフです。オンにすると、お気に入りクラブの募集をすぐに受け取れます。→ 設定</Text>
        </Pressable>
      )}
      <Text style={h}>受付中・開催予定の募集</Text>
      {favSelections.length ? (
        favSelections.map((x) => <SelectionCard key={x.id} item={x} />)
      ) : (
        <Text style={{ color: C.muted, paddingHorizontal: 16, paddingBottom: 12, lineHeight: 20 }}>今は出ていません。公開されたらお知らせします。</Text>
      )}
      <Text style={h}>お気に入りのクラブ（{favorites.length}）</Text>
      {favorites.map((f) => (
          <Pressable key={f.id} onPress={() => router.push({ pathname: "/club/[id]", params: { id: f.id, name: f.name } })} style={[s.card, { paddingVertical: 14 }]}>
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.meta}>{f.prefecture}{f.city ? ` ${f.city}` : ""}</Text>
                <Text style={[s.club, { fontSize: 16 }]}>{f.name}</Text>
              </View>
              <FavButton club={f} />
            </View>
          </Pressable>
      ))}
    </ScrollView>
  );
}

const h = { fontSize: 15, fontWeight: "800" as const, color: C.text, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10 };
