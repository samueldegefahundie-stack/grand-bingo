import { useState } from "react";
import { Navigate } from "react-router-dom";
import { toast } from "sonner";
import { Mail, Lock, Chrome } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/contexts/AuthContext";

export default function LoginPage() {
  const { user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showAdminCreate, setShowAdminCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to="/new-game" replace />;

  const handleEmailAuth = async () => {
    if (!email || !password) {
      toast.error("Enter email and password");
      return;
    }

    setSubmitting(true);
    const result = showAdminCreate
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setSubmitting(false);

    if (result.error) {
      toast.error(result.error.message);
      return;
    }

    toast.success(showAdminCreate ? "Account created. Check your email if verification is required." : "Signed in");
  };

  const handleGoogle = async () => {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
      extraParams: { prompt: "select_account" },
    });

    if (result.error) toast.error(result.error.message);
  };

  return (
    <div className="min-h-screen game-board-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-2xl space-y-5">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-card-foreground">Grand Bingo Hall</h1>
          <p className="text-sm text-muted-foreground">Sign in to sync your bingo hall across devices.</p>
        </div>

        <Button onClick={handleGoogle} variant="secondary" className="w-full gap-2 font-bold">
          <Chrome className="w-4 h-4" /> Continue with Google
        </Button>

        <div className="grid gap-3">
          <div className="relative">
            <Mail className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input className="pl-9" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input className="pl-9" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <Button onClick={handleEmailAuth} disabled={submitting} className="w-full font-bold">
            {submitting ? "Please wait..." : showAdminCreate ? "Create Admin Account" : "Sign In"}
          </Button>
        </div>
        <div className="space-y-2 text-xs text-muted-foreground">
          <p>Agent accounts are created by the admin only.</p>
          <button
            type="button"
            onClick={() => setShowAdminCreate((value) => !value)}
            className="font-bold text-primary underline-offset-4 hover:underline"
          >
            {showAdminCreate ? "Back to sign in" : "Create the first admin account"}
          </button>
        </div>
      </div>
    </div>
  );
}