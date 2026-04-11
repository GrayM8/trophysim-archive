"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";

export function ThemeToggle() {
  const { resolved, setTheme, theme } = useTheme();

  function cycle() {
    if (theme === "system") {
      // First click: lock to the opposite of current system pref
      setTheme(resolved === "dark" ? "light" : "dark");
    } else {
      // Already locked: go back to system
      setTheme("system");
    }
  }

  return (
    <button
      type="button"
      onClick={cycle}
      className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border/60 text-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
      aria-label={`Switch to ${resolved === "dark" ? "light" : "dark"} mode`}
    >
      {resolved === "dark" ? (
        <Sun className="size-4" />
      ) : (
        <Moon className="size-4" />
      )}
    </button>
  );
}
