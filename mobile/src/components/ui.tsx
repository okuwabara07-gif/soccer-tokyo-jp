import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { Selection } from "@/lib/api";
import { daysLeft, md, period } from "@/lib/format";
import { useStore } from "@/lib/store";
import { C, R } from "@/lib/theme";

export function Chips({ items, value, onChange }: { items: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={s.chips}>
      {items.map((p) => {
        const on = p === value;
        return (
          <Pressable key={p} onPress={() => onChange(p)} style={[s.chip, on && s.chipOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
            <Text style={[s.chipText, on && s.chipTextOn]}>{p}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function DeadlineBadge({ date }: { date: string }) {
  const n = daysLeft(date);
  if (n === null || n < 0) return null;
  const urgent = n <= 7;
  return (
    <View style={[s.badge, { backgroundColor: urgent ? "#FDECEC" : C.primarySoft }]}>
      <Text style={[s.badgeText, { color: urgent ? C.danger : C.primaryDark }]}>
        {n === 0 ? "今日締切" : `締切まで${n}日`}
      </Text>
    </View>
  );
}

export function FavButton({ club, size = 22 }: { club: { id: string; name: string; prefecture: string; city: string; slug: string }; size?: number }) {
  const { isFav, toggleFav } = useStore();
  const on = isFav(club.id);
  return (
    <Pressable
      onPress={() => toggleFav(club)}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={on ? `${club.name}をお気に入りから外す` : `${club.name}をお気に入りに追加`}
    >
      <Ionicons name={on ? "star" : "star-outline"} size={size} color={on ? C.accent : C.muted} />
    </Pressable>
  );
}

export function SelectionCard({ item }: { item: Selection }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/selection/[id]", params: { id: item.id } })}
      style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
    >
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Text style={s.meta}>
              {item.prefecture}{item.city ? ` ${item.city}` : ""}{item.is_jleague ? "・Jアカデミー" : ""}
            </Text>
            <Text style={s.club} numberOfLines={2}>{item.club_name}</Text>
          </View>
          <FavButton club={{ id: item.club_id, name: item.club_name, prefecture: item.prefecture, city: item.city, slug: item.slug }} />
        </View>
        {!!(item.title || item.selection_type) && <Text style={s.title} numberOfLines={2}>{item.title || item.selection_type}</Text>}
        <View style={[s.row, { marginTop: 8, gap: 8, flexWrap: "wrap" }]}>
          <View style={s.dateBox}>
            <Ionicons name="calendar-outline" size={14} color={C.primaryDark} />
            <Text style={s.date}>{period(item.event_date, item.event_date_end)}</Text>
          </View>
          {!!item.apply_deadline && <Text style={s.sub}>締切 {md(item.apply_deadline, true)}</Text>}
          <DeadlineBadge date={item.apply_deadline} />
        </View>
        {!!item.venue && <Text style={s.sub} numberOfLines={1}>会場：{item.venue}</Text>}
    </Pressable>
  );
}

export function Loading() {
  return <View style={s.center}><ActivityIndicator color={C.primary} /></View>;
}

export function Message({ icon, title, body, action, onAction }: { icon: keyof typeof Ionicons.glyphMap; title: string; body?: string; action?: string; onAction?: () => void }) {
  return (
    <View style={s.center}>
      <Ionicons name={icon} size={40} color={C.muted} />
      <Text style={s.msgTitle}>{title}</Text>
      {!!body && <Text style={s.msgBody}>{body}</Text>}
      {!!action && (
        <Pressable onPress={onAction} style={s.btn}><Text style={s.btnText}>{action}</Text></Pressable>
      )}
    </View>
  );
}

export function PrimaryButton({ label, onPress, icon }: { label: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.btn, pressed && { backgroundColor: C.primaryDark }]} accessibilityRole="button">
      {icon && <Ionicons name={icon} size={18} color="#fff" />}
      <Text style={s.btnText}>{label}</Text>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  chips: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  chip: { paddingHorizontal: 14, height: 34, borderRadius: 17, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, justifyContent: "center" },
  chipOn: { backgroundColor: C.primary, borderColor: C.primary },
  chipText: { fontSize: 14, color: C.text, fontWeight: "600" },
  chipTextOn: { color: "#fff" },
  card: { backgroundColor: C.surface, borderRadius: R.md, padding: 16, marginHorizontal: 16, marginBottom: 12, borderWidth: 1, borderColor: C.border },
  row: { flexDirection: "row", alignItems: "center" },
  meta: { fontSize: 12, color: C.muted, marginBottom: 2 },
  club: { fontSize: 17, fontWeight: "800", color: C.text },
  title: { fontSize: 14, color: C.text, marginTop: 6, lineHeight: 20 },
  dateBox: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: C.primarySoft, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  date: { fontSize: 13, fontWeight: "700", color: C.primaryDark },
  sub: { fontSize: 13, color: C.muted, marginTop: 4 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  badgeText: { fontSize: 12, fontWeight: "700" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 8 },
  msgTitle: { fontSize: 16, fontWeight: "700", color: C.text, textAlign: "center", marginTop: 4 },
  msgBody: { fontSize: 14, color: C.muted, textAlign: "center", lineHeight: 21 },
  btn: { flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", backgroundColor: C.primary, borderRadius: R.sm, paddingHorizontal: 18, height: 48, marginTop: 8 },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
