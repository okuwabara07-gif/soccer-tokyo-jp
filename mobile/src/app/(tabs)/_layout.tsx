import Ionicons from "@expo/vector-icons/Ionicons";
import type { ColorValue } from "react-native";
import { Tabs } from "expo-router/tabs";
import { C } from "@/lib/theme";

type IconName = keyof typeof Ionicons.glyphMap;
function icon(name: IconName) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} color={color as string} size={size} />;
  };
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.muted,
        headerTitleStyle: { fontWeight: "800", color: C.text },
        headerStyle: { backgroundColor: C.surface },
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "セレクション", tabBarLabel: "募集", tabBarIcon: icon("calendar") }} />
      <Tabs.Screen name="clubs" options={{ title: "クラブを探す", tabBarLabel: "クラブ", tabBarIcon: icon("search") }} />
      <Tabs.Screen name="favorites" options={{ title: "お気に入り", tabBarIcon: icon("star") }} />
      <Tabs.Screen name="settings" options={{ title: "通知と設定", tabBarLabel: "設定", tabBarIcon: icon("settings-outline") }} />
    </Tabs>
  );
}
