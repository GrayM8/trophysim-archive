"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";

export function ThemeToggle() {
  const { resolved, setTheme, theme } = useTheme();
  const isDark = resolved === "dark";

  function cycle() {
    if (theme === "system") {
      setTheme(isDark ? "light" : "dark");
    } else {
      setTheme("system");
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      onClick={cycle}
      className="relative inline-flex h-9 w-14 shrink-0 items-center rounded-sm border border-border/60 bg-muted transition-colors duration-300 hover:border-gold/60"
    >
      <span
        className={`absolute left-0.5 flex size-7 items-center justify-center rounded-sm border border-border/60 bg-background text-foreground/70 shadow-sm transition-transform duration-300 ${isDark ? "translate-x-[1.375rem]" : "translate-x-0"}`}
      >
        {isDark ? <Moon className="size-3" /> : <Sun className="size-3" />}
      </span>
    </button>
  );
}
