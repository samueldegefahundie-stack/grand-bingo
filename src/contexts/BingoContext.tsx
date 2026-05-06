import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { clearNumberAudioQueue, playNumberAudio } from "@/lib/numberAudio";
import { storage } from "@/lib/storage";

export interface BingoCard {
  id: string;
  numbers: number[]; // 25 numbers, row-major order
}

interface BingoState {
  cards: BingoCard[];
  selectedCardIds: string[]; // cards selected for current game
  calledNumbers: number[];
  remainingNumbers: number[];
  currentNumber: number | null;
  gameStarted: boolean;
  gamePaused: boolean;
}

interface BingoContextType extends BingoState {
  addCard: (card: BingoCard) => boolean;
  removeCard: (id: string) => void;
  callNextNumber: () => Promise<number | null>;
  resetGame: () => void;
  startNewRound: () => void;
  getCard: (id: string) => BingoCard | undefined;
  isDuplicateCard: (numbers: number[]) => boolean;
  toggleCardSelection: (id: string) => void;
  selectAllCards: () => void;
  deselectAllCards: () => void;
  setGamePaused: (paused: boolean) => void;
  replaceBingoState: (next: Partial<BingoState>) => void;
  selectedCards: BingoCard[];
}

const BingoContext = createContext<BingoContextType | null>(null);

function shuffle(arr: number[]): number[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function createInitialNumbers(): number[] {
  return shuffle(Array.from({ length: 75 }, (_, i) => i + 1));
}

function loadState(): BingoState {
  try {
    const parsed = storage.gameState.get<Partial<BingoState> | null>(null);
    if (parsed) {
      return {
        cards: parsed.cards || [],
        selectedCardIds: parsed.selectedCardIds || [],
        calledNumbers: parsed.calledNumbers || [],
        remainingNumbers: parsed.remainingNumbers || createInitialNumbers(),
        currentNumber: parsed.currentNumber || null,
        gameStarted: parsed.gameStarted || false,
        gamePaused: parsed.gamePaused || false,
      };
    }
  } catch {}
  return {
    cards: [],
    selectedCardIds: [],
    calledNumbers: [],
    remainingNumbers: createInitialNumbers(),
    currentNumber: null,
    gameStarted: false,
    gamePaused: false,
  };
}

export function BingoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<BingoState>(loadState);

  useEffect(() => {
    storage.gameState.set(state);
  }, [state]);

  const addCard = useCallback((card: BingoCard): boolean => {
    let duplicate = false;
    setState((s) => {
      const sorted = [...card.numbers].sort((a, b) => a - b).join(",");
      if (s.cards.some((c) => [...c.numbers].sort((a, b) => a - b).join(",") === sorted)) {
        duplicate = true;
        return s;
      }
      if (s.cards.some((c) => c.id === card.id)) {
        duplicate = true;
        return s;
      }
      return { ...s, cards: [...s.cards, card] };
    });
    return !duplicate;
  }, []);

  const removeCard = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      cards: s.cards.filter((c) => c.id !== id),
      selectedCardIds: s.selectedCardIds.filter((cid) => cid !== id),
    }));
  }, []);

  const toggleCardSelection = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      selectedCardIds: s.selectedCardIds.includes(id)
        ? s.selectedCardIds.filter((cid) => cid !== id)
        : [...s.selectedCardIds, id],
    }));
  }, []);

  const selectAllCards = useCallback(() => {
    setState((s) => ({ ...s, selectedCardIds: s.cards.map((c) => c.id) }));
  }, []);

  const deselectAllCards = useCallback(() => {
    setState((s) => ({ ...s, selectedCardIds: [] }));
  }, []);

  const setGamePaused = useCallback((paused: boolean) => {
    setState((s) => ({ ...s, gamePaused: paused }));
  }, []);

  const replaceBingoState = useCallback((next: Partial<BingoState>) => {
    setState((s) => ({ ...s, ...next }));
  }, []);

  const callNextNumber = useCallback(async (): Promise<number | null> => {
    let num: number | null = null;
    setState((s) => {
      if (s.remainingNumbers.length === 0 || s.gamePaused) return s;
      const next = s.remainingNumbers[0];
      num = next;
      return {
        ...s,
        remainingNumbers: s.remainingNumbers.slice(1),
        calledNumbers: [...s.calledNumbers, next],
        currentNumber: next,
        gameStarted: true,
      };
    });
    if (num !== null) {
      await playNumberAudio(num);
    }
    return num;
  }, []);

  const resetGame = useCallback(() => {
    clearNumberAudioQueue();
    setState((s) => ({
      ...s,
      selectedCardIds: [],
      calledNumbers: [],
      remainingNumbers: createInitialNumbers(),
      currentNumber: null,
      gameStarted: false,
      gamePaused: false,
    }));
  }, []);

  /** Reset numbers/game state but keep cards & selectedCardIds intact */
  const startNewRound = useCallback(() => {
    clearNumberAudioQueue();
    setState((s) => ({
      ...s,
      calledNumbers: [],
      remainingNumbers: createInitialNumbers(),
      currentNumber: null,
      gameStarted: false,
      gamePaused: false,
    }));
  }, []);

  const getCard = useCallback(
    (id: string) => state.cards.find((c) => c.id === id),
    [state.cards]
  );

  const isDuplicateCard = useCallback(
    (numbers: number[]) => {
      const sorted = [...numbers].sort((a, b) => a - b).join(",");
      return state.cards.some((c) => [...c.numbers].sort((a, b) => a - b).join(",") === sorted);
    },
    [state.cards]
  );

  const selectedCards = state.cards.filter((c) => state.selectedCardIds.includes(c.id));

  return (
    <BingoContext.Provider
      value={{
        ...state,
        addCard,
        removeCard,
        callNextNumber,
        resetGame,
        startNewRound,
        getCard,
        isDuplicateCard,
        toggleCardSelection,
        selectAllCards,
        deselectAllCards,
        setGamePaused,
        replaceBingoState,
        selectedCards,
      }}
    >
      {children}
    </BingoContext.Provider>
  );
}

export function useBingo() {
  const ctx = useContext(BingoContext);
  if (!ctx) throw new Error("useBingo must be used within BingoProvider");
  return ctx;
}
