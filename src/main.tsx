import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { getInitialTheme } from "@/lib/storage";

// Apply day/night + game theme before first paint.
// Previously this was an inline try/catch reading raw localStorage keys.
const { isDark, theme } = getInitialTheme();
if (isDark) document.documentElement.classList.add("dark");
document.documentElement.setAttribute("data-theme", theme);

createRoot(document.getElementById("root")!).render(<App />);
