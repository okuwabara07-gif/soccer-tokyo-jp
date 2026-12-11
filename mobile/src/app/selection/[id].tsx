import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Pressable, ScrollView, Share, Text, View } from "react-native";
import { DeadlineBadge, FavButton, Loading, Message, PrimaryButton, s } from "@/components/ui";
import { siteUrl } from "@/lib/api";
import { md, period } from "@/lib/format";
import { C, R } from "@/lib/theme";
import { cachedSelection, useSelections } from "@/lib/useSelections";

export default function SelectionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, error, reload } = useSelections();
  const item = cachedSelection(id) ?? items?.find((x) => x.id === id) ?? null;

  if (!item && error) return <Message icon="cloud-offline-outline" title="読み込めませんでした" action="再読み込み" onAction={reload} />;
  if (!item && !items) return <Loading />;
  if (!item) return <Message icon="time-outline" title="この募集は終了したか、公開を終えています" body="ほかの募集は一覧からご覧ください。" />;

  const club = { id: item.club_id, name: item.club_name, prefecture: item.prefecture, city: item.city, slug: item.slug };
  const rows: [string, string][] = [
    ["日程", `${period(item.event_date, item.event_date_end)}${item.event_time ? ` ${item.event_time}` : ""}`],
    ["申込締切", item.apply_deadline ? md(item.apply_deadline, true) : ""],
    ["対象", item.target_grade],
    ["会場", item.venue],
    ["定員", item.capacity],
    ["参加費", item.fee ? `${item.fee.toLocaleString()}円` : item.fee === 0 ? "無料" : ""],
    ["持ち物・条件", item.requirements],
  ].filter(([, v]) => !!v) as [string, string][];
  const officialUrl = item.apply_url || item.source_url;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }}>
      <View style={[s.card, { marginHorizontal: 0, marginBottom: 0 }]}>
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Text style={s.meta}>{item.prefecture}{item.city ? ` ${item.city}` : ""}{item.is_jleague ? "・Jアカデミー" : ""}</Text>
            <Text style={[s.club, { fontSize: 20 }]}>{item.club_name}</Text>
          </View>
          <FavButton club={club} size={26} />
        </View>
        {!!(item.title || item.selection_type) && <Text style={[s.title, { fontSize: 15 }]}>{item.title || item.selection_type}</Text>}
        <View style={{ flexDirection: "row", marginTop: 10 }}><DeadlineBadge date={item.apply_deadline} /></View>
      </View>

      <View style={{ backgroundColor: C.surface, borderRadius: R.md, borderWidth: 1, borderColor: C.border }}>
        {rows.map(([k, v], i) => (
          <View key={k} style={{ flexDirection: "row", padding: 14, borderTopWidth: i ? 1 : 0, borderTopColor: C.border }}>
            <Text style={{ width: 96, color: C.muted, fontSize: 14 }}>{k}</Text>
            <Text style={{ flex: 1, color: C.text, fontSize: 14, lineHeight: 21 }}>{v}</Text>
          </View>
        ))}
      </View>

      {officialUrl ? (
        <PrimaryButton label="公式の案内・申込ページを開く" icon="open-outline" onPress={() => WebBrowser.openBrowserAsync(officialUrl)} />
      ) : null}
      <Text style={{ fontSize: 12, color: C.muted, lineHeight: 18 }}>
        申込はクラブの公式ページから行います。日程や条件は変わることがあるため、必ず公式の案内をご確認ください。
      </Text>

      <View style={{ flexDirection: "row", gap: 10 }}>
          <Pressable style={sub} onPress={() => router.push({ pathname: "/club/[id]", params: { id: item.club_id, name: item.club_name } })}>
            <Ionicons name="shield-outline" size={18} color={C.primaryDark} />
            <Text style={subText}>クラブ情報</Text>
          </Pressable>
        <Pressable
          style={sub}
          onPress={() => Share.share({ message: `${item.club_name}のセレクション（${period(item.event_date, item.event_date_end)}）\n${siteUrl(`/clubs/${item.slug}`)}` })}
        >
          <Ionicons name="share-outline" size={18} color={C.primaryDark} />
          <Text style={subText}>共有</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const sub = { flex: 1, flexDirection: "row" as const, gap: 6, alignItems: "center" as const, justifyContent: "center" as const, height: 46, borderRadius: R.sm, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface };
const subText = { fontSize: 15, color: C.primaryDark, fontWeight: "700" as const };
