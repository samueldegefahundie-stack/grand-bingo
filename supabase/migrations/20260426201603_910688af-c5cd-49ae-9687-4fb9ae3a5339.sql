CREATE TYPE public.app_role AS ENUM ('admin', 'agent');

CREATE TABLE public.user_roles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  role public.app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(auth.uid(), 'admin')
$$;

CREATE POLICY "Admins can view roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage roles"
ON public.user_roles
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

ALTER TABLE public.agents
ADD COLUMN IF NOT EXISTS user_id UUID UNIQUE,
ADD COLUMN IF NOT EXISTS email TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS token_balance NUMERIC NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.games
ADD COLUMN IF NOT EXISTS user_id UUID,
ADD COLUMN IF NOT EXISTS token_cost NUMERIC NOT NULL DEFAULT 0;

CREATE TABLE public.token_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_id UUID NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
  user_id UUID,
  amount NUMERIC NOT NULL,
  transaction_type TEXT NOT NULL,
  note TEXT,
  game_id UUID REFERENCES public.games(id) ON DELETE SET NULL,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.token_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read agents" ON public.agents;
DROP POLICY IF EXISTS "Anyone can insert agents" ON public.agents;
DROP POLICY IF EXISTS "Anyone can update agents" ON public.agents;
DROP POLICY IF EXISTS "Anyone can delete agents" ON public.agents;

CREATE POLICY "Admins can manage all agents"
ON public.agents
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Agents can view their own agent record"
ON public.agents
FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Anyone can read games" ON public.games;
DROP POLICY IF EXISTS "Anyone can insert games" ON public.games;
DROP POLICY IF EXISTS "Anyone can update games" ON public.games;
DROP POLICY IF EXISTS "Anyone can delete games" ON public.games;

CREATE POLICY "Admins can view all games"
ON public.games
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Agents can view their own games"
ON public.games
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Authenticated users can create own games"
ON public.games
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid() AND EXISTS (
  SELECT 1 FROM public.agents a
  WHERE a.id = games.agent_id
    AND a.user_id = auth.uid()
    AND a.active = true
));

CREATE POLICY "Admins can manage all games"
ON public.games
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can view token transactions"
ON public.token_transactions
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Agents can view their own token transactions"
ON public.token_transactions
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins can create token transactions"
ON public.token_transactions
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.adjust_agent_tokens(_agent_id UUID, _amount NUMERIC, _note TEXT DEFAULT NULL)
RETURNS public.agents
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  updated_agent public.agents;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admin can adjust token balances';
  END IF;

  UPDATE public.agents
  SET token_balance = token_balance + _amount
  WHERE id = _agent_id
  RETURNING * INTO updated_agent;

  IF updated_agent.id IS NULL THEN
    RAISE EXCEPTION 'Agent not found';
  END IF;

  INSERT INTO public.token_transactions (agent_id, user_id, amount, transaction_type, note, created_by)
  VALUES (_agent_id, updated_agent.user_id, _amount, CASE WHEN _amount >= 0 THEN 'top_up' ELSE 'adjustment' END, _note, auth.uid());

  RETURN updated_agent;
END;
$$;

CREATE OR REPLACE FUNCTION public.finish_game_with_token_deduction(
  _agent_id UUID,
  _bet_amount NUMERIC,
  _cards_count INTEGER,
  _called_numbers_count INTEGER,
  _house_cut_percent NUMERIC,
  _total_pot NUMERIC,
  _house_profit NUMERIC,
  _player_winnings NUMERIC,
  _winner_card_id TEXT DEFAULT NULL
)
RETURNS public.games
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  agent_record public.agents;
  new_game public.games;
BEGIN
  SELECT * INTO agent_record
  FROM public.agents
  WHERE id = _agent_id
    AND active = true
    AND (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  FOR UPDATE;

  IF agent_record.id IS NULL THEN
    RAISE EXCEPTION 'Agent account not found or inactive';
  END IF;

  IF agent_record.token_balance < _bet_amount THEN
    RAISE EXCEPTION 'Insufficient token balance';
  END IF;

  INSERT INTO public.games (
    user_id,
    agent_id,
    bet_amount,
    cards_count,
    winner_card_id,
    called_numbers_count,
    house_cut_percent,
    total_pot,
    house_profit,
    player_winnings,
    token_cost
  ) VALUES (
    COALESCE(agent_record.user_id, auth.uid()),
    _agent_id,
    _bet_amount,
    _cards_count,
    _winner_card_id,
    _called_numbers_count,
    _house_cut_percent,
    _total_pot,
    _house_profit,
    _player_winnings,
    _bet_amount
  )
  RETURNING * INTO new_game;

  UPDATE public.agents
  SET token_balance = token_balance - _bet_amount
  WHERE id = _agent_id;

  INSERT INTO public.token_transactions (agent_id, user_id, amount, transaction_type, note, game_id, created_by)
  VALUES (_agent_id, agent_record.user_id, -_bet_amount, 'game_deduction', 'Game finished', new_game.id, auth.uid());

  RETURN new_game;
END;
$$;