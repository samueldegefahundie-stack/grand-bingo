REVOKE ALL ON TABLE public.agents FROM anon;
REVOKE ALL ON TABLE public.games FROM anon;
REVOKE ALL ON TABLE public.host_sync_state FROM anon;
REVOKE ALL ON TABLE public.user_roles FROM anon;
REVOKE ALL ON TABLE public.token_transactions FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.agents TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.games TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.host_sync_state TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_roles TO authenticated;
GRANT SELECT, INSERT ON TABLE public.token_transactions TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.adjust_agent_tokens(UUID, NUMERIC, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.finish_game_with_token_deduction(UUID, NUMERIC, INTEGER, INTEGER, NUMERIC, NUMERIC, NUMERIC, NUMERIC, TEXT) TO authenticated;