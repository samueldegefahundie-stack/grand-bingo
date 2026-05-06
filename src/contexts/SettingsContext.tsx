import React, { createContext, useContext, useState, useEffect } from "react";
import { storage } from "@/lib/storage";
import { WINNER_PATTERNS } from "@/lib/winPatterns";

// Derived from the patterns registry — will never drift out of sync.
export type WinnerType = keyof typeof WINNER_PATTERNS;

export type ThemeOption = "classic-white" | "black" | "keno";

export interface GameSettings {
  hideWinAmount: boolean;
  hideHousePercent: boolean;
  winnerType: WinnerType;
  cartelaOption: "cartela-card" | "print-ticket";
  showBonusNumber: boolean;
  theme: ThemeOption;
  autoCallEnabled: boolean;
  autoCallInterval: number; // seconds
  resetCurrentOnRefresh: boolean;
}

const defaultSettings: GameSettings = {
  hideWinAmount: false,
  hideHousePercent: false,
  winnerType: "full-house",
  cartelaOption: "cartela-card",
  showBonusNumber: false,
  theme: "black",
  autoCallEnabled: false,
  autoCallInterval: 5,
  resetCurrentOnRefresh: true,
};

interface SettingsContextType {
  settings: GameSettings;
  updateSettings: (partial: Partial<GameSettings>) => void;
  replaceSettings: (next: Partial<GameSettings>) => void;
}

const SettingsContext = createContext<SettingsContextType | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<GameSettings>(() => {
    return { ...defaultSettings, ...storage.gameSettings.get() };
  });

  useEffect(() => {
    storage.gameSettings.set(settings);
  }, [settings]);

  const updateSettings = (partial: Partial<GameSettings>) => {
    setSettings((s) => ({ ...s, ...partial }));
  };

  const replaceSettings = (next: Partial<GameSettings>) => {
    setSettings((s) => ({ ...s, ...next }));
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, replaceSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
