import { Stack, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { FavButton, Loading, Message, PrimaryButton, SelectionCard, s } from "@/components/ui";
import { searchClubs, siteUrl, type Club } from "@/lib/api";
import { C } from "@/lib/theme";
import { useSelections } from "@/lib/useSelections";

export default function ClubDetail() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const [club, setClub] = useState<Club | null>(null);
  const [failed, setFailed] = useState(false);
  const { items } = useSelections(id);

  useEffect(() => {
    searchClubs({ ids: [id] })
      .then((r) => (r[0] ? setClub(r[0]) : setFailed(true)))
      .catch(() => setFailed(true));
  }, [id]);

  if (failed) return <Message icon="alert-circle-outline" title="クラブ情報を読み込めませんでした" />;
  if (!club) return <><Stack.Screen options={{ title: name ?? "クラブ" }} /><Loading /></>;

  return (
    <ScrollView contentContainerStyle={{ paddingVertical: 16, paddingBottom: 40 }}>
      <Stack.Screen options={{ title: club.name }} />
      <View style={s.card}>
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Text style={s.meta}>{club.prefecture}{club.city ? ` ${club.city}` : ""}{club.is_jleague ? "・Jアカデミー" : ""}</Text>
            <Text style={[s.club, { fontSize: 20 }]}>{club.name}</Text>
            {!!club.station && <Text style={s.sub}>最寄り：{club.station}</Text>}
          </View>
          <FavButton club={club} size={26} />
        </View>
        <Text style={[s.sub, { lineHeight: 20, marginTop: 10 }]}>☆でお気に入りに入れると、このクラブが募集を公開したときと締切の3日前にお知らせします。</Text>
      </View>

      <Text style={{ fontSize: 15, fontWeight: "800", color: C.text, paddingHorizontal: 16, paddingVertical: 8 }}>受付中・開催予定の募集</Text>
      {!items ? (
        <Loading />
      ) : items.length ? (
        items.map((x) => <SelectionCard key={x.id} item={x} />)
      ) : (
        <Text style={{ color: C.muted, paddingHorizontal: 16, lineHeight: 20 }}>今は出ていません。</Text>
      )}

      <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
        <PrimaryButton label="練習環境・費用などの詳しい情報" icon="open-outline" onPress={() => WebBrowser.openBrowserAsync(siteUrl(`/clubs/${club.slug}`))} />
      </View>
    </ScrollView>
  );
}
