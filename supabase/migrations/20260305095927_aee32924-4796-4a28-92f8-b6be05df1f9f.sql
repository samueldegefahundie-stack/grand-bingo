
-- Create agents table
CREATE TABLE public.agents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  house_cut_percent NUMERIC(5,2) NOT NULL DEFAULT 30.00,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create games table
CREATE TABLE public.games (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_id UUID NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
  bet_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  cards_count INTEGER NOT NULL DEFAULT 0,
  winner_card_id TEXT,
  called_numbers_count INTEGER NOT NULL DEFAULT 0,
  house_cut_percent NUMERIC(5,2) NOT NULL DEFAULT 30.00,
  total_pot NUMERIC(12,2) NOT NULL DEFAULT 0,
  house_profit NUMERIC(12,2) NOT NULL DEFAULT 0,
  player_winnings NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;

-- Agents: publicly readable/writable (no auth, admin-only app)
CREATE POLICY "Anyone can read agents" ON public.agents FOR SELECT USING (true);
CREATE POLICY "Anyone can insert agents" ON public.agents FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update agents" ON public.agents FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete agents" ON public.agents FOR DELETE USING (true);

-- Games: publicly readable/writable (no auth)
CREATE POLICY "Anyone can read games" ON public.games FOR SELECT USING (true);
CREATE POLICY "Anyone can insert games" ON public.games FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update games" ON public.games FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete games" ON public.games FOR DELETE USING (true);

-- Index for faster agent lookups
CREATE INDEX idx_games_agent_id ON public.games(agent_id);
CREATE INDEX idx_games_created_at ON public.games(created_at);
