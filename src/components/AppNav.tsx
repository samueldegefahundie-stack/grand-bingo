import { NavLink, useLocation } from "react-router-dom";
import { LayoutDashboard, Gamepad2, PlusCircle, Eye, Settings, LogOut, X, Menu } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useRole } from "@/contexts/RoleContext";

const links = [
  { to: "/admin", label: "DASHBOARD", icon: LayoutDashboard },
  { to: "/new-game", label: "PLAY BINGO!", icon: Gamepad2 },
  { to: "/", label: "ADD CARD", icon: PlusCircle },
  { to: "/cards", label: "CARD LIST", icon: Eye },
  { to: "/settings", label: "SETTING", icon: Settings },
];

export default function AppNav() {
  const [open, setOpen] = useState(false);
  const { signOut } = useAuth();
  const { agent } = useRole();
  const location = useLocation();
  const showAgentBanner = location.pathname.startsWith("/admin");

  return (
    <>
      {agent && showAgentBanner && (
        <div className="fixed top-3 left-1/2 z-[55] -translate-x-1/2 text-center pointer-events-none px-4">
          <div className="text-3xl sm:text-4xl md:text-5xl font-black leading-none tracking-normal text-foreground uppercase">
            {agent.name}
          </div>
          <div className="mt-1 text-2xl sm:text-3xl md:text-4xl font-black leading-none text-primary">
            {Number(agent.token_balance).toFixed(0)} tokens
          </div>
        </div>
      )}

      {/* Mobile toggle */}
      <button
        className="fixed top-4 left-4 z-[60] lg:hidden bg-sidebar p-2 rounded-lg text-sidebar-foreground"
        onClick={() => setOpen(!open)}
      >
        {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Overlay */}
      {open && (
        <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-64 bg-sidebar flex flex-col transition-transform duration-300 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-5 py-5">
          <h1 className="text-xl font-bold tracking-tight text-sidebar-foreground" style={{ fontFamily: "var(--font-display)" }}>
            GRAND BINGO HALL
          </h1>
          <button className="lg:hidden text-sidebar-foreground" onClick={() => setOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Links */}
        <nav className="flex-1 flex flex-col gap-1 px-3">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                }`
              }
            >
              <Icon className="w-5 h-5" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Log out */}
        <div className="px-3 pb-5 space-y-1">
          <button onClick={signOut} className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold text-sidebar-foreground hover:bg-sidebar-accent w-full transition-colors">
            <LogOut className="w-5 h-5" />
            LOG OUT
          </button>
        </div>
      </aside>
    </>
  );
}
