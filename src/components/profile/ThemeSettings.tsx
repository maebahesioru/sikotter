"use client";

import { useEffect, useState } from "react";

const THEMES = [
  { id: "dim", label: "薄暗い", description: "Sikotter の標準テーマ" },
  { id: "dark", label: "ダーク", description: "黒を基調にした高コントラスト" },
  { id: "light", label: "ライト", description: "明るい場所向け" },
] as const;

const STORAGE_KEY = "sikotter-theme";

export function ThemeSettings() {
  const [theme, setTheme] = useState<string>("dim");

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    if (current) setTheme(current);
  }, []);

  function apply(next: string) {
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ストレージが使えない環境ではセッション内のみ反映 */
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] muted">画面の配色を選べます。この端末に保存されます。</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="テーマ">
        {THEMES.map((item) => {
          const on = theme === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => apply(item.id)}
              className="flex flex-col gap-2 rounded-2xl border p-3 text-left transition-colors hover:bg-[var(--bg-hover)]"
              style={{
                borderColor: on ? "var(--accent)" : "var(--border)",
                background: on ? "var(--accent-weak)" : "transparent",
              }}
            >
              <span className="flex items-center gap-2">
                <span
                  className="inline-block h-4 w-4 rounded-full"
                  style={{
                    background: on ? "var(--accent)" : "transparent",
                    border: "2px solid " + (on ? "var(--accent)" : "var(--text-mute)"),
                  }}
                  aria-hidden="true"
                />
                <span className="text-[14px] font-bold">{item.label}</span>
              </span>
              <span className="text-[12px] muted">{item.description}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
