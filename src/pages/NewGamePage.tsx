import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useBingo } from "@/contexts/BingoContext";
import { useSettings } from "@/contexts/SettingsContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Copy, Minus, Plus, Eye, EyeOff, UserCheck, Search, Play, CheckCircle2, XCircle } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import CartelaCheckDialog from "@/components/CartelaCheckDialog";
import { verifyCard } from "@/lib/bingo";
import { storage } from "@/lib/storage";
import { useCloudSync } from "@/contexts/CloudSyncContext";
import { useRole } from "@/contexts/RoleContext";

type Agent = Tables<"agents">;

export default function NewGamePage() {
  const navigate = useNavigate();
  const {
    cards,
    selectedCardIds,
    toggleCardSelection,
    selectAllCards,
    deselectAllCards,
    resetGame,
    getCard,
    calledNumbers,
    gameStarted,
    startNewRound,
  } = useBingo();
  const { settings, updateSettings } = useSettings();
  const { gameFinished, setGameFinished, setGameConfig } = useCloudSync();
  const { isAdmin, agent: currentAgent } = useRole();

  const HOUSE_PERCENT_OPTIONS = Array.from({ length: 8 }, (_, i) => 10 + i * 5); // 10..45
  const [agents, setAgents] = useState<Agent[]>([]);
  const [housePercent, setHousePercent] = useState<number>(30);
  const [betBirr, setBetBirr] = useState<number>(10);
  const [winBirr, setWinBirr] = useState<number>(0);
  const [verifyId, setVerifyId] = useState<string>("");
  const [inlineCheck, setInlineCheck] = useState<
    | { id: string; found: false }
    | { id: string; found: true; isWinner: boolean; matchCount: number }
    | null
  >(null);
  const [rememberSelection, setRememberSelection] = useState<boolean>(() => {
    const saved = storage.rememberSelection.get() as { enabled?: boolean } | null;
    return Boolean(saved?.enabled);
  });
  const [realtime, setRealtime] = useState<boolean>(false);
  const [gamesPlayed, setGamesPlayed] = useState<number>(0);
  const [bonusPlayed] = useState<number>(0);
  const [cartelaCheckOpen, setCartelaCheckOpen] = useState(false);

  const userId = storage.userId.getOrCreate();

  // 🚦 Resume in-progress game: if any numbers have been called and the game
  // hasn't been finished, redirect host straight back to the live board.
  useEffect(() => {
    if (gameFinished || (gameStarted && calledNumbers.length > 0)) {
      navigate("/game", { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load agents + games count
  useEffect(() => {
    supabase
      .from("agents")
      .select("*")
      .order("name")
      .then(({ data }) => {
        if (data) setAgents(data);
      });
    supabase
      .from("games")
      .select("id", { count: "exact", head: true })
      .then(({ count }) => {
        if (typeof count === "number") setGamesPlayed(count);
      });
  }, []);

  // Restore "remember selection" on mount; if disabled, clear any prior selection
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    if (restored) return;
    try {
      const saved = storage.rememberSelection.get() as { enabled?: boolean; ids?: string[]; bet?: number; housePercent?: number } | null;
      if (saved?.enabled && Array.isArray(saved.ids)) {
        if (cards.length === 0) return;
        const valid = new Set(cards.map((c) => c.id));
        const toSelect = saved.ids.filter((id: string) => valid.has(id));
        deselectAllCards();
        toSelect.forEach((id: string) => toggleCardSelection(id));
        if (typeof saved.bet === "number") setBetBirr(saved.bet);
        if (typeof saved.housePercent === "number") setHousePercent(saved.housePercent);
      } else {
        if (selectedCardIds.length > 0) deselectAllCards();
      }
    } catch {}
    setRestored(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards.length, restored]);

  // Persist remember-selection on every relevant change (so power loss is safe)
  useEffect(() => {
    if (!restored) return;
    if (rememberSelection) {
      storage.rememberSelection.set({
        enabled: true,
        ids: selectedCardIds,
        bet: betBirr,
        housePercent,
      });
    } else {
      storage.rememberSelection.remove();
    }
  }, [rememberSelection, selectedCardIds, betBirr, housePercent, restored]);

  // Live calculate Win Birr (selected cards × bet, then minus house cut)
  useEffect(() => {
    const pot = selectedCardIds.length * betBirr;
    const cut = (pot * housePercent) / 100;
    setWinBirr(Math.max(0, pot - cut));
  }, [selectedCardIds.length, betBirr, housePercent]);

  const handleCopyId = async () => {
    await navigator.clipboard.writeText(userId);
    toast.success("User ID copied!");
  };

  const handleStartGame = async () => {
    if (selectedCardIds.length === 0) {
      toast.error("Select at least one cartela first");
      return;
    }
    if (!betBirr || betBirr <= 0) {
      toast.error("Enter a bet amount");
      return;
    }
    if (!isAdmin && currentAgent && Number(currentAgent.token_balance) < betBirr) {
      toast.error("Insufficient token balance. Pay admin for more tokens.");
      return;
    }

    let agent = currentAgent as Agent | null;
    if (isAdmin) {
      agent = agents.find((a) => Number(a.house_cut_percent) === housePercent) ?? null;
    }
    if (!agent && isAdmin) {
      const { data, error } = await supabase
        .from("agents")
        .insert({ name: `House ${housePercent}%`, house_cut_percent: housePercent })
        .select()
        .single();
      if (error || !data) {
        toast.error("Failed to set house cut");
        return;
      }
      agent = data;
      setAgents((prev) => [...prev, data]);
    }
    if (!agent) {
      toast.error("No agent account found for this login");
      return;
    }
    // Reset numbers for a fresh round (keeps cards & selection intact)
    startNewRound();
    // Persist game config so GamePage can pick it up
    setGameFinished(false);
    setGameConfig({
      agentId: agent.id,
      housePercent: Number(agent.house_cut_percent),
      betAmount: betBirr,
      cardsCount: selectedCardIds.length,
      selectedCardIds,
    });
    navigate("/game");
  };

  const handleCartelaCheck = () => {
    setCartelaCheckOpen(true);
  };

  const handleQuickEnter = () => {
    const id = verifyId.trim();
    if (!id) {
      toast.error("Enter a Card ID");
      return;
    }
    const card = getCard(id);
    if (!card) {
      setInlineCheck({ id, found: false });
      return;
    }
    const { isWinner, matchCount } = verifyCard(card.numbers, calledNumbers, settings.winnerType);
    setInlineCheck({ id: card.id, found: true, isWinner, matchCount });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-5xl py-6 space-y-6">
        {/* Header: User ID + Copy */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold">Your User ID:</span>
            <span className="font-mono text-primary font-bold">{userId}</span>
          </div>
          <Button variant="outline" size="sm" onClick={handleCopyId} className="gap-2">
            <Copy className="w-4 h-4" /> Copy
          </Button>
        </div>

        {/* Realtime Collection */}
        <label className="flex items-center gap-2 text-sm cursor-pointer w-fit">
          <Checkbox
            checked={realtime}
            onCheckedChange={(v) => setRealtime(Boolean(v))}
          />
          <span>Realtime Collection (optional)</span>
        </label>

        {/* Selected Cards Preview — last 5 big */}
        {selectedCardIds.length > 0 && (
          <div className="flex items-center justify-center gap-3 flex-wrap">
            {selectedCardIds.slice(-5).map((id) => (
              <div
                key={id}
                className="w-14 h-14 rounded-xl bg-primary text-primary-foreground flex items-center justify-center text-2xl font-extrabold shadow-md"
              >
                {id}
              </div>
            ))}
            {selectedCardIds.length > 5 && (
              <span className="text-sm text-muted-foreground font-semibold">+{selectedCardIds.length - 5} more</span>
            )}
          </div>
        )}

        {/* Stats */}
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div>
            <span className="font-bold">Games Played: </span>
            <span className="text-primary font-bold">{gamesPlayed}</span>
          </div>
          <div>
            <span className="font-bold">Bonus Played: </span>
            <span className="text-primary font-bold">{bonusPlayed}</span>
          </div>
        </div>

        {/* Bet / Win / House */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Label>Bet Birr:</Label>
            <div className="flex items-center border rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => setBetBirr((b) => Math.max(1, b - 1))}
                className="px-3 py-2 bg-destructive text-destructive-foreground hover:opacity-90"
                aria-label="Decrease bet"
              >
                <Minus className="w-4 h-4" />
              </button>
              <Input
                type="number"
                value={betBirr}
                onChange={(e) => setBetBirr(parseInt(e.target.value) || 0)}
                className="w-20 text-center border-0 rounded-none focus-visible:ring-0"
              />
              <button
                type="button"
                onClick={() => setBetBirr((b) => b + 1)}
                className="px-3 py-2 bg-primary text-primary-foreground hover:opacity-90"
                aria-label="Increase bet"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Label>Win Birr:</Label>
            <Input
              readOnly
              value={winBirr.toFixed(2)}
              className="w-24 text-center font-semibold"
            />
          </div>

          <div className="flex items-center gap-2">
            <Label>House</Label>
            {!settings.hideHousePercent && (
              <Select
                value={String(housePercent)}
                onValueChange={(v) => setHousePercent(parseInt(v))}
              >
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Select %" />
                </SelectTrigger>
                <SelectContent>
                  {HOUSE_PERCENT_OPTIONS.map((p) => (
                    <SelectItem key={p} value={String(p)}>
                      {p}%
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <button
              type="button"
              onClick={() => updateSettings({ hideHousePercent: !settings.hideHousePercent })}
              className="p-2 rounded-md hover:bg-muted"
              aria-label="Toggle hide house percent"
              title={settings.hideHousePercent ? "Show house %" : "Hide house %"}
            >
              {settings.hideHousePercent ? (
                <EyeOff className="w-5 h-5" />
              ) : (
                <Eye className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Input
              value={verifyId}
              onChange={(e) => {
                setVerifyId(e.target.value);
                if (inlineCheck) setInlineCheck(null);
              }}
              onKeyDown={(e) => e.key === "Enter" && handleQuickEnter()}
              placeholder="Card ID to check"
              className="w-40"
            />
            <Button onClick={handleQuickEnter} className="gap-2 bg-[hsl(var(--bingo-b))] hover:opacity-90 text-white">
              <Search className="w-4 h-4" /> Check Card
            </Button>
          </div>
          <Button onClick={handleStartGame} className="gap-2 bg-primary text-primary-foreground hover:opacity-90">
            <Play className="w-4 h-4" /> Start Game
          </Button>
        </div>

        {/* Inline Cartela check result */}
        {inlineCheck && (
          <div
            className={`flex items-center gap-3 rounded-lg p-3 max-w-md border ${
              !inlineCheck.found
                ? "bg-destructive/10 border-destructive/30 text-destructive"
                : inlineCheck.isWinner
                  ? "bg-primary/10 border-primary/40 text-primary"
                  : "bg-muted border-border text-muted-foreground"
            }`}
          >
            {!inlineCheck.found ? (
              <>
                <XCircle className="w-6 h-6 shrink-0" />
                <p className="font-semibold">Card #{inlineCheck.id} not found</p>
              </>
            ) : inlineCheck.isWinner ? (
              <>
                <CheckCircle2 className="w-7 h-7 shrink-0" />
                <div>
                  <p className="text-lg font-bold">አሸንፏል — Card #{inlineCheck.id} is a WINNER!</p>
                  <p className="text-xs">{inlineCheck.matchCount}/25 matched · Pattern: {settings.winnerType}</p>
                </div>
              </>
            ) : (
              <>
                <XCircle className="w-7 h-7 shrink-0" />
                <div>
                  <p className="text-lg font-bold">አላሸነፈም — Card #{inlineCheck.id} hasn't won</p>
                  <p className="text-xs">{inlineCheck.matchCount}/25 matched · Pattern: {settings.winnerType}</p>
                </div>
              </>
            )}
          </div>
        )}

        {/* Selected Cards Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2 className="text-xl font-bold">
            Selected Cards
            <span className="text-primary">({selectedCardIds.length})</span>
          </h2>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox
                checked={rememberSelection}
                onCheckedChange={(v) => setRememberSelection(Boolean(v))}
              />
              <span>Remember Selection</span>
            </label>
            <Button
              variant="outline"
              size="sm"
              onClick={selectAllCards}
              disabled={cards.length === 0}
            >
              Select All
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={deselectAllCards}
              disabled={selectedCardIds.length === 0}
            >
              Clear
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground -mt-3">
          Toggle realtime collection to sync with collectors
        </p>

        {/* Cards Grid */}
        {cards.length === 0 ? (
          <div className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
            No cards yet. Add cartelas first.
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {cards.map((card) => {
              const selected = selectedCardIds.includes(card.id);
              return (
                <button
                  key={card.id}
                  onClick={() => toggleCardSelection(card.id)}
                  className={`rounded-md font-bold text-sm px-4 py-1.5 flex items-center justify-center transition-all ${
                    selected
                      ? "bg-primary text-primary-foreground ring-2 ring-primary ring-offset-1"
                      : "bg-muted text-foreground hover:bg-muted/70"
                  }`}
                  aria-pressed={selected}
                >
                  {card.id}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <CartelaCheckDialog open={cartelaCheckOpen} onOpenChange={setCartelaCheckOpen} />
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <span className="text-sm font-semibold whitespace-nowrap">{children}</span>;
}
