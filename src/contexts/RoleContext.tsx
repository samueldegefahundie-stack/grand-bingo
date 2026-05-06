import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type AgentAccount = {
  id: string;
  name: string;
  email: string | null;
  house_cut_percent: number;
  token_balance: number;
  user_id: string | null;
  active: boolean;
};

type RoleContextType = {
  isAdmin: boolean;
  agent: AgentAccount | null;
  loading: boolean;
  refreshRole: () => Promise<void>;
};

const RoleContext = createContext<RoleContextType | null>(null);

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [agent, setAgent] = useState<AgentAccount | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshRole = async () => {
    if (!user) {
      setIsAdmin(false);
      setAgent(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const client = supabase as any;
    const [{ data: adminResult }, { data: agentResult }] = await Promise.all([
      client.rpc("is_admin"),
      client.from("agents").select("id,name,email,house_cut_percent,token_balance,user_id,active").eq("user_id", user.id).maybeSingle(),
    ]);

    setIsAdmin(Boolean(adminResult));
    setAgent(agentResult ?? null);
    setLoading(false);
  };

  useEffect(() => {
    void refreshRole();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  return <RoleContext.Provider value={{ isAdmin, agent, loading, refreshRole }}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole must be used within RoleProvider");
  return ctx;
}