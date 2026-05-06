import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useBingo } from "@/contexts/BingoContext";
import { useSettings } from "@/contexts/SettingsContext";
import { storage } from "@/lib/storage";

type GameConfig = {
  agentId?: string;
  housePercent?: number;
  betAmount?: number;
  cardsCount?: number;
  selectedCardIds?: string[];
};

type SyncRow = {
  cards: unknown;
  selected_card_ids: unknown;
  called_numbers: unknown;
  remaining_numbers: unknown;
  current_number: number | null;
  game_started: boolean;
  game_paused: boolean;
  game_finished: boolean;
  settings: unknown;
  game_config: unknown;
  user_name: string;
};

type CloudSyncContextType = {
  hydrated: boolean;
  gameFinished: boolean;
  setGameFinished: (value: boolean) => void;
  userName: string;
  setUserName: (value: string) => void;
  gameConfig: GameConfig;
  setGameConfig: (value: GameConfig) => void;
};

const CloudSyncContext = createContext<CloudSyncContextType | null>(null);

function asArray<T>(value: unknown, fallback: T[]): T[] {
  return Array.isArray(value) ? (value as T[]) : fallback;
}

export function CloudSyncProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const bingo = useBingo();
  const { settings, replaceSettings } = useSettings();
  const [hydrated, setHydrated] = useState(false);
  const [gameFinished, setGameFinished] = useState(false);
  const [userName, setUserNameState] = useState(() => storage.userName.get());
  const [gameConfig, setGameConfigState] = useState<GameConfig>(storage.gameConfig.get);
  const applyingRemoteRef = useRef(false);

  const applyRow = (row: SyncRow) => {
    applyingRemoteRef.current = true;

    const remoteCalled = asArray<number>(row.called_numbers, []);
    const remoteSelectedIds = asArray<string>(row.selected_card_ids, []);
    const remoteCards = asArray<unknown>(row.cards, []);
    const remoteHasActiveRound = remoteCalled.length > 0 || row.game_started;
    const localHasActiveRound = bingo.calledNumbers.length > 0 || bingo.gameStarted;

    // Never let an empty remote row wipe a valid in-progress local round.
    if (!remoteHasActiveRound && localHasActiveRound) {
      // Keep local round; only adopt remote profile-level fields.
      replaceSettings(typeof row.settings === "object" && row.settings ? row.settings : {});
      setGameFinished(row.game_finished);
      setUserNameState(row.user_name || "Host");
      const remoteConfig = typeof row.game_config === "object" && row.game_config ? row.game_config as GameConfig : {};
      const localConfig = storage.gameConfig.get();
      const hasLocalConfig = localConfig.agentId || localConfig.betAmount;
      const hasRemoteConfig = remoteConfig.agentId || remoteConfig.betAmount;
      setGameConfigState(hasRemoteConfig ? remoteConfig : (hasLocalConfig ? localConfig : {}));
    } else {
      bingo.replaceBingoState({
        cards: remoteCards as any,
        selectedCardIds: remoteSelectedIds,
        calledNumbers: remoteCalled,
        remainingNumbers: asArray<number>(row.remaining_numbers, []),
        currentNumber: row.current_number,
        gameStarted: row.game_started,
        gamePaused: row.game_paused,
      });
      replaceSettings(typeof row.settings === "object" && row.settings ? row.settings : {});
      setGameFinished(row.game_finished);
      setUserNameState(row.user_name || "Host");
      const remoteConfig = typeof row.game_config === "object" && row.game_config ? row.game_config as GameConfig : {};
      const localConfig = storage.gameConfig.get();
      const hasRemoteConfig = remoteConfig.agentId || remoteConfig.betAmount;
      setGameConfigState(hasRemoteConfig ? remoteConfig : localConfig);
    }

    setTimeout(() => {
      applyingRemoteRef.current = false;
    }, 0);
  };

  useEffect(() => {
    if (!user) {
      setHydrated(false);
      return;
    }

    let active = true;

    const load = async () => {
      const client = supabase as any;
      const { data } = await client.from("host_sync_state").select("*").eq("user_id", user.id).maybeSingle();

      if (!active) return;

      if (data) {
        applyRow(data);
      } else {
        await client.from("host_sync_state").insert({
          user_id: user.id,
          cards: bingo.cards,
          selected_card_ids: bingo.selectedCardIds,
          called_numbers: bingo.calledNumbers,
          remaining_numbers: bingo.remainingNumbers,
          current_number: bingo.currentNumber,
          game_started: bingo.gameStarted,
          game_paused: bingo.gamePaused,
          game_finished: gameFinished,
          settings,
          game_config: gameConfig,
          user_name: userName,
        });
      }

      setHydrated(true);
    };

    void load();

    const channel = supabase
      .channel(`host-sync-${user.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "host_sync_state", filter: `user_id=eq.${user.id}` },
        (payload) => applyRow(payload.new as SyncRow)
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (!user || !hydrated || applyingRemoteRef.current) return;

    const timer = setTimeout(() => {
      const client = supabase as any;
      void client.from("host_sync_state").upsert({
        user_id: user.id,
        cards: bingo.cards,
        selected_card_ids: bingo.selectedCardIds,
        called_numbers: bingo.calledNumbers,
        remaining_numbers: bingo.remainingNumbers,
        current_number: bingo.currentNumber,
        game_started: bingo.gameStarted,
        game_paused: bingo.gamePaused,
        game_finished: gameFinished,
        settings,
        game_config: gameConfig,
        user_name: userName,
      }, { onConflict: "user_id" });
    }, 250);

    return () => clearTimeout(timer);
  }, [user, hydrated, bingo.cards, bingo.selectedCardIds, bingo.calledNumbers, bingo.remainingNumbers, bingo.currentNumber, bingo.gameStarted, bingo.gamePaused, gameFinished, settings, gameConfig, userName]);

  const setUserName = useCallback((value: string) => {
    storage.userName.set(value);
    setUserNameState(value);
  }, []);

  const setGameConfig = useCallback((value: GameConfig) => {
    storage.gameConfig.set(value);
    setGameConfigState(value);
  }, []);

  return (
    <CloudSyncContext.Provider value={{ hydrated, gameFinished, setGameFinished, userName, setUserName, gameConfig, setGameConfig }}>
      {children}
    </CloudSyncContext.Provider>
  );
}

export function useCloudSync() {
  const ctx = useContext(CloudSyncContext);
  if (!ctx) throw new Error("useCloudSync must be used within CloudSyncProvider");
  return ctx;
}