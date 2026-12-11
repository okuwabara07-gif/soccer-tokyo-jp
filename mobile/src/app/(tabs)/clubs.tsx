import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { Chips, FavButton, Loading, Message, s } from "@/components/ui";
import { searchClubs, type Club } from "@/lib/api";
import { useStore } from "@/lib/store";
import { C, R, PREFS } from "@/lib/theme";

export default function Clubs() {
  const { settings } = useStore();
  const [q, setQ] = useState("");
  const [pref, setPref] = useState(settings.prefectures[0] ?? "東京都");
  const [items, setItems] = useState<Club[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      try {
        setError(false);
        const r = await searchClubs({ q: q.trim(), pref: q.trim() ? undefined : pref });
        if (alive) setItems(r);
      } catch {
        if (alive) setError(true);
      }
    }, q ? 350 : 0);
    return () => { alive = false; clearTimeout(t); };
  }, [q, pref]);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: C.surface, borderRadius: R.sm, borderWidth: 1, borderColor: C.border, paddingHorizontal: 12, height: 44 }}>
          <Ionicons name="search" size={18} color={C.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="クラブ名で探す（例：FC、ジュニアユース）"
            placeholderTextColor={C.muted}
            style={{ flex: 1, fontSize: 16, marginLeft: 8, color: C.text }}
            returnKeyType="search"
            clearButtonMode="while-editing"
            autoCorrect={false}
          />
        </View>
      </View>
      {!q && <Chips items={PREFS} value={pref} onChange={setPref} />}
      {error ? (
        <Message icon="cloud-offline-outline" title="読み込めませんでした" body="通信状況を確かめてください。" />
      ) : !items ? (
        <Loading />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(x) => x.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 24, paddingTop: q ? 12 : 0 }}
          renderItem={({ item }) => (
              <Pressable onPress={() => router.push({ pathname: "/club/[id]", params: { id: item.id, name: item.name } })} style={({ pressed }) => [s.card, { paddingVertical: 14 }, pressed && { opacity: 0.85 }]}>
                <View style={s.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.meta}>{item.prefecture}{item.city ? ` ${item.city}` : ""}{item.station ? `・${item.station}` : ""}</Text>
                    <Text style={[s.club, { fontSize: 16 }]}>{item.name}</Text>
                  </View>
                  <FavButton club={item} />
                </View>
              </Pressable>
          )}
          ListEmptyComponent={<Message icon="search-outline" title="見つかりませんでした" body="別のことばで探してみてください。" />}
        />
      )}
    </View>
  );
}
