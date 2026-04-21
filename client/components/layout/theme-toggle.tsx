"use client";

import { Moon, SunMedium } from "lucide-react";
import { useTheme } from "next-themes";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";

  return (
    <button
      onClick={() => setTheme(dark ? "light" : "dark")}
      className="rounded-full border border-white/10 bg-white/10 p-3 text-white backdrop-blur-xl transition hover:scale-105 dark:text-white"
      aria-label="Toggle theme"
    >
      {dark ? <SunMedium size={18} /> : <Moon size={18} className="text-slate-800" />}
    </button>
  );
}

