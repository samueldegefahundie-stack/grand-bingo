/**
 * lib/storage.ts
 *
 * Single source of truth for every localStorage key.
 * Replaces 7 scattered raw string accesses with typed getters/setters.
 * Fixes the VerifyPage stale-data bug (was reading "bingo-game-config"
 * directly, bypassing CloudSyncContext).
 */

import type { GameSettings } from "@/contexts/SettingsContext";

export const STORAGE_KEYS = {
  gameConfig: "bingo-game-config",
  userName: "bingo-user-name",
  rememberSelection: "bingo-remember-selection",
  userId: "bingo-user-id",
  dayNight: "bingo-day-night",
  gameSettings: "bingo-game-settings",
  gameState: "bingo-game-state",
} as const;

export interface GameConfig {
  agentId?: string;
  housePercent?: number;
  betAmount?: number;
  cardsCount?: number;
  selectedCardIds?: string[];
}

function getJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function setJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export const storage = {
  gameConfig: {
    get: (): GameConfig => getJson<GameConfig>(STORAGE_KEYS.gameConfig, {}),
    set: (v: GameConfig) => setJson(STORAGE_KEYS.gameConfig, v),
    remove: () => localStorage.removeItem(STORAGE_KEYS.gameConfig),
  },

  userName: {
    get: (fallback = "Host"): string =>
      localStorage.getItem(STORAGE_KEYS.userName) ?? fallback,
    set: (v: string) => localStorage.setItem(STORAGE_KEYS.userName, v),
  },

  rememberSelection: {
    get: (): unknown => getJson(STORAGE_KEYS.rememberSelection, null),
    set: (v: unknown) => setJson(STORAGE_KEYS.rememberSelection, v),
    remove: () => localStorage.removeItem(STORAGE_KEYS.rememberSelection),
  },

  userId: {
    getOrCreate: (): string => {
      let id = localStorage.getItem(STORAGE_KEYS.userId);
      if (!id) {
        id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
        localStorage.setItem(STORAGE_KEYS.userId, id);
      }
      return id;
    },
  },

  dayNight: {
    get: (): "day" | "night" => {
      const v = localStorage.getItem(STORAGE_KEYS.dayNight);
      return v === "night" ? "night" : "day";
    },
    set: (v: "day" | "night") =>
      localStorage.setItem(STORAGE_KEYS.dayNight, v),
  },

  gameSettings: {
    get: (fallback: Partial<GameSettings> = {}): Partial<GameSettings> =>
      getJson<Partial<GameSettings>>(STORAGE_KEYS.gameSettings, fallback),
    set: (v: Partial<GameSettings>) => setJson(STORAGE_KEYS.gameSettings, v),
  },

  gameState: {
    get: <T>(fallback: T): T =>
      getJson<T>(STORAGE_KEYS.gameState, fallback),
    set: <T>(v: T) => setJson(STORAGE_KEYS.gameState, v),
  },
} as const;

/**
 * Read initial theme before first React render (used in main.tsx).
 * Replaces the inline try/catch block that read localStorage directly.
 */
export function getInitialTheme(): { isDark: boolean; theme: string } {
  const isDark = storage.dayNight.get() === "night";
  const theme = storage.gameSettings.get().theme ?? "black";
  return { isDark, theme };
}
