"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";

// 終わったことを短く知らせる。画面の操作は止めない。エラーで止めたいときは Notice を使う
const Ctx = createContext<(text: string) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [text, setText] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((t: string) => {
    setText(t);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setText(null), 2200);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-0 bottom-[calc(96px+env(safe-area-inset-bottom))] z-[70] flex justify-center transition-opacity ${text ? "opacity-100" : "opacity-0"}`}
      >
        {text && <span className="rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-surface shadow-lg">{text}</span>}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
