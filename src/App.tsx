import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { BingoProvider } from "@/contexts/BingoContext";
import { SettingsProvider } from "@/contexts/SettingsContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { CloudSyncProvider } from "@/contexts/CloudSyncContext";
import { RoleProvider } from "@/contexts/RoleContext";
import AppNav from "@/components/AppNav";
import ThemeApplier from "@/components/ThemeApplier";
import DayNightToggle from "@/components/DayNightToggle";
import ProtectedRoute from "@/components/ProtectedRoute";
import CardsPage from "@/pages/CardsPage";
import GamePage from "@/pages/GamePage";
import NewGamePage from "@/pages/NewGamePage";
import VerifyPage from "@/pages/VerifyPage";
import AdminDashboard from "@/pages/AdminDashboard";
import JackpotDataPage from "@/pages/JackpotDataPage";
import SettingsPage from "@/pages/SettingsPage";
import LoginPage from "@/pages/LoginPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <SettingsProvider>
          <ThemeApplier />
          <BingoProvider>
            <RoleProvider>
              <CloudSyncProvider>
              <BrowserRouter>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="*" element={(
                    <ProtectedRoute>
                      <AppNav />
                      <DayNightToggle floating />
                      <main className="lg:ml-64 min-h-screen">
                        <Routes>
                          <Route path="/" element={<CardsPage />} />
                          <Route path="/cards" element={<CardsPage />} />
                          <Route path="/new-game" element={<NewGamePage />} />
                          <Route path="/game" element={<GamePage />} />
                          <Route path="/verify" element={<VerifyPage />} />
                          <Route path="/settings" element={<SettingsPage />} />
                          <Route path="/admin" element={<AdminDashboard />} />
                          <Route path="/admin/jackpot" element={<JackpotDataPage />} />
                          <Route path="*" element={<NotFound />} />
                        </Routes>
                      </main>
                    </ProtectedRoute>
                  )} />
                </Routes>
              </BrowserRouter>
              </CloudSyncProvider>
            </RoleProvider>
          </BingoProvider>
        </SettingsProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
