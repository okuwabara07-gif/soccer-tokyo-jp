import { useCallback, useEffect, useState } from "react";
import { fetchSelections, type Selection } from "./api";

// 一覧はアプリ内で共有（詳細画面でも同じデータを使う）
let cache: { at: number; items: Selection[] } | null = null;
const TTL = 5 * 60 * 1000;

export function cachedSelection(id: string) {
  return cache?.items.find((x) => x.id === id) ?? null;
}

export function useSelections(clubId?: string) {
  const [items, setItems] = useState<Selection[] | null>(clubId ? null : cache?.items ?? null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (force = false) => {
    if (!clubId && !force && cache && Date.now() - cache.at < TTL) return cache.items;
    const data = await fetchSelections(clubId);
    if (!clubId) cache = { at: Date.now(), items: data };
    return data;
  }, [clubId]);

  const run = useCallback(async (force: boolean) => {
    try {
      const data = await load(force);
      setError(null);
      setItems(data);
    } catch (e) {
      setError((e as Error).message || "読み込めませんでした");
    }
  }, [load]);

  useEffect(() => {
    let alive = true;
    load(false)
      .then((data) => { if (alive) { setError(null); setItems(data); } })
      .catch((e: Error) => { if (alive) setError(e.message || "読み込めませんでした"); });
    return () => { alive = false; };
  }, [load]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await run(true);
    setRefreshing(false);
  }, [run]);

  return { items, error, refreshing, refresh, reload: () => run(true) };
}
