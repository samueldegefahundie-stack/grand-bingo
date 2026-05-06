CREATE TABLE public.host_sync_state (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  cards JSONB NOT NULL DEFAULT '[]'::jsonb,
  selected_card_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  called_numbers JSONB NOT NULL DEFAULT '[]'::jsonb,
  remaining_numbers JSONB NOT NULL DEFAULT '[]'::jsonb,
  current_number INTEGER,
  game_started BOOLEAN NOT NULL DEFAULT false,
  game_paused BOOLEAN NOT NULL DEFAULT false,
  game_finished BOOLEAN NOT NULL DEFAULT false,
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  game_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  user_name TEXT NOT NULL DEFAULT 'Host',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.host_sync_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Hosts can view their own sync state"
ON public.host_sync_state
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Hosts can create their own sync state"
ON public.host_sync_state
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Hosts can update their own sync state"
ON public.host_sync_state
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Hosts can delete their own sync state"
ON public.host_sync_state
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_host_sync_state_updated_at
BEFORE UPDATE ON public.host_sync_state
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();