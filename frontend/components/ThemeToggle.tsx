import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun, Monitor } from "lucide-react";

type ThemeMode = "dark" | "light" | "system";

export default function ThemeToggle() {
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div className="w-9 h-9 rounded-lg bg-white/[0.03] border border-white/[0.06]" />
    );
  }

  const modes: { mode: ThemeMode; icon: typeof Sun; label: string }[] = [
    { mode: "dark", icon: Moon, label: "Dark mode" },
    { mode: "light", icon: Sun, label: "Light mode" },
    { mode: "system", icon: Monitor, label: "System preference" },
  ];

  const currentIndex = modes.findIndex((m) => m.mode === theme);
  const nextMode = modes[(currentIndex + 1) % modes.length];

  return (
    <button
      type="button"
      onClick={() => setTheme(nextMode.mode)}
      className="relative w-9 h-9 rounded-lg bg-white/[0.03] border border-white/[0.06] hover:border-accent/30 hover:bg-accent/[0.06] flex items-center justify-center transition-all duration-200 group"
      aria-label={`Current theme: ${theme}. Click to switch to ${nextMode.label}`}
      title={`${nextMode.label}`}
    >
      <Sun className="w-4 h-4 text-white/40 group-hover:text-accent transition-all duration-200 rotate-0 scale-100 dark:rotate-90 dark:scale-0" />
      <Moon className="absolute w-4 h-4 text-white/40 group-hover:text-accent transition-all duration-200 rotate-90 scale-0 dark:rotate-0 dark:scale-100" />
      <span className="sr-only">{nextMode.label}</span>
    </button>
  );
}
