import { useState } from "react";
import { useBingo } from "@/contexts/BingoContext";
import BingoCardGrid from "@/components/BingoCardGrid";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Trash2, Plus, RotateCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";

const COLUMNS = [
  { label: "B", min: 1, max: 15 },
  { label: "I", min: 16, max: 30 },
  { label: "N", min: 31, max: 45 },
  { label: "G", min: 46, max: 60 },
  { label: "O", min: 61, max: 75 },
];

export default function CardsPage() {
  const { cards, addCard, removeCard, resetGame } = useBingo();
  const navigate = useNavigate();
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [viewCardId, setViewCardId] = useState<string | null>(null);
  const [cardId, setCardId] = useState("");
  const [grid, setGrid] = useState<string[][]>(
    Array.from({ length: 5 }, () => Array(5).fill(""))
  );

  const viewedCard = viewCardId ? cards.find((c) => c.id === viewCardId) : null;

  const setCell = (col: number, row: number, val: string) => {
    setGrid((g) => {
      const next = g.map((c) => [...c]);
      next[col][row] = val;
      return next;
    });
  };

  const handleAutoFill = () => {
    const newGrid = COLUMNS.map(({ min, max }) => {
      const pool = Array.from({ length: max - min + 1 }, (_, i) => i + min);
      const selected: number[] = [];
      for (let i = 0; i < 5; i++) {
        const idx = Math.floor(Math.random() * pool.length);
        selected.push(pool.splice(idx, 1)[0]);
      }
      return selected.map(String);
    });
    setGrid(newGrid);
  };

  const handleSubmit = () => {
    if (!cardId.trim()) {
      toast.error("Enter a Card ID");
      return;
    }
    for (let col = 0; col < 5; col++) {
      for (let row = 0; row < 5; row++) {
        const num = parseInt(grid[col][row]);
        if (isNaN(num) || num < COLUMNS[col].min || num > COLUMNS[col].max) {
          toast.error(`${COLUMNS[col].label} column must have numbers ${COLUMNS[col].min}–${COLUMNS[col].max}`);
          return;
        }
      }
    }
    const numbers: number[] = [];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        numbers.push(parseInt(grid[col][row]));
      }
    }
    const unique = new Set(numbers);
    if (unique.size !== 25) {
      toast.error("All 25 numbers must be unique");
      return;
    }
    const success = addCard({ id: cardId.trim(), numbers });
    if (!success) {
      toast.error("Duplicate card ID or identical numbers already exist");
      return;
    }
    toast.success(`Card ${cardId} added!`);
    setCardId("");
    setGrid(Array.from({ length: 5 }, () => Array(5).fill("")));
    setAddDialogOpen(false);
  };

  const handleNewGame = () => {
    resetGame();
    navigate("/new-game");
  };

  return (
    <div className="container py-8 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-3xl font-bold">Cartela List</h2>
        <div className="flex gap-2">
          <Button onClick={handleNewGame} className="gap-2 bg-primary text-primary-foreground">
            <RotateCcw className="w-4 h-4" /> New Game
          </Button>
          <Button onClick={() => setAddDialogOpen(true)} className="gap-2 bg-primary text-primary-foreground">
            <Plus className="w-4 h-4" /> Add Cartela
          </Button>
        </div>
      </div>

      {cards.length === 0 ? (
        <p className="text-muted-foreground">No cards added yet. Click "Add Cartela" to get started.</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {cards.map((card) => (
            <button
              key={card.id}
              onClick={() => setViewCardId(card.id)}
              className="rounded-md bg-bingo-b text-white font-bold text-sm px-4 py-1.5 flex items-center justify-center hover:opacity-80 transition-opacity"
              title={`View card ${card.id}`}
            >
              {card.id}
            </button>
          ))}
        </div>
      )}

      {/* View Card Dialog */}
      <Dialog open={viewedCard !== null} onOpenChange={(o) => !o && setViewCardId(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-3xl p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>Card #{viewedCard?.id}</DialogTitle>
            <DialogDescription>The numbers on this cartela.</DialogDescription>
          </DialogHeader>
          {viewedCard && (
            <div className="flex justify-center py-4">
              <BingoCardGrid numbers={viewedCard.numbers} size="xl" />
            </div>
          )}
          <DialogFooter>
            <Button
              variant="destructive"
              className="w-full gap-2"
              onClick={() => {
                if (!viewedCard) return;
                const id = viewedCard.id;
                removeCard(id);
                toast.info(`Card ${id} deleted`);
                setViewCardId(null);
              }}
            >
              <Trash2 className="w-4 h-4" /> Delete Card
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Cartela Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Cartela</DialogTitle>
            <DialogDescription>Enter card details or auto-generate.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              value={cardId}
              onChange={(e) => setCardId(e.target.value)}
              placeholder="Card ID"
            />
            <div className="inline-grid grid-cols-5 gap-px">
              {COLUMNS.map((col, ci) => (
                <div
                  key={col.label}
                  className={`w-5 h-5 rounded-[2px] font-bold text-[9px] flex items-center justify-center ${
                    ["bingo-header-b", "bingo-header-i", "bingo-header-n", "bingo-header-g", "bingo-header-o"][ci]
                  }`}
                >
                  {col.label}
                </div>
              ))}
              {Array.from({ length: 25 }, (_, idx) => {
                const col = idx % 5;
                const row = Math.floor(idx / 5);
                const isCenter = col === 2 && row === 2;
                return (
                  <Input
                    key={idx}
                    className="w-5 h-5 text-center text-xs font-black p-0"
                    value={isCenter ? "FREE" : grid[col][row]}
                    onChange={(e) => !isCenter && setCell(col, row, e.target.value)}
                    placeholder={isCenter ? "" : `${COLUMNS[col].label.toLowerCase()}${row + 1}`}
                    disabled={isCenter}
                  />
                );
              })}
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={handleAutoFill} className="flex-1">Generate</Button>
              <Button onClick={handleSubmit} className="flex-1">Add Cartela</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
