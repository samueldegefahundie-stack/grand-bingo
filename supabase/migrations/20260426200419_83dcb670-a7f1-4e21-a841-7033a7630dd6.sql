ALTER TABLE public.host_sync_state REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.host_sync_state;