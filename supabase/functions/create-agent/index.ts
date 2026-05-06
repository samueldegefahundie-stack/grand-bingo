import { createClient } from "https://esm.sh/@supabase/supabase-js@2.98.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !anonKey || !serviceKey) {
      throw new Error("Backend secrets are not configured");
    }

    const authedClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: isAdmin, error: roleError } = await authedClient.rpc("is_admin");
    if (roleError || !isAdmin) {
      return new Response(JSON.stringify({ error: "Only the admin can create agent accounts" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const houseCutPercent = Number(body.houseCutPercent ?? 30);
    const tokenBalance = Number(body.tokenBalance ?? 0);

    if (!name || !email || !email.includes("@") || password.length < 6) {
      return new Response(JSON.stringify({ error: "Name, valid email, and 6+ character password are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceKey);
    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (createError || !created.user) throw createError ?? new Error("Failed to create user");

    const userId = created.user.id;
    const { data: agent, error: agentError } = await adminClient
      .from("agents")
      .insert({ name, email, user_id: userId, house_cut_percent: houseCutPercent, token_balance: tokenBalance })
      .select("*")
      .single();
    if (agentError) throw agentError;

    const { error: roleInsertError } = await adminClient.from("user_roles").insert({ user_id: userId, role: "agent" });
    if (roleInsertError) throw roleInsertError;

    if (tokenBalance > 0) {
      await adminClient.from("token_transactions").insert({
        agent_id: agent.id,
        user_id: userId,
        amount: tokenBalance,
        transaction_type: "top_up",
        note: "Initial token balance",
      });
    }

    return new Response(JSON.stringify({ agent }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});