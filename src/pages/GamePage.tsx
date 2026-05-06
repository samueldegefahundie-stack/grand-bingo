import { useState, useEffect, useRef, useCallback } from "react";
import { useBingo } from "@/contexts/BingoContext";
import { useSettings } from "@/contexts/SettingsContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { Timer, Play, Pause, Shuffle, CheckCircle2, XCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { Tables } from "@/integrations/supabase/types";
import BingoCardGrid from "@/components/BingoCardGrid";
import { LETTERS, letterRanges, getLetterForNumber, verifyCard } from "@/lib/bingo";
import { playNumberAudio } from "@/lib/numberAudio";
import { useCloudSync } from "@/contexts/CloudSyncContext";
import { useRole } from "@/contexts/RoleContext";
import moneyIcon from "@/assets/money-icon.png";

type Agent = Tables<"agents">;

export default function GamePage() {
  const {
    calledNumbers, currentNumber, remainingNumbers, gameStarted,
    callNextNumber, resetGame, cards, selectedCardIds, selectedCards,
    toggleCardSelection, selectAllCards, deselectAllCards,
    gamePaused, setGamePaused,
    replaceBingoState,
  } = useBingo();
  const { settings, updateSettings } = useSettings();
  const { hydrated, gameFinished, setGameFinished, userName, setUserName, gameConfig, setGameConfig } = useCloudSync();
  const { refreshRole } = useRole();
  const navigate = useNavigate();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [betAmount, setBetAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [verifyId, setVerifyId] = useState("");  
  const [checkDialogOpen, setCheckDialogOpen] = useState(false);
  const [checkResult, setCheckResult] = useState<
    | { id: string; found: false }
    | { id: string; found: true; numbers: number[]; matchedIndices: Set<number>; isWinner: boolean; matchCount: number }
    | null
  >(null);
  const [gamesPlayed, setGamesPlayed] = useState(0);
  const autoCallRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [callingNumber, setCallingNumber] = useState(false);

  const pendingActionRef = useRef<null | "manual" | "auto">(null);

  // Replay-on-refresh: queue of saved called numbers to step through with Next
  const [replayQueue, setReplayQueue] = useState<number[]>([]);
  const didInitReplayRef = useRef(false);

  useEffect(() => {
    if (!hydrated || didInitReplayRef.current) return;
    didInitReplayRef.current = true;
    if (settings.resetCurrentOnRefresh && calledNumbers.length > 0 && !gameFinished) {
      setReplayQueue([...calledNumbers]);
      replaceBingoState({ currentNumber: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, gameFinished]);

  const revealedCount = Math.max(0, calledNumbers.length - replayQueue.length);
  const revealedCalled = gameFinished ? calledNumbers : calledNumbers.slice(0, revealedCount);
  const displayedCalledSet = new Set(revealedCalled);
  const displayNumber = gameFinished
    ? calledNumbers[calledNumbers.length - 1] ?? currentNumber
    : currentNumber;

  useEffect(() => {
    supabase.from("agents").select("*").order("name").then(({ data }) => {
      if (data) setAgents(data);
    });
    supabase.from("games").select("*", { count: "exact", head: true }).then(({ count }) => {
      if (typeof count === "number") setGamesPlayed(count);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (gameConfig.agentId) setSelectedAgentId(gameConfig.agentId);
    if (gameConfig.betAmount) setBetAmount(String(gameConfig.betAmount));
  }, [hydrated, gameConfig.agentId, gameConfig.betAmount]);

  const canCall = Boolean(
    selectedCardIds.length > 0 && selectedAgentId && betAmount && parseFloat(betAmount) > 0 && !gamePaused
  );

  const canInteract = canCall;

  const doCall = useCallback(async () => {
    if (!canCall || callingNumber) return null;
    setCallingNumber(true);
    try {
      if (replayQueue.length > 0) {
        const next = replayQueue[0];
        setReplayQueue((q) => q.slice(1));
        replaceBingoState({ currentNumber: next });
        await playNumberAudio(next);
        return next;
      }
      return await callNextNumber();
    } finally {
      setCallingNumber(false);
    }
  }, [canCall, callingNumber, callNextNumber, replayQueue, replaceBingoState]);

  // Track previous autoCallEnabled to detect toggle-on
  const prevAutoCall = useRef(settings.autoCallEnabled);
  useEffect(() => {
    if (autoCallRef.current) {
      clearTimeout(autoCallRef.current);
      autoCallRef.current = null;
    }
    if (settings.autoCallEnabled && canCall && (remainingNumbers.length > 0 || replayQueue.length > 0)) {
      let cancelled = false;

      const scheduleNextCall = (delay: number) => {
        autoCallRef.current = setTimeout(async () => {
          if (cancelled) return;
          const called = await doCall();
          if (cancelled || called === null) return;
          scheduleNextCall(settings.autoCallInterval * 1000);
        }, delay);
      };

      const startAutoCallLoop = async () => {
        if (!prevAutoCall.current) {
          const called = await doCall();
          if (cancelled || called === null) return;
          scheduleNextCall(settings.autoCallInterval * 1000);
          return;
        }

        scheduleNextCall(settings.autoCallInterval * 1000);
      };

      prevAutoCall.current = settings.autoCallEnabled;
      void startAutoCallLoop();

      return () => {
        cancelled = true;
        if (autoCallRef.current) {
          clearTimeout(autoCallRef.current);
          autoCallRef.current = null;
        }
      };
    }
    prevAutoCall.current = settings.autoCallEnabled;
    return () => {
      if (autoCallRef.current) {
        clearTimeout(autoCallRef.current);
        autoCallRef.current = null;
      }
    };
  }, [settings.autoCallEnabled, settings.autoCallInterval, canCall, doCall, remainingNumbers.length, replayQueue.length]);

  // Stop auto-call when all numbers are exhausted
  useEffect(() => {
    if (remainingNumbers.length === 0 && settings.autoCallEnabled) {
      toast.info("All 75 numbers have been called!");
      updateSettings({ autoCallEnabled: false });
    }
  }, [remainingNumbers.length, settings.autoCallEnabled, updateSettings]);

  const handleCall = async () => {
    if (!canCall) {
      if (selectedCardIds.length === 0) toast.error("Select cards to play first");
      else if (!selectedAgentId) toast.error("Select an agent first");
      else if (gamePaused) toast.error("Game is paused");
      else toast.error("Enter bet amount per card");
      return;
    }
    // Manual Next click should turn off auto-call
    if (settings.autoCallEnabled) {
      updateSettings({ autoCallEnabled: false });
    }
    await doCall();
  };

  const handleReset = () => {
    resetGame();
    setReplayQueue([]);
    toast.success("Game reset!");
  };

  const handleVerify = () => {
    const id = verifyId.trim();
    if (!id) {
      toast.error("Enter a Card ID");
      return;
    }
    const card = cards.find((c) => c.id === id);
    if (!card) {
      setCheckResult({ id, found: false });
      setCheckDialogOpen(true);
      return;
    }
    const { matchedIndices, isWinner, matchCount } = verifyCard(card.numbers, calledNumbers, settings.winnerType);
    setCheckResult({
      id: card.id,
      found: true,
      numbers: card.numbers,
      matchedIndices,
      isWinner,
      matchCount,
    });
    setCheckDialogOpen(true);
  };

  const closeCheckDialog = () => {
    setCheckDialogOpen(false);
    setCheckResult(null);
    setVerifyId("");
  };

  const handleResume = () => setGamePaused(false);

  const selectedAgent = agents.find((a) => a.id === selectedAgentId);
  const playingCardsCount = selectedCardIds.length;
  const totalPot = betAmount && playingCardsCount > 0 ? parseFloat(betAmount) * playingCardsCount : 0;
  const houseCut = selectedAgent ? (totalPot * selectedAgent.house_cut_percent) / 100 : 0;
  const playerWinnings = totalPot - houseCut;

  const handleFinishGame = async () => {
    // Always enter review mode. Never navigate away — only "Create New Game" leaves review.
    updateSettings({ autoCallEnabled: false });

    const hasPrereqs =
      !!selectedAgentId &&
      !!selectedAgent &&
      !!betAmount &&
      parseFloat(betAmount) > 0 &&
      playingCardsCount > 0;

    if (hasPrereqs) {
      setSaving(true);
      const { error } = await (supabase as any).rpc("finish_game_with_token_deduction", {
        _agent_id: selectedAgentId,
        _bet_amount: parseFloat(betAmount),
        _cards_count: playingCardsCount,
        _called_numbers_count: calledNumbers.length,
        _house_cut_percent: selectedAgent!.house_cut_percent,
        _total_pot: totalPot,
        _house_profit: houseCut,
        _player_winnings: playerWinnings,
        _winner_card_id: null,
      });
      setSaving(false);
      if (error) {
        toast.error("Failed to record game: " + error.message);
      } else {
        toast.success("Game recorded!");
        setGamesPlayed((c) => c + 1);
        await refreshRole();
      }
    } else {
      toast.message("Game ended without recording — missing agent or bet.");
    }

    setGameFinished(true);
  };

  useEffect(() => {
    if (selectedAgentId && betAmount) {
      setGameConfig({
        agentId: selectedAgentId,
        betAmount: parseFloat(betAmount),
        cardsCount: playingCardsCount,
      });
    }
  }, [selectedAgentId, betAmount, playingCardsCount, setGameConfig]);

  const handleStartNewGame = () => {
    setGameFinished(false);
    setGameConfig({});
    resetGame();
    setReplayQueue([]);
    navigate("/new-game");
  };

  // Previous called number (second to last revealed)
  const previousNumber = revealedCalled.length >= 2 ? revealedCalled[revealedCalled.length - 2] : null;

  return (
    <div className="game-board-bg min-h-screen relative flex flex-col lg:flex-row pb-40 lg:pb-0">
      {/* PAUSE OVERLAY */}
      {gamePaused && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center gap-6">
          <Pause className="w-24 h-24 text-primary animate-pulse" />
          <h2 className="text-4xl font-bold" style={{ fontFamily: "var(--font-display)" }}>Game Paused</h2>
          <p className="text-muted-foreground text-lg">Verifying winner — click below to resume</p>
          <Button size="lg" onClick={handleResume} className="gap-3 text-xl px-12 py-6">
            <Play className="w-6 h-6" /> Resume Game
          </Button>
        </div>
      )}

      {/* LEFT SIDE: board + controls */}
      <div className="p-4 space-y-4 flex-1">
        {/* Top Bar: Games Played | User */}
        <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-3">
          <div className="flex items-center gap-2">
            <span className="stats-chip">GAME {gamesPlayed + 1}</span>
          </div>
          <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-md px-3 py-1.5">
            <span className="text-xs uppercase tracking-wide text-white/70">User</span>
            <input
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="bg-transparent border-none outline-none text-white font-bold text-sm w-32"
              aria-label="Logged in user"
            />
          </div>
        </div>

        {/* Stats Bar */}
        <div className="flex flex-wrap gap-2">
          <span className="stats-chip">{gameFinished ? "GAME IS FINISHED" : gameStarted ? "GAME STARTED" : "READY"}</span>
          {betAmount && parseFloat(betAmount) > 0 && (
            <span className="stats-chip">BET MONEY {totalPot.toFixed(0)} BIRR</span>
          )}
          {playerWinnings > 0 && (
            <span className="stats-chip">WIN MONEY {playerWinnings.toFixed(0)} BIRR</span>
          )}
          <span className="stats-chip">{playingCardsCount} CARTELA SELECTED</span>
          <span className="stats-chip">Called {revealedCalled.length}/75</span>
        </div>

        {/* Number Board */}
        <div className="rounded-xl p-3 space-y-1.5">
          {LETTERS.map((letter, li) => {
            const start = letterRanges[li][0];
            const nums = Array.from({ length: 15 }, (_, i) => i + start);
            return (
              <div key={letter} className="flex items-center gap-1">
                <span className={`bingo-letter-label ${
                  ["bingo-header-b", "bingo-header-i", "bingo-header-n", "bingo-header-g", "bingo-header-o"][li]
                }`}>
                  {letter}
                </span>
                {nums.map((num) => {
                  const called = displayedCalledSet.has(num);
                  return (
                    <div
                      key={num}
                      className={`bingo-num-cell ${called ? "bingo-num-called" : "bingo-num-uncalled"}`}
                    >
                      {num}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Action Buttons Row */}
        {gameFinished ? (
          <>
            <div className="flex flex-wrap gap-2">
              <Button onClick={handleStartNewGame} className="font-bold bg-secondary text-secondary-foreground hover:bg-secondary/80 text-lg px-8 py-3">
                Create New Game
              </Button>
            </div>
            <div className="flex gap-2 items-center max-w-sm">
              <Input
                value={verifyId}
                onChange={(e) => setVerifyId(e.target.value)}
                placeholder="Enter Card ID"
                className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                onKeyDown={(e) => e.key === "Enter" && handleVerify()}
              />
              <Button onClick={handleVerify} className="font-bold bg-secondary text-secondary-foreground hover:bg-secondary/80">
                Check Card
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  const toggled = !settings.autoCallEnabled;
                  updateSettings({ autoCallEnabled: toggled });
                }}
                disabled={!canInteract}
                className="font-bold"
              >
                {settings.autoCallEnabled ? "Auto Call On" : "Auto Call Off"}
              </Button>
              <Button onClick={handleCall} disabled={(remainingNumbers.length === 0 && replayQueue.length === 0) || !canInteract} className="font-bold bg-secondary text-secondary-foreground hover:bg-secondary/80">
                Next
              </Button>
              <Button onClick={handleFinishGame} disabled={saving} className="font-bold bg-secondary text-secondary-foreground hover:bg-secondary/80">
                {saving ? "Saving..." : "Finish"}
              </Button>
              <Button variant="outline" onClick={handleReset} className="font-bold bg-white/10 border-white/20 text-white hover:bg-white/20">
                <Shuffle className="w-4 h-4 mr-1" /> Shuffle
              </Button>
            </div>

            {/* Auto call speed slider */}
            {settings.autoCallEnabled && (
              <div className="flex items-center gap-3 bg-black/20 rounded-lg px-4 py-2 max-w-xs">
                <Timer className="w-4 h-4 text-white/70" />
                <Slider
                  value={[settings.autoCallInterval]}
                  onValueChange={([v]) => updateSettings({ autoCallInterval: v })}
                  min={1}
                  max={30}
                  step={1}
                  className="flex-1"
                />
                <span className="text-sm text-white/70 whitespace-nowrap">{settings.autoCallInterval}s</span>
              </div>
            )}

            {/* Verify / Check Row */}
            <div className="flex gap-2 items-center max-w-sm">
              <Input
                value={verifyId}
                onChange={(e) => setVerifyId(e.target.value)}
                placeholder="Enter Card ID"
                className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                onKeyDown={(e) => e.key === "Enter" && handleVerify()}
              />
              <Button onClick={handleVerify} className="font-bold bg-secondary text-secondary-foreground hover:bg-secondary/80">
                Check
              </Button>
            </div>
          </>
        )}
      </div>

      {/* RIGHT SIDE: Current number + Win Money */}
      <div className="w-full lg:w-56 lg:flex-shrink-0 p-4 flex flex-col items-center gap-6 lg:pt-24">
        {/* Current Number Circle */}
        {displayNumber ? (
          <div className="w-36 h-36 rounded-full bg-secondary flex flex-col items-center justify-center shadow-lg border-4 border-secondary/50">
            <span className="text-lg font-bold text-secondary-foreground/70 leading-none">{getLetterForNumber(displayNumber)}</span>
            <span className="text-6xl font-extrabold text-secondary-foreground leading-none">{displayNumber}</span>
          </div>
        ) : (
          <div className="w-36 h-36 rounded-full bg-white/10 flex items-center justify-center border-4 border-white/20">
            <span className="text-white/40 text-lg font-bold">READY</span>
          </div>
        )}

        {/* Current + Previous number chips */}
        <div className="flex gap-2">
          {displayNumber && (
            <div className="w-14 h-14 rounded-lg bg-secondary flex flex-col items-center justify-center text-secondary-foreground font-bold">
              <span className="text-[10px] leading-none">{getLetterForNumber(displayNumber)}</span>
              <span className="text-xl leading-none font-extrabold">{displayNumber}</span>
            </div>
          )}
          {previousNumber && (
            <div className="w-14 h-14 rounded-lg bg-secondary/60 flex flex-col items-center justify-center text-secondary-foreground font-bold">
              <span className="text-[10px] leading-none">{getLetterForNumber(previousNumber)}</span>
              <span className="text-xl leading-none font-extrabold">{previousNumber}</span>
            </div>
          )}
        </div>

      </div>

      {/* Win Money — bottom-right of game window (always visible) */}
      <div className="fixed bottom-4 right-4 lg:bottom-6 lg:right-6 z-40 flex items-center gap-2 lg:gap-3 pointer-events-none">
        <img
          src={moneyIcon}
          alt="Money"
          width={96}
          height={96}
          loading="lazy"
          className="w-16 h-16 lg:w-24 lg:h-24 object-contain drop-shadow-2xl"
        />
        <div className="leading-none" style={{ fontFamily: "var(--font-display)" }}>
          <p className="text-xs lg:text-sm font-bold text-white uppercase tracking-wide drop-shadow">Win Money</p>
          <p className="text-4xl lg:text-6xl font-extrabold text-secondary drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
            {playerWinnings.toFixed(0)} <span className="text-xl lg:text-3xl">BIRR</span>
          </p>
        </div>
      </div>

      {/* Card Check Result Dialog */}
      <Dialog open={checkDialogOpen} onOpenChange={(open) => { if (!open) closeCheckDialog(); }}>
        <DialogContent className="max-w-[95vw] sm:max-w-3xl p-4 sm:p-6">
          {checkResult && !checkResult.found && (
            <div className="flex flex-col items-center gap-3 text-destructive py-6">
              <XCircle className="w-16 h-16" />
              <p className="text-5xl font-black text-center">አልተገኘም</p>
              <p className="text-lg font-bold text-muted-foreground">#{checkResult.id}</p>
            </div>
          )}
          {checkResult && checkResult.found && (
            <div className="space-y-4">
              <div className={`flex flex-col items-center gap-2 ${checkResult.isWinner ? "text-green-500" : "text-destructive"}`}>
                {checkResult.isWinner ? <CheckCircle2 className="w-16 h-16" /> : <XCircle className="w-16 h-16" />}
                <p className="text-6xl font-black text-center leading-tight">
                  {checkResult.isWinner ? "አሸንፏል" : "አላሸነፈም"}
                </p>
                <p className="text-xs text-muted-foreground">
                  #{checkResult.id} · {checkResult.matchCount}/25 · {settings.winnerType}
                </p>
              </div>
              <div className="flex justify-center">
                <BingoCardGrid numbers={checkResult.numbers} matchedIndices={checkResult.matchedIndices} size="xl" />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

    </div>
  );
}
