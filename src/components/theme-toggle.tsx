"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "usta-theme";

/** <html> üzerindeki "dark" sınıfını izler; değişince bileşen yeniden render olur. */
function subscribeToTheme(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => observer.disconnect();
}

/** Açık/koyu tema düğmesi. Tercih localStorage'da saklanır. */
export function ThemeToggle({ className }: { className?: string }) {
  const isDark = React.useSyncExternalStore(
    subscribeToTheme,
    () => document.documentElement.classList.contains("dark"),
    () => true // sunucu tarafı her zaman koyu varsayar
  );

  const toggle = () => {
    const next = !isDark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
    } catch {
      // localStorage kullanılamıyorsa yoksay
    }
  };

  return (
    <button
      onClick={toggle}
      className={cn(
        "rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
        className
      )}
      aria-label={isDark ? "Açık temaya geç" : "Koyu temaya geç"}
      title={isDark ? "Açık temaya geç" : "Koyu temaya geç"}
    >
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}
