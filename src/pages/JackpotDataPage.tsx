import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Eye, EyeOff, ArrowLeft } from "lucide-react";
import { format, subDays, startOfDay, isAfter } from "date-fns";
import { useNavigate } from "react-router-dom";
import type { Tables } from "@/integrations/supabase/types";

type Game = Tables<"games">;

export default function JackpotDataPage() {
  const navigate = useNavigate();
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [hiddenStats, setHiddenStats] = useState<Set<string>>(new Set());

  const toggle = (k: string) =>
    setHiddenStats((p) => {
      const n = new Set(p);
      n.has(k) ? n.delete(k) : n.add(k);
      return n;
    });

  useEffect(() => {
    supabase
      .from("games")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) setGames(data);
        setLoading(false);
      });
  }, []);

  const now = new Date();
  const weekGames = games.filter((g) => isAfter(new Date(g.created_at), subDays(now, 7)));
  const weeklyHouse = weekGames.reduce((s, g) => s + Number(g.house_profit), 0);
  const weeklyPlayers = weekGames.reduce((s, g) => s + Number(g.player_winnings), 0);

  const dailyRows = Array.from({ length: 7 }, (_, i) => {
    const day = subDays(now, i);
    const dayStart = startOfDay(day);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);
    const dg = games.filter((g) => {
      const d = new Date(g.created_at);
      return d >= dayStart && d < dayEnd;
    });
    return {
      date: day,
      house: dg.reduce((s, g) => s + Number(g.house_profit), 0),
      players: dg.reduce((s, g) => s + Number(g.player_winnings), 0),
      games: dg.length,
    };
  }).filter((r) => r.games > 0);

  if (loading) return <div className="container py-8"><p className="text-muted-foreground">Loading...</p></div>;

  const cards = [
    { key: "wh", label: "Weekly House Jackpot", value: weeklyHouse, icon: "💰" },
    { key: "wp", label: "Weekly Players Jackpot", value: weeklyPlayers, icon: "📈" },
  ];

  return (
    <div className="container py-8 space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/admin")}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h2 className="text-3xl font-bold flex-1 text-center">Weekly Jackpot Data</h2>
        <div className="w-10" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((c) => (
          <div key={c.key} className="rounded-xl border border-primary/30 bg-primary/10 p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{c.label}</p>
                <p className="text-xl font-bold mt-1">
                  {hiddenStats.has(c.key) ? "*** Birr" : `${c.value.toLocaleString("en", { minimumFractionDigits: 0 })} Birr`}
                </p>
              </div>
              <span className="text-2xl">{c.icon}</span>
            </div>
            <button onClick={() => toggle(c.key)} className="mt-2 text-muted-foreground hover:text-foreground">
              {hiddenStats.has(c.key) ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        ))}
      </div>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-center">Date</TableHead>
                <TableHead className="text-center">House Bonus Money</TableHead>
                <TableHead className="text-center">Players Bonus Money</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dailyRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground py-8">No data this week</TableCell>
                </TableRow>
              ) : (
                dailyRows.map((r) => (
                  <TableRow key={r.date.toISOString()}>
                    <TableCell className="text-center">{format(r.date, "EEE, yyyy-MM-dd")}</TableCell>
                    <TableCell className="text-center">{r.house.toFixed(0)} Birr</TableCell>
                    <TableCell className="text-center">{r.players.toFixed(0)} Birr</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
