import { useState } from "react";
import { useBingo } from "@/contexts/BingoContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useCloudSync } from "@/contexts/CloudSyncContext";
import { supabase } from "@/integrations/supabase/client";
import BingoCardGrid from "@/components/BingoCardGrid";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { CheckCircle, XCircle, Save } from "lucide-react";
import { verifyCard } from "@/lib/bingo";

export default function VerifyPage() {
  const { getCard, calledNumbers, cards } = useBingo();
  const { settings } = useSettings();
  // Fix: read gameConfig from CloudSyncContext instead of directly from
  // localStorage — prevents stale data when the context has newer values.
  const { gameConfig } = useCloudSync();
  const [searchId, setSearchId] = useState("");
  const [saving, setSaving] = useState(false);
  const [gameSaved, setGameSaved] = useState(false);
  const [result, setResult] = useState<{
    card: { id: string; numbers: number[] };
    matchedIndices: Set<number>;
    matchCount: number;
    isWinner: boolean;
  } | null>(null);

  const handleCheck = () => {
    if (!searchId.trim()) {
      toast.error("Enter a Card ID");
      return;
    }
    const card = getCard(searchId.trim());
    if (!card) {
      toast.error(`Card "${searchId}" not found`);
      setResult(null);
      return;
    }
    const { matchedIndices, matchCount, isWinner } = verifyCard(
      card.numbers,
      calledNumbers,
      settings.winnerType
    );
    setResult({ card, matchedIndices, matchCount, isWinner });
    setGameSaved(false);
  };

  const handleRecordGame = async () => {
    if (!result || !result.isWinner) return;

    const { agentId, betAmount, cardsCount } = gameConfig;
    if (!agentId || !betAmount || !cardsCount) {
      toast.error("No game config found.");
      return;
    }

    const { data: agent } = await supabase
      .from("agents")
      .select("house_cut_percent")
      .eq("id", agentId)
      .single();
    if (!agent) {
      toast.error("Agent not found");
      return;
    }

    const totalPot = betAmount * cardsCount;
    const houseProfit = (totalPot * agent.house_cut_percent) / 100;
    const playerWinnings = totalPot - houseProfit;

    setSaving(true);
    const { error } = await supabase.from("games").insert({
      agent_id: agentId,
      bet_amount: betAmount,
      cards_count: cardsCount,
      winner_card_id: result.card.id,
      called_numbers_count: calledNumbers.length,
      house_cut_percent: agent.house_cut_percent,
      total_pot: totalPot,
      house_profit: houseProfit,
      player_winnings: playerWinnings,
    });
    setSaving(false);

    if (error) {
      toast.error("Failed to record game: " + error.message);
      return;
    }

    toast.success("Game recorded to dashboard!");
    setGameSaved(true);
  };

  return (
    <div className="container py-8 space-y-8">
      <div>
        <h2 className="text-3xl font-bold mb-2">Verify Winner</h2>
        <p className="text-muted-foreground">
          Pattern: <strong>{settings.winnerType}</strong> · {calledNumbers.length} numbers called.
        </p>
      </div>

      <div className="bg-card rounded-xl border p-6 max-w-lg space-y-4">
        <div className="flex gap-3">
          <Input
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            placeholder="Enter Card ID"
            onKeyDown={(e) => e.key === "Enter" && handleCheck()}
            className="flex-1"
          />
          <Button onClick={handleCheck}>Check Bingo</Button>
        </div>

        {cards.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {cards.map((c) => (
              <Button key={c.id} variant="outline" size="sm" onClick={() => setSearchId(c.id)} className="text-xs">
                #{c.id}
              </Button>
            ))}
          </div>
        )}
      </div>

      {result && (
        <div className="bg-card rounded-xl border p-6 space-y-4">
          <div className="flex items-center gap-3">
            {result.isWinner ? (
              <div className="flex items-center gap-2 text-primary">
                <CheckCircle className="w-8 h-8" />
                <div>
                  <h3 className="text-2xl font-bold">አሸንፏል — BINGO!</h3>
                  <p className="text-sm text-muted-foreground">Pattern: {settings.winnerType}</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-muted-foreground">
                <XCircle className="w-8 h-8" />
                <div>
                  <h3 className="text-2xl font-bold">አላሸነፈም — No Bingo</h3>
                  <p className="text-sm">{result.matchCount} of 25 numbers matched</p>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-center py-4">
            <BingoCardGrid numbers={result.card.numbers} matchedIndices={result.matchedIndices} size="xl" />
          </div>

          <p className="text-center text-sm font-medium">
            Card #{result.card.id} — {result.matchCount}/25 matched
          </p>

          {result.isWinner && !gameSaved && (
            <div className="flex justify-center">
              <Button onClick={handleRecordGame} disabled={saving} className="gap-2">
                <Save className="w-4 h-4" />
                {saving ? "Saving..." : "Record Game to Dashboard"}
              </Button>
            </div>
          )}
          {gameSaved && (
            <p className="text-center text-sm text-primary font-medium">✓ Game recorded</p>
          )}
        </div>
      )}
    </div>
  );
}
