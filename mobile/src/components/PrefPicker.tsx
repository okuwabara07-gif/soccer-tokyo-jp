import { Pressable, Text, View } from "react-native";
import { s } from "@/components/ui";
import { PREFS } from "@/lib/theme";

const GROUPS: { label: string; prefs: string[] }[] = [
  { label: "関東", prefs: PREFS.slice(0, 8) },
  { label: "関西", prefs: PREFS.slice(8) },
];

export function PrefPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const toggle = (p: string) => onChange(value.includes(p) ? value.filter((x) => x !== p) : [...value, p]);
  return (
    <View style={{ gap: 12 }}>
      {GROUPS.map((g) => (
        <View key={g.label}>
          <Text style={{ fontSize: 13, fontWeight: "700", marginBottom: 6, color: "#6B7280" }}>{g.label}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {g.prefs.map((p) => {
              const on = value.includes(p);
              return (
                <Pressable key={p} onPress={() => toggle(p)} style={[s.chip, on && s.chipOn]} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
                  <Text style={[s.chipText, on && s.chipTextOn]}>{p}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}
