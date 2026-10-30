"use client";

import { useEffect, useState } from "react";

const THEMES = ["dim", "dark", "light"] as const;
type Theme = (typeof THEMES)[number];

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("dim");

  useEffect(() => {
    const current = (document.documentElement.getAttribute("data-theme") as Theme) || "dim";
    setTheme(THEMES.includes(current) ? current : "dim");
  }, []);

  function apply(next: Theme) {
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("sikotter-theme", next);
    } catch {}
  }

  return (
    <div className="flex items-center gap-1" role="group" aria-label="テーマ">
      {THEMES.map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => apply(t)}
          aria-pressed={theme === t}
          className="rounded-full px-2.5 py-1 text-xs font-bold"
          style={
            theme === t
              ? { background: "var(--accent)", color: "#fff" }
              : { background: "var(--bg-elev2)", color: "var(--text-dim)" }
          }
        >
          {t === "dim" ? "ディム" : t === "dark" ? "ダーク" : "ライト"}
        </button>
      ))}
    </div>
  );
}
