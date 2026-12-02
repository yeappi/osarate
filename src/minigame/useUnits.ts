"use client";

import { useEffect, useState } from "react";
import { play } from "./mutations";
import { usePlayUnits } from "./queries";

/** 自分専用の池・レース・券。まだない・日付が変わったら引き直す（自動は1日1回まで、あとは retry） */
export function useUnits<P>(game: "cats" | "scratch" | "pond" | "pachinko" | "slot") {
  const q = usePlayUnits<P>(game);
  const [tried, setTried] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  // まだない・日付が変わった → 引き直す（同じ日に何度も失敗し続けないよう、自動は1日1回まで。あとは「もう一度」）
  useEffect(() => {
    if (!q.data || tried === `${q.data.today}:${nonce}`) return;
    if (q.data.units.length < 3 || q.data.units.some((u) => !u.fresh)) {
      setTried(`${q.data.today}:${nonce}`);
      setFailed(null);
      void play(game, { action: "refresh" }).then((r) => !r.ok && setFailed(r.message ?? "用意できませんでした"));
    }
  }, [q.data, game, tried, nonce]);
  return { ...q, failed, retry: () => setNonce((n) => n + 1) };
}

