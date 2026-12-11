import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export type PushResult = { token: string } | { error: "denied" | "simulator" | "no-project" | "failed" };

// 通知の許可をもらい、Expoのプッシュトークンを返す
export async function getPushToken(ask: boolean): Promise<PushResult> {
  if (Platform.OS === "web") return { error: "simulator" };
  if (!Device.isDevice) return { error: "simulator" };
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "セレクション情報",
      importance: AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== "granted" && ask) status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== "granted") return { error: "denied" };

  const projectId =
    (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ??
    Constants.easConfig?.projectId;
  if (!projectId) return { error: "no-project" };
  try {
    const t = await Notifications.getExpoPushTokenAsync({ projectId });
    return { token: t.data };
  } catch {
    return { error: "failed" };
  }
}
