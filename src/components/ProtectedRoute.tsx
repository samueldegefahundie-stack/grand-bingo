import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useRole } from "@/contexts/RoleContext";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { isAdmin, agent, loading: roleLoading } = useRole();

  if (loading || roleLoading) {
    return <div className="min-h-screen bg-background text-foreground flex items-center justify-center font-bold">Loading...</div>;
  }

  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin && !agent) {
    return <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6 text-center font-bold">This account is not assigned to an agent. Ask the admin to create your agent access.</div>;
  }

  return <>{children}</>;
}