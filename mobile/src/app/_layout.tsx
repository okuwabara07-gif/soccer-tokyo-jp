import * as Notifications from "expo-notifications";
import { router, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Platform } from "react-native";
import { StoreProvider, useStore } from "@/lib/store";
import { C } from "@/lib/theme";

SplashScreen.preventAutoHideAsync().catch(() => {});

function openFromNotification(data: Record<string, unknown> | undefined) {
  if (!data) return;
  if (typeof data.selectionId === "string") router.push({ pathname: "/selection/[id]", params: { id: data.selectionId } });
  else if (data.screen === "list") router.navigate("/");
}

function Root() {
  const { ready, onboarded } = useStore();

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => {});
    if (!onboarded) router.push("/onboarding");
    if (Platform.OS === "web") return;
    // 通知をタップしてアプリが起動した場合
    const last = Notifications.getLastNotificationResponse();
    if (last) openFromNotification(last.notification.request.content.data);
    const sub = Notifications.addNotificationResponseReceivedListener((r) => openFromNotification(r.notification.request.content.data));
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: C.primary,
          headerTitleStyle: { color: C.text, fontWeight: "700" },
          headerBackButtonDisplayMode: "minimal",
          contentStyle: { backgroundColor: C.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="selection/[id]" options={{ title: "募集の詳細" }} />
        <Stack.Screen name="club/[id]" options={{ title: "クラブ" }} />
        <Stack.Screen name="onboarding" options={{ presentation: "modal", headerShown: false, gestureEnabled: false }} />
      </Stack>
    </>
  );
}

export default function Layout() {
  return (
    <StoreProvider>
      <Root />
    </StoreProvider>
  );
}
