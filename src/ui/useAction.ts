"use client";

import { useCallback, useRef, useState } from "react";
import type { ActionState } from "@/domain/action";

/**
 * 書き込みを呼ぶ。冪等キー（requestId）をつけ、成功したら新しいキーにする（失敗・連打は同じキー）
 *   const buy = useAction(buyListing);
 *   const r = await buy.run({ listingId: 3 });
 */
export function useAction(fn: (fd: FormData) => Promise<ActionState>) {
  const key = useRef(crypto.randomUUID());
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ActionState>(null);
  const run = useCallback(
    async (fields: Record<string, string | number | boolean | null | undefined | (string | number)[]> = {}) => {
      if (pending) return null;
      const fd = new FormData();
      fd.set("requestId", key.current);
      for (const [k, v] of Object.entries(fields)) {
        if (Array.isArray(v)) for (const x of v) fd.append(k, String(x));
        else if (v !== null && v !== undefined && v !== false) fd.set(k, v === true ? "on" : String(v));
      }
      setPending(true);
      const r = await fn(fd);
      setPending(false);
      setResult(r);
      if (r?.ok) key.current = crypto.randomUUID();
      return r;
    },
    [fn, pending],
  );
  return { run, pending, result, reset: () => setResult(null) };
}
