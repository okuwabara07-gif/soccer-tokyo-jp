import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import { registerDevice, setWatch, type Club } from "./api";
import { getPushToken, type PushResult } from "./notifications";

export type FavClub = Pick<Club, "id" | "name" | "prefecture" | "city" | "slug">;
export type Settings = { prefectures: string[]; notify_new: boolean; notify_deadline: boolean };

type State = {
  ready: boolean;
  favorites: FavClub[];
  settings: Settings;
  pushToken: string | null;
  pushError: string | null;
  onboarded: boolean;
  isFav: (id: string) => boolean;
  toggleFav: (club: FavClub) => void;
  saveSettings: (s: Settings) => void;
  enablePush: () => Promise<PushResult>;
  finishOnboarding: () => void;
};

const KEY = "ss-app-v1";
const DEFAULT_SETTINGS: Settings = { prefectures: [], notify_new: true, notify_deadline: true };

const Ctx = createContext<State | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [favorites, setFavorites] = useState<FavClub[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [pushError, setPushError] = useState<string | null>(null);
  const [onboarded, setOnboarded] = useState(false);
  const synced = useRef("");

  // 起動時に読み込み。許可済みならトークンも取り直す（聞き直さない）
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const v = JSON.parse(raw);
          setFavorites(v.favorites ?? []);
          setSettings({ ...DEFAULT_SETTINGS, ...(v.settings ?? {}) });
          setOnboarded(!!v.onboarded);
        }
      } catch {}
      const r = await getPushToken(false);
      if ("token" in r) setPushToken(r.token);
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(KEY, JSON.stringify({ favorites, settings, onboarded })).catch(() => {});
  }, [ready, favorites, settings, onboarded]);

  // 通知設定とお気に入りをサーバーへ同期
  useEffect(() => {
    if (!ready || !pushToken) return;
    const body = {
      token: pushToken,
      platform: Platform.OS,
      ...settings,
      watches: favorites.map((f) => f.id),
    };
    const key = JSON.stringify(body);
    if (key === synced.current) return;
    synced.current = key;
    registerDevice(body).catch(() => { synced.current = ""; });
  }, [ready, pushToken, settings, favorites]);

  const isFav = useCallback((id: string) => favorites.some((f) => f.id === id), [favorites]);

  const toggleFav = useCallback((club: FavClub) => {
    setFavorites((prev) => {
      const on = !prev.some((f) => f.id === club.id);
      if (pushToken) setWatch(pushToken, club.id, on).catch(() => {});
      return on ? [...prev, club] : prev.filter((f) => f.id !== club.id);
    });
  }, [pushToken]);

  const saveSettings = useCallback((s: Settings) => setSettings(s), []);

  const enablePush = useCallback(async () => {
    const r = await getPushToken(true);
    if ("token" in r) {
      setPushToken(r.token);
      setPushError(null);
    } else {
      setPushError(r.error);
    }
    return r;
  }, []);

  const finishOnboarding = useCallback(() => setOnboarded(true), []);

  const value = useMemo<State>(() => ({
    ready, favorites, settings, pushToken, pushError, onboarded, isFav, toggleFav, saveSettings, enablePush, finishOnboarding,
  }), [ready, favorites, settings, pushToken, pushError, onboarded, isFav, toggleFav, saveSettings, enablePush, finishOnboarding]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("StoreProvider missing");
  return v;
}
