import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";
import { storage } from "@/lib/storage";

function applyMode(mode: "day" | "night") {
  const root = document.documentElement;
  if (mode === "night") root.classList.add("dark");
  else root.classList.remove("dark");
}

export function getInitialMode(): "day" | "night" {
  return storage.dayNight.get();
}

interface Props {
  /** When true, render as a fixed top-right floating icon button. */
  floating?: boolean;
}

export default function DayNightToggle({ floating = false }: Props) {
  const [mode, setMode] = useState<"day" | "night">(getInitialMode);

  useEffect(() => {
    applyMode(mode);
    storage.dayNight.set(mode);
  }, [mode]);

  const toggle = () => setMode((m) => (m === "day" ? "night" : "day"));

  if (floating) {
    const isDay = mode === "day";
    return (
      <button
        onClick={toggle}
        className={`fixed top-4 right-4 z-[70] flex items-center gap-2 px-4 py-2.5 rounded-full shadow-lg border-2 font-bold text-sm transition-all hover:scale-105 ${
          isDay
            ? "bg-yellow-400 border-yellow-500 text-yellow-950 hover:bg-yellow-300"
            : "bg-slate-900 border-slate-700 text-yellow-200 hover:bg-slate-800"
        }`}
        aria-label={isDay ? "Switch to night mode" : "Switch to day mode"}
        title={isDay ? "Switch to Night Mode" : "Switch to Day Mode"}
      >
        {isDay ? (
          <>
            <Sun className="w-5 h-5" />
            <span className="hidden sm:inline">DAY</span>
          </>
        ) : (
          <>
            <Moon className="w-5 h-5" />
            <span className="hidden sm:inline">NIGHT</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      onClick={toggle}
      className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-sidebar-foreground hover:bg-sidebar-accent w-full transition-colors"
      aria-label={mode === "day" ? "Switch to night mode" : "Switch to day mode"}
    >
      {mode === "day" ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
      {mode === "day" ? "NIGHT MODE" : "DAY MODE"}
    </button>
  );
}
