import { useState } from "react";
import { useBingo } from "@/contexts/BingoContext";
import { useSettings } from "@/contexts/SettingsContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle } from "lucide-react";
import BingoCardGrid from "@/components/BingoCardGrid";
import { verifyCard } from "@/lib/bingo";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CartelaCheckDialog({ open, onOpenChange }: Props) {
  const { getCard, calledNumbers } = useBingo();
  const { settings } = useSettings();
  const [searchId, setSearchId] = useState("");
  const [result, setResult] = useState<{
    found: boolean;
    cardId?: string;
    numbers?: number[];
    isWinner?: boolean;
    matchedIndices?: Set<number>;
    matchCount?: number;
  } | null>(null);

  const handleCheck = () => {
    const id = searchId.trim();
    if (!id) return;
    const card = getCard(id);
    if (!card) {
      setResult({ found: false });
      return;
    }
    const { matchedIndices, isWinner, matchCount } = verifyCard(
      card.numbers,
      calledNumbers,
      settings.winnerType
    );
    setResult({
      found: true,
      cardId: card.id,
      numbers: card.numbers,
      isWinner,
      matchedIndices,
      matchCount,
    });
  };

  const handleClose = (o: boolean) => {
    if (!o) {
      setSearchId("");
      setResult(null);
    }
    onOpenChange(o);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-[95vw] sm:max-w-3xl p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>Cartela Check</DialogTitle>
          <DialogDescription>
            Enter the card number to instantly see if it's a winner.
            Pattern: <strong>{settings.winnerType}</strong> · {calledNumbers.length} called.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex gap-2">
            <Input
              autoFocus
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCheck()}
              placeholder="Card ID (e.g. 101)"
            />
            <Button onClick={handleCheck}>Check</Button>
          </div>

          {result && !result.found && (
            <div className="flex items-center gap-2 text-destructive bg-destructive/10 rounded-md p-3">
              <XCircle className="w-5 h-5" />
              <p className="text-sm font-medium">Card not found</p>
            </div>
          )}

          {result && result.found && (
            <div className="space-y-3">
              <div
                className={`flex items-center gap-3 rounded-lg p-3 ${
                  result.isWinner ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                }`}
              >
                {result.isWinner ? (
                  <CheckCircle className="w-7 h-7" />
                ) : (
                  <XCircle className="w-7 h-7" />
                )}
                <div>
                  <p className="text-lg font-bold">
                    {result.isWinner ? "አሸንፏል — WINNER!" : "አላሸነፈም — Not a winner"}
                  </p>
                  <p className="text-xs">
                    Card #{result.cardId} · {result.matchCount}/25 matched
                  </p>
                </div>
              </div>
              <div className="flex justify-center">
                <BingoCardGrid
                  numbers={result.numbers!}
                  matchedIndices={result.matchedIndices!}
                  size="xl"
                />
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
