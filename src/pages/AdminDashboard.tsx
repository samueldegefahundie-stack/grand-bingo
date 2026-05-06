import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Plus, Trash2, Edit2, TrendingUp, Calendar, DollarSign, Users, ChevronRight, Eye, EyeOff } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { format, subDays, isAfter, startOfDay } from "date-fns";
import type { Tables } from "@/integrations/supabase/types";
import { useRole } from "@/contexts/RoleContext";

type Agent = Tables<"agents"> & { parent_agent_id?: string | null };
type Game = Tables<"games">;

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [newAgentName, setNewAgentName] = useState("");
  const [newAgentEmail, setNewAgentEmail] = useState("");
  const [newAgentPassword, setNewAgentPassword] = useState("");
  const [newAgentCut, setNewAgentCut] = useState("30");
  const [newAgentBalance, setNewAgentBalance] = useState("0");
  const [newAgentParent, setNewAgentParent] = useState<string>("none");
  const [editingAgent, setEditingAgent] = useState<string | null>(null);
  const [editCut, setEditCut] = useState("");
  const [loading, setLoading] = useState(true);
  const [filterAgentId, setFilterAgentId] = useState<string>("all");
  const [hiddenStats, setHiddenStats] = useState<Set<string>>(new Set());
  const [topUpAmounts, setTopUpAmounts] = useState<Record<string, string>>({});
  const { isAdmin, agent: currentAgent, loading: roleLoading, refreshRole } = useRole();

  const toggleStatVisibility = (key: string) => {
    setHiddenStats((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const fetchData = async () => {
    const [agentsRes, gamesRes] = await Promise.all([
      supabase.from("agents").select("*").order("created_at", { ascending: true }),
      supabase.from("games").select("*").order("created_at", { ascending: false }),
    ]);
    if (agentsRes.data) setAgents(agentsRes.data as Agent[]);
    if (gamesRes.data) setGames(gamesRes.data);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const addAgent = async () => {
    if (!newAgentName.trim()) { toast.error("Enter agent name"); return; }
    if (!newAgentEmail.trim()) { toast.error("Enter agent email"); return; }
    if (newAgentPassword.length < 6) { toast.error("Password must be at least 6 characters"); return; }
    const cut = parseFloat(newAgentCut);
    if (isNaN(cut) || cut < 0 || cut > 100) { toast.error("Cut must be 0-100%"); return; }
    const balance = parseFloat(newAgentBalance) || 0;
    const { data, error } = await supabase.functions.invoke("create-agent", {
      body: { name: newAgentName.trim(), email: newAgentEmail.trim(), password: newAgentPassword, houseCutPercent: cut, tokenBalance: balance },
    });
    if (error || data?.error) { toast.error(data?.error || error?.message || "Failed to create agent"); return; }
    toast.success(`Agent account "${newAgentName}" created`);
    setNewAgentName("");
    setNewAgentEmail("");
    setNewAgentPassword("");
    setNewAgentCut("30");
    setNewAgentBalance("0");
    setNewAgentParent("none");
    fetchData();
  };

  const topUpAgent = async (agentId: string) => {
    const amount = parseFloat(topUpAmounts[agentId] || "0");
    if (!amount || amount <= 0) { toast.error("Enter a positive token amount"); return; }
    const { error } = await (supabase as any).rpc("adjust_agent_tokens", { _agent_id: agentId, _amount: amount, _note: "Agent payment/token top-up" });
    if (error) { toast.error(error.message); return; }
    toast.success("Agent balance updated");
    setTopUpAmounts((s) => ({ ...s, [agentId]: "" }));
    await refreshRole();
    fetchData();
  };

  const deleteAgent = async (id: string, name: string) => {
    const { error } = await supabase.from("agents").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(`Agent "${name}" removed`);
    fetchData();
  };

  const updateCut = async (id: string) => {
    const cut = parseFloat(editCut);
    if (isNaN(cut) || cut < 0 || cut > 100) { toast.error("Cut must be 0-100%"); return; }
    const { error } = await supabase.from("agents").update({ house_cut_percent: cut }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("House cut updated");
    setEditingAgent(null);
    fetchData();
  };

  const getAgentTreeIds = (agentId: string): string[] => {
    const ids = [agentId];
    agents.filter((a) => a.parent_agent_id === agentId).forEach((c) => ids.push(...getAgentTreeIds(c.id)));
    return ids;
  };

  const filteredGames = filterAgentId === "all" ? games : games.filter((g) => getAgentTreeIds(filterAgentId).includes(g.agent_id));
  const now = new Date();
  const profitInRange = (days: number) => filteredGames.filter((g) => isAfter(new Date(g.created_at), subDays(now, days))).reduce((sum, g) => sum + Number(g.house_profit), 0);
  const totalInRange = (days: number) => filteredGames.filter((g) => isAfter(new Date(g.created_at), subDays(now, days))).reduce((sum, g) => sum + Number(g.total_pot), 0);

  const dailyProfit = profitInRange(1);
  const dailyTotal = totalInRange(1);
  const weeklyTotal = totalInRange(7);
  const weeklyProfit = profitInRange(7);
  const fifteenDayProfit = profitInRange(15);
  const totalProfit = filteredGames.reduce((sum, g) => sum + Number(g.house_profit), 0);
  const todayHouseJackpot = filteredGames.filter((g) => isAfter(new Date(g.created_at), subDays(now, 1))).reduce((s, g) => s + Number(g.house_profit), 0);
  const todayPlayersJackpot = filteredGames.filter((g) => isAfter(new Date(g.created_at), subDays(now, 1))).reduce((s, g) => s + Number(g.player_winnings), 0);

  const chartData = Array.from({ length: 15 }, (_, i) => {
    const day = subDays(now, 14 - i);
    const dayStart = startOfDay(day);
    const dayEnd = startOfDay(subDays(now, 13 - i));
    const dayGames = filteredGames.filter((g) => { const d = new Date(g.created_at); return d >= dayStart && d < dayEnd; });
    return {
      date: format(day, "yyyy-MM-dd"),
      profit: dayGames.reduce((s, g) => s + Number(g.house_profit), 0),
    };
  });

  // Daily aggregated table data
  const dailyTableData = Array.from({ length: 15 }, (_, i) => {
    const day = subDays(now, i);
    const dayStart = startOfDay(day);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);
    const dayGames = filteredGames.filter((g) => { const d = new Date(g.created_at); return d >= dayStart && d < dayEnd; });
    return {
      date: day,
      games: dayGames.length,
      playersBet: dayGames.reduce((s, g) => s + Number(g.total_pot), 0),
      playersWon: dayGames.reduce((s, g) => s + Number(g.player_winnings), 0),
      houseProfit: dayGames.reduce((s, g) => s + Number(g.house_profit), 0),
    };
  }).filter((d) => d.games > 0);

  if (loading || roleLoading) return <div className="container py-8"><p className="text-muted-foreground">Loading...</p></div>;

  const statCards = [
    { key: "daily-profit", label: "Daily Profit", value: dailyProfit, icon: "💰", color: "bg-primary/20 border-primary/30" },
    { key: "daily-total", label: "Daily Total", value: dailyTotal, icon: "📈", color: "bg-accent/20 border-accent/30" },
    { key: "weekly-total", label: "Weekly Total", value: weeklyTotal, icon: "🔴", color: "bg-primary/20 border-primary/30" },
    { key: "weekly-profit", label: "Weekly Profit", value: weeklyProfit, icon: "📊", color: "bg-accent/20 border-accent/30" },
    { key: "15day-profit", label: "15 Day Profit", value: fifteenDayProfit, icon: "🎲", color: "bg-primary/20 border-primary/30" },
    { key: "today-house", label: "Today House Jackpot", value: todayHouseJackpot, icon: "🏛️", color: "bg-primary/20 border-primary/30" },
    { key: "today-players", label: "Today Players Jackpot", value: todayPlayersJackpot, icon: "🎰", color: "bg-accent/20 border-accent/30" },
  ];

  return (
    <div className="container py-8 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold">Dashboard</h2>
          {currentAgent && (
            <p className="text-sm text-muted-foreground mt-1">
              {currentAgent.name} balance: <span className="font-bold text-secondary">{Number(currentAgent.token_balance).toFixed(0)} tokens</span>
            </p>
          )}
        </div>
        <Select value={filterAgentId} onValueChange={setFilterAgentId}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by agent" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Agents</SelectItem>
            {agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Stat Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <div key={stat.key} className={`rounded-xl border p-4 ${stat.color}`}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="text-xl font-bold mt-1">
                  {hiddenStats.has(stat.key) ? "*** Birr" : `${stat.value.toLocaleString("en", { minimumFractionDigits: 0 })} Birr`}
                </p>
              </div>
              <span className="text-2xl">{stat.icon}</span>
            </div>
            <button onClick={() => toggleStatVisibility(stat.key)} className="mt-2 text-muted-foreground hover:text-foreground">
              {hiddenStats.has(stat.key) ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        ))}
        <button
          onClick={() => navigate("/admin/jackpot")}
          className="rounded-xl border-0 p-4 text-primary-foreground font-semibold text-lg bg-gradient-to-br from-primary to-destructive hover:opacity-90 transition-opacity flex items-center justify-center min-h-[110px]"
        >
          Go to Jackpot Data
        </button>
      </div>

      {/* Game Analytics Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Game Analytics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="date" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                <YAxis tick={{ fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
                <Bar dataKey="profit" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="profit" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Data Table */}
      {dailyTableData.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-center">Games</TableHead>
                  <TableHead className="text-center">Players Bet</TableHead>
                  <TableHead className="text-center">Players Won</TableHead>
                  <TableHead className="text-center">House Profit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dailyTableData.map((row) => (
                  <TableRow key={row.date.toISOString()}>
                    <TableCell className="text-sm">{format(row.date, "EEE, yyyy-MM-dd")}</TableCell>
                    <TableCell className="text-center">{row.games}</TableCell>
                    <TableCell className="text-center">{row.playersBet.toFixed(0)} Birr</TableCell>
                    <TableCell className="text-center">{row.playersWon.toFixed(0)} Birr</TableCell>
                    <TableCell className="text-center">{row.houseProfit.toFixed(0)} Birr</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Agent Accounts & Token Balances</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
              <div>
                <label className="text-sm font-medium mb-1 block">Agent Name</label>
                <Input value={newAgentName} onChange={(e) => setNewAgentName(e.target.value)} placeholder="e.g. Abebe" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Login Email</label>
                <Input value={newAgentEmail} onChange={(e) => setNewAgentEmail(e.target.value)} placeholder="agent@example.com" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Password</label>
                <Input value={newAgentPassword} onChange={(e) => setNewAgentPassword(e.target.value)} placeholder="Password" type="password" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">House Cut %</label>
                <Input value={newAgentCut} onChange={(e) => setNewAgentCut(e.target.value)} placeholder="30" type="number" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Initial Tokens</label>
                <Input value={newAgentBalance} onChange={(e) => setNewAgentBalance(e.target.value)} placeholder="0" type="number" />
              </div>
              <Button onClick={addAgent} className="gap-2 md:col-span-5"><Plus className="w-4 h-4" /> Create Agent Login</Button>
            </div>

            {agents.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Agent</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead className="text-right">House Cut</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {agents.map((agent) => (
                  <TableRow key={agent.id}>
                    <TableCell className="font-medium">{agent.name}</TableCell>
                    <TableCell>{(agent as any).email || "—"}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <span className="font-bold text-secondary">{Number((agent as any).token_balance || 0).toFixed(0)}</span>
                        <Input
                          className="w-20 h-8 text-right"
                          value={topUpAmounts[agent.id] || ""}
                          onChange={(e) => setTopUpAmounts((s) => ({ ...s, [agent.id]: e.target.value }))}
                          placeholder="+"
                          type="number"
                        />
                        <Button size="sm" onClick={() => topUpAgent(agent.id)}>Top Up</Button>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {editingAgent === agent.id ? (
                        <div className="flex items-center gap-2 justify-end">
                          <Input className="w-20 h-8 text-right" value={editCut} onChange={(e) => setEditCut(e.target.value)} type="number" onKeyDown={(e) => e.key === "Enter" && updateCut(agent.id)} />
                          <Button size="sm" onClick={() => updateCut(agent.id)}>Save</Button>
                        </div>
                      ) : <span>{agent.house_cut_percent}%</span>}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button variant="ghost" size="icon" onClick={() => { setEditingAgent(agent.id); setEditCut(String(agent.house_cut_percent)); }}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => deleteAgent(agent.id, agent.name)}>
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
